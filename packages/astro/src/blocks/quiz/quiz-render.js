// The one source of the Quiz block's markup. Both the Markdown `quiz` fence
// (src/markdown/quiz.js) and Quiz.astro render through `renderQuiz`, so the
// two never drift. It composes Core parts by their published classes:
// Card, Radio Group, Field fieldset, Checkbox, Badge, Alert and Button.
//
// The output is a single line of well-formed markup. The Markdown processor
// re-reads it, as an HTML block in `.md` and as JSX in `.mdx`, so author text
// is entity-encoded (`escapeText`) and void elements are self-closed; a
// line break would end the HTML block in `.md`.
//
// Correct answers are in the page (`data-quiz-correct`): the block is a
// self-check, not an exam. Check buttons and the score stay hidden until the
// runtime (quiz.js) starts, so without JavaScript the questions read as a
// list and reveal nothing.

const ENTITY = /[&<>"'{}*_`[\]~\\#!|()\n\r]/g;

/** Encode text so neither HTML, JSX nor Markdown reads anything into it. */
export function escapeText(value) {
  return String(value).replace(ENTITY, (char) =>
    char === "\n" || char === "\r" ? " " : `&#${char.charCodeAt(0)};`,
  );
}

/** Encode an attribute value. */
export function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[{}]/g, (char) => `&#${char.charCodeAt(0)};`)
    .replace(/[\n\r]/g, " ");
}

/** Rich text is `{ html }` from the Markdown parser, or a plain string. */
function rich(value) {
  if (value && typeof value === "object" && typeof value.html === "string")
    return value.html;
  return escapeText(value ?? "");
}

function hasContent(value) {
  if (value && typeof value === "object") return Boolean(value.html);
  return Boolean(String(value ?? "").trim());
}

const ID = /^[A-Za-z][\w-]*$/;
// Raw HTML has no asset pipeline: an image is a root path or a full URL.
const IMAGE_SRC = /^(?:https?:\/\/|\/(?!\/))/i;

/** Throws unless `image` is `{ src, alt? }` with a usable src. */
export function checkImage(image, place) {
  const src = String(image?.src ?? "").trim();
  if (!IMAGE_SRC.test(src))
    throw new TypeError(`${place} image "${src}" must be a site path (/images/…) or an http(s) URL`);
  return { src, alt: String(image.alt ?? "").trim() };
}

/** A site path under the host's `base` (Astro's BASE_URL); URLs stay as they are. */
export function withBase(src, base = "/") {
  let root = String(base || "/");
  let end = root.length;
  while (end > 0 && root[end - 1] === "/") end--;
  root = root.slice(0, end);
  return root && src.startsWith("/") ? `${root}${src}` : src;
}

/** An `<img>` element; `attributes` is trusted markup. */
export function renderImage(image, attributes = "") {
  return `<img src="${escapeAttribute(image.src)}" alt="${escapeAttribute(image.alt ?? "")}"${attributes} loading="lazy" decoding="async" />`;
}

/** A question photo: whole, inside a 16:9 frame, so tall photos stay short. */
export function renderQuestionImage(image) {
  return `<div class="ratio ratio-16x9 rounded overflow-hidden bg-body-tertiary">${renderImage(image, ' class="object-fit-contain"')}</div>`;
}

/**
 * @typedef {string | { html: string }} QuizText
 * @typedef {{ src: string, alt?: string }} QuizImage
 * @typedef {{ content: QuizText, correct: boolean, explanation?: QuizText, image?: QuizImage }} QuizChoice
 * @typedef {{ prompt: QuizText, body?: QuizText, image?: QuizImage, choices: QuizChoice[], explanation?: QuizText }} QuizQuestion
 * @typedef {{ title?: string, questions: QuizQuestion[] }} QuizData
 */

/** Throws when a quiz cannot be rendered; returns the questions' kinds. */
export function validateQuiz(quiz) {
  if (!quiz || !Array.isArray(quiz.questions) || !quiz.questions.length)
    throw new TypeError("Quiz needs at least one question");
  return quiz.questions.map((question, index) => {
    const place = `Quiz question ${index + 1}`;
    if (!hasContent(question?.prompt)) throw new TypeError(`${place} needs a prompt`);
    const choices = question.choices;
    if (!Array.isArray(choices) || choices.length < 2)
      throw new TypeError(`${place} needs at least two choices`);
    if (choices.some((choice) => !hasContent(choice?.content)))
      throw new TypeError(`${place} has an empty choice`);
    if (question.image) checkImage(question.image, place);
    choices.forEach((choice, at) => {
      if (choice.image) checkImage(choice.image, `${place}, choice ${at + 1}`);
    });
    const correct = choices.filter((choice) => choice.correct === true).length;
    if (!correct) throw new TypeError(`${place} needs a correct choice`);
    return correct > 1 ? "multiple" : "single";
  });
}

function alert(kind, heading, explanation) {
  const variant = kind === "correct" ? "alert-success" : "alert-danger";
  const body = !hasContent(explanation)
    ? ""
    : typeof explanation === "string"
      ? `<p class="mb-0">${escapeText(explanation)}</p>`
      : rich(explanation);
  return (
    `<div class="alert ${variant} mb-0" tabindex="-1" hidden="" data-quiz-alert="${kind}">` +
    `<div class="alert-body"><div class="alert-heading">${escapeText(heading)}</div>${body}</div>` +
    `</div>`
  );
}

function choice(qid, type, entry, index, labels) {
  const cid = `${qid}-c${index + 1}`;
  // Core Radio Group's choice card (`form-check-card`); its rules are not
  // tied to radios, so checkbox questions use the same card.
  // A photo sits in the card's square frame; with alt text it joins the
  // choice's accessible name, otherwise it is decorative.
  const image = entry.image ? checkImage(entry.image, cid) : null;
  const media = image
    ? `<span class="form-check-card-media"${image.alt ? "" : ' aria-hidden="true"'}>` +
      renderImage(image, image.alt ? ` id="${cid}-media"` : "") +
      `</span>`
    : "";
  const labelledby = image?.alt ? `${cid}-media ${cid}-label` : `${cid}-label`;
  const explanation = hasContent(entry.explanation)
    ? `<span class="form-text" id="${cid}-explanation" hidden="" data-quiz-choice-explanation="">${rich(entry.explanation)}</span>`
    : "";
  return (
    `<div class="form-check form-check-card">` +
    `<input class="form-check-input" type="${type}" name="${qid}" id="${cid}" value="${index + 1}" aria-labelledby="${labelledby}"` +
    `${entry.correct ? ' data-quiz-correct=""' : ""} />` +
    `<label class="form-check-label" for="${cid}">${media}<span class="form-check-card-content">` +
    `<span class="form-check-card-title" id="${cid}-label">${rich(entry.content)}` +
    `<span class="badge text-bg-success ms-2" hidden="" data-quiz-mark="correct">${escapeText(labels.correctAnswer)}</span>` +
    `<span class="badge text-bg-danger ms-2" hidden="" data-quiz-mark="wrong">${escapeText(labels.wrongAnswer)}</span>` +
    `</span>${explanation}</span></label></div>`
  );
}

function question(entry, index, kind, id, labels) {
  const qid = `${id}-q${index + 1}`;
  const multiple = kind === "multiple";
  const type = multiple ? "checkbox" : "radio";
  const prompt = `${index + 1}. ${rich(entry.prompt)}`;
  // Text and photos between the question and its choices.
  const image = entry.image ? checkImage(entry.image, qid) : null;
  const bodyHtml =
    (hasContent(entry.body) ? rich(entry.body) : "") +
    (image ? renderQuestionImage(image) : "");
  const body = bodyHtml ? `<div class="vstack gap-2 mb-3" id="${qid}-body">${bodyHtml}</div>` : "";
  const describedby = [bodyHtml ? `${qid}-body` : "", multiple ? `${qid}-hint` : ""].filter(Boolean).join(" ");
  const describe = describedby ? ` aria-describedby="${describedby}"` : "";
  const open = multiple
    ? `<fieldset class="field-fieldset" id="${qid}"${describe} data-quiz-question="multiple">` +
      `<legend class="field-legend">${prompt}</legend>${body}` +
      `<div class="form-text mt-0 mb-2" id="${qid}-hint">${escapeText(labels.selectAll)}</div>`
    : `<fieldset class="radio-group" id="${qid}"${describe} data-quiz-question="single">` +
      `<legend class="form-label">${prompt}</legend>${body}`;
  return (
    open +
    entry.choices.map((item, at) => choice(qid, type, item, at, labels)).join("") +
    `<div class="invalid-feedback" id="${qid}-missing" hidden="" data-quiz-missing="">${escapeText(labels.missing)}</div>` +
    `<div class="mt-3" hidden="" data-quiz-actions="">` +
    `<button type="button" class="btn btn-outline-secondary btn-sm" data-quiz-check="">${escapeText(labels.check)}</button>` +
    `</div>` +
    `<div class="mt-3" data-quiz-feedback="">` +
    alert("correct", labels.correct, entry.explanation) +
    alert("incorrect", labels.incorrect, entry.explanation) +
    `</div>` +
    `</fieldset>`
  );
}

/**
 * The Quiz markup as one line.
 * @param {QuizData} quiz
 * @param {{ id: string, labels: ReturnType<typeof import("./quiz-labels.js").quizLabels> }} options
 */
export function renderQuiz(quiz, { id, labels }) {
  if (!ID.test(String(id ?? ""))) throw new TypeError("Quiz id must be a valid HTML id");
  const kinds = validateQuiz(quiz);
  const title = String(quiz.title ?? "").trim();
  const name = title
    ? `aria-labelledby="${id}-title"`
    : `aria-label="${escapeAttribute(labels.quiz)}"`;
  const header = title
    ? `<div class="card-header"><div class="card-header__text"><h3 class="card-title" id="${id}-title">${escapeText(title)}</h3></div></div>`
    : "";
  return (
    `<form class="card" id="${id}" ${name} data-moo-quiz="">` +
    header +
    `<div class="card-body vstack gap-4">` +
    quiz.questions.map((entry, index) => question(entry, index, kinds[index], id, labels)).join("") +
    `<div class="d-flex flex-wrap align-items-center gap-3">` +
    `<p class="mb-0 fw-medium" role="status" data-quiz-score="" data-quiz-template="${escapeAttribute(labels.result)}"></p>` +
    `<button type="button" class="btn btn-outline-secondary btn-sm" hidden="" data-quiz-retry="">${escapeText(labels.retry)}</button>` +
    `</div>` +
    `</div></form>`
  );
}
