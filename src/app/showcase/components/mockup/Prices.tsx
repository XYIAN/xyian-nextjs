/** A price list: three things on offer, each with its price, and one picked out. */
const Prices = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 30' focusable='false'>
        {[8, 44, 80].map((x, card) => (
            <g key={x}>
                <rect className='ink-soft' x={x} y='4' width='32' height='22' rx='3' />
                <rect className='ink-bright' x={x + 4} y='8.5' width='17' height='3' rx='1.5' />
                <rect className={card === 1 ? 'ink-accent' : 'ink-line'} x={x + 4} y='16' width='12' height='5.5' rx='2.75' />
            </g>
        ))}
    </svg>
);

export default Prices;
