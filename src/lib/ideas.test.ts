import { describe, expect, it } from 'vitest';
import { IDEA_KINDS, IDEA_PARTS, IDEA_SLOTS, IDEA_STAGES, IDEA_TABS } from '@/constants/ideaParts';
import { IDEA_EXTRAS_PROMPT, IDEA_PIECES } from '@/constants/ideaPieces';
import { IDEA_DEEPER_QUESTIONS, IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { PROJECT_LIST } from '@/constants/projectList';
import { IDEA_NAME_LIMIT } from '@/constants/ideaTune';
import {
    answersFromParams,
    buildMockup,
    ideaEmail,
    ideaHref,
    ideaName,
    ideaSummary,
    matchProjects,
    mockupStatus,
    pickAnswers,
    pickPieces,
    piecesFromParams,
    stageFromParams,
    stageMockup,
    type IdeaAnswers,
} from './ideas';

const pieces = (...ids: string[]) => IDEA_PIECES.filter(({ id }) => ids.includes(id));
const titles = (...ids: string[]) =>
    matchProjects(PROJECT_LIST, pieces(...ids)).map(({ project }) => project.title);

describe('IDEA_PIECES', () => {
    it.each(IDEA_PIECES)('$label names only features that a project has', ({ features }) => {
        const known = PROJECT_LIST.flatMap((project) => project.features);
        expect(features.filter((feature) => !known.includes(feature))).toEqual([]);
    });

    it('has unique ids', () => {
        expect(new Set(IDEA_PIECES.map(({ id }) => id)).size).toBe(IDEA_PIECES.length);
    });
});

const ASKED = [...IDEA_QUESTIONS, ...IDEA_DEEPER_QUESTIONS];
const label = (question: string, choice: string) =>
    ASKED.find(({ id }) => id === question)!.choices.find(({ id }) => id === choice)!.label;
const mainPart = (kind: string) =>
    IDEA_PARTS.find(({ inkedBy }) => inkedBy.question === 'kind' && inkedBy.choice === kind)!;

const partIds = ({ parts }: { parts: { id: string }[] }) => parts.map(({ id }) => id);

/** One answer to each of the four questions. */
const FOUR: IdeaAnswers = { kind: 'booking', subject: 'health', ask: 'cost', mood: 'calm' };

const orders = <T,>(items: T[]): T[][] =>
    items.length < 2
        ? [items]
        : items.flatMap((item, at) => orders(items.filter((_, i) => i !== at)).map((rest) => [item, ...rest]));

/** Every way to answer the four questions, with each one answered or left open. */
const everyIdea = (): IdeaAnswers[] =>
    IDEA_QUESTIONS.reduce<IdeaAnswers[]>(
        (ideas, { id, choices }) =>
            ideas.flatMap((idea) => [idea, ...choices.map((choice) => ({ ...idea, [id]: choice.id }))]),
        [{}]
    );

describe('the questions', () => {
    it('are the four of the plan, in its order', () => {
        expect(IDEA_QUESTIONS.map(({ id }) => id)).toEqual(['kind', 'subject', 'ask', 'mood']);
    });

    it('has one answer for each kind of project in the first one', () => {
        expect(IDEA_QUESTIONS[0].choices.map(({ id }) => id)).toEqual(IDEA_KINDS.map(({ id }) => id));
    });

    it('go at most two deeper: what else it should do, and one more', () => {
        expect(IDEA_DEEPER_QUESTIONS.length).toBeLessThanOrEqual(1);
        expect(IDEA_EXTRAS_PROMPT).toMatch(/\?$/);
    });

    it('have names of their own in the address', () => {
        const ids = ASKED.map(({ id }) => id);
        expect(new Set([...ids, 'with']).size).toBe(ids.length + 1);
    });

    it.each(ASKED)('"$prompt" has two to five different answers', ({ choices }) => {
        expect(choices.length).toBeGreaterThanOrEqual(2);
        expect(choices.length).toBeLessThanOrEqual(5);
        expect(new Set(choices.map(({ id }) => id)).size).toBe(choices.length);
        expect(new Set(choices.map(({ label }) => label)).size).toBe(choices.length);
    });
});

describe('the parts', () => {
    it.each(IDEA_PARTS)('$name is inked by an answer that exists', ({ inkedBy, slot }) => {
        const question = IDEA_QUESTIONS.find(({ id }) => id === inkedBy.question);
        expect(question).toBeDefined();
        if (inkedBy.choice) expect(question!.choices.map(({ id }) => id)).toContain(inkedBy.choice);
        expect(IDEA_SLOTS).toContain(slot);
    });

    it('give every kind a main part of its own', () => {
        const mains = IDEA_KINDS.map(({ id }) => mainPart(id));
        expect(mains.every((part) => part?.slot === 'main')).toBe(true);
        expect(new Set(mains).size).toBe(IDEA_KINDS.length);
    });

    it('give no two kinds the same list of parts', () => {
        const lists = IDEA_KINDS.map(({ id }) => partIds(buildMockup({ ...FOUR, kind: id })).join(' '));
        expect(new Set(lists).size).toBe(IDEA_KINDS.length);
        // Before the other questions are answered too: the kind alone sets the layout.
        const layouts = IDEA_KINDS.map(({ parts }) => parts.join(' '));
        expect(new Set(layouts).size).toBe(IDEA_KINDS.length);
    });

    it.each(IDEA_KINDS)('know every part that $name names, with its main part among them', ({ id, parts }) => {
        const known = parts.map((part) => IDEA_PARTS.find((known) => known.id === part));
        expect(known).not.toContain(undefined);
        expect(known.filter((part) => part!.slot === 'main')).toEqual([mainPart(id)]);
        // From the top of the frame down, one part to a place. The last place waits for question 3.
        const slots = known.map((part) => IDEA_SLOTS.indexOf(part!.slot));
        expect(slots).toEqual([...new Set(slots)].sort());
        expect(known.map((part) => part!.slot)).not.toContain('detail');
    });

    it('are ten with the frame, as the plan lists them', () => {
        expect(IDEA_PARTS.map(({ id }) => id)).toEqual([
            'first-screen',
            'cards',
            'enquiry',
            'time-picker',
            'basket',
            'work-queue',
            'prices',
            'timeline',
            'map',
            'examples',
        ]);
    });

    it('give every answer to "what do customers ask" one more part', () => {
        const ask = IDEA_QUESTIONS.find(({ id }) => id === 'ask')!;
        const details = ask.choices.map(({ id }) => buildMockup({ ask: id }).parts);
        expect(details.every((parts) => parts.length === 1 && parts[0].slot === 'detail')).toBe(true);
        expect(new Set(details.map(([part]) => part.id)).size).toBe(ask.choices.length);
    });

    it('know how many tabs each number of pages draws', () => {
        const [pages] = IDEA_DEEPER_QUESTIONS;
        expect(pages.id).toBe('pages');
        expect(pages.choices.map(({ id }) => IDEA_TABS[id] > 0)).not.toContain(false);
    });
});

describe('buildMockup', () => {
    it('is a bare blueprint before any answer', () => {
        const mockup = buildMockup({});
        expect(mockup).toMatchObject({ parts: [], tabs: 0, finished: false });
        // Three places wait: the first screen every kind has, then two that the answers decide.
        expect(mockup.places.map(({ slot, part, inked }) => [slot, part?.id, inked])).toEqual([
            ['first', 'first-screen', false],
            ['main', undefined, false],
            ['detail', undefined, false],
        ]);
    });

    it.each(IDEA_KINDS)('lays out the frame of $name as soon as the kind is known', (kind) => {
        const { places } = buildMockup({ kind: kind.id });
        expect(places.map(({ part }) => part?.id)).toEqual([...kind.parts, undefined]);
        // Only the main part is inked: the others wait for their own answers.
        expect(places.filter(({ inked }) => inked).map(({ part }) => part)).toEqual([mainPart(kind.id)]);
    });

    it('inks the parts whose answers are in, and names the same parts as inked', () => {
        for (const idea of everyIdea()) {
            const { places, parts } = buildMockup(idea);
            expect(places.filter(({ inked }) => inked).map(({ part }) => part)).toEqual(parts);
            expect(places.every(({ part, inked }) => part || !inked)).toBe(true);
        }
    });

    it.each(IDEA_KINDS)('inks the main part of $name', (kind) => {
        const mockup = buildMockup({ kind: kind.id });
        expect(mockup.kind).toBe(kind);
        expect(mockup.parts).toEqual([mainPart(kind.id)]);
    });

    it('ignores an answer it does not know', () => {
        expect(buildMockup({ kind: 'nope', mood: 'loud', name: 'Acme Ltd' })).toEqual(buildMockup({}));
    });

    it('builds the same mockup from the same answers, whatever order they were given in', () => {
        const built = orders(Object.entries(FOUR)).map((order) =>
            buildMockup(order.reduce((answers, [question, choice]) => ({ ...answers, [question]: choice }), {}))
        );
        expect(built).toHaveLength(24);
        // As text, so the order of the parts counts too.
        expect(new Set(built.map((mockup) => JSON.stringify(mockup))).size).toBe(1);
        expect(partIds(built[0])).toEqual(['first-screen', 'cards', 'time-picker', 'prices']);
        expect(built[0]).toMatchObject({ subject: 'health', mood: 'calm' });
    });

    it('is finished when all four questions are answered, and not before', () => {
        const ideas = everyIdea();
        expect(ideas).toHaveLength(5 * 6 * 5 * 5);
        for (const idea of ideas) {
            expect(buildMockup(idea).finished).toBe(Object.keys(idea).length === IDEA_QUESTIONS.length);
        }
        // The deeper questions are optional.
        expect(buildMockup({ ...FOUR, pages: 'few' }).finished).toBe(true);
        expect(buildMockup({ pages: 'few' }).finished).toBe(false);
    });

    it('puts at most one part in each place of the frame, in the frame\'s order', () => {
        for (const idea of everyIdea()) {
            const slots = buildMockup(idea).parts.map(({ slot }) => IDEA_SLOTS.indexOf(slot));
            expect(slots).toEqual([...new Set(slots)].sort());
        }
    });

    it('draws tabs once the visitor says how many pages', () => {
        expect(buildMockup(FOUR).tabs).toBe(0);
        expect(buildMockup({ ...FOUR, pages: 'few' }).tabs).toBe(IDEA_TABS.few);
        expect(buildMockup({ ...FOUR, pages: 'nope' }).tabs).toBe(0);
    });
});

describe('stageMockup', () => {
    const half = buildMockup({ kind: 'booking' });
    const whole = buildMockup(FOUR);

    it('leaves the mockup as the answers built it when no stage is asked for', () => {
        expect(stageMockup(half, 'answered')).toEqual(half);
        expect(stageMockup(whole)).toEqual(whole);
    });

    it('shows every part as a blueprint', () => {
        for (const mockup of [half, whole]) {
            const staged = stageMockup(mockup, 'blueprint');
            expect(staged.parts).toEqual([]);
            expect(staged.places.map(({ part }) => part)).toEqual(mockup.places.map(({ part }) => part));
            expect(staged.places.some(({ inked }) => inked)).toBe(false);
            expect(staged.finished).toBe(false);
        }
    });

    it('shows every part inked, also those whose answers are still to come', () => {
        const staged = stageMockup(half, 'inked');
        expect(partIds(staged)).toEqual(['first-screen', 'cards', 'time-picker']);
        // A place that no answer has named a part for stays a blueprint: there is nothing to ink.
        expect(staged.places.map(({ inked }) => inked)).toEqual([true, true, true, false]);
        expect(stageMockup(whole, 'inked')).toEqual(whole);
    });

    it('is asked for in the address, by the owner, and is no part of the idea', () => {
        expect(IDEA_STAGES.map(({ id }) => id)).toEqual(['answered', 'blueprint', 'inked']);
        for (const { id } of IDEA_STAGES) expect(stageFromParams(new URLSearchParams(`stage=${id}`))).toBe(id);
        expect(stageFromParams(new URLSearchParams('stage=nope'))).toBeUndefined();
        expect(stageFromParams(new URLSearchParams('kind=shop'))).toBeUndefined();
        expect(answersFromParams(new URLSearchParams('stage=inked'), IDEA_QUESTIONS)).toEqual({});
        expect(ideaHref([], { ...FOUR, stage: 'inked' })).not.toContain('stage');
    });
});

describe('mockupStatus', () => {
    it('says what an answer changed, and nothing before one', () => {
        expect(mockupStatus({ kind: 'booking' })).toBe('A booking site. The time picker is inked in.');
        expect(mockupStatus({})).toBe('');
    });

    it('says each change in words, and only the change', () => {
        const said = (question: string, choice: string) =>
            mockupStatus({ ...FOUR, pages: 'few', [question]: choice }, { ...FOUR, pages: 'few', [question]: '' });
        expect(said('kind', 'shop')).toBe('An online shop. The basket is inked in.');
        expect(said('subject', 'food')).toBe(
            `${label('subject', 'food')}. The first screen is inked in. The card row is inked in.`
        );
        expect(said('ask', 'where')).toBe('The map is inked in.');
        expect(said('mood', 'warm')).toBe(`Colour mood: ${label('mood', 'warm')}.`);
        expect(said('pages', 'many')).toBe(`${label('pages', 'many')}.`);
        expect(mockupStatus(FOUR, FOUR)).toBe('');
    });

    it('names only the parts this kind of mockup has', () => {
        // A dashboard has no cards.
        expect(mockupStatus({ kind: 'dashboard', subject: 'food' }, { kind: 'dashboard' })).toBe(
            `${label('subject', 'food')}. The first screen is inked in.`
        );
        // Without a kind the layout is not known yet, so the cards wait for it.
        expect(mockupStatus({ subject: 'food' })).toBe(`${label('subject', 'food')}. The first screen is inked in.`);
        expect(mockupStatus({ kind: 'website', subject: 'food' }, { subject: 'food' })).toBe(
            'A business website. The enquiry form is inked in. The card row is inked in.'
        );
    });

    it('says every part as one thing, so "is inked in" always fits', () => {
        for (const { name } of IDEA_PARTS) expect(name).toMatch(/^the [a-z ]+[^s]$/);
    });

    it('says all of it for an idea that arrives whole, in the questions\' order', () => {
        expect(mockupStatus({ mood: 'calm', ask: 'cost', kind: 'booking' })).toBe(
            `A booking site. The time picker is inked in. The price list is inked in. Colour mood: ${label('mood', 'calm')}.`
        );
    });
});

describe('ideaSummary', () => {
    it('lists what the idea contains: each question asked, with its answer', () => {
        expect(ideaSummary({}, [])).toEqual([]);
        expect(ideaSummary({ ...FOUR, pages: 'one' }, pieces('bookings', 'ai'))).toEqual([
            ...IDEA_QUESTIONS.map(({ id, prompt }) => ({ question: prompt, answer: label(id, FOUR[id]) })),
            { question: IDEA_EXTRAS_PROMPT, answer: 'Bookings, AI help' },
            { question: IDEA_DEEPER_QUESTIONS[0].prompt, answer: label('pages', 'one') },
        ]);
        expect(ideaSummary({ kind: 'nope', ask: 'cost' }, [])).toEqual([
            { question: IDEA_QUESTIONS[2].prompt, answer: label('ask', 'cost') },
        ]);
    });
});

describe('matchProjects', () => {
    it('finds nothing until a piece is chosen', () => {
        expect(titles()).toEqual([]);
    });

    it('puts the project that shows the most pieces first and says which', () => {
        expect(titles('gallery', 'payments', 'community')[0]).toBe('XYIAN Photography');
        const [best] = matchProjects(PROJECT_LIST, pieces('payments', 'gallery'));
        expect(best.shared.map(({ id }) => id)).toEqual(['payments', 'gallery']);
    });
});

describe('ideaEmail', () => {
    it('lists the chosen pieces in the message', () => {
        const url = new URL(ideaEmail(pieces('bookings', 'ai')));
        expect(url.pathname).toBe('support@xyian.com');
        expect(url.searchParams.get('body')).toContain('- Bookings\r\n- AI help');
    });

    it('names the kind of project, with or without pieces', () => {
        const body = (...ids: string[]) =>
            new URL(ideaEmail(pieces(...ids), { kind: 'shop' })).searchParams.get('body');
        expect(body('ai')).toContain('an idea for an online shop with:\r\n- AI help');
        expect(body()).toContain('an idea for an online shop.');
        expect(body()).not.toContain('with:');
    });
});

describe('pickAnswers', () => {
    it('answers every question with one of its choices', () => {
        const firsts = pickAnswers(IDEA_QUESTIONS, () => 0);
        expect(firsts).toEqual(Object.fromEntries(IDEA_QUESTIONS.map(({ id, choices }) => [id, choices[0].id])));
        expect(pickAnswers(IDEA_QUESTIONS, () => 0.999).kind).toBe('dashboard');
        expect(buildMockup(firsts).finished).toBe(true);
    });
});

describe('pickPieces', () => {
    it('never repeats a piece and stops when none are left', () => {
        expect(pickPieces(IDEA_PIECES, 3, () => 0).map(({ id }) => id)).toEqual([
            'bookings',
            'payments',
            'gallery',
        ]);
        expect(new Set(pickPieces(IDEA_PIECES, 99, () => 0.999)).size).toBe(IDEA_PIECES.length);
    });
});

describe('idea addresses', () => {
    const read = (href: string) =>
        piecesFromParams(new URL(href, 'https://xyian.com').searchParams, IDEA_PIECES).map(({ id }) => id);

    it('brings back the same pieces in the same order', () => {
        const picked = [...pieces('ai'), ...pieces('bookings')];
        expect(ideaHref(picked)).toBe('/showcase?with=ai,bookings');
        expect(read(ideaHref(picked))).toEqual(['ai', 'bookings']);
        expect(read(ideaHref([]))).toEqual([]);
    });

    it('ignores pieces it does not know, and repeats', () => {
        expect(read('/showcase?with=blog,nope,blog,<script>,')).toEqual(['blog']);
    });

    const answers = (href: string) =>
        answersFromParams(new URL(href, 'https://xyian.com').searchParams, ASKED);

    it('holds the answer, and brings it back', () => {
        const href = ideaHref(pieces('ai'), { kind: 'booking' });
        expect(href).toBe('/showcase?kind=booking&with=ai');
        expect(answers(href)).toEqual({ kind: 'booking' });
        expect(read(href)).toEqual(['ai']);
        expect(ideaHref([], { kind: 'shop' })).toBe('/showcase?kind=shop');
        expect(answers(ideaHref([]))).toEqual({});
    });

    it('holds all the answers in the questions\' order, then the deeper ones, then the pieces', () => {
        const href = ideaHref(pieces('ai'), { pages: 'few', mood: 'calm', ask: 'cost', subject: 'health', kind: 'booking' });
        expect(href).toBe('/showcase?kind=booking&subject=health&ask=cost&mood=calm&pages=few&with=ai');
        expect(answers(href)).toEqual({ ...FOUR, pages: 'few' });
        expect(buildMockup(answers(href))).toEqual(buildMockup({ ...FOUR, pages: 'few' }));
    });

    it('ignores answers it does not know, in a link and when writing one', () => {
        expect(answers('/showcase?kind=nope&mood=loud&pages=9&with=blog')).toEqual({});
        expect(answers('/showcase?kind=<script>')).toEqual({});
        expect(answers('/showcase?kind=shop&kind=booking')).toEqual({ kind: 'shop' });
        expect(answers('/showcase?mood=calm&kind=shop')).toEqual({ kind: 'shop', mood: 'calm' });
        // Only names from the lists can reach the address, so nothing a visitor types ever does.
        expect(ideaHref([], { kind: 'nope', name: 'Acme Ltd' })).toBe('/showcase');
    });
});

describe('the typed business name', () => {
    it('is shown as typed, without spaces at the ends or runs of them inside', () => {
        expect(ideaName('Example Bakery')).toBe('Example Bakery');
        expect(ideaName('  Example \t  Bakery \n')).toBe('Example Bakery');
        expect(ideaName('   ')).toBe('');
        expect(ideaName('')).toBe('');
    });

    it('stops at its limit', () => {
        expect(IDEA_NAME_LIMIT).toBe(40);
        expect(ideaName('x'.repeat(100))).toHaveLength(IDEA_NAME_LIMIT);
        // Cut first, then tidied: a name never ends on a space.
        expect(ideaName(`${'x'.repeat(39)} y`)).toBe('x'.repeat(39));
    });

    it('is kept as text, whatever is typed', () => {
        expect(ideaName('<b>Bold & Co</b>')).toBe('<b>Bold & Co</b>');
    });

    it('has no way into an address: an answer that is not on the lists is dropped', () => {
        const smuggled = { ...FOUR, name: 'Example Bakery', kind: 'Example Bakery' } as IdeaAnswers;
        expect(ideaHref(IDEA_PIECES, smuggled)).not.toMatch(/example|bakery/i);
        expect(ideaEmail(IDEA_PIECES, smuggled)).not.toMatch(/example|bakery/i);
    });
});

describe('the colour moods', () => {
    const moods = IDEA_QUESTIONS.find(({ id }) => id === 'mood')!.choices.map(({ id }) => id);

    it('are four', () => {
        expect(moods).toEqual(['calm', 'fresh', 'warm', 'soft']);
    });

    it('change the colour and nothing else, for every kind', () => {
        for (const { id: kind } of IDEA_KINDS) {
            const { mood: _none, ...plain } = buildMockup({ ...FOUR, kind, mood: undefined as unknown as string });
            for (const mood of moods) {
                const { mood: drawn, ...rest } = buildMockup({ ...FOUR, kind, mood });
                expect(drawn).toBe(mood);
                // Unfinished without a mood, finished with one: that is the answer, not the colour.
                expect({ ...rest, finished: false }).toEqual({ ...plain, finished: false });
            }
        }
    });
});
