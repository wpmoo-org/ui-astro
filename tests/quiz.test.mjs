import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { markdownToMdast } from "satteri";

import {
  QuizSyntaxError,
  addQuiz,
  parseQuiz,
  parseQuizMeta,
  satteriQuiz,
} from "../packages/astro/src/markdown/quiz.js";
import {
  checkImage,
  escapeText,
  renderQuiz,
  validateQuiz,
  withBase,
} from "../packages/astro/src/blocks/quiz/quiz-render.js";
import { quizLabels } from "../packages/astro/src/blocks/quiz/quiz-labels.js";
import { isCorrect, scoreText } from "../packages/astro/src/blocks/quiz/quiz.js";

const parse = (source) =>
  parseQuiz(markdownToMdast(source, { features: { gfm: true }, position: false }));

/** Runs the plugin on one `quiz` fence, as Sätteri would. */
const fence = (value, { meta = null, frontmatter, lang } = {}) =>
  satteriQuiz({ lang })({ fileURL: "file:///site/page.md" }).code(
    { type: "code", lang: "quiz", meta, value },
    { data: { astro: { frontmatter } } },
  );

test("one correct choice makes a radio question, more make a checkbox question", () => {
  const quiz = parse(`## Pick one
- [x] A
- [ ] B

## Pick many
- [x] A
- [x] B
- [ ] C
`);
  assert.equal(quiz.questions.length, 2);
  assert.deepEqual(validateQuiz(quiz), ["single", "multiple"]);
  const html = renderQuiz(quiz, { id: "q", labels: quizLabels("en") });
  assert.match(html, /<fieldset class="radio-group" id="q-q1"[^>]*data-quiz-question="single">/);
  assert.match(html, /<fieldset class="field-fieldset" id="q-q2" aria-describedby="q-q2-hint" data-quiz-question="multiple">/);
  assert.equal((html.match(/type="radio"/g) ?? []).length, 2);
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 3);
  assert.equal((html.match(/data-quiz-correct=""/g) ?? []).length, 3);
  assert.doesNotMatch(html, /\n/);
});

test("choices are Core choice cards with medium titles and hidden text marks", () => {
  const html = renderQuiz(parse("## Q\n- [x] Yes\n- [ ] No\n"), { id: "q", labels: quizLabels("en") });
  assert.match(
    html,
    /<div class="form-check form-check-card"><input class="form-check-input" type="radio" name="q-q1" id="q-q1-c1" value="1" aria-labelledby="q-q1-c1-label" data-quiz-correct="" \/>/,
  );
  assert.match(html, /<span class="form-check-card-title" id="q-q1-c1-label">Yes<span class="badge text-bg-success ms-2" hidden="" data-quiz-mark="correct">Correct answer<\/span>/);
  assert.match(html, /<div class="invalid-feedback" id="q-q1-missing" hidden="" data-quiz-missing="">/);
});

test("explanations attach to the question and to single choices", () => {
  const quiz = parse(`## Q
- [x] Yes
  > Because.
- [ ] No

Read **more**.
`);
  const [question] = quiz.questions;
  assert.equal(question.choices[0].explanation.html, "Because.");
  assert.match(question.explanation.html, /<strong>more<\/strong>/);
  const html = renderQuiz(quiz, { id: "q", labels: quizLabels("en") });
  assert.match(html, /data-quiz-choice-explanation="">Because\.<\/span>/);
  assert.equal((html.match(/data-quiz-alert=/g) ?? []).length, 2);
});

test("a leading image fills the choice frame and alt text joins the name", () => {
  const quiz = parse(`## Which?
- [x] ![Orange dunes](/img/dunes.webp) Dunes
- [ ] ![](/img/lake.webp) Lake
`);
  const [dunes, lake] = quiz.questions[0].choices;
  assert.deepEqual(dunes.image, { src: "/img/dunes.webp", alt: "Orange dunes" });
  assert.equal(dunes.content.html, "Dunes");
  const html = renderQuiz(quiz, { id: "q", labels: quizLabels("en") });
  assert.match(html, /aria-labelledby="q-q1-c1-media q-q1-c1-label"/);
  assert.match(html, /<span class="form-check-card-media"><img src="\/img\/dunes\.webp" alt="Orange dunes" id="q-q1-c1-media" loading="lazy" decoding="async" \/><\/span>/);
  assert.match(html, /<span class="form-check-card-media" aria-hidden="true"><img src="\/img\/lake\.webp" alt=""/);
  assert.equal(lake.content.html, "Lake");
});

test("a question image sits whole in a 16:9 frame and describes the question", () => {
  const html = renderQuiz(
    parse("## Which?\n\n![Landscape](/img/ridge.webp)\n\n- [x] Ridge\n- [ ] Lake\n"),
    { id: "q", labels: quizLabels("en") },
  );
  assert.match(html, /<fieldset class="radio-group" id="q-q1" aria-describedby="q-q1-body"/);
  assert.match(
    html,
    /<div class="vstack gap-2 mb-3" id="q-q1-body"><div class="ratio ratio-16x9 rounded overflow-hidden bg-body-tertiary"><img src="\/img\/ridge\.webp" alt="Landscape" class="object-fit-contain"/,
  );
});

test("images need a site path or an http(s) URL and text beside them", () => {
  for (const src of ["img/a.webp", "./a.webp", "//cdn.test/a.webp", "javascript:alert(1)"])
    assert.throws(() => checkImage({ src }, "here"), /must be a site path/);
  assert.deepEqual(checkImage({ src: "https://cdn.test/a.webp" }, "here"), {
    src: "https://cdn.test/a.webp",
    alt: "",
  });
  assert.throws(() => parse("## Q\n- [x] ![](/a.webp)\n- [ ] B\n"), /also needs text/);
  assert.throws(() => parse("## Q\n- [x] A ![](/a.webp)\n- [ ] B\n"), /start of a choice/);
  assert.throws(() => parse("## Q\n- [x] ![](a.webp) A\n- [ ] B\n"), QuizSyntaxError);
});

test("broken quizzes fail the build with a clear message", () => {
  assert.throws(() => parse("- [x] A\n- [ ] B\n"), QuizSyntaxError);
  assert.throws(() => validateQuiz(parse("## Q\n- [ ] A\n- [ ] B\n")), /correct choice/);
  assert.throws(() => validateQuiz(parse("## Q\n- [x] A\n")), /two choices/);
  assert.throws(() => fence("## Q\n- [ ] A\n- [ ] B\n"), /page\.md quiz 1.*correct choice/);
  assert.throws(() => parse("## Q\n- [x] [[x]]\n- [ ] B\n"), QuizSyntaxError);
});

test("text stays literal in .md and .mdx output", () => {
  const html = renderQuiz(parse("## Q {x}\n- [x] <b>bold</b>\n- [ ] *a*\n"), {
    id: "q",
    labels: quizLabels("en"),
  });
  assert.doesNotMatch(html, /[{}]|<b>/);
  assert.match(html, /&#123;x&#125;/);
  assert.equal(escapeText("a\nb"), "a b");
});

test("fence meta sets the title and language; frontmatter and the site follow", () => {
  assert.deepEqual(parseQuizMeta('title="Basics" lang="de"'), { title: "Basics", lang: "de" });
  assert.throws(() => parseQuizMeta("open"), QuizSyntaxError);
  const body = "## Q\n- [x] A\n- [ ] B\n";
  const meta = fence(body, { meta: 'title="Basics" lang="de"' });
  assert.equal(meta.mdxExpressions, false);
  assert.match(meta.raw, /<h3 class="card-title" id="quiz-[0-9a-f]{10}-title">Basics<\/h3>/);
  assert.match(meta.raw, /Antwort prüfen/);
  assert.match(fence(body, { frontmatter: { locale: "de" } }).raw, /Antwort prüfen/);
  assert.match(fence(body, { lang: "en" }).raw, /Check answer/);
});

test("the plugin needs satteri and keeps a single copy", () => {
  assert.throws(() => addQuiz({ name: "unified" }), /needs the satteri Markdown processor/);
  const processor = { name: "satteri", options: { mdastPlugins: [] } };
  addQuiz(processor);
  addQuiz(processor);
  assert.equal(processor.options.mdastPlugins.length, 1);
});

test("labels fall back to the base language, then English", () => {
  assert.equal(quizLabels("de-AT").check, quizLabels("de").check);
  assert.equal(quizLabels("tr").check, "Check answer");
  assert.equal(quizLabels("en", { check: "Go" }).check, "Go");
});

test("a question is correct only when the chosen set equals the correct set", () => {
  const input = (checked, correct) => ({
    checked,
    hasAttribute: (name) => name === "data-quiz-correct" && correct,
  });
  assert.equal(isCorrect([input(true, true), input(false, false)]), true);
  assert.equal(isCorrect([input(true, true), input(false, true)]), false);
  assert.equal(isCorrect([input(true, true), input(true, false)]), false);
  assert.equal(scoreText("{correct} of {total} correct", 2, 3), "2 of 3 correct");
});

test("meta and fill-in checks stay linear on hostile input", () => {
  assert.deepEqual(parseQuizMeta('title="A b" lang=de'), { title: "A b", lang: "de" });
  for (const meta of ['title="open', "title=", '=x', 'title=a"b', "a".repeat(50_000)])
    assert.throws(() => parseQuizMeta(meta), QuizSyntaxError, meta.slice(0, 20));
  const started = performance.now();
  assert.throws(() => parseQuizMeta("a".repeat(200_000)), QuizSyntaxError);
  assert.doesNotThrow(() => parse(`## Q\n- [x] ${"[[".repeat(50_000)}\n- [ ] B\n`));
  assert.ok(performance.now() - started < 2_000);
  assert.throws(() => parse("## Q\n- [x] a [[b]] c\n- [ ] B\n"), /fill-in/);
  assert.doesNotThrow(() => parse("## Q\n- [x] a [[b] c]]\n- [ ] B\n"));
});

test("site image paths follow the host base; URLs stay as they are", () => {
  assert.equal(withBase("/img/a.webp", "/docs/"), "/docs/img/a.webp");
  assert.equal(withBase("/img/a.webp", "/docs"), "/docs/img/a.webp");
  assert.equal(withBase("/img/a.webp", "/"), "/img/a.webp");
  assert.equal(withBase("https://cdn.test/a.webp", "/docs/"), "https://cdn.test/a.webp");
  const quiz = parseQuiz(
    markdownToMdast("## Q\n\n![](/img/q.webp)\n\n- [x] ![](/img/a.webp) A\n- [ ] B\n", {
      features: { gfm: true },
      position: false,
    }),
    { base: "/docs/" },
  );
  assert.equal(quiz.questions[0].choices[0].image.src, "/docs/img/a.webp");
  assert.match(quiz.questions[0].body.html, /src="\/docs\/img\/q\.webp"/);
});

test("the integration does not load satteri unless a quiz is enabled", async () => {
  const source = await readFile(
    new URL("../packages/astro/src/markdown/quiz.js", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(source, /^import[^;]*from "satteri"/mu);
  assert.match(source, /requirePeer\("satteri"\)/u);
});

test("fence options split on any whitespace, Unicode spaces included", () => {
  assert.deepEqual(parseQuizMeta("title=Intro\u00a0lang=de"), { title: "Intro", lang: "de" });
  assert.deepEqual(parseQuizMeta('title="A B"\u2003lang=de'), { title: "A B", lang: "de" });
});
