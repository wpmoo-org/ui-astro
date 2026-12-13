// Runtime of the Quiz block (markup from quiz-render.js). It shows the Check
// buttons, checks one question at a time and keeps the score.
//
// Checking marks each choice with Bootstrap's `.is-valid` / `.is-invalid`
// and a text Badge, so colour never carries the meaning alone; shows the
// question's correct or incorrect Alert, moves focus to it and keeps the
// question's answer from changing. Once every question is checked the score appears in a
// status region with a Try again button, which resets the quiz and returns
// focus to its first choice. Nothing is stored.
const bound = new WeakMap();

function show(element, visible) {
  if (!element) return;
  element.hidden = !visible;
  // Bootstrap hides .invalid-feedback unless a sibling is invalid.
  if (element.classList.contains("invalid-feedback"))
    element.classList.toggle("d-block", visible);
}

/** Whether the chosen set equals the correct set. */
export function isCorrect(inputs) {
  return inputs.every((input) => input.checked === input.hasAttribute("data-quiz-correct"));
}

/** The score text from a "{correct} of {total}" template. */
export function scoreText(template, correct, total) {
  return String(template)
    .replace("{correct}", String(correct))
    .replace("{total}", String(total));
}

function questionParts(question) {
  return {
    inputs: [...question.querySelectorAll("input.form-check-input")],
    missing: question.querySelector("[data-quiz-missing]"),
    actions: question.querySelector("[data-quiz-actions]"),
    alerts: {
      correct: question.querySelector('[data-quiz-alert="correct"]'),
      incorrect: question.querySelector('[data-quiz-alert="incorrect"]'),
    },
  };
}

function describe(input, ids) {
  if (ids.length) input.setAttribute("aria-describedby", ids.join(" "));
  else input.removeAttribute("aria-describedby");
}

function check(quiz, question) {
  const parts = questionParts(question);
  if (!parts.inputs.some((input) => input.checked)) {
    show(parts.missing, true);
    for (const input of parts.inputs) describe(input, [parts.missing.id]);
    parts.inputs[0]?.focus();
    return;
  }
  show(parts.missing, false);
  const correct = isCorrect(parts.inputs);
  for (const input of parts.inputs) {
    const right = input.hasAttribute("data-quiz-correct");
    const wrong = input.checked && !right;
    input.classList.toggle("is-valid", right);
    input.classList.toggle("is-invalid", wrong);
    const item = input.closest(".form-check");
    show(item?.querySelector('[data-quiz-mark="correct"]'), right);
    show(item?.querySelector('[data-quiz-mark="wrong"]'), wrong);
    const explanation = item?.querySelector("[data-quiz-choice-explanation]");
    show(explanation, true);
    describe(input, explanation ? [explanation.id] : []);
  }
  question.dataset.quizState = correct ? "correct" : "incorrect";
  show(parts.actions, false);
  const alert = parts.alerts[correct ? "correct" : "incorrect"];
  show(alert, true);
  alert?.focus();
  score(quiz);
}

function score(quiz) {
  const questions = [...quiz.querySelectorAll("[data-quiz-question]")];
  const done = questions.filter((question) => question.dataset.quizState);
  const status = quiz.querySelector("[data-quiz-score]");
  const retry = quiz.querySelector("[data-quiz-retry]");
  if (done.length < questions.length) return;
  const correct = done.filter((question) => question.dataset.quizState === "correct").length;
  if (status) status.textContent = scoreText(status.dataset.quizTemplate, correct, questions.length);
  show(retry, true);
}

function reset(quiz) {
  for (const question of quiz.querySelectorAll("[data-quiz-question]")) {
    const parts = questionParts(question);
    delete question.dataset.quizState;
    for (const input of parts.inputs) {
      input.checked = false;
      input.classList.remove("is-valid", "is-invalid");
      describe(input, []);
    }
    for (const element of question.querySelectorAll(
      "[data-quiz-mark], [data-quiz-choice-explanation], [data-quiz-alert], [data-quiz-missing]",
    ))
      show(element, false);
    show(parts.actions, true);
  }
  const status = quiz.querySelector("[data-quiz-score]");
  if (status) status.textContent = "";
  show(quiz.querySelector("[data-quiz-retry]"), false);
  quiz.querySelector("input.form-check-input")?.focus();
}

function bind(quiz) {
  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    // A checked question keeps its answer: its inputs stay enabled, so their
    // text keeps full contrast, but a click (or an arrow key, which clicks a
    // radio) no longer changes them.
    if (target?.matches("input.form-check-input") && target.closest("[data-quiz-state]")) {
      event.preventDefault();
      return;
    }
    const checkButton = target?.closest("[data-quiz-check]");
    if (checkButton) {
      const question = checkButton.closest("[data-quiz-question]");
      if (question) check(quiz, question);
      return;
    }
    if (target?.closest("[data-quiz-retry]")) reset(quiz);
  };
  const onChange = (event) => {
    const question = event.target instanceof Element ? event.target.closest("[data-quiz-question]") : null;
    const missing = question?.querySelector("[data-quiz-missing]");
    if (missing && !missing.hidden) {
      show(missing, false);
      for (const input of questionParts(question).inputs) describe(input, []);
    }
  };
  const onSubmit = (event) => event.preventDefault();
  quiz.addEventListener("click", onClick);
  quiz.addEventListener("change", onChange);
  quiz.addEventListener("submit", onSubmit);
  for (const actions of quiz.querySelectorAll("[data-quiz-actions]")) show(actions, true);
  return () => {
    quiz.removeEventListener("click", onClick);
    quiz.removeEventListener("change", onChange);
    quiz.removeEventListener("submit", onSubmit);
  };
}

/**
 * Binds every unbound quiz under `root`; returns a function that unbinds the
 * quizzes this call bound.
 */
export function initQuizzes(root = document) {
  const released = [];
  for (const quiz of root.querySelectorAll("[data-moo-quiz]")) {
    if (bound.has(quiz)) continue;
    const release = bind(quiz);
    bound.set(quiz, release);
    released.push(() => {
      release();
      bound.delete(quiz);
    });
  }
  return () => {
    for (const release of released) release();
  };
}

let releasePage = null;
let listening = false;

/**
 * Binds the page's quizzes now and after each Astro view transition, and
 * releases them before the page is swapped out. Safe to call repeatedly.
 */
export function startQuizzes() {
  const start = () => {
    const release = initQuizzes();
    const previous = releasePage;
    releasePage = () => {
      previous?.();
      release();
    };
  };
  start();
  if (listening) return;
  listening = true;
  document.addEventListener("astro:page-load", start);
  document.addEventListener("astro:before-swap", () => {
    releasePage?.();
    releasePage = null;
  });
}
