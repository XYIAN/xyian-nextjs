/** A web app's main part: a menu, a count, and a list of work with the first item ticked off. */
const WorkQueue = () => (
    <svg className='idea-part' data-part='work-queue' viewBox='0 0 120 60' focusable='false'>
        <rect className='ink-soft' x='8' y='7' width='16' height='46' rx='3' />
        <rect className='ink-bright' x='30' y='8' width='34' height='6' rx='2' />
        <rect className='ink-accent' x='92' y='7' width='20' height='8' rx='4' />
        {[20, 31, 42].map((y, row) => (
            <g key={y}>
                <rect className='ink-field' x='30' y={y} width='82' height='9' rx='2' />
                <rect className={row === 0 ? 'ink-accent' : 'ink-line'} x='33' y={y + 2.5} width='4' height='4' rx='1' />
                <rect className='ink-line' x='41' y={y + 3} width={row === 1 ? 52 : 40} height='3' rx='1.5' />
            </g>
        ))}
    </svg>
);

export default WorkQueue;
