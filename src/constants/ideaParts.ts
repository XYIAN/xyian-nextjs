/** A drawn part of the mockup on /showcase. `Mockup` has one drawing for each id. */
export type IdeaPartId =
    | 'first-screen'
    | 'cards'
    | 'enquiry'
    | 'time-picker'
    | 'basket'
    | 'work-queue'
    | 'prices'
    | 'timeline'
    | 'map'
    | 'examples';

/** A place in the frame. It holds one part, or a dashed outline until an answer inks one. */
export type IdeaSlot = 'first' | 'cards' | 'main' | 'detail';

/** The places, from the top of the frame down. */
export const IDEA_SLOTS: IdeaSlot[] = ['first', 'cards', 'main', 'detail'];

export interface IdeaPart {
    id: IdeaPartId;
    /** As the status line names it, as one thing: "is inked in" follows. */
    name: string;
    /** As a switch names it, in the panel where sections are switched on or off. */
    label: string;
    slot: IdeaSlot;
    /** The answer that inks it: a question's id, and a choice's id when only that choice does. */
    inkedBy: { question: string; choice?: string };
}

export interface IdeaKind {
    id: string;
    /** As a sentence names it: "a booking site". */
    name: string;
    /**
     * The parts every mockup of this kind has, from the top of the frame down. Question 3 adds one more.
     * A test checks that no two kinds name the same list.
     */
    parts: IdeaPartId[];
}

/** Every part, in the frame's order. A test checks that each is inked by an answer that exists. */
export const IDEA_PARTS: IdeaPart[] = [
    { id: 'first-screen', name: 'the first screen', label: 'First screen', slot: 'first', inkedBy: { question: 'subject' } },
    { id: 'cards', name: 'the card row', label: 'Card row', slot: 'cards', inkedBy: { question: 'subject' } },
    { id: 'enquiry', name: 'the enquiry form', label: 'Enquiry form', slot: 'main', inkedBy: { question: 'kind', choice: 'website' } },
    { id: 'time-picker', name: 'the time picker', label: 'Time picker', slot: 'main', inkedBy: { question: 'kind', choice: 'booking' } },
    { id: 'basket', name: 'the basket', label: 'Basket', slot: 'main', inkedBy: { question: 'kind', choice: 'shop' } },
    { id: 'work-queue', name: 'the work queue', label: 'Work queue', slot: 'main', inkedBy: { question: 'kind', choice: 'dashboard' } },
    { id: 'prices', name: 'the price list', label: 'Price list', slot: 'detail', inkedBy: { question: 'ask', choice: 'cost' } },
    { id: 'timeline', name: 'the timeline', label: 'Timeline', slot: 'detail', inkedBy: { question: 'ask', choice: 'ready' } },
    { id: 'map', name: 'the map', label: 'Map', slot: 'detail', inkedBy: { question: 'ask', choice: 'where' } },
    { id: 'examples', name: 'the example gallery', label: 'Example gallery', slot: 'detail', inkedBy: { question: 'ask', choice: 'example' } },
];

/** The kinds of project a mockup can become: the answers to the first question. */
export const IDEA_KINDS: IdeaKind[] = [
    { id: 'website', name: 'a business website', parts: ['first-screen', 'cards', 'enquiry'] },
    { id: 'booking', name: 'a booking site', parts: ['first-screen', 'cards', 'time-picker'] },
    // A shop's cards are its products, so they sit in the basket part, where they can be added.
    { id: 'shop', name: 'an online shop', parts: ['first-screen', 'basket'] },
    { id: 'dashboard', name: 'a web app or dashboard', parts: ['first-screen', 'work-queue'] },
];

/** How the owner can look at a mockup: as the answers built it, or with every part in one stage. */
export type IdeaStage = 'answered' | 'blueprint' | 'inked';

export const IDEA_STAGES: { id: IdeaStage; label: string }[] = [
    { id: 'answered', label: 'As answered' },
    { id: 'blueprint', label: 'All blueprint' },
    { id: 'inked', label: 'All inked' },
];

/** The tabs the frame draws for each answer to "How many pages?". */
export const IDEA_TABS: Record<string, number> = { one: 1, few: 3, many: 5 };
