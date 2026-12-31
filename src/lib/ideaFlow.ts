import { IDEA_DEEPER_QUESTIONS, IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { buildMockup, knownAnswers, type IdeaAnswers } from './ideas';
import { DONE, firstOpen, nextOpen } from './questionFlow';

/** The step that asks "What else should it do?": the pieces. */
export const EXTRAS = 'extras';
/** Nothing is left to ask: the visitor looks at the mockup. */
export { DONE };

/**
 * What a visitor may answer after choosing to go a little deeper, in order. Every other step is one of
 * the four questions, named by its id.
 */
export const DEEPER_STEPS: string[] = [EXTRAS, ...IDEA_DEEPER_QUESTIONS.map(({ id }) => id)];

/** All four questions are answered, so the visitor can see the mockup or go deeper. */
export const isReady = (answers: IdeaAnswers): boolean => buildMockup(answers).finished;

/** Where a visitor starts: the first question without an answer, or the finished mockup. */
export const startStep = (answers: IdeaAnswers): string => firstOpen(IDEA_QUESTIONS, knownAnswers(answers));

/**
 * What comes after a step. After a question: the next one without an answer, which may be an earlier
 * one, and then nothing. After a deeper step: the next deeper step, and then nothing. The order of the
 * four questions is decided in `questionFlow`, which the client portal uses for its own questions.
 */
export const nextStep = (step: string, answers: IdeaAnswers): string => {
    const deeper = DEEPER_STEPS.indexOf(step);
    if (deeper >= 0) return DEEPER_STEPS[deeper + 1] ?? DONE;
    return nextOpen(IDEA_QUESTIONS, step, knownAnswers(answers));
};
