/**
 * A place in the frame that no answer has named a part for yet, as dashed lines. A place whose part is
 * known is drawn with that part's own shapes instead.
 */
const Blueprint = ({ slot }: { slot: string }) =>
    slot === 'main' ? (
        // The main part: one large box, crossed like a picture to come.
        <svg viewBox='0 0 120 60' aria-hidden='true' focusable='false'>
            <rect x='8' y='6' width='104' height='48' rx='4' />
            <path d='M8 6 112 54M112 6 8 54' />
        </svg>
    ) : (
        // One more part: three boxes side by side.
        <svg viewBox='0 0 120 30' aria-hidden='true' focusable='false'>
            {[8, 44, 80].map((x) => (
                <rect key={x} x={x} y='4' width='32' height='22' rx='3' />
            ))}
        </svg>
    );

export default Blueprint;
