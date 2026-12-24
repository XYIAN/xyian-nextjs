import { describe, expect, it } from 'vitest';
import { IDEA_PIECES } from '@/constants/ideaPieces';
import { PROJECT_LIST } from '@/constants/projectList';
import { ideaEmail, ideaHref, matchProjects, pickPieces, piecesFromParams } from './ideas';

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
});
