// The four extras as shapes: what each looks like as a blueprint, in the owner's view.

/** A sample account: a person, and two lines about them. */
export const AccountDrawing = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 30' focusable='false'>
        <circle className='ink-accent' cx='20' cy='11' r='5' />
        <path className='ink-accent' d='M10 26a10 8 0 0 1 20 0z' />
        <rect className='ink-bright' x='40' y='7' width='40' height='4' rx='2' />
        <rect className='ink-line' x='40' y='15' width='62' height='3' rx='1.5' />
        <rect className='ink-line' x='40' y='21.5' width='50' height='3' rx='1.5' />
    </svg>
);

/** A chart: four bars on a line, the last one picked out. */
export const ChartDrawing = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 30' focusable='false'>
        <rect className='ink-bright' x='22' y='14' width='14' height='11' rx='2' />
        <rect className='ink-bright' x='43' y='9' width='14' height='16' rx='2' />
        <rect className='ink-bright' x='64' y='11.5' width='14' height='13.5' rx='2' />
        <rect className='ink-accent' x='85' y='5' width='14' height='20' rx='2' />
        <path className='ink-stroke' d='M14 26h92' />
    </svg>
);

/** A receipt: a slip with two lines and a total. */
export const ReceiptDrawing = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 30' focusable='false'>
        <rect className='ink-soft' x='34' y='3' width='52' height='24' rx='3' />
        <rect className='ink-line' x='40' y='8' width='26' height='3' rx='1.5' />
        <rect className='ink-line' x='40' y='14' width='20' height='3' rx='1.5' />
        <rect className='ink-bright' x='70' y='8' width='10' height='3' rx='1.5' />
        <rect className='ink-bright' x='70' y='14' width='10' height='3' rx='1.5' />
        <rect className='ink-accent' x='62' y='20' width='18' height='4' rx='2' />
    </svg>
);

/** AI help: a question, and a written answer under it. */
export const HelperDrawing = () => (
    <svg className='idea-drawing' aria-hidden='true' viewBox='0 0 120 30' focusable='false'>
        <rect className='ink-soft' x='10' y='4' width='46' height='10' rx='5' />
        <rect className='ink-line' x='16' y='7.5' width='30' height='3' rx='1.5' />
        <rect className='ink-accent' x='52' y='16' width='58' height='10' rx='5' />
        <rect className='ink-bright' x='58' y='19.5' width='40' height='3' rx='1.5' />
    </svg>
);
