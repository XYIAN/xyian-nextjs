/** A drawn part of the mockup on /showcase. `Mockup` has one drawing for each id. */
export type IdeaPartId = 'enquiry' | 'time-picker' | 'basket' | 'work-queue';

export interface IdeaPart {
    id: IdeaPartId;
    /** As the status line names it. */
    name: string;
}

export interface IdeaKind {
    id: string;
    /** As a sentence names it: "a booking site". */
    name: string;
    /** The part the first answer inks. Each kind has its own. */
    main: IdeaPartId;
}

export const IDEA_PARTS: IdeaPart[] = [
    { id: 'enquiry', name: 'the enquiry form' },
    { id: 'time-picker', name: 'the time picker' },
    { id: 'basket', name: 'the basket' },
    { id: 'work-queue', name: 'the work queue' },
];

/** The kinds of project a mockup can become. */
export const IDEA_KINDS: IdeaKind[] = [
    { id: 'website', name: 'a business website', main: 'enquiry' },
    { id: 'booking', name: 'a booking site', main: 'time-picker' },
    { id: 'shop', name: 'an online shop', main: 'basket' },
    { id: 'dashboard', name: 'a web app or dashboard', main: 'work-queue' },
];
