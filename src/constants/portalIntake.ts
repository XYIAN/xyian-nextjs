import type { Question } from '@/types';
import { VISION_INTERVIEW } from './portalVision';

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

/**
 * The sets a build can ask, by name. Each fits any client. A set written for one client lives in
 * storage, never here.
 */
export const PORTAL_INTAKES: Record<string, Intake> = { website: PORTAL_INTAKE, vision: VISION_INTERVIEW };

/**
 * The set of this name, and the generic five when no name is given. A name that is no set is an error,
 * so that a typing mistake fails the build and never puts the wrong questions in front of somebody.
 */
export const portalIntake = (name?: string): Intake => {
    if (!name) return PORTAL_INTAKE;
    if (Object.hasOwn(PORTAL_INTAKES, name)) return PORTAL_INTAKES[name];
    throw new Error(`No question set is called "${name}". There are: ${Object.keys(PORTAL_INTAKES).join(', ')}.`);
};

/** The set this build asks. Chosen when the site is built, like the portal's own switch. */
export const PORTAL_SET = portalIntake(process.env.NEXT_PUBLIC_PORTAL_INTAKE);

/** What the portal pages say. */
export const PORTAL_WORDS = {
    /** Where the answers are kept. True of the store in the browser only; a store on a server gets its own line. */
    kept: 'Your answers are kept in this browser, on this device, until you remove them. The site sends them nowhere.',
    loading: 'Reading your answers.',
    saved: 'Saved.',
    skipped: 'Left for later.',
    unread: 'Your answers could not be read. Reload the page to try again.',
    unsaved: 'That could not be saved. Try again.',
    forgotten: 'Your answers are removed from this device.',
    unforgotten: 'Your answers could not be removed. Try again.',
    none: 'No answer yet',
    done: 'That is all the questions',
    /** "Send by email": the client's own mail app does the sending, and the page says so first. */
    send: {
        title: 'Send your answers',
        about: (to: string) =>
            `This opens your own mail app with your answers in a new message to ${to}. Nothing is sent until you press send there.`,
        button: 'Send by email',
        none: 'There is nothing to send yet.',
        long: 'Your answers are too long for a mail link. Download the Markdown file and attach it to the message.',
    },
    /** "Forget my answers": where they are kept, and the one step that asks first. */
    device: {
        title: 'On this device',
        about: 'Your answers are kept in this browser, on this device. Closing the browser does not remove them. On a shared computer, remove them when you are done.',
        none: 'Nothing is kept yet.',
        forget: 'Forget my answers',
        ask: (count: number) =>
            `${count === 1 ? 'Remove your answer' : `Remove all ${count} answers`} from this device? This cannot be undone.`,
        yes: 'Yes, remove them',
        no: 'Keep them',
    },
};
