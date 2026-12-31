import type { Metadata } from 'next';
import { PORTAL_INTAKE } from '@/constants/portalIntake';
import { portalMetadata } from '@/lib/portal';
import Intake from '../components/Intake';

export const metadata: Metadata = portalMetadata({ title: 'Your questions', path: '/portal' });

const Portal = () => (
    <>
        <h1>Your questions</h1>
        <p className='portal__intro'>One at a time, in any order. You can change every answer later.</p>
        <Intake intake={PORTAL_INTAKE} />
    </>
);

export default Portal;
