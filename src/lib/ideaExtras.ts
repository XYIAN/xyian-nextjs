import { IDEA_EXTRA_WORDS, IDEA_HELPER_QUESTIONS } from '@/constants/ideaExtras';
import { IDEA_PART_WORDS, type IdeaThing, type IdeaWords } from '@/constants/ideaWords';

// What the four extras say. Pure functions over the sample words: nothing is asked of a model or a
// server, and nothing a visitor does here is kept or sent.

/**
 * The written answer to one of AI help's prepared questions, in the words of the subject. Empty for a
 * question that is not on the list: there is no way to ask one.
 */
export const helperAnswer = (question: number, { things }: IdeaWords): string => {
    const [first, second, third] = things;
    switch (question) {
        case 0:
            return `We offer ${first.name}, ${second.name} and ${third.name}.`;
        case 1:
            return `${first.name} is $${first.price}. That is a sample price.`;
        case 2:
            return `${IDEA_PART_WORDS.hours}.`;
        default:
            return '';
    }
};

/** What AI help says: what to do until a question is picked, then that question's written answer. */
export const helperResult = (asked: number | undefined, words: IdeaWords): string =>
    asked !== undefined && asked in IDEA_HELPER_QUESTIONS
        ? `Written answer: ${helperAnswer(asked, words)}`
        : IDEA_EXTRA_WORDS.helper.idle;

/** The sample receipt: two of the subject's things, and what they add up to. */
export const receiptOf = ({ things }: IdeaWords): { lines: IdeaThing[]; total: number } => {
    const lines = things.slice(0, 2);
    return { lines, total: lines.reduce((sum, { price }) => sum + price, 0) };
};

/** The sample account's two lines: a label, then one of the subject's things. */
export const accountLines = ({ things }: IdeaWords): [string, string][] => [
    [IDEA_EXTRA_WORDS.account.last, things[0].name],
    [IDEA_EXTRA_WORDS.account.saved, things[1].name],
];

/** How tall each bar of a chart is, the tallest at `height`. */
export const chartBars = (values: readonly number[], height: number): number[] => {
    const most = Math.max(0, ...values);
    return values.map((value) => (most ? Math.round((value / most) * height * 10) / 10 : 0));
};
