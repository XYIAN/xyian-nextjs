const STEPS = [16, 45, 75, 104];

/** A timeline: four steps on a line, the first two done. */
const Timeline = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 30' focusable='false'>
        <rect className='ink-line' x='16' y='11' width='88' height='2' rx='1' />
        {STEPS.map((x, step) => (
            <g key={x}>
                <circle className={step < 2 ? 'ink-accent' : 'ink-soft'} cx={x} cy='12' r='5' />
                <rect className={step < 2 ? 'ink-bright' : 'ink-line'} x={x - 8} y='21' width='16' height='3' rx='1.5' />
            </g>
        ))}
    </svg>
);

export default Timeline;
