import { IDEA_PAGE_WORDS } from '@/constants/ideaPages';
import { IDEA_TABS, type IdeaSlot } from '@/constants/ideaParts';
import { IDEA_KIND_WORDS } from '@/constants/ideaWords';
import type { Mockup } from './ideas';

/** One page of the mockup: what its tab is called, and which places of the frame it shows. */
export interface MockupPage {
    label: string;
    slots: IdeaSlot[];
    /** The extras that are switched on are shown here. */
    extras: boolean;
}

/**
 * The pages a mockup's tabs switch between. None until more than one page is chosen: then the frame
 * shows everything at once, as it did before.
 *
 * With a few pages: home, the kind's main part, and the rest. With many, each place of the frame has a
 * page of its own, the extras have one, and a page past the last place is blank. A place the mockup
 * does not have, such as a shop's card row or a section that is switched off, has no page.
 */
export const mockupPages = (mockup: Mockup): MockupPage[] => {
    if (mockup.tabs < 2) return [];
    const main = (mockup.kind && IDEA_KIND_WORDS[mockup.kind.id]?.page) ?? IDEA_PAGE_WORDS.main;
    if (mockup.tabs <= IDEA_TABS.few) {
        return [
            { label: IDEA_PAGE_WORDS.home, slots: ['first', 'cards'], extras: false },
            { label: main, slots: ['main'], extras: false },
            { label: IDEA_PAGE_WORDS.more, slots: ['detail'], extras: true },
        ];
    }
    const has = (slot: IdeaSlot) => mockup.places.some((place) => place.slot === slot);
    const pages: MockupPage[] = [
        { label: IDEA_PAGE_WORDS.home, slots: ['first'], extras: false },
        ...(has('cards') ? [{ label: IDEA_PAGE_WORDS.cards, slots: ['cards' as const], extras: false }] : []),
        { label: main, slots: ['main'], extras: false },
        { label: IDEA_PAGE_WORDS.detail, slots: ['detail'], extras: false },
        { label: IDEA_PAGE_WORDS.extras, slots: [], extras: true },
    ];
    while (pages.length < mockup.tabs) {
        pages.push({ label: `${IDEA_PAGE_WORDS.blank} ${pages.length + 1}`, slots: [], extras: false });
    }
    return pages;
};

/** The page that shows a place of the frame, counted from 0. None: -1. */
export const pageOfSlot = (pages: readonly MockupPage[], slot: IdeaSlot): number =>
    pages.findIndex(({ slots }) => slots.includes(slot));

/** The page that shows the extras, counted from 0. None: -1. */
export const pageOfExtras = (pages: readonly MockupPage[]): number => pages.findIndex(({ extras }) => extras);

/** What the status line says when a page is opened. */
export const pageSaid = (pages: readonly MockupPage[], page: number): string =>
    `Page ${page + 1} of ${pages.length}: ${pages[page].label}.`;

/** The review after this one. After the last comes the first. */
export const nextReview = (review: number, count: number): number => (review + 1) % count;

/** What the status line says when the review moves on. */
export const reviewSaid = (review: number, count: number): string => `Sample review ${review + 1} of ${count}.`;

/** What the status line says when a card is opened or closed. */
export const cardSaid = (name: string, open: boolean): string => `${name} is ${open ? 'open' : 'closed'}.`;
