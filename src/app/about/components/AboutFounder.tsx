import { FOUNDER_STORY } from '@/constants/ABOUT_US';

const AboutFounder = () => {
    return (
        <section
            aria-labelledby='founder-heading'
            className='text-center py-6 px-4 mx-auto'
            style={{ maxWidth: '48rem' }}
        >
            <h2 id='founder-heading'>Who&apos;s behind XYS</h2>
            <p className='text-lg leading-relaxed'>{FOUNDER_STORY}</p>
        </section>
    );
};

export default AboutFounder;
