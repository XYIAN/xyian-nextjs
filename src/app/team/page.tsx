import type { Metadata } from 'next';
import OurTeam from './components/OurTeam';
import { XYSToTop } from '@/components/XYSToTop';

export const metadata: Metadata = {
    title: 'Our Team',
    description: 'Meet the people behind XYIAN Software.',
    alternates: { canonical: '/team' },
};

const Team = () => {
    return (
        <main>
            <div className='flex justify-content-center pt-8 flex-column'>
                <h2 className='text-center pb-3 pt-3'>Meet Our Team</h2>
                <OurTeam />
            </div>
            <XYSToTop />
        </main>
    );
};

export default Team;
