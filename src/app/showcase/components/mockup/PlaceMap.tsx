/** The map itself: two roads and a pin where the business is. */
const ROADS = (
    <>
        <rect className='ink-soft' x='8' y='4' width='68' height='22' rx='3' />
        <path className='ink-stroke' d='M10 19h64M34 6v18' />
        <path className='ink-accent' d='M54 6.5a4.6 4.6 0 0 1 4.6 4.6c0 3.3-4.6 8.4-4.6 8.4s-4.6-5.1-4.6-8.4A4.6 4.6 0 0 1 54 6.5z' />
    </>
);

/** The map alone, for the inked part, which writes the hours in words. */
export const MapPicture = () => (
    <svg className='idea-picture' viewBox='8 4 68 22' aria-hidden='true' focusable='false'>
        {ROADS}
    </svg>
);

/** A map: two roads, a pin where the business is, and its opening hours beside it. */
const PlaceMap = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 30' focusable='false'>
        {ROADS}
        <rect className='ink-bright' x='84' y='7' width='26' height='3' rx='1.5' />
        <rect className='ink-line' x='84' y='13.5' width='19' height='3' rx='1.5' />
        <rect className='ink-line' x='84' y='20' width='22' height='3' rx='1.5' />
    </svg>
);

export default PlaceMap;
