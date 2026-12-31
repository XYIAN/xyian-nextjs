import { useId, useState, type ReactNode } from 'react';
import { IDEA_REVIEWS } from '@/constants/ideaPages';
import type { IdeaTask } from '@/constants/ideaTasks';
import { IDEA_PART_WORDS, IDEA_TIMELINE, type IdeaThing } from '@/constants/ideaWords';
import { cardSaid, nextReview, reviewSaid } from '@/lib/ideaPages';
import { taskOptions, taskResult } from '@/lib/ideaTask';
import { SubjectPicture } from './FirstScreen';
import { MapPicture } from './PlaceMap';
import type { PartProps } from './types';

// The inked parts: what a place in the frame shows once its answer is in and there is room for words.
// Every word comes from the lists in constants/. Titles are plain text, so the page keeps its own outline.

const price = (dollars: number) => `$${dollars}`;

/** A part's title, with a mark beside it when what follows is made up. */
export const Title = ({ children, sample }: { children: ReactNode; sample?: string }) => (
    <p className='idea-live__title'>
        {children}
        {sample && <span className='idea-sample'>{sample}</span>}
    </p>
);

interface ThingsProps {
    things: IdeaThing[];
    onSay: (said: string) => void;
    /** Adds a control to each card. */
    action?: (thing: IdeaThing, at: number) => ReactNode;
}

/**
 * The three things on offer, side by side. A card's name is a button: it opens the card to a sample
 * line about the thing, under the row, and closes it again. One card is open at a time. Which one
 * lives here, in the page's memory.
 */
/** Where the last word of a name starts. That word and the arrow are kept on one line. */
const lastWord = (name: string) => name.lastIndexOf(' ') + 1;

const Things = ({ things, onSay, action }: ThingsProps) => {
    const [open, setOpen] = useState<number>();
    const about = useId();
    const shown = open === undefined ? undefined : things[open];
    return (
        <>
            <ul className='idea-cards'>
                {things.map((thing, at) => (
                    <li key={thing.name} className='idea-card'>
                        <button
                            type='button'
                            className='idea-card__name'
                            aria-expanded={open === at}
                            aria-controls={about}
                            onClick={() => {
                                setOpen(open === at ? undefined : at);
                                onSay(cardSaid(thing.name, open !== at));
                            }}
                        >
                            {thing.name.slice(0, lastWord(thing.name))}
                            <span className='idea-card__last'>
                                {thing.name.slice(lastWord(thing.name))}
                                <svg className='idea-card__mark' viewBox='0 0 10 10' aria-hidden='true' focusable='false'>
                                    <path d='M2 3.5l3 3 3-3' />
                                </svg>
                            </span>
                        </button>
                        <span>{price(thing.price)}</span>
                        {action?.(thing, at)}
                    </li>
                ))}
            </ul>
            <div className='idea-card-about' id={about} hidden={!shown}>
                {shown && (
                    <>
                        <Title sample={IDEA_PART_WORDS.sampleDetails}>{shown.name}</Title>
                        <p>{shown.about}</p>
                        <p className='idea-note'>{IDEA_PART_WORDS.cardNote}</p>
                    </>
                )}
            </div>
        </>
    );
};

/** A task's controls, named as a group, and a line that says what the last pick did. */
const Task = ({ task, result, children }: { task: IdeaTask; result: string; children: ReactNode }) => {
    const label = useId();
    return (
        // It takes focus when the first screen's button leads here.
        <div className='idea-task' role='group' aria-labelledby={label} tabIndex={-1}>
            <p className='idea-task__label' id={label}>
                {task.label}
            </p>
            {children}
            <p className='idea-task__result' aria-live='polite'>
                {result}
            </p>
        </div>
    );
};

export const FirstScreenLive = ({ mockup, words, kindWords, task, onStart }: PartProps) => (
    <div className='idea-hero'>
        <div>
            <p className='idea-hero__headline'>{words.headline}</p>
            <p className='idea-hero__line'>{words.line}</p>
            {kindWords && task && (
                <button type='button' className='idea-button' onClick={onStart}>
                    {kindWords.action}
                </button>
            )}
        </div>
        <SubjectPicture subject={mockup.subject} />
    </div>
);

export const CardsLive = ({ words, kindWords, onSay }: PartProps) => (
    <>
        <Title sample={IDEA_PART_WORDS.samplePrices}>{kindWords?.cards}</Title>
        <Things things={words.things} onSay={onSay} />
    </>
);

/** Pick one of a few: a topic to ask about, or a time to book. Pressing it again unpicks it. */
export const OptionsLive = ({ words, kindWords, task, picked, onPick }: PartProps) =>
    task ? (
        <>
            <Title>{kindWords?.main}</Title>
            <Task task={task} result={taskResult(task, words, picked)}>
                <div className='idea-options'>
                    {taskOptions(task, words).map((option, at) => (
                        <button
                            key={option}
                            type='button'
                            className='idea-option'
                            aria-pressed={picked.includes(at)}
                            onClick={() => onPick(at)}
                        >
                            {option}
                        </button>
                    ))}
                </div>
            </Task>
        </>
    ) : null;

/** The products, each with a button that adds it to the basket or takes it out again. */
export const BasketLive = ({ words, kindWords, task, picked, onPick, onSay }: PartProps) =>
    task ? (
        <>
            <Title sample={IDEA_PART_WORDS.samplePrices}>{kindWords?.main}</Title>
            <Task task={task} result={taskResult(task, words, picked)}>
                <Things
                    things={words.things}
                    onSay={onSay}
                    action={({ name }, at) => {
                        const verb = picked.includes(at) ? 'Remove' : 'Add';
                        return (
                            <button
                                type='button'
                                className='idea-option'
                                data-picked={picked.includes(at) || undefined}
                                aria-label={`${verb} ${name}`}
                                onClick={() => onPick(at)}
                            >
                                {verb}
                            </button>
                        );
                    }}
                />
            </Task>
        </>
    ) : null;

/** The work in hand, each job with a box to tick when it is done. */
export const WorkQueueLive = ({ words, kindWords, task, picked, onPick }: PartProps) =>
    task ? (
        <>
            <Title>{kindWords?.main}</Title>
            <Task task={task} result={taskResult(task, words, picked)}>
                <ul className='idea-queue'>
                    {words.things.map(({ name }, at) => (
                        <li key={name}>
                            <label className='idea-check'>
                                <input type='checkbox' checked={picked.includes(at)} onChange={() => onPick(at)} />
                                <span>{name}</span>
                            </label>
                        </li>
                    ))}
                </ul>
            </Task>
        </>
    ) : null;

export const PricesLive = ({ words }: PartProps) => (
    <>
        <Title sample={IDEA_PART_WORDS.samplePrices}>{IDEA_PART_WORDS.prices}</Title>
        <dl className='idea-prices'>
            {words.things.map((thing) => (
                <div key={thing.name}>
                    <dt>{thing.name}</dt>
                    <dd>{price(thing.price)}</dd>
                </div>
            ))}
        </dl>
    </>
);

export const TimelineLive = () => (
    <>
        <Title sample={IDEA_PART_WORDS.sampleTimeline}>{IDEA_PART_WORDS.timeline}</Title>
        <ol className='idea-timeline'>
            {IDEA_TIMELINE.map(([when, what]) => (
                <li key={when}>
                    <span>{when}</span>
                    {what}
                </li>
            ))}
        </ol>
    </>
);

export const MapLive = () => (
    <>
        <Title>{IDEA_PART_WORDS.map}</Title>
        <div className='idea-map'>
            <MapPicture />
            <p>{IDEA_PART_WORDS.hours}</p>
        </div>
    </>
);

export const ExamplesLive = ({ words, onSay }: PartProps) => {
    // Which sample review is shown. It lives here, in the page's memory.
    const [review, setReview] = useState(0);
    return (
        <>
            <Title>{IDEA_PART_WORDS.examples}</Title>
            <ul className='idea-examples'>
                {words.things.map(({ name }) => (
                    <li key={name}>
                        <svg className='idea-picture' viewBox='0 0 23 16' aria-hidden='true' focusable='false'>
                            <rect className='ink-soft' width='23' height='16' rx='3' />
                            <path className='ink-accent' d='M3 13.5l5-7 4 4 3-2.5 4.5 5.5z' />
                            <circle className='ink-bright' cx='17' cy='4.5' r='2' />
                        </svg>
                        {name}
                    </li>
                ))}
            </ul>
            <div className='idea-review'>
                <p>
                    &ldquo;{IDEA_REVIEWS[review]}&rdquo;
                    <span className='idea-sample'>{IDEA_PART_WORDS.sampleReview}</span>
                </p>
                <button
                    type='button'
                    className='idea-option'
                    onClick={() => {
                        const next = nextReview(review, IDEA_REVIEWS.length);
                        setReview(next);
                        onSay(reviewSaid(next, IDEA_REVIEWS.length));
                    }}
                >
                    {IDEA_PART_WORDS.nextReview}
                </button>
            </div>
        </>
    );
};
