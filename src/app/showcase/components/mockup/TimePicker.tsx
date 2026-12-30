const DAYS = [8, 29.5, 51, 72.5, 94];
const SLOTS = [
    [8, 32],
    [44, 32],
    [80, 32],
    [8, 44],
    [44, 44],
    [80, 44],
];

/** A booking site's main part: a row of days, the times below it, and one of each picked. */
const TimePicker = () => (
    <svg className='idea-part' data-part='time-picker' viewBox='0 0 120 60' focusable='false'>
        <rect className='ink-bright' x='8' y='7' width='40' height='6' rx='2' />
        {DAYS.map((x, day) => (
            <rect key={x} className={day === 2 ? 'ink-accent' : 'ink-soft'} x={x} y='18' width='18' height='9' rx='4.5' />
        ))}
        {SLOTS.map(([x, y], slot) => (
            <rect key={`${x} ${y}`} className={slot === 1 ? 'ink-accent' : 'ink-field'} x={x} y={y} width='32' height='9' rx='2' />
        ))}
    </svg>
);

export default TimePicker;
