import type { ComponentType, ReactNode } from 'react';
import type { IdeaPartId } from '@/constants/ideaParts';
import type { Mockup as MockupModel } from '@/lib/ideas';
import Basket from './mockup/Basket';
import Blueprint from './mockup/Blueprint';
import Enquiry from './mockup/Enquiry';
import TimePicker from './mockup/TimePicker';
import WorkQueue from './mockup/WorkQueue';

/** One drawing for every part. A part without one is a type error. */
const DRAWINGS: Record<IdeaPartId, ComponentType> = {
    enquiry: Enquiry,
    'time-picker': TimePicker,
    basket: Basket,
    'work-queue': WorkQueue,
};

interface MockupProps {
    mockup: MockupModel;
    /** Drawn in the frame beside the parts: the pieces a visitor adds. */
    children?: ReactNode;
}

/**
 * The frame of the visitor's project: a small window that starts as a blueprint and draws, inked, the
 * parts the mockup names. It decides nothing; `buildMockup` does. It is a drawing, so screen readers skip
 * it and hear the status line instead.
 */
const Mockup = ({ mockup, children }: MockupProps) => (
    <div
        className='idea-sketch'
        aria-hidden='true'
        data-stage={mockup.parts.length ? 'inked' : 'blueprint'}
    >
        <div className='idea-sketch__bar'>
            <span />
            <span />
            <span />
        </div>
        <div className='idea-sketch__body'>
            <div className='idea-sketch__parts'>
                {mockup.parts.length === 0 && <Blueprint />}
                {mockup.parts.map(({ id }) => {
                    const Drawing = DRAWINGS[id];
                    return <Drawing key={id} />;
                })}
            </div>
            <div className='idea-sketch__blocks'>{children}</div>
        </div>
    </div>
);

export default Mockup;
