import { IDEA_TIMES, type IdeaTask } from '@/constants/ideaTasks';
import { IDEA_WORDS, type IdeaWords } from '@/constants/ideaWords';

/** The words for a subject. Until one is chosen, and for one that is not on the list: those of "something else". */
export const ideaWords = (subject?: string): IdeaWords =>
    (subject && Object.hasOwn(IDEA_WORDS, subject) ? IDEA_WORDS[subject] : undefined) ?? IDEA_WORDS.other;

/** What a task offers to pick from: the times for a booking, the subject's three things for the others. */
export const taskOptions = ({ part }: IdeaTask, { things }: IdeaWords): string[] =>
    part === 'time-picker' ? IDEA_TIMES : things.map(({ name }) => name);

/**
 * The picks after one more press on an option. A press on a picked option undoes it. Where only one
 * fits, a new pick takes the last one's place. Nothing here is kept or sent: it lives in the page's memory.
 */
export const pickOption = (picked: readonly number[], option: number, many: boolean): number[] =>
    picked.includes(option)
        ? picked.filter((other) => other !== option)
        : many
          ? [...picked, option].sort((a, b) => a - b)
          : [option];

/** What the task says about the picks. Every made-up message, ticket and total is called a sample. */
export const taskResult = (task: IdeaTask, words: IdeaWords, picked: readonly number[]): string => {
    const options = taskOptions(task, words);
    const chosen = picked.filter((option) => option in options);
    if (!chosen.length) return task.idle;
    switch (task.part) {
        case 'enquiry':
            return `Sample message: "Hello, I would like to ask about ${options[chosen[0]]}." Nothing is sent.`;
        case 'time-picker':
            return `Sample ticket: ${options[chosen[0]]}. Nothing is booked.`;
        case 'basket': {
            const total = chosen.reduce((sum, option) => sum + words.things[option].price, 0);
            return `${chosen.length} ${chosen.length === 1 ? 'item' : 'items'} in the basket. Sample total: $${total}.`;
        }
        default:
            return `${chosen.length} of ${options.length} done.`;
    }
};
