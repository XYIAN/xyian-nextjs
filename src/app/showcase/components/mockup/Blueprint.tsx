/** The first screen before any answer: a headline, some text, a button and a picture, as dashed lines. */
const Blueprint = () => (
    <svg className='idea-blueprint' viewBox='0 0 120 60' focusable='false'>
        <rect x='8' y='9' width='48' height='7' rx='2' />
        <rect x='8' y='22' width='58' height='3' rx='1.5' />
        <rect x='8' y='29' width='44' height='3' rx='1.5' />
        <rect x='8' y='40' width='30' height='11' rx='3' />
        <rect x='76' y='9' width='36' height='42' rx='3' />
        <path d='M76 9 112 51M112 9 76 51' />
    </svg>
);

export default Blueprint;
