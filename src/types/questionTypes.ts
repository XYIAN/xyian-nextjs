/** One answer to pick. */
export interface QuestionChoice {
    id: string;
    label: string;
    /** What the answer means or leads to. */
    hint: string;
    /** PrimeIcons class. */
    icon: string;
}

/** Answered by picking one of a few answers. The answer is the choice's id. */
export interface ChoiceQuestion {
    id: string;
    prompt: string;
    kind?: 'choice';
    choices: QuestionChoice[];
}

/** Answered by typing. The answer is the text. */
export interface TextQuestion {
    id: string;
    prompt: string;
    kind: 'text';
    /** Said under the question: what a good answer holds. */
    hint?: string;
    /** The most characters an answer may have. */
    limit: number;
    /** Room for a few lines instead of one. */
    long?: boolean;
}

export type Question = ChoiceQuestion | TextQuestion;
