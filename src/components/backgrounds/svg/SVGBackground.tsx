import './bck.scss';

// A copy of the transparent logo with the green outline baked in: an <img> can't
// inherit the CSS `stroke` the old inline <svg> got from bck.scss.
const LOGO = '/images/menu-bg-black.svg';

/** Decorative floating-logo background. Purely visual, hidden from assistive tech. */
const SVGBackground = () => (
    <div className='mainContainer-bck' aria-hidden='true'>
        <div className='wrapper-bck'>
            <div className='wrap'>
                {Array.from({ length: 10 }, (_, x) => (
                    // Plain <img>: decorative, animated via CSS, no need for next/image optimisation.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        key={x}
                        className='svg'
                        src={LOGO}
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
