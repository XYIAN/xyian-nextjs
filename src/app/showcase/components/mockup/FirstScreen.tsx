import type { ReactNode } from 'react';
import type { Mockup } from '@/lib/ideas';

/** One small picture for each answer to "What do you work with?". */
const PICTURES: Record<string, ReactNode> = {
    // A house with a door.
    homes: (
        <g>
            <path className='ink-bright' d='M98 7.5l8.5 7.5H104v7.5H92V15h-2.5z' />
            <rect className='ink-accent' x='96.5' y='17' width='3' height='5.5' />
        </g>
    ),
    // A heart.
    health: (
        <g>
            <path className='ink-accent' d='M98 22.5l-6.6-6.7a4.1 4.1 0 0 1 5.8-5.8l.8.8.8-.8a4.1 4.1 0 0 1 5.8 5.8z' />
        </g>
    ),
    // A steaming cup.
    food: (
        <g>
            <path className='ink-bright' d='M90.5 12h12v5.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z' />
            <path className='ink-stroke' d='M102.5 13.5H104a2.2 2.2 0 0 1 0 4.4h-1.5M94.5 9.5v-2.5M98.5 9.5v-2.5' />
        </g>
    ),
    // A painter's palette.
    creative: (
        <g>
            <circle className='ink-bright' cx='98' cy='15' r='8' />
            <circle className='ink-accent' cx='94.8' cy='12' r='1.9' />
            <circle className='ink-field' cx='100.8' cy='11.8' r='1.9' />
            <circle className='ink-line' cx='96' cy='18.4' r='1.9' />
        </g>
    ),
    // A star.
    other: (
        <g>
            <path
                className='ink-accent'
                d='M98 7l2 5.25 5.6.25-4.4 3.55 1.5 5.45L98 18.4l-4.7 3.1 1.5-5.45-4.4-3.55 5.6-.25z'
            />
        </g>
    ),
};

/** The picture alone, in its frame, for the inked first screen. */
export const SubjectPicture = ({ subject = 'other' }: { subject?: string }) => (
    <svg className='idea-picture' viewBox='84 3 28 24' aria-hidden='true' focusable='false'>
        <rect className='ink-soft' x='84' y='3' width='28' height='24' rx='4' />
        {PICTURES[subject] ?? PICTURES.other}
    </svg>
);

/** The first screen a customer sees: a headline, a line of text, a button, and a picture of the subject. */
const FirstScreen = ({ mockup: { subject = 'other' } }: { mockup: Mockup }) => (
    <svg className='idea-drawing' aria-hidden='true' data-subject={subject} viewBox='0 0 120 30' focusable='false'>
        <rect className='ink-bright' x='8' y='5' width='46' height='6' rx='2' />
        <rect className='ink-line' x='8' y='15' width='58' height='3' rx='1.5' />
        <rect className='ink-accent' x='8' y='21' width='22' height='6' rx='3' />
        <rect className='ink-soft' x='84' y='3' width='28' height='24' rx='4' />
        {PICTURES[subject] ?? PICTURES.other}
    </svg>
);

export default FirstScreen;
