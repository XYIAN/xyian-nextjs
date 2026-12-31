import { describe, expect, it } from 'vitest';
import { IDEA_KINDS, IDEA_TABS } from '@/constants/ideaParts';
import { IDEA_REVIEWS } from '@/constants/ideaPages';
import { IDEA_PIECES } from '@/constants/ideaPieces';
import { cardSaid, mockupPages, nextReview, pageOfExtras, pageOfSlot, pageSaid, reviewSaid } from './ideaPages';
import { buildMockup } from './ideas';

const FOUR = { kind: 'website', subject: 'health', ask: 'cost', mood: 'calm' };
const labels = (answers: Record<string, string>, tune = {}) => mockupPages(buildMockup(answers, tune)).map(({ label }) => label);

describe('mockupPages', () => {
    it('has no pages to switch until more than one is chosen', () => {
        expect(mockupPages(buildMockup(FOUR))).toEqual([]);
        expect(mockupPages(buildMockup({ ...FOUR, pages: 'one' }))).toEqual([]);
    });

    it('lays a few pages out as home, the main part and the rest', () => {
        expect(mockupPages(buildMockup({ ...FOUR, pages: 'few' }))).toEqual([
            { label: 'Home', slots: ['first', 'cards'], extras: false },
            { label: 'Contact', slots: ['main'], extras: false },
            { label: 'More', slots: ['detail'], extras: true },
        ]);
    });

    it('names the main page after the kind of project', () => {
        expect(IDEA_KINDS.map(({ id }) => labels({ ...FOUR, kind: id, pages: 'few' })[1])).toEqual(['Contact', 'Book', 'Shop', 'Work']);
        // Before the kind is known, the place is there and has no name of its own yet.
        expect(labels({ pages: 'few' })).toEqual(['Home', 'Main', 'More']);
    });

    it('gives each place a page of its own when there are many, and leaves a page blank when places run out', () => {
        expect(labels({ ...FOUR, pages: 'many' })).toEqual(['Home', 'Services', 'Contact', 'Details', 'Extras']);
        // A shop has no row of cards: its products sit in the basket.
        expect(labels({ ...FOUR, kind: 'shop', pages: 'many' })).toEqual(['Home', 'Shop', 'Details', 'Extras', 'Page 5']);
        // With the card row switched off, its page goes too.
        expect(labels({ ...FOUR, pages: 'many' }, { off: ['cards'] })).toEqual(['Home', 'Contact', 'Details', 'Extras', 'Page 5']);
    });

    it.each(IDEA_KINDS.flatMap(({ id }) => ['few', 'many'].map((pages) => ({ kind: id, pages }))))(
        'shows every place and the extras of $kind on exactly one page, with $pages pages',
        ({ kind, pages }) => {
            const mockup = buildMockup({ ...FOUR, kind, pages }, { pieces: IDEA_PIECES });
            const all = mockupPages(mockup);
            expect(all).toHaveLength(IDEA_TABS[pages]);
            for (const { slot } of mockup.places) {
                expect(all.filter(({ slots }) => slots.includes(slot))).toHaveLength(1);
                expect(pageOfSlot(all, slot)).toBeGreaterThanOrEqual(0);
            }
            expect(mockup.extras.length).toBeGreaterThan(0);
            expect(all.filter(({ extras }) => extras)).toHaveLength(1);
            expect(pageOfExtras(all)).toBe(all.findIndex(({ extras }) => extras));
        }
    );

    it('says which page is open', () => {
        const pages = mockupPages(buildMockup({ ...FOUR, pages: 'few' }));
        expect(pageSaid(pages, 1)).toBe('Page 2 of 3: Contact.');
    });
});

describe('nextReview', () => {
    it('moves on by one, and from the last review round to the first', () => {
        const count = IDEA_REVIEWS.length;
        expect(count).toBeGreaterThan(1);
        expect(nextReview(0, count)).toBe(1);
        expect(nextReview(count - 1, count)).toBe(0);
        expect(reviewSaid(1, 3)).toBe('Sample review 2 of 3.');
    });
});

describe('cardSaid', () => {
    it('says that a card is open, and that it is closed again', () => {
        expect(cardSaid('Garden tidy', true)).toBe('Garden tidy is open.');
        expect(cardSaid('Garden tidy', false)).toBe('Garden tidy is closed.');
    });
});
