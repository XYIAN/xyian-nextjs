/** A row of cards: a title, and the three things on offer side by side. */
const Cards = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 24' focusable='false'>
        <rect className='ink-bright' x='8' y='2.5' width='30' height='3.5' rx='1.75' />
        {[8, 44, 80].map((x) => (
            <g key={x}>
                <rect className='ink-soft' x={x} y='9' width='32' height='12.5' rx='3' />
                <rect className='ink-line' x={x + 4} y='13.5' width='20' height='3' rx='1.5' />
            </g>
        ))}
    </svg>
);

export default Cards;
