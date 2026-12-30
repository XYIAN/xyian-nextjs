import { describe, expect, it } from 'vitest';
import { DONE, firstOpen, nextOpen } from './questionFlow';

// A made-up list: the flow knows the questions' ids and nothing of what they ask.
const QUESTIONS = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('firstOpen', () => {
    it('starts at the first question when nothing is answered', () => {
        expect(firstOpen(QUESTIONS, {})).toBe('a');
    });

    it('starts at the first question without an answer', () => {
        expect(firstOpen(QUESTIONS, { a: 'x' })).toBe('b');
        expect(firstOpen(QUESTIONS, { a: 'x', c: 'z' })).toBe('b');
        expect(firstOpen(QUESTIONS, { b: 'y' })).toBe('a');
    });

    it('takes an empty answer for none', () => {
        expect(firstOpen(QUESTIONS, { a: '' })).toBe('a');
    });

    it('has nothing to ask once every question is answered', () => {
        expect(firstOpen(QUESTIONS, { a: 'x', b: 'y', c: 'z' })).toBe(DONE);
        expect(firstOpen([], {})).toBe(DONE);
    });
});

describe('nextOpen', () => {
    it('goes to the next question without an answer', () => {
        expect(nextOpen(QUESTIONS, 'a', { a: 'x' })).toBe('b');
        expect(nextOpen(QUESTIONS, 'a', { a: 'x', b: 'y' })).toBe('c');
    });

    it('goes round to an earlier question that was passed by', () => {
        expect(nextOpen(QUESTIONS, 'c', { b: 'y', c: 'z' })).toBe('a');
        expect(nextOpen(QUESTIONS, 'b', { b: 'y', c: 'z' })).toBe('a');
    });

    it('never comes back to the question it was asked about', () => {
        expect(nextOpen(QUESTIONS, 'b', { a: 'x', c: 'z' })).toBe(DONE);
    });

    it('has nothing to ask once every question is answered', () => {
        expect(nextOpen(QUESTIONS, 'c', { a: 'x', b: 'y', c: 'z' })).toBe(DONE);
    });

    it('starts from the top after a step that is not a question', () => {
        expect(nextOpen(QUESTIONS, 'elsewhere', { a: 'x' })).toBe('b');
    });
});
