import type { ComponentType, ReactNode } from 'react';
import { IDEA_SLOTS, type IdeaPartId } from '@/constants/ideaParts';
import type { Mockup as MockupModel } from '@/lib/ideas';
import Basket from './mockup/Basket';
import Blueprint from './mockup/Blueprint';
import Enquiry from './mockup/Enquiry';
import Examples from './mockup/Examples';
import FirstScreen from './mockup/FirstScreen';
import PlaceMap from './mockup/PlaceMap';
import Prices from './mockup/Prices';
import TimePicker from './mockup/TimePicker';
import Timeline from './mockup/Timeline';
import WorkQueue from './mockup/WorkQueue';

/** One drawing for every part. A part without one is a type error. */
const DRAWINGS: Record<IdeaPartId, ComponentType<{ mockup: MockupModel }>> = {
    'first-screen': FirstScreen,
    enquiry: Enquiry,
    'time-picker': TimePicker,
    basket: Basket,
    'work-queue': WorkQueue,
    prices: Prices,
    timeline: Timeline,
    map: PlaceMap,
    examples: Examples,
};

interface MockupProps {
    mockup: MockupModel;
    /** Drawn in the frame beside the parts: the pieces a visitor adds. */
    children?: ReactNode;
}

/**
 * The frame of the visitor's project: a small window with a place for each part. A place is a dashed
 * outline until an answer inks its part. It decides nothing; `buildMockup` does. It is a drawing, so
 * screen readers skip it and hear the status line instead.
 */
const Mockup = ({ mockup, children }: MockupProps) => (
    <div
        className='idea-sketch'
        aria-hidden='true'
        data-stage={mockup.finished ? 'finished' : mockup.parts.length ? 'inked' : 'blueprint'}
        data-mood={mockup.mood}
    >
        <div className='idea-sketch__bar'>
            <span />
            <span />
            <span />
        </div>
        {mockup.tabs > 0 && (
            <div className='idea-sketch__tabs'>
                {Array.from({ length: mockup.tabs }, (_, tab) => (
                    <span key={tab} />
                ))}
            </div>
        )}
        <div className='idea-sketch__body'>
            <div className='idea-sketch__parts'>
                {IDEA_SLOTS.map((slot) => {
                    const part = mockup.parts.find((part) => part.slot === slot);
                    if (!part) return <Blueprint key={slot} slot={slot} />;
                    const Drawing = DRAWINGS[part.id];
                    return <Drawing key={part.id} mockup={mockup} />;
                })}
            </div>
            <div className='idea-sketch__blocks'>{children}</div>
        </div>
    </div>
);

export default Mockup;
