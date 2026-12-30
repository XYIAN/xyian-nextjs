export interface IdeaPiece {
    id: string;
    label: string;
    /** What the piece does, in the visitor's words. */
    hint: string;
    /** PrimeIcons class. */
    icon: string;
    /** Features in PROJECT_LIST that show this piece. A test checks that each one exists. Empty when none does. */
    features: string[];
}

/** The question the pieces answer. It is asked when a visitor goes a little deeper. */
export const IDEA_EXTRAS_PROMPT = 'What else should it do?';

/** What a visitor can put into their idea on /showcase. */
export const IDEA_PIECES: IdeaPiece[] = [
    {
        id: 'bookings',
        label: 'Bookings',
        hint: 'People pick a time',
        icon: 'pi-calendar',
        features: [],
    },
    {
        id: 'payments',
        label: 'Payments',
        hint: 'People pay online',
        icon: 'pi-credit-card',
        features: ['E-commerce', 'Print Sales'],
    },
    {
        id: 'gallery',
        label: 'Photo gallery',
        hint: 'Your work, looking its best',
        icon: 'pi-images',
        features: ['High-Res Gallery', 'Lightbox Viewing', 'Portfolio Gallery'],
    },
    {
        id: 'accounts',
        label: 'Customer accounts',
        hint: 'Each person sees their own things',
        icon: 'pi-user',
        features: ['Client Galleries'],
    },
    {
        id: 'blog',
        label: 'Blog',
        hint: 'News and articles you write',
        icon: 'pi-pencil',
        features: ['Blog System'],
    },
    {
        id: 'progress',
        label: 'Progress tracking',
        hint: 'Goals, history and charts',
        icon: 'pi-chart-line',
        features: ['Progress Analytics', 'Goal Setting', 'Workout Tracking'],
    },
    {
        id: 'community',
        label: 'Community',
        hint: 'People follow and talk to each other',
        icon: 'pi-users',
        features: ['Social Features'],
    },
    {
        id: 'ai',
        label: 'AI help',
        hint: 'Answers, search and suggestions',
        icon: 'pi-sparkles',
        features: ['Natural Language Processing', 'Image Recognition', 'Predictive Analytics'],
    },
];
