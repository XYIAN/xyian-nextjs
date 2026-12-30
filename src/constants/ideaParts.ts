/** A drawn part of the mockup on /showcase. `Mockup` has one drawing for each id. */
export type IdeaPartId =
    | 'first-screen'
    | 'enquiry'
    | 'time-picker'
    | 'basket'
    | 'work-queue'
    | 'prices'
    | 'timeline'
    | 'map'
    | 'examples';

/** A place in the frame. It holds one part, or a dashed outline until an answer inks one. */
export type IdeaSlot = 'first' | 'main' | 'detail';

/** The places, from the top of the frame down. */
export const IDEA_SLOTS: IdeaSlot[] = ['first', 'main', 'detail'];

export interface IdeaPart {
    id: IdeaPartId;
    /** As the status line names it. */
    name: string;
    slot: IdeaSlot;
    /** The answer that inks it: a question's id, and a choice's id when only that choice does. */
    inkedBy: { question: string; choice?: string };
}

export interface IdeaKind {
    id: string;
    /** As a sentence names it: "a booking site". */
    name: string;
}

/** Every part, in the frame's order. A test checks that each is inked by an answer that exists. */
export const IDEA_PARTS: IdeaPart[] = [
    { id: 'first-screen', name: 'the first screen', slot: 'first', inkedBy: { question: 'subject' } },
    { id: 'enquiry', name: 'the enquiry form', slot: 'main', inkedBy: { question: 'kind', choice: 'website' } },
    { id: 'time-picker', name: 'the time picker', slot: 'main', inkedBy: { question: 'kind', choice: 'booking' } },
    { id: 'basket', name: 'the basket', slot: 'main', inkedBy: { question: 'kind', choice: 'shop' } },
    { id: 'work-queue', name: 'the work queue', slot: 'main', inkedBy: { question: 'kind', choice: 'dashboard' } },
    { id: 'prices', name: 'the price list', slot: 'detail', inkedBy: { question: 'ask', choice: 'cost' } },
    { id: 'timeline', name: 'the timeline', slot: 'detail', inkedBy: { question: 'ask', choice: 'ready' } },
    { id: 'map', name: 'the map', slot: 'detail', inkedBy: { question: 'ask', choice: 'where' } },
    { id: 'examples', name: 'the examples', slot: 'detail', inkedBy: { question: 'ask', choice: 'example' } },
];

/** The kinds of project a mockup can become: the answers to the first question. */
export const IDEA_KINDS: IdeaKind[] = [
    { id: 'website', name: 'a business website' },
    { id: 'booking', name: 'a booking site' },
    { id: 'shop', name: 'an online shop' },
    { id: 'dashboard', name: 'a web app or dashboard' },
];

/** The tabs the frame draws for each answer to "How many pages?". */
export const IDEA_TABS: Record<string, number> = { one: 1, few: 3, many: 5 };
