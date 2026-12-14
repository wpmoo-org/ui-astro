// Markdown quiz: a fenced `quiz` block becomes the Quiz block's markup at
// build time. It runs as a Sätteri mdast plugin, Astro's default Markdown
// processor, in both `.md` and `.mdx`.
//
//   ```quiz title="Bootstrap basics"
//   ## Which class makes a primary button?
//   - [x] `.btn-primary`
//     > Bootstrap's contextual button class.
//   - [ ] `.button-primary`
//
//   Explanation shown after checking.
//   ```
//
// Each `##` heading is a question. Its task list holds the choices: `[x]`
// marks a correct one; one correct choice makes a single-choice question,
// two or more a multiple-choice one. A `>` quote inside a choice explains
// that choice; paragraphs or lists after the choices explain the question.
// The fence's `title="…"` names the quiz and `lang="de"` picks its labels,
// otherwise the entry's frontmatter `locale` or `lang`, then the site's
// default language. Anything else fails the build with the file and the
// question, never silently.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  checkImage,
  escapeAttribute,
  escapeText,
  renderQuestionImage,
  renderQuiz,
  withBase,
} from "../blocks/quiz/quiz-render.js";
import { quizLabels } from "../blocks/quiz/quiz-labels.js";

export class QuizSyntaxError extends Error {
  name = "QuizSyntaxError";
}

// Sätteri is an optional peer: load it only when a quiz is enabled, so the
// integration still imports where the host cannot resolve it.
const requirePeer = createRequire(import.meta.url);
let parser;

function loadParser() {
  if (!parser) {
    try {
      parser = requirePeer("satteri").markdownToMdast;
    } catch (error) {
      throw new TypeError("moo.quiz needs the satteri package installed beside astro", {
        cause: error,
      });
    }
  }
  return parser;
}

const SAFE_URL = /^(?:https?:\/\/|mailto:|\/|\.{1,2}\/|#)/i;

function fail(where, message) {
  throw new QuizSyntaxError(`${where}: ${message}`);
}

/** Whether text holds `[[…]]` with no `]` inside; one linear scan. */
function hasFillIn(text) {
  let from = 0;
  for (;;) {
    const open = text.indexOf("[[", from);
    if (open < 0) return false;
    const close = text.indexOf("]", open + 2);
    if (close < 0) return false;
    if (text[close + 1] === "]") return true;
    from = close + 1;
  }
}

function inline(nodes, where) {
  let html = "";
  for (const node of nodes ?? []) {
    switch (node.type) {
      case "text":
        if (hasFillIn(node.value))
          fail(where, "fill-in answers ([[…]]) are not supported yet");
        html += escapeText(node.value);
        break;
      case "html":
        // Inline HTML stays text: a quiz never injects author markup.
        html += escapeText(node.value);
        break;
      case "inlineCode":
        html += `<code>${escapeText(node.value)}</code>`;
        break;
      case "emphasis":
        html += `<em>${inline(node.children, where)}</em>`;
        break;
      case "strong":
        html += `<strong>${inline(node.children, where)}</strong>`;
        break;
      case "delete":
        html += `<del>${inline(node.children, where)}</del>`;
        break;
      case "break":
        html += "<br />";
        break;
      case "link":
        if (!SAFE_URL.test(String(node.url ?? "")))
          fail(where, `link "${node.url}" must be http(s), mailto, relative or a fragment`);
        html += `<a href="${escapeAttribute(node.url)}">${inline(node.children, where)}</a>`;
        break;
      case "image":
        fail(where, "an image goes at the start of a choice or on its own line under the question");
        break;
      default:
        fail(where, `${node.type} is not supported inside a quiz`);
    }
  }
  return html;
}

function blocks(nodes, where) {
  let html = "";
  for (const node of nodes) {
    if (node.type === "paragraph") html += `<p class="mb-0">${inline(node.children, where)}</p>`;
    else if (node.type === "list" && !node.children.some((item) => typeof item.checked === "boolean")) {
      const tag = node.ordered ? "ol" : "ul";
      html += `<${tag} class="mb-0">`;
      for (const item of node.children) {
        if (item.children.some((child) => child.type !== "paragraph"))
          fail(where, "explanation list items hold plain text only");
        html += `<li>${item.children.map((child) => inline(child.children, where)).join(" ")}</li>`;
      }
      html += `</${tag}>`;
    } else fail(where, `${node.type} is not supported in an explanation`);
  }
  return html ? { html: `<div class="vstack gap-2 mt-1">${html}</div>` } : undefined;
}

function image(node, where, base) {
  let checked;
  try {
    checked = checkImage({ src: node.url, alt: node.alt }, where);
  } catch (error) {
    fail(where, error.message);
  }
  return { ...checked, src: withBase(checked.src, base) };
}

const blank = (node) => node.type === "text" && !node.value.trim();

/** Paragraphs and photos between a question and its choices. */
function questionBody(nodes, where, base) {
  let html = "";
  for (const node of nodes) {
    if (node.type !== "paragraph") fail(where, `${node.type} cannot stand between a question and its choices`);
    const parts = node.children.filter((child) => !blank(child));
    if (parts.length === 1 && parts[0].type === "image")
      html += renderQuestionImage(image(parts[0], where, base));
    else html += `<p class="mb-0">${inline(node.children, where)}</p>`;
  }
  return html ? { html } : undefined;
}

function parseChoice(item, where, base) {
  const [first, ...rest] = item.children ?? [];
  if (first?.type !== "paragraph") fail(where, "each choice starts with its text");
  // A leading photo, `- [x] ![alt](/a.webp) Text`, fills the card's frame.
  let children = first.children;
  let media;
  if (children[0]?.type === "image") {
    media = image(children[0], where, base);
    children = children.slice(1);
    if (children[0]?.type === "text")
      children = [{ ...children[0], value: children[0].value.replace(/^\s+/, "") }, ...children.slice(1)];
    if (!children.some((child) => !blank(child))) fail(where, "a choice with an image also needs text");
  }
  let explanation;
  for (const node of rest) {
    if (node.type !== "blockquote" || explanation)
      fail(where, "a choice may hold one `>` explanation and nothing else");
    // A choice explanation is the card's second line, inside its label, so
    // it holds text only: its paragraphs join into one line.
    if (node.children.some((child) => child.type !== "paragraph"))
      fail(where, "a choice explanation holds plain text only");
    explanation = { html: node.children.map((child) => inline(child.children, where)).join(" ") };
  }
  return {
    content: { html: inline(children, where) },
    correct: item.checked === true,
    explanation,
    ...(media ? { image: media } : {}),
  };
}

/**
 * The quiz data of a fence's mdast tree.
 * @param {{ children?: any[] }} tree
 * @param {{ title?: string, where?: string, base?: string }} [options]
 *   `base` is the host's base path; site image paths are served under it.
 */
export function parseQuiz(tree, { title = "", where = "quiz", base = "/" } = {}) {
  const questions = [];
  let current;
  let tail = [];
  const close = () => {
    if (!current) return;
    if (!current.choices) fail(current.where, "needs a task list of choices (`- [x]` / `- [ ]`)");
    current.explanation = blocks(tail, current.where);
    current.body = questionBody(current.bodyNodes, current.where, base);
    delete current.bodyNodes;
    questions.push(current);
    tail = [];
  };
  for (const node of tree.children ?? []) {
    if (node.type === "heading" && node.depth === 2) {
      close();
      const where2 = `${where}, question ${questions.length + 1}`;
      current = { where: where2, prompt: { html: inline(node.children, where2) }, bodyNodes: [] };
    } else if (!current) fail(where, "starts with a `## question` heading");
    else if (node.type === "list" && !current.choices) {
      if (!node.children.every((item) => typeof item.checked === "boolean"))
        fail(current.where, "every choice is a task item (`- [x]` or `- [ ]`)");
      current.choices = node.children.map((item) => parseChoice(item, current.where, base));
    } else if (!current.choices) current.bodyNodes.push(node);
    else tail.push(node);
  }
  close();
  if (!questions.length) fail(where, "has no questions");
  return { title, questions: questions.map(({ where: _where, ...entry }) => entry) };
}

/** `title="…"` and `lang="…"` from a fence's meta string. */
export function parseQuizMeta(meta, where = "quiz") {
  const result = {};
  const source = String(meta ?? "").trim();
  // One character at a time, so the test stays linear; \s also covers
  // Unicode spaces such as the no-break space.
  const space = (char) => /\s/u.test(char);
  const unreadable = () => fail(where, `cannot read options "${source}"`);
  // A hand scan of key="value" or key=value pairs keeps the cost linear.
  let at = 0;
  while (at < source.length) {
    if (space(source[at])) {
      at += 1;
      continue;
    }
    let end = at;
    while (source[end] >= "a" && source[end] <= "z") end += 1;
    if (end === at || source[end] !== "=") unreadable();
    const key = source.slice(at, end);
    let value;
    if (source[end + 1] === '"') {
      const close = source.indexOf('"', end + 2);
      if (close < 0) unreadable();
      value = source.slice(end + 2, close);
      at = close + 1;
    } else {
      at = end + 1;
      while (at < source.length && !space(source[at]) && source[at] !== '"') at += 1;
      if (at === end + 1) unreadable();
      value = source.slice(end + 1, at);
    }
    if (key !== "title" && key !== "lang") fail(where, `unknown option "${key}"`);
    result[key] = value;
  }
  return result;
}

function documentLang(context, fallback) {
  const frontmatter = context?.data?.astro?.frontmatter;
  return frontmatter?.locale || frontmatter?.lang || fallback;
}

function filePath(fileURL) {
  try {
    return fileURL ? fileURLToPath(fileURL) : "";
  } catch {
    return String(fileURL);
  }
}

/**
 * The Sätteri plugin factory. Each document numbers its quizzes; ids hash the
 * file and that number, so two quizzes on one page never share an id.
 * @param {{ lang?: string, base?: string }} [options]
 */
export function satteriQuiz(options = {}) {
  return (document) => {
    const path = filePath(document?.fileURL);
    let count = 0;
    return {
      name: "wpmoo-quiz",
      code(node, context) {
        if (node.lang !== "quiz") return;
        count += 1;
        const where = `${path || "Markdown"} quiz ${count}`;
        const meta = parseQuizMeta(node.meta, where);
        const tree = loadParser()(String(node.value ?? ""), {
          features: { gfm: true, frontmatter: false },
          position: false,
        });
        const quiz = parseQuiz(tree, { title: meta.title, where, base: options.base });
        const lang = meta.lang || documentLang(context, options.lang);
        const id = `quiz-${createHash("sha256").update(`${path}\0${count}`).digest("hex").slice(0, 10)}`;
        try {
          return { raw: renderQuiz(quiz, { id, labels: quizLabels(lang) }), mdxExpressions: false };
        } catch (error) {
          fail(where, error.message);
        }
      },
    };
  };
}

const marker = Symbol.for("wpmoo.quiz");

/**
 * Add the quiz plugin to Astro's Markdown processor, replacing an earlier
 * copy when the config hook runs again.
 * @param {{ name?: string, options?: Record<string, unknown> } | undefined} processor
 * @param {{ lang?: string, base?: string }} [options]
 */
export function addQuiz(processor, options = {}) {
  const list = processor?.name === "satteri" ? processor.options?.mdastPlugins : undefined;
  if (!Array.isArray(list))
    throw new TypeError("moo.quiz needs the satteri Markdown processor");
  loadParser();
  for (let index = list.length - 1; index >= 0; index--)
    if (list[index]?.[marker]) list.splice(index, 1);
  const entry = satteriQuiz(options);
  entry[marker] = true;
  list.push(entry);
}
