/** One thing a business offers. The same three are services, products, things to book or jobs, as the kind needs. */
export interface IdeaThing {
    name: string;
    /** A sample price in whole dollars. Wherever it is shown, it is marked as a sample. */
    price: number;
    /** A sample line about it, shown when its card is opened, and marked as a sample there. */
    about: string;
}

export interface IdeaWords {
    headline: string;
    line: string;
    things: IdeaThing[];
}

/**
 * The words a mockup is written in, for each answer to "What do you work with?". All of it is invented:
 * no business, product or price here is a real one. `other` also stands in until the subject is known.
 */
export const IDEA_WORDS: Record<string, IdeaWords> = {
    homes: {
        headline: 'A home to come back to',
        line: 'Repairs, gardens and care, done properly.',
        things: [
            { name: 'Garden tidy', price: 60, about: 'Weeding, edging and a clear-up in one visit.' },
            { name: 'Fence repair', price: 120, about: 'Loose panels and posts made sound again.' },
            { name: 'Lawn care', price: 45, about: 'A cut and a feed, every two weeks.' },
        ],
    },
    health: {
        headline: 'Feel good in your body',
        line: 'Kind, expert care at your own pace.',
        things: [
            { name: 'First visit', price: 40, about: 'A calm first talk and a plan to start from.' },
            { name: 'Sports massage', price: 65, about: 'An hour for tired legs and a stiff back.' },
            { name: 'Group class', price: 15, about: 'Small classes, with all levels welcome.' },
        ],
    },
    food: {
        headline: 'Fresh every morning',
        line: 'Baked and roasted here, in small batches.',
        things: [
            { name: 'Sourdough loaf', price: 8, about: 'Slow-proved overnight and baked at dawn.' },
            { name: 'Coffee beans', price: 14, about: 'Roasted on Mondays, in small batches.' },
            { name: 'Cake box', price: 24, about: 'Six slices, chosen fresh each morning.' },
        ],
    },
    creative: {
        headline: 'Made by hand',
        line: 'Pictures and designs that tell your story.',
        things: [
            { name: 'Portrait session', price: 150, about: 'An hour in the studio and ten finished pictures.' },
            { name: 'Logo design', price: 300, about: 'Three ideas to choose from, then one made ready.' },
            { name: 'Art print', price: 35, about: 'Printed on heavy paper and signed by hand.' },
        ],
    },
    other: {
        headline: 'Good work, done well',
        line: 'What you do, said in one clear line.',
        things: [
            { name: 'Starter', price: 50, about: 'The essentials, to get you going.' },
            { name: 'Standard', price: 100, about: 'What most customers choose.' },
            { name: 'Premium', price: 200, about: 'Everything, with extra time and care.' },
        ],
    },
};

export interface IdeaKindWords {
    /** The first screen's button, which leads to the kind's task. */
    action: string;
    /** The title over the kind's main part. */
    main: string;
    /** The title over the row of cards, for kinds that have one. */
    cards?: string;
    /** What the tab of the kind's main page is called. */
    page: string;
}

/** The words that follow the kind of project. */
export const IDEA_KIND_WORDS: Record<string, IdeaKindWords> = {
    website: { action: 'Ask a question', main: 'Ask us something', cards: 'What we do', page: 'Contact' },
    booking: { action: 'Pick a time', main: 'Choose a time', cards: 'What you can book', page: 'Book' },
    shop: { action: 'Shop now', main: 'Products', page: 'Shop' },
    dashboard: { action: 'See your work', main: "Today's work", page: 'Work' },
};

/** The steps of a sample timeline: when, then what. */
export const IDEA_TIMELINE: [string, string][] = [
    ['Day 1', 'We talk'],
    ['Week 1', 'First look'],
    ['Week 3', 'Ready'],
];

/** The words of the parts that are the same for every subject. Each made-up fact is marked as a sample. */
export const IDEA_PART_WORDS = {
    sketch: 'Interactive sketch',
    samplePrices: 'Sample prices',
    prices: 'Prices',
    timeline: 'How it goes',
    sampleTimeline: 'Sample timeline',
    map: 'Find us',
    hours: 'Sample hours: Mon to Fri, 9 to 5',
    examples: 'Recent work',
    sampleReview: 'Sample review',
    nextReview: 'Next review',
    sampleDetails: 'Sample details',
    /** Under the line about a thing, in its opened card. */
    cardNote: 'Your own words and pictures go here.',
};
