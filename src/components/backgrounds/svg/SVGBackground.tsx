import './bck.scss';

interface BckProps {
    style?: 'black' | 'white' | 'cyan';
}

const LOGO_DIR = '/images/XYIAN LOGO_ALL_SVG/transparentbck';
const LOGOS: Record<NonNullable<BckProps['style']>, string> = {
    white: `${LOGO_DIR}/XYIAN_Primary.svg`,
    black: `${LOGO_DIR}/XYIAN_Secondary_t.svg`,
    cyan: `${LOGO_DIR}/XYIAN_cyan_t.svg`,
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
