/** Nothing is left to ask. */
export const DONE = 'done';

interface Asked {
    id: string;
}
/** What is answered so far, by question id. An empty answer counts as none. */
type Given = Record<string, unknown>;

/** The questions with no answer yet, looking from just after question number `from` and round to the start. */
const open = (questions: Asked[], given: Given, from = -1): string[] => {
    const ids = questions.map(({ id }) => id);
    return [...ids.slice(from + 1), ...ids.slice(0, from + 1)].filter((id) => !given[id]);
};

/** Where to start, for any list of questions: the first one without an answer, or nothing left. */
export const firstOpen = (questions: Asked[], given: Given): string => open(questions, given)[0] ?? DONE;

/**
 * What comes after a step: the next question without an answer, which may be an earlier one that was
 * passed by, and then nothing. It never comes back to the step itself.
 */
export const nextOpen = (questions: Asked[], step: string, given: Given): string => {
    const at = questions.findIndex(({ id }) => id === step);
    return open(questions, given, at).find((id) => id !== step) ?? DONE;
};
