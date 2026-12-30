import { describe, expect, it } from 'vitest';
import { IDEA_KINDS, IDEA_PARTS } from '@/constants/ideaParts';
import { IDEA_PIECES } from '@/constants/ideaPieces';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { PROJECT_LIST } from '@/constants/projectList';
import {
    answersFromParams,
    buildMockup,
    ideaEmail,
    ideaHref,
    matchProjects,
    mockupStatus,
    pickAnswers,
    pickPieces,
    piecesFromParams,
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

describe('the first question', () => {
    const [first] = IDEA_QUESTIONS;

    it('has one answer for each kind of project', () => {
        expect(first.id).toBe('kind');
        expect(first.choices.map(({ id }) => id)).toEqual(IDEA_KINDS.map(({ id }) => id));
    });
});

describe('buildMockup', () => {
    it('is a bare blueprint before any answer', () => {
        expect(buildMockup({})).toEqual({ parts: [] });
    });

    it.each(IDEA_KINDS)('inks the main part of $name', (kind) => {
        const mockup = buildMockup({ kind: kind.id });
        expect(mockup.kind).toBe(kind);
        expect(mockup.parts.map(({ id }) => id)).toEqual([kind.main]);
        expect(IDEA_PARTS).toContain(mockup.parts[0]);
    });

    it('gives every kind a main part of its own', () => {
        expect(new Set(IDEA_KINDS.map(({ main }) => main)).size).toBe(IDEA_KINDS.length);
    });

    it('ignores an answer it does not know', () => {
        expect(buildMockup({ kind: 'nope' })).toEqual({ parts: [] });
    });
});

describe('mockupStatus', () => {
    it('says what an answer changed, and nothing before one', () => {
        expect(mockupStatus(buildMockup({ kind: 'booking' }))).toBe(
            'A booking site. The time picker is inked in.'
        );
        expect(mockupStatus(buildMockup({}))).toBe('');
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
        expect(pickAnswers(IDEA_QUESTIONS, () => 0)).toEqual({ kind: 'website' });
        expect(pickAnswers(IDEA_QUESTIONS, () => 0.999)).toEqual({ kind: 'dashboard' });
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
        answersFromParams(new URL(href, 'https://xyian.com').searchParams, IDEA_QUESTIONS);

    it('holds the answer, and brings it back', () => {
        const href = ideaHref(pieces('ai'), { kind: 'booking' });
        expect(href).toBe('/showcase?kind=booking&with=ai');
        expect(answers(href)).toEqual({ kind: 'booking' });
        expect(read(href)).toEqual(['ai']);
        expect(ideaHref([], { kind: 'shop' })).toBe('/showcase?kind=shop');
        expect(answers(ideaHref([]))).toEqual({});
    });

    it('ignores answers it does not know, in a link and when writing one', () => {
        expect(answers('/showcase?kind=nope&mood=loud&with=blog')).toEqual({});
        expect(answers('/showcase?kind=<script>')).toEqual({});
        expect(answers('/showcase?kind=shop&kind=booking')).toEqual({ kind: 'shop' });
        // Only names from the lists can reach the address, so nothing a visitor types ever does.
        expect(ideaHref([], { kind: 'nope', name: 'Acme Ltd' })).toBe('/showcase');
    });
});
