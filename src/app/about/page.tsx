import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import { XYSToTop } from '@/components/XYSToTop';
import { ABOUT_US_SPLIT } from '@/constants/ABOUT_US';
import AboutUsDynamic from './components/AboutUsDynamic';
import AboutUsTitle from './components/AboutUsTitle';
import AboutFounder from './components/AboutFounder';
import AboutFooter from './components/AboutFooter';

export const metadata: Metadata = pageMetadata({
    title: 'About',
    description:
        'XYIAN Software builds custom web, mobile and AI solutions for small businesses.',
    path: '/about',
});

const AboutXYS = () => {
    return (
        <main className='flex flex-column'>
            <AboutUsTitle />
            <div>
                <AboutUsDynamic data={ABOUT_US_SPLIT} />
            </div>
            <AboutFounder />
            <AboutFooter />
            <XYSToTop />
        </main>
    );
};

export default AboutXYS;
