// Built-in EN/DE text of the Quiz block. A language without its own set
// falls back to its base language ("de-AT" uses "de"), then to English.

const LABELS = {
  en: {
    quiz: "Quiz",
    check: "Check answer",
    retry: "Try again",
    correct: "Correct",
    incorrect: "Not quite",
    correctAnswer: "Correct answer",
    wrongAnswer: "Wrong answer",
    selectAll: "Select all that apply.",
    missing: "Choose an answer first.",
    result: "{correct} of {total} correct",
  },
  de: {
    quiz: "Quiz",
    check: "Antwort prüfen",
    retry: "Noch einmal",
    correct: "Richtig",
    incorrect: "Nicht ganz",
    correctAnswer: "Richtige Antwort",
    wrongAnswer: "Falsche Antwort",
    selectAll: "Alle zutreffenden Antworten auswählen.",
    missing: "Bitte zuerst eine Antwort auswählen.",
    result: "{correct} von {total} richtig",
  },
};

/**
 * The label set for `lang`, with `overrides` on top.
 * @param {string | undefined} lang
 * @param {Partial<typeof LABELS.en>} [overrides]
 */
export function quizLabels(lang, overrides = {}) {
  const code = String(lang || "").toLowerCase();
  const base = LABELS[code] ?? LABELS[code.split("-")[0]] ?? LABELS.en;
  return { ...base, ...overrides };
}
