import { describe, expect, it } from 'vitest';
import { IDEA_CHART, IDEA_EXTRA_WORDS, IDEA_EXTRAS, IDEA_HELPER_QUESTIONS } from '@/constants/ideaExtras';
import { IDEA_WORDS } from '@/constants/ideaWords';
import { accountLines, chartBars, helperAnswer, helperResult, receiptOf } from './ideaExtras';

const SUBJECTS = Object.entries(IDEA_WORDS);

describe('the words of the extras', () => {
    it.each(IDEA_EXTRAS)('$id is marked as made up', ({ id }) => {
        expect(IDEA_EXTRA_WORDS[id].title).not.toBe('');
        expect(IDEA_EXTRA_WORDS[id].sample).toMatch(/^Sample |^Scripted demo$/);
    });

    it('calls AI help a scripted demo, and says that nothing can be typed', () => {
        expect(IDEA_EXTRA_WORDS.helper.sample).toBe('Scripted demo');
        expect(IDEA_EXTRA_WORDS.helper.note).toMatch(/written ahead/i);
        expect(IDEA_EXTRA_WORDS.helper.note).toMatch(/nothing can be typed/i);
    });

    it('says that the receipt takes no card details, and the account no sign-in', () => {
        expect(IDEA_EXTRA_WORDS.receipt.note).toMatch(/no card details/i);
        expect(IDEA_EXTRA_WORDS.account.note).toMatch(/no sign-in/i);
    });
});

describe('AI help', () => {
    it('has three prepared questions', () => {
        expect(IDEA_HELPER_QUESTIONS).toHaveLength(3);
        expect(new Set(IDEA_HELPER_QUESTIONS).size).toBe(3);
    });

    it.each(SUBJECTS)('has a written answer to each question, in the words of %s', (_subject, words) => {
        const answers = IDEA_HELPER_QUESTIONS.map((_question, at) => helperAnswer(at, words));
        expect(new Set(answers).size).toBe(3);
        for (const answer of answers) expect(answer).toMatch(/^[A-Z].*\.$/);
        expect(answers[0]).toContain(words.things[0].name);
        // A price in an answer is a sample, and says so.
        expect(answers[1]).toContain(`$${words.things[0].price}`);
        expect(answers[1]).toMatch(/sample/i);
    });

    it('has no answer to a question that is not on the list', () => {
        expect(helperAnswer(3, IDEA_WORDS.food)).toBe('');
        expect(helperAnswer(-1, IDEA_WORDS.food)).toBe('');
    });

    it('says what to do until a question is picked, then the written answer', () => {
        expect(helperResult(undefined, IDEA_WORDS.food)).toBe(IDEA_EXTRA_WORDS.helper.idle);
        expect(helperResult(0, IDEA_WORDS.food)).toBe(`Written answer: ${helperAnswer(0, IDEA_WORDS.food)}`);
        expect(helperResult(9, IDEA_WORDS.food)).toBe(IDEA_EXTRA_WORDS.helper.idle);
    });
});

describe('the sample receipt', () => {
    it.each(SUBJECTS)('lists two things of %s and adds them up', (_subject, words) => {
        const { lines, total } = receiptOf(words);
        expect(lines).toEqual(words.things.slice(0, 2));
        expect(total).toBe(words.things[0].price + words.things[1].price);
    });
});

describe('the sample account', () => {
    it('names what was bought last and what is saved, from the subject', () => {
        expect(accountLines(IDEA_WORDS.food)).toEqual([
            [IDEA_EXTRA_WORDS.account.last, 'Sourdough loaf'],
            [IDEA_EXTRA_WORDS.account.saved, 'Coffee beans'],
        ]);
    });
});

describe('the sample chart', () => {
    it('has four weeks of made-up numbers', () => {
        expect(IDEA_CHART).toHaveLength(4);
        for (const [week, count] of IDEA_CHART) {
            expect(week).toMatch(/^Week \d$/);
            expect(count).toBeGreaterThan(0);
        }
    });

    it('draws each bar in proportion, the tallest at full height', () => {
        expect(chartBars([10, 20, 5], 16)).toEqual([8, 16, 4]);
        expect(Math.max(...chartBars(IDEA_CHART.map(([, count]) => count), 20))).toBe(20);
        expect(chartBars([], 16)).toEqual([]);
        expect(chartBars([0, 0], 16)).toEqual([0, 0]);
    });
});
