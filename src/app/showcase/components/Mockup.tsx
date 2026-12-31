'use client';

import { useRef, useState, type ComponentType, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { IdeaExtraId } from '@/constants/ideaExtras';
import { IDEA_PAGE_WORDS } from '@/constants/ideaPages';
import type { IdeaPartId } from '@/constants/ideaParts';
import { IDEA_TASKS } from '@/constants/ideaTasks';
import { IDEA_KIND_WORDS, IDEA_PART_WORDS } from '@/constants/ideaWords';
import { mockupPages, pageOfExtras, pageOfSlot, pageSaid } from '@/lib/ideaPages';
import { ideaWords, pickOption } from '@/lib/ideaTask';
import type { Mockup as MockupModel } from '@/lib/ideas';
import Basket from './mockup/Basket';
import Blueprint from './mockup/Blueprint';
import Cards from './mockup/Cards';
import Enquiry from './mockup/Enquiry';
import Examples from './mockup/Examples';
import { AccountDrawing, ChartDrawing, HelperDrawing, ReceiptDrawing } from './mockup/ExtraDrawings';
import { AccountLive, ChartLive, HelperLive, ReceiptLive, type ExtraProps } from './mockup/extras';
import FirstScreen from './mockup/FirstScreen';
import PlaceMap from './mockup/PlaceMap';
import Prices from './mockup/Prices';
import TimePicker from './mockup/TimePicker';
import Timeline from './mockup/Timeline';
import WorkQueue from './mockup/WorkQueue';
import {
    BasketLive,
    CardsLive,
    ExamplesLive,
    FirstScreenLive,
    MapLive,
    OptionsLive,
    PricesLive,
    TimelineLive,
    WorkQueueLive,
} from './mockup/live';
import type { PartProps } from './mockup/types';

/**
 * Each part twice. Its drawing is its blueprint, as dashed lines, and its small inked look where the
 * mockup is pinned. Its inked part has the words and, for a main part, the task. A part without both
 * is a type error.
 */
const PARTS: Record<IdeaPartId, { Drawing: ComponentType<{ mockup: MockupModel }>; Inked: ComponentType<PartProps> }> = {
    'first-screen': { Drawing: FirstScreen, Inked: FirstScreenLive },
    cards: { Drawing: Cards, Inked: CardsLive },
    enquiry: { Drawing: Enquiry, Inked: OptionsLive },
    'time-picker': { Drawing: TimePicker, Inked: OptionsLive },
    basket: { Drawing: Basket, Inked: BasketLive },
    'work-queue': { Drawing: WorkQueue, Inked: WorkQueueLive },
    prices: { Drawing: Prices, Inked: PricesLive },
    timeline: { Drawing: Timeline, Inked: TimelineLive },
    map: { Drawing: PlaceMap, Inked: MapLive },
    examples: { Drawing: Examples, Inked: ExamplesLive },
};

/** Each extra twice, like a part: its drawing for the owner's blueprint view, and what it shows with words. */
const EXTRAS: Record<IdeaExtraId, { Drawing: ComponentType; Inked: ComponentType<ExtraProps> }> = {
    account: { Drawing: AccountDrawing, Inked: AccountLive },
    chart: { Drawing: ChartDrawing, Inked: ChartLive },
    receipt: { Drawing: ReceiptDrawing, Inked: ReceiptLive },
    helper: { Drawing: HelperDrawing, Inked: HelperLive },
};

const NOTHING: readonly number[] = [];
const SILENT = () => {};

/** What is inked in the frame: its parts and its extras, by id. */
const inkedIn = (mockup: MockupModel): string[] => [
    ...mockup.parts.map(({ id }) => id),
    ...mockup.extras.filter(({ inked }) => inked).map(({ extra }) => extra.id),
];

interface MockupProps {
    mockup: MockupModel;
    /** The business name the visitor typed, tidied. Shown in the window; missing until there is one. */
    name?: string;
    /** Says what a touch in the mockup changed, in the page's status line. */
    onSay?: (said: string) => void;
    /** Drawn in the frame beside the parts: the pieces a visitor adds. */
    children?: ReactNode;
}

/**
 * The frame of the visitor's project: a small window with a place for each part. A place is a
 * blueprint until an answer inks its part. What goes where is decided by `buildMockup`, not here.
 *
 * The visitor's business name is shown in the window when there is one. It comes in as it is typed and
 * is kept nowhere here.
 *
 * It also holds what the visitor picks in the kind's task. That lives here and nowhere else: it is
 * never in the address, an email or a request, and it starts afresh when the kind changes.
 *
 * The extras that are switched on come after the parts. They are samples, and none replaces a part.
 *
 * With more than one page chosen, its tabs switch pages. A place that is not on the open page is hidden,
 * not taken away, so what a visitor picked or opened there is as they left it on the way back. Which
 * page is open lives here too, and is in no address.
 */
const Mockup = ({ mockup, name, onSay = SILENT, children }: MockupProps) => {
    const [tried, setTried] = useState<{ kind?: string; picked: readonly number[] }>({ picked: NOTHING });
    const [opened, setOpened] = useState(() => ({ page: 0, inked: inkedIn(mockup) }));
    const frame = useRef<HTMLDivElement>(null);

    const pages = mockupPages(mockup);
    const inked = inkedIn(mockup);
    // A part or an extra that has just been inked is shown: its page opens. Worked out while drawing,
    // as the task's picks are, so the frame is never drawn on the wrong page first.
    const added = inked.find((id) => !opened.inked.includes(id));
    const addedPart = mockup.parts.find(({ id }) => id === added);
    const addedPage = addedPart ? pageOfSlot(pages, addedPart.slot) : added ? pageOfExtras(pages) : -1;
    const page = Math.min(addedPage >= 0 ? addedPage : opened.page, Math.max(pages.length - 1, 0));
    if (page !== opened.page || inked.join() !== opened.inked.join()) setOpened({ page, inked });

    const onPage = (at: number) => !pages.length || at === page;
    const showPage = (at: number) => {
        // Drawn at once, so that what is on the page can take focus straight after.
        flushSync(() => setOpened({ page: at, inked }));
        onSay(pageSaid(pages, at));
    };
    const empty =
        pages.length > 0 &&
        !mockup.places.some(({ slot }) => pages[page].slots.includes(slot)) &&
        !(pages[page].extras && mockup.extras.length);

    const kind = mockup.kind?.id;
    const task = IDEA_TASKS.find(({ part }) => mockup.parts.some(({ id }) => id === part));
    const picked = tried.kind === kind ? tried.picked : NOTHING;

    const part: PartProps = {
        mockup,
        words: ideaWords(mockup.subject),
        kindWords: kind ? IDEA_KIND_WORDS[kind] : undefined,
        task,
        picked,
        onPick: (option) => task && setTried({ kind, picked: pickOption(picked, option, task.many) }),
        onSay,
        onStart: () => {
            // The task may be on another page: that page opens first.
            const taskPage = pageOfSlot(pages, 'main');
            if (taskPage >= 0 && taskPage !== page) showPage(taskPage);
            const group = frame.current?.querySelector<HTMLElement>('.idea-task');
            group?.focus();
            group?.scrollIntoView?.({ block: 'nearest' });
        },
    };

    return (
        <figure className='idea-frame'>
            {/* Outside the frame, so it is not taken for a part of the visitor's site. */}
            <figcaption className='idea-frame__label'>{IDEA_PART_WORDS.sketch}</figcaption>
            <div
                ref={frame}
                className='idea-sketch'
                data-stage={mockup.finished ? 'finished' : mockup.parts.length ? 'inked' : 'blueprint'}
                data-mood={mockup.mood}
            >
                <div className='idea-sketch__bar' aria-hidden='true'>
                    <span />
                    <span />
                    <span />
                </div>
                {/* The visitor's own business name, where a site carries its name. Text, never markup. */}
                {name && <p className='idea-sketch__brand'>{name}</p>}
                {/* The tabs as a drawing: all there is of them where the mockup is small. */}
                {mockup.tabs > 0 && (
                    <div className='idea-sketch__tabs' aria-hidden='true' data-pages={pages.length > 0 || undefined}>
                        {Array.from({ length: mockup.tabs }, (_, tab) => (
                            <span key={tab} data-open={tab === page || undefined} />
                        ))}
                    </div>
                )}
                {/* The tabs to press, where there is room for words. */}
                {pages.length > 0 && (
                    <div className='idea-pages' role='group' aria-label={IDEA_PAGE_WORDS.group}>
                        {pages.map(({ label }, at) => (
                            <button
                                key={label}
                                type='button'
                                className='idea-page'
                                aria-current={at === page ? 'page' : undefined}
                                onClick={() => showPage(at)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                )}
                <div className='idea-sketch__body'>
                    <div className='idea-sketch__parts'>
                        {mockup.places.map(({ slot, part: planned, inked }) => {
                            const hidden = !onPage(pageOfSlot(pages, slot));
                            if (!planned) {
                                return (
                                    <div key={slot} className='idea-blueprint' data-slot={slot} hidden={hidden}>
                                        <Blueprint slot={slot} />
                                    </div>
                                );
                            }
                            const { Drawing, Inked } = PARTS[planned.id];
                            return inked ? (
                                <div key={planned.id} className='idea-part' data-part={planned.id} hidden={hidden}>
                                    <Drawing mockup={mockup} />
                                    <div className='idea-live'>
                                        <Inked {...part} />
                                    </div>
                                </div>
                            ) : (
                                <div key={slot} className='idea-blueprint' data-slot={slot} data-plan={planned.id} hidden={hidden}>
                                    <Drawing mockup={mockup} />
                                </div>
                            );
                        })}
                        {mockup.extras.map(({ extra, inked }) => {
                            const { Drawing, Inked } = EXTRAS[extra.id];
                            const hidden = !onPage(pageOfExtras(pages));
                            return inked ? (
                                <div key={extra.id} className='idea-part' data-extra={extra.id} hidden={hidden}>
                                    <Drawing />
                                    <div className='idea-live'>
                                        <Inked words={part.words} />
                                    </div>
                                </div>
                            ) : (
                                <div
                                    key={extra.id}
                                    className='idea-blueprint'
                                    data-slot='extra'
                                    data-plan={extra.id}
                                    hidden={hidden}
                                >
                                    <Drawing />
                                </div>
                            );
                        })}
                        {empty && (
                            <div className='idea-live'>
                                <p>{IDEA_PAGE_WORDS.empty}</p>
                            </div>
                        )}
                    </div>
                    <div className='idea-sketch__blocks'>{children}</div>
                </div>
            </div>
        </figure>
    );
};

export default Mockup;
