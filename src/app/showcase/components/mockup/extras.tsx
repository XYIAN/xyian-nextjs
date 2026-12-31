import { useId, useState } from 'react';
import { IDEA_CHART, IDEA_EXTRA_WORDS, IDEA_HELPER_QUESTIONS } from '@/constants/ideaExtras';
import type { IdeaWords } from '@/constants/ideaWords';
import { accountLines, chartBars, helperResult, receiptOf } from '@/lib/ideaExtras';
import { Title } from './live';

// The four extras with their words. Each is a sample and says so beside its title. None has a field:
// nothing can be typed into an account, a receipt or AI help, and nothing here leaves the page.

export interface ExtraProps {
    /** The sample words of the subject. */
    words: IdeaWords;
}

const { account, chart, receipt, helper } = IDEA_EXTRA_WORDS;
const CHART_HEIGHT = 20;

export const AccountLive = ({ words }: ExtraProps) => (
    <>
        <Title sample={account.sample}>{account.title}</Title>
        <div className='idea-account'>
            <svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
                <circle className='ink-soft' cx='12' cy='12' r='12' />
                <circle className='ink-accent' cx='12' cy='9.5' r='4' />
                <path className='ink-accent' d='M4.5 20.5a7.5 6.5 0 0 1 15 0z' />
            </svg>
            <div>
                <p className='idea-account__who'>{account.who}</p>
                <dl className='idea-prices'>
                    {accountLines(words).map(([label, value]) => (
                        <div key={label}>
                            <dt>{label}</dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
        <p className='idea-note'>{account.note}</p>
    </>
);

/** The bars are a drawing; the same numbers are written under them, so they can be read. */
export const ChartLive = () => {
    const bars = chartBars(
        IDEA_CHART.map(([, count]) => count),
        CHART_HEIGHT
    );
    return (
        <>
            <Title sample={chart.sample}>{chart.title}</Title>
            <div className='idea-chart'>
                <p>{chart.unit}</p>
                <svg viewBox='0 0 100 24' aria-hidden='true' focusable='false' preserveAspectRatio='none'>
                    {bars.map((height, at) => (
                        <rect
                            key={IDEA_CHART[at][0]}
                            className={at === bars.length - 1 ? 'ink-accent' : 'ink-bright'}
                            x={at * 25 + 4}
                            y={CHART_HEIGHT + 2 - height}
                            width='17'
                            height={height}
                            rx='2'
                        />
                    ))}
                    <path className='ink-stroke' d='M1 23h98' />
                </svg>
                <ol>
                    {IDEA_CHART.map(([week, count]) => (
                        <li key={week}>
                            <span>{week}</span>
                            {count}
                        </li>
                    ))}
                </ol>
            </div>
        </>
    );
};

/** What a payment leaves behind. It shows a result only: there is no card field, and nothing to press. */
export const ReceiptLive = ({ words }: ExtraProps) => {
    const { lines, total } = receiptOf(words);
    return (
        <>
            <Title sample={receipt.sample}>{receipt.title}</Title>
            <dl className='idea-prices idea-receipt'>
                {lines.map(({ name, price }) => (
                    <div key={name}>
                        <dt>{name}</dt>
                        <dd>${price}</dd>
                    </div>
                ))}
                <div className='idea-receipt__total'>
                    <dt>{receipt.total}</dt>
                    <dd>${total}</dd>
                </div>
            </dl>
            <p className='idea-note'>{receipt.note}</p>
        </>
    );
};

/**
 * AI help as a scripted demo: three prepared questions, each with an answer written ahead of time.
 * A question is a button. There is no field, so nothing can be typed, and no model is asked anything.
 * Which question is picked lives here, in the page's memory, and pressing it again takes the answer away.
 */
export const HelperLive = ({ words }: ExtraProps) => {
    const [asked, setAsked] = useState<number>();
    const label = useId();
    return (
        <>
            <Title sample={helper.sample}>{helper.title}</Title>
            <div className='idea-task' role='group' aria-labelledby={label}>
                <p className='idea-task__label' id={label}>
                    {helper.label}
                </p>
                <div className='idea-options'>
                    {IDEA_HELPER_QUESTIONS.map((question, at) => (
                        <button
                            key={question}
                            type='button'
                            className='idea-option'
                            aria-pressed={asked === at}
                            onClick={() => setAsked(asked === at ? undefined : at)}
                        >
                            {question}
                        </button>
                    ))}
                </div>
                <p className='idea-task__result' aria-live='polite'>
                    {helperResult(asked, words)}
                </p>
            </div>
            <p className='idea-note'>{helper.note}</p>
        </>
    );
};
