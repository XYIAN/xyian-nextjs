export interface IdeaChoice {
    id: string;
    label: string;
    /** What the answer leads to, in the visitor's words. */
    hint: string;
    /** PrimeIcons class. */
    icon: string;
}

export interface IdeaQuestion {
    /** Names the answer in the page address, such as "/showcase?kind=booking". */
    id: string;
    prompt: string;
    choices: IdeaChoice[];
}

/**
 * What /showcase asks, in order. The first answer is the kind of project: its choices carry the ids of
 * IDEA_KINDS, and a test checks that they match.
 */
export const IDEA_QUESTIONS: IdeaQuestion[] = [
    {
        id: 'kind',
        prompt: 'What should someone be able to do first?',
        choices: [
            { id: 'website', label: 'Ask about my work', hint: 'A business website', icon: 'pi-comments' },
            { id: 'booking', label: 'Pick a time', hint: 'A booking site', icon: 'pi-calendar-clock' },
            { id: 'shop', label: 'Buy something', hint: 'An online shop', icon: 'pi-shopping-bag' },
            { id: 'dashboard', label: 'Check on their work', hint: 'A web app or dashboard', icon: 'pi-list-check' },
        ],
    },
];
