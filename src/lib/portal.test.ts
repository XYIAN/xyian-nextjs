import { describe, expect, it } from 'vitest';
import { PORTAL_INTAKE } from '@/constants/portalIntake';
import { TEST_INTAKE } from '@/test/portalStore.contract';
import {
    answerProblem,
    answerWords,
    answeredCount,
    cleanAnswer,
    intakeExport,
    intakeJson,
    intakeMarkdown,
    portalMetadata,
    type PortalRecord,
} from './portal';

const [NAME, COLOUR, STORY] = TEST_INTAKE.questions;
const AT = '2026-01-01T09:00:00.000Z';
const NOW = new Date('2026-01-02T10:00:00.000Z');

/** A made-up client's answers: two given, one not. */
const RECORD: PortalRecord = {
    intake: 'test',
    answers: {
        name: { value: 'Example Bakery', changed: AT },
        colour: { value: 'blue', changed: AT },
    },
};

describe('the intake questions', () => {
    const { questions } = PORTAL_INTAKE;

    it('have ids that differ', () => {
        expect(new Set(questions.map(({ id }) => id)).size).toBe(questions.length);
    });

    it('ask in both ways: a choice and a typed answer', () => {
        expect(questions.some((question) => question.kind === 'text')).toBe(true);
        expect(questions.some((question) => question.kind !== 'text')).toBe(true);
    });

    it('give every typed answer a limit and every choice at least two answers that differ', () => {
        for (const question of questions) {
            if (question.kind === 'text') {
                expect(question.limit).toBeGreaterThan(0);
            } else {
                expect(question.choices.length).toBeGreaterThanOrEqual(2);
                expect(new Set(question.choices.map(({ id }) => id)).size).toBe(question.choices.length);
            }
        }
    });
});

describe('cleanAnswer', () => {
    it('takes the space off both ends', () => {
        expect(cleanAnswer(NAME, '  Example Bakery \n')).toBe('Example Bakery');
        expect(cleanAnswer(COLOUR, ' blue ')).toBe('blue');
    });

    it('puts a one-line answer on one line', () => {
        expect(cleanAnswer(NAME, 'Example\r\nBakery')).toBe('Example Bakery');
    });

    it('keeps the lines of a longer answer, with one kind of line break', () => {
        expect(cleanAnswer(STORY, 'First line.\r\nSecond line.\n')).toBe('First line.\nSecond line.');
    });
});

describe('answerProblem', () => {
    it('finds nothing wrong with an answer that fits', () => {
        expect(answerProblem(NAME, 'Example Bakery')).toBeUndefined();
        expect(answerProblem(COLOUR, 'red')).toBeUndefined();
    });

    it('finds nothing wrong with no answer', () => {
        expect(answerProblem(NAME, '')).toBeUndefined();
        expect(answerProblem(COLOUR, '')).toBeUndefined();
    });

    it('says when a typed answer is too long', () => {
        expect(answerProblem(NAME, 'x'.repeat(21))).toBe('That is longer than 20 characters.');
        expect(answerProblem(NAME, 'x'.repeat(20))).toBeUndefined();
    });

    it('says when a choice is not one of the answers', () => {
        expect(answerProblem(COLOUR, 'green')).toBe('That is not one of the answers.');
    });
});

describe('answerWords', () => {
    it('gives a choice by its label and a typed answer as typed', () => {
        expect(answerWords(COLOUR, 'blue')).toBe('Blue');
        expect(answerWords(NAME, 'Example Bakery')).toBe('Example Bakery');
    });

    it('gives nothing for no answer or a choice it does not know', () => {
        expect(answerWords(NAME, undefined)).toBeUndefined();
        expect(answerWords(COLOUR, 'green')).toBeUndefined();
    });
});

describe('answeredCount', () => {
    it('counts the questions that have an answer', () => {
        expect(answeredCount(TEST_INTAKE, RECORD)).toBe(2);
        expect(answeredCount(TEST_INTAKE, { intake: 'test', answers: {} })).toBe(0);
    });

    it('does not count an answer to a question that is not asked', () => {
        const answers = { ...RECORD.answers, budget: { value: 'a lot', changed: AT } };
        expect(answeredCount(TEST_INTAKE, { intake: 'test', answers })).toBe(2);
    });
});

describe('intakeExport', () => {
    const exported = intakeExport(TEST_INTAKE, RECORD, NOW);

    it('names its format, its version, the questions and when it was made', () => {
        expect(exported).toMatchObject({
            format: 'xyian-intake',
            version: 1,
            intake: { id: 'test', title: 'Test intake' },
            exported: '2026-01-02T10:00:00.000Z',
        });
    });

    it('lists every question in order, answered or not', () => {
        expect(exported.answers).toEqual([
            { id: 'name', question: 'What is it called?', kind: 'text', answer: 'Example Bakery', changed: AT },
            { id: 'colour', question: 'Which colour?', kind: 'choice', answer: 'Blue', choice: 'blue', changed: AT },
            { id: 'story', question: 'Tell us more', kind: 'text', answer: null, changed: null },
        ]);
    });

    it('names no client', () => {
        expect(Object.keys(exported).sort()).toEqual(['answers', 'exported', 'format', 'intake', 'version']);
    });
});

describe('intakeJson', () => {
    it('reads back as what was exported', () => {
        const exported = intakeExport(TEST_INTAKE, RECORD, NOW);
        expect(JSON.parse(intakeJson(exported))).toEqual(exported);
    });
});

describe('intakeMarkdown', () => {
    const markdown = intakeMarkdown(intakeExport(TEST_INTAKE, RECORD, NOW), 'UTC');

    it('has a title, the day it was made and how much is answered', () => {
        expect(markdown).toMatch(/^# Test intake\n/);
        expect(markdown).toContain('Exported 2026-01-02. 2 of 3 answered.');
    });

    // Found in a downloaded file: on the evening of the 30th it said the 31st, the day it was in UTC.
    it('names the day where the client is, not the day in UTC', () => {
        const late = intakeExport(TEST_INTAKE, RECORD, new Date('2026-12-31T04:30:00.000Z'));
        expect(intakeMarkdown(late, 'America/Chicago')).toContain('Exported 2026-12-30. ');
        expect(intakeMarkdown(late, 'UTC')).toContain('Exported 2026-12-31. ');
        const early = intakeExport(TEST_INTAKE, RECORD, new Date('2026-12-30T16:00:00.000Z'));
        expect(intakeMarkdown(early, 'Asia/Tokyo')).toContain('Exported 2026-12-31. ');
    });

    it('still says when it was made if the time cannot be read', () => {
        const odd = { ...intakeExport(TEST_INTAKE, RECORD, NOW), exported: 'not a time' };
        expect(intakeMarkdown(odd, 'UTC')).toContain('Exported not a time. ');
    });

    it('keeps the exact time, in UTC, in the JSON file', () => {
        const late = intakeExport(TEST_INTAKE, RECORD, new Date('2026-12-31T04:30:00.000Z'));
        expect(late.exported).toBe('2026-12-31T04:30:00.000Z');
    });

    it('has a heading for each question, in order, with the answer under it', () => {
        expect(markdown.match(/^## .*$/gm)).toEqual(['## What is it called?', '## Which colour?', '## Tell us more']);
        expect(markdown).toContain('## What is it called?\n\n> Example Bakery\n');
        expect(markdown).toContain('## Which colour?\n\nBlue\n');
        expect(markdown).toContain('## Tell us more\n\n_No answer yet._\n');
    });

    it('holds the same answers as the JSON file', () => {
        const exported = intakeExport(TEST_INTAKE, RECORD, NOW);
        for (const { answer } of exported.answers) {
            if (answer) expect(markdown).toContain(answer);
        }
    });

    it('quotes every line a client typed, so none can pass for a heading', () => {
        const answers = { story: { value: '# Not a heading\n\n## Nor this', changed: AT } };
        const typed = intakeMarkdown(intakeExport(TEST_INTAKE, { intake: 'test', answers }, NOW));
        expect(typed).toContain('> # Not a heading\n>\n> ## Nor this\n');
        expect(typed.match(/^#+ .*$/gm)).toHaveLength(4);
    });
});

describe('portalMetadata', () => {
    const metadata = portalMetadata({ title: 'Your decisions', path: '/portal/decisions' });

    it('keeps a portal page out of search results', () => {
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('names the page', () => {
        expect(metadata.title).toBe('Your decisions');
        expect(metadata.alternates).toEqual({ canonical: '/portal/decisions' });
    });
});
