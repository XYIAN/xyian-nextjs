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
 * IDEA_KINDS, and a test checks that they match. The parts in IDEA_PARTS name the answers that ink them.
 * The owner chose the wording of every answer: the first question's on 2026-12-29, the rest on 2026-12-30.
 */
export const IDEA_QUESTIONS: IdeaQuestion[] = [
    {
        id: 'kind',
        prompt: 'What should someone be able to do first?',
        choices: [
            { id: 'website', label: 'See what I do', hint: 'A business website', icon: 'pi-eye' },
            { id: 'booking', label: 'Pick a time', hint: 'A booking site', icon: 'pi-calendar-clock' },
            { id: 'shop', label: 'Shop my products', hint: 'An online shop', icon: 'pi-shopping-bag' },
            { id: 'dashboard', label: 'Check on their work', hint: 'A web app or dashboard', icon: 'pi-list-check' },
        ],
    },
    {
        id: 'subject',
        prompt: 'What do you work with?',
        choices: [
            { id: 'homes', label: 'Homes and gardens', hint: 'Building, repairs, cleaning, plants', icon: 'pi-home' },
            { id: 'health', label: 'Health and movement', hint: 'Fitness, care, beauty, wellbeing', icon: 'pi-heart' },
            { id: 'food', label: 'Food and drink', hint: 'Cooking, baking, coffee, catering', icon: 'pi-shop' },
            { id: 'creative', label: 'Creative work', hint: 'Photos, design, music, craft', icon: 'pi-palette' },
            { id: 'other', label: 'Something else', hint: 'Anything that is not on this list', icon: 'pi-star' },
        ],
    },
    {
        id: 'ask',
        prompt: 'What do customers ask you most?',
        choices: [
            { id: 'cost', label: 'What does it cost?', hint: 'Adds a price list', icon: 'pi-tag' },
            { id: 'ready', label: 'When will it be ready?', hint: 'Adds a timeline', icon: 'pi-clock' },
            { id: 'where', label: 'Where do I go?', hint: 'Adds a map', icon: 'pi-map-marker' },
            { id: 'example', label: 'Can I see an example?', hint: 'Adds examples of your work', icon: 'pi-images' },
        ],
    },
    {
        id: 'mood',
        prompt: 'How should it feel?',
        // The same icon for each: the page colours it in the mood's own colour.
        choices: [
            { id: 'calm', label: 'Calm', hint: 'Cool blue', icon: 'pi-circle-fill' },
            { id: 'fresh', label: 'Fresh', hint: 'Bright mint', icon: 'pi-circle-fill' },
            { id: 'warm', label: 'Warm', hint: 'Sunny amber', icon: 'pi-circle-fill' },
            { id: 'soft', label: 'Soft', hint: 'Gentle rose', icon: 'pi-circle-fill' },
        ],
    },
];

/**
 * Asked only when a visitor chooses to go a little deeper, after "What else should it do?" (the pieces).
 * Neither has to be answered. The owner chose these two on 2026-12-30. IDEA_TABS says how many tabs
 * each answer draws.
 */
export const IDEA_DEEPER_QUESTIONS: IdeaQuestion[] = [
    {
        id: 'pages',
        prompt: 'How many pages?',
        choices: [
            { id: 'one', label: 'One page', hint: 'Everything on one long page', icon: 'pi-file' },
            { id: 'few', label: 'A few pages', hint: 'Home, about, contact and the like', icon: 'pi-clone' },
            { id: 'many', label: 'Lots of pages', hint: 'A page for every service or product', icon: 'pi-th-large' },
        ],
    },
];
