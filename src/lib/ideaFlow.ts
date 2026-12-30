import { IDEA_DEEPER_QUESTIONS, IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { buildMockup, knownAnswers, type IdeaAnswers } from './ideas';

/** The step that asks "What else should it do?": the pieces. */
export const EXTRAS = 'extras';
/** Nothing is left to ask: the visitor looks at the mockup. */
export const DONE = 'done';

/**
 * What a visitor may answer after choosing to go a little deeper, in order. Every other step is one of
 * the four questions, named by its id.
 */
export const DEEPER_STEPS: string[] = [EXTRAS, ...IDEA_DEEPER_QUESTIONS.map(({ id }) => id)];

/** All four questions are answered, so the visitor can see the mockup or go deeper. */
export const isReady = (answers: IdeaAnswers): boolean => buildMockup(answers).finished;

/** The questions with no answer yet, looking from just after question number `from` and round to the start. */
const unanswered = (answers: IdeaAnswers, from = -1): string[] => {
    const given = knownAnswers(answers);
    const ids = IDEA_QUESTIONS.map(({ id }) => id);
    return [...ids.slice(from + 1), ...ids.slice(0, from + 1)].filter((id) => !given[id]);
};

/** Where a visitor starts: the first question without an answer, or the finished mockup. */
export const startStep = (answers: IdeaAnswers): string => unanswered(answers)[0] ?? DONE;

/**
 * What comes after a step. After a question: the next one without an answer, which may be an earlier
 * one, and then nothing. After a deeper step: the next deeper step, and then nothing.
 */
export const nextStep = (step: string, answers: IdeaAnswers): string => {
    const deeper = DEEPER_STEPS.indexOf(step);
    if (deeper >= 0) return DEEPER_STEPS[deeper + 1] ?? DONE;
    const question = IDEA_QUESTIONS.findIndex(({ id }) => id === step);
    return unanswered(answers, question).find((id) => id !== step) ?? DONE;
};
