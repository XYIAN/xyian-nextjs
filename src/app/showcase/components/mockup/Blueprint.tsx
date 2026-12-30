import type { IdeaSlot } from '@/constants/ideaParts';

/** A place in the frame before an answer inks its part: the shapes to come, as dashed lines. */
const Blueprint = ({ slot }: { slot: IdeaSlot }) =>
    slot === 'main' ? (
        // The main part: one large box, crossed like a picture to come.
        <svg className='idea-blueprint' data-slot={slot} viewBox='0 0 120 60' focusable='false'>
            <rect x='8' y='6' width='104' height='48' rx='4' />
            <path d='M8 6 112 54M112 6 8 54' />
        </svg>
    ) : slot === 'first' ? (
        // The first screen: a headline, some text, a button and a picture.
        <svg className='idea-blueprint' data-slot={slot} viewBox='0 0 120 30' focusable='false'>
            <rect x='8' y='5' width='46' height='6' rx='2' />
            <rect x='8' y='15' width='58' height='3' rx='1.5' />
            <rect x='8' y='21' width='22' height='6' rx='3' />
            <rect x='84' y='3' width='28' height='24' rx='4' />
        </svg>
    ) : (
        // One more part: three boxes side by side.
        <svg className='idea-blueprint' data-slot={slot} viewBox='0 0 120 30' focusable='false'>
            {[8, 44, 80].map((x) => (
                <rect key={x} x={x} y='4' width='32' height='22' rx='3' />
            ))}
        </svg>
    );

export default Blueprint;
