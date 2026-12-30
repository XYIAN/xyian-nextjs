import type { IdeaPartId } from './ideaParts';

/** The small task a visitor can try in a mockup, as its customer would. It lives in a kind's main part. */
export interface IdeaTask {
    part: IdeaPartId;
    /** The name of the group of controls, shown above them. */
    label: string;
    /** Several picks fit at once: things in a basket, tasks ticked off. Otherwise a new pick replaces the last. */
    many: boolean;
    /** What it says before anything is picked, and again once every pick is undone. */
    idle: string;
}

export const IDEA_TASKS: IdeaTask[] = [
    { part: 'enquiry', label: 'Try it: pick a topic', many: false, idle: 'Pick a topic to see a sample message.' },
    { part: 'time-picker', label: 'Try it: pick a time', many: false, idle: 'Pick a time to see a sample ticket.' },
    { part: 'basket', label: 'Try it: add to the basket', many: true, idle: 'The basket is empty.' },
    { part: 'work-queue', label: 'Try it: tick a task', many: true, idle: '0 of 3 done.' },
];

/** The times a booking site offers. Invented, like every word in the mockup. */
export const IDEA_TIMES = ['Mon 9:00', 'Tue 10:30', 'Wed 2:00', 'Thu 4:30'];
