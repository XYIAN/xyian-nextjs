/** Examples of the work: four pictures in a row, the first one in view. */
const Examples = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 30' focusable='false'>
        {[8, 35, 62, 89].map((x, picture) => (
            <g key={x}>
                <rect className='ink-soft' x={x} y='4' width='23' height='22' rx='3' />
                <path className={picture === 0 ? 'ink-accent' : 'ink-line'} d={`M${x + 3} 22.5l5-8 4 4.5 3-3 4.5 6.5z`} />
                <circle className='ink-bright' cx={x + 17} cy='9.5' r='2' />
            </g>
        ))}
    </svg>
);

export default Examples;
