/** Inputs of one question, as the runtime reads them. */
export interface QuizInput {
  readonly checked: boolean;
  hasAttribute(name: string): boolean;
}

/** Whether the chosen set equals the correct set. */
export function isCorrect(inputs: readonly QuizInput[]): boolean;

/** The score text from a "{correct} of {total}" template. */
export function scoreText(template: string, correct: number, total: number): string;

/** Binds every quiz under `root`; returns a function that unbinds them. */
export function initQuizzes(root?: ParentNode): () => void;

/** Binds quizzes now and after each Astro page swap; safe to call twice. */
export function startQuizzes(): void;
