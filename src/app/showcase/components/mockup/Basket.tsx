/** An online shop's main part: two things to buy, and a basket that already holds one of them. */
const Basket = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 60' focusable='false'>
        {[8, 46].map((x) => (
            <g key={x}>
                <rect className='ink-soft' x={x} y='8' width='34' height='44' rx='4' />
                <rect className='ink-line' x={x + 4} y='12' width='26' height='18' rx='2' />
                <rect className='ink-bright' x={x + 4} y='34' width='18' height='3' rx='1.5' />
                <rect className='ink-accent' x={x + 4} y='42' width='12' height='5' rx='2.5' />
            </g>
        ))}
        <rect className='ink-field' x='86' y='8' width='26' height='44' rx='4' />
        <g>
            <path className='ink-stroke' d='M92 17l2.5-4.5M100 17l-2.5-4.5' />
            <path className='ink-bright' d='M89 17h14l-2 8.5h-10z' />
        </g>
        <circle className='ink-accent' cx='105' cy='15' r='3.5' />
        <rect className='ink-line' x='90' y='30' width='18' height='3' rx='1.5' />
        <rect className='ink-accent' x='90' y='40' width='18' height='7' rx='3' />
    </svg>
);

export default Basket;
