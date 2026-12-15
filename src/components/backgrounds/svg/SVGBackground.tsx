import './bck.scss';

interface BckProps {
    style?: 'black' | 'white' | 'cyan';
}

// Copies of the transparent logos with the green outline baked in: an <img> can't
// inherit the CSS `stroke` the old inline <svg> got from bck.scss.
const LOGOS: Record<NonNullable<BckProps['style']>, string> = {
    white: '/images/menu-bg-white.svg',
    black: '/images/menu-bg-black.svg',
    cyan: '/images/menu-bg-cyan.svg',
};

/** Decorative floating-logo background. Purely visual, hidden from assistive tech. */
const SVGBackground = ({ style = 'black' }: BckProps) => (
    <div className='mainContainer-bck' aria-hidden='true'>
        <div className='wrapper-bck'>
            <div className='wrap'>
                {Array.from({ length: 10 }, (_, x) => (
                    // Plain <img>: decorative, animated via CSS, no need for next/image optimisation.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        key={x}
                        className='svg'
                        src={LOGOS[style]}
                        width={500}
                        height={500}
                        alt=''
                    />
                ))}
            </div>
        </div>
    </div>
);

export default SVGBackground;
