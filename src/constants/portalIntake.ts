import type { Question } from '@/types';

/** A set of questions a client is asked. */
export interface Intake {
    id: string;
    /** Heads the file a client downloads. */
    title: string;
    questions: Question[];
}

/**
 * What /portal asks to start with: five generic questions, the same for everyone. The wording is a
 * draft until the owner has chosen it. A client's own questions will live in storage, never in this
 * public repo.
 */
export const PORTAL_INTAKE: Intake = {
    id: 'website',
    title: 'Website intake',
    questions: [
        { id: 'name', kind: 'text', prompt: 'What is your business called?', limit: 80 },
        {
            id: 'purpose',
            prompt: 'What is the site mainly for?',
            choices: [
                { id: 'found', label: 'Be found', hint: 'People look you up and get in touch', icon: 'pi-search' },
                { id: 'bookings', label: 'Take bookings', hint: 'Customers pick a time', icon: 'pi-calendar' },
                { id: 'sell', label: 'Sell online', hint: 'Customers buy from the site', icon: 'pi-shopping-bag' },
                { id: 'show', label: 'Show my work', hint: 'Pictures and examples of what you do', icon: 'pi-images' },
            ],
        },
        {
            id: 'customers',
            kind: 'text',
            prompt: 'Who are your customers?',
            hint: 'Who they are, and what they come to you for.',
            limit: 600,
            long: true,
        },
        {
            id: 'tone',
            prompt: 'How should it sound?',
            choices: [
                { id: 'friendly', label: 'Friendly', hint: 'Warm, like talking to a neighbour', icon: 'pi-face-smile' },
                { id: 'professional', label: 'Professional', hint: 'Clear and to the point', icon: 'pi-briefcase' },
                { id: 'playful', label: 'Playful', hint: 'Light, with some fun in it', icon: 'pi-sparkles' },
                { id: 'calm', label: 'Calm', hint: 'Quiet and unhurried', icon: 'pi-moon' },
            ],
        },
        {
            id: 'more',
            kind: 'text',
            prompt: 'Anything else we should know?',
            hint: 'Sites you like, things to avoid, a date you have in mind.',
            limit: 1000,
            long: true,
        },
    ],
};

/** What the portal pages say. */
export const PORTAL_WORDS = {
    /** Where the answers are kept. True of the stand-in store only; a store on a server gets its own line. */
    demo: 'Demo: your answers stay in this browser tab and are sent nowhere.',
    loading: 'Reading your answers.',
    saved: 'Saved.',
    skipped: 'Left for later.',
    unread: 'Your answers could not be read. Reload the page to try again.',
    unsaved: 'That could not be saved. Try again.',
    none: 'No answer yet',
    done: 'That is all the questions',
};
