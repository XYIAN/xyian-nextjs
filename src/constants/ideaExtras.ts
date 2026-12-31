/**
 * The four extras a mockup can carry: a sample account, a chart, a payment receipt and AI help. Each
 * belongs to one of the pieces of "What else should it do?", and is drawn when that piece is picked.
 * Every word and number here is invented, and each extra says so where it is shown.
 */
export type IdeaExtraId = 'account' | 'chart' | 'receipt' | 'helper';

export interface IdeaExtra {
    id: IdeaExtraId;
    /** The piece that switches it on: an id in IDEA_PIECES. A test checks that it exists. */
    piece: string;
    /** As the status line names it: "is added" follows. */
    name: string;
    /** What its switch says it adds, after the piece's own name. */
    adds: string;
}

/** In the order they are drawn, under the parts of the mockup. */
export const IDEA_EXTRAS: IdeaExtra[] = [
    { id: 'account', piece: 'accounts', name: 'the sample account', adds: 'A sample account' },
    { id: 'chart', piece: 'progress', name: 'the sample chart', adds: 'A sample chart' },
    { id: 'receipt', piece: 'payments', name: 'the sample receipt', adds: 'A sample receipt' },
    { id: 'helper', piece: 'ai', name: 'the scripted AI helper', adds: 'A scripted demo' },
];

/** The words of each extra. `sample` is the mark beside its title: what follows is made up. */
export const IDEA_EXTRA_WORDS = {
    account: {
        title: 'Your account',
        sample: 'Sample account',
        who: 'Signed in as Sample Customer',
        last: 'Last time',
        saved: 'Saved for later',
        note: 'A sample: no sign-in is asked for here.',
    },
    chart: {
        title: 'This month',
        sample: 'Sample numbers',
        unit: 'Visits each week',
    },
    receipt: {
        title: 'Receipt',
        sample: 'Sample receipt',
        total: 'Total',
        note: 'Paid. No card details are asked for here.',
    },
    helper: {
        title: 'Ask the helper',
        sample: 'Scripted demo',
        label: 'Try it: pick a question',
        idle: 'Pick a question to see a written answer.',
        note: 'These answers were written ahead of time. Nothing can be typed.',
    },
} satisfies Record<IdeaExtraId, { title: string; sample: string } & Record<string, string>>;

/** The three questions AI help can be asked. Their answers are written in lib/ideaExtras. */
export const IDEA_HELPER_QUESTIONS = ['What do you offer?', 'What does it cost?', 'When are you open?'];

/** The chart's numbers: a week, then how many. */
export const IDEA_CHART: [string, number][] = [
    ['Week 1', 12],
    ['Week 2', 18],
    ['Week 3', 15],
    ['Week 4', 22],
];
