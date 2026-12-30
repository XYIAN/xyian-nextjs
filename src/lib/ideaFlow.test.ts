import { describe, expect, it } from 'vitest';
import { IDEA_DEEPER_QUESTIONS, IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { DEEPER_STEPS, DONE, EXTRAS, isReady, nextStep, startStep } from './ideaFlow';
import type { IdeaAnswers } from './ideas';

const FOUR: IdeaAnswers = { kind: 'booking', subject: 'health', ask: 'cost', mood: 'calm' };

describe('the flow', () => {
    it('starts at the first question that has no answer', () => {
        expect(startStep({})).toBe('kind');
        expect(startStep({ kind: 'shop' })).toBe('subject');
        expect(startStep({ mood: 'calm' })).toBe('kind');
        expect(startStep({ kind: 'nope' })).toBe('kind');
    });

    it('opens a finished idea finished', () => {
        expect(startStep(FOUR)).toBe(DONE);
        expect(startStep({ ...FOUR, pages: 'few' })).toBe(DONE);
    });

    it('goes on to the next question without an answer, and round to an earlier one', () => {
        expect(nextStep('kind', { kind: 'shop' })).toBe('subject');
        expect(nextStep('subject', { kind: 'shop', subject: 'food', mood: 'calm' })).toBe('ask');
        expect(nextStep('mood', { kind: 'shop', mood: 'calm' })).toBe('subject');
        expect(nextStep('ask', { ...FOUR, kind: '' })).toBe('kind');
    });

    it('knows when the four questions are answered', () => {
        expect(isReady({})).toBe(false);
        expect(isReady({ ...FOUR, mood: 'loud' })).toBe(false);
        expect(isReady(FOUR)).toBe(true);
        // "See it now": nothing is left to ask.
        for (const { id } of IDEA_QUESTIONS) expect(nextStep(id, FOUR)).toBe(DONE);
    });

    it('goes at most two questions deeper, then it is done', () => {
        expect(DEEPER_STEPS).toEqual([EXTRAS, ...IDEA_DEEPER_QUESTIONS.map(({ id }) => id)]);
        expect(DEEPER_STEPS.length).toBeLessThanOrEqual(2);
        expect(nextStep(EXTRAS, FOUR)).toBe('pages');
        expect(nextStep('pages', FOUR)).toBe(DONE);
        expect(nextStep(DONE, FOUR)).toBe(DONE);
    });
});
