import type { IdeaTask } from '@/constants/ideaTasks';
import type { IdeaKindWords, IdeaWords } from '@/constants/ideaWords';
import type { Mockup } from '@/lib/ideas';

/** What every inked part is given. Each takes what it needs. */
export interface PartProps {
    mockup: Mockup;
    /** The sample words of the subject. */
    words: IdeaWords;
    /** The words of the kind. Missing until the first question is answered. */
    kindWords?: IdeaKindWords;
    /** The kind's task, what is picked in it, and a press on one of its options. */
    task?: IdeaTask;
    picked: readonly number[];
    onPick: (option: number) => void;
    /** Leads to the task: the first screen's button asks for it. */
    onStart: () => void;
    /** Says what a touch changed, in the page's status line. */
    onSay: (said: string) => void;
}
