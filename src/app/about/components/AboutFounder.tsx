import { FOUNDER_STORY } from '@/constants/ABOUT_US';

const AboutFounder = () => {
    return (
        <section
            aria-labelledby='founder-heading'
            className='about-founder text-center py-6 px-4 mx-auto'
        >
            <h2 id='founder-heading'>Who&apos;s behind XYS</h2>
            <p className='text-lg leading-relaxed'>{FOUNDER_STORY}</p>
        </section>
    );
};

export default AboutFounder;
