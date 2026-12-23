import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import { XYSToTop } from '@/components/XYSToTop';
import { ABOUT_SECTIONS } from '@/constants/about';
import { AboutSections } from './components/AboutSections';
import AboutTitle from './components/AboutTitle';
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
            <AboutTitle />
            <div>
                <AboutSections sections={ABOUT_SECTIONS} />
            </div>
            <AboutFounder />
            <AboutFooter />
            <XYSToTop />
        </main>
    );
};

export default AboutXYS;
