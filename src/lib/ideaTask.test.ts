import { describe, expect, it } from 'vitest';
import { IDEA_KINDS, IDEA_PARTS } from '@/constants/ideaParts';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { IDEA_TASKS, IDEA_TIMES } from '@/constants/ideaTasks';
import { IDEA_KIND_WORDS, IDEA_WORDS } from '@/constants/ideaWords';
import { ideaWords, pickOption, taskOptions, taskResult } from './ideaTask';

const subjects = IDEA_QUESTIONS.find(({ id }) => id === 'subject')!.choices.map(({ id }) => id);
const task = (part: string) => IDEA_TASKS.find((task) => task.part === part)!;
const HEALTH = ideaWords('health');

describe('the sample words', () => {
    it.each(subjects)('has a headline and three things with a price for "%s"', (subject) => {
        const { headline, line, things } = IDEA_WORDS[subject];
        expect(headline.length).toBeGreaterThan(5);
        expect(line.length).toBeGreaterThan(5);
        expect(things).toHaveLength(3);
        expect(new Set(things.map(({ name }) => name)).size).toBe(3);
        for (const { price } of things) expect(Number.isInteger(price) && price > 0).toBe(true);
    });

    it('differ from one subject to the next', () => {
        expect(new Set(subjects.map((subject) => IDEA_WORDS[subject].headline)).size).toBe(subjects.length);
        expect(new Set(subjects.flatMap((subject) => IDEA_WORDS[subject].things.map(({ name }) => name))).size).toBe(
            subjects.length * 3
        );
    });

    it('fall back to the words for "something else" until the subject is known', () => {
        expect(ideaWords(undefined)).toBe(IDEA_WORDS.other);
        expect(ideaWords('nope')).toBe(IDEA_WORDS.other);
        expect(ideaWords('food')).toBe(IDEA_WORDS.food);
    });

    it.each(IDEA_KINDS)('name what the first screen of $name leads to', ({ id }) => {
        expect(IDEA_KIND_WORDS[id].action.length).toBeGreaterThan(3);
    });
});

describe('the tasks', () => {
    it.each(IDEA_KINDS)('give $name one task, on its main part', ({ parts }) => {
        const mains = parts.filter((part) => IDEA_PARTS.find(({ id }) => id === part)!.slot === 'main');
        expect(mains.map((part) => task(part)?.label)).toEqual([expect.stringMatching(/^Try it: /)]);
    });

    it('are four, each with words of its own for before anything is picked', () => {
        expect(IDEA_TASKS).toHaveLength(IDEA_KINDS.length);
        expect(new Set(IDEA_TASKS.map(({ label }) => label)).size).toBe(4);
        expect(new Set(IDEA_TASKS.map(({ idle }) => idle)).size).toBe(4);
    });

    it('offer the times to a booking, and the subject\'s three things to the others', () => {
        expect(taskOptions(task('time-picker'), HEALTH)).toEqual(IDEA_TIMES);
        for (const part of ['enquiry', 'basket', 'work-queue']) {
            expect(taskOptions(task(part), HEALTH)).toEqual(HEALTH.things.map(({ name }) => name));
        }
    });
});

describe('pickOption', () => {
    it('picks one at a time where only one fits, and unpicks it when chosen again', () => {
        expect(pickOption([], 1, false)).toEqual([1]);
        expect(pickOption([1], 2, false)).toEqual([2]);
        expect(pickOption([2], 2, false)).toEqual([]);
    });

    it('picks several where several fit, in their own order, and unpicks one', () => {
        expect(pickOption([], 2, true)).toEqual([2]);
        expect(pickOption([2], 0, true)).toEqual([0, 2]);
        expect(pickOption([0, 2], 2, true)).toEqual([0]);
    });

    it('never changes the list it was given', () => {
        const picked = Object.freeze([1]);
        expect(() => pickOption(picked, 0, true)).not.toThrow();
        expect(picked).toEqual([1]);
    });
});

describe('taskResult', () => {
    it.each(IDEA_TASKS)('says what to do before anything is picked: $label', (task) => {
        expect(taskResult(task, HEALTH, [])).toBe(task.idle);
    });

    it('writes a sample message about the topic, and says that nothing is sent', () => {
        expect(taskResult(task('enquiry'), HEALTH, [1])).toBe(
            `Sample message: "Hello, I would like to ask about ${HEALTH.things[1].name}." Nothing is sent.`
        );
    });

    it('writes a sample ticket for the time', () => {
        expect(taskResult(task('time-picker'), HEALTH, [2])).toBe(`Sample ticket: ${IDEA_TIMES[2]}. Nothing is booked.`);
    });

    it('counts the basket and adds up a sample total', () => {
        const [first, , third] = HEALTH.things;
        expect(taskResult(task('basket'), HEALTH, [0])).toBe(`1 item in the basket. Sample total: $${first.price}.`);
        expect(taskResult(task('basket'), HEALTH, [0, 2])).toBe(
            `2 items in the basket. Sample total: $${first.price + third.price}.`
        );
    });

    it('counts the work that is done', () => {
        expect(taskResult(task('work-queue'), HEALTH, [1])).toBe('1 of 3 done.');
        expect(taskResult(task('work-queue'), HEALTH, [0, 1, 2])).toBe('3 of 3 done.');
    });

    it('goes back to where it started when the pick is undone', () => {
        for (const task of IDEA_TASKS) {
            const picked = pickOption([], 1, task.many);
            expect(taskResult(task, HEALTH, picked)).not.toBe(task.idle);
            expect(taskResult(task, HEALTH, pickOption(picked, 1, task.many))).toBe(task.idle);
        }
    });

    it('marks every made-up price, ticket and message as a sample', () => {
        for (const part of ['enquiry', 'time-picker', 'basket']) {
            expect(taskResult(task(part), HEALTH, [0])).toContain('Sample');
        }
    });
});
