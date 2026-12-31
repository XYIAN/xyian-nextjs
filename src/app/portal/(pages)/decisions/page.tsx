import type { Metadata } from 'next';
import { PORTAL_INTAKE } from '@/constants/portalIntake';
import { portalMetadata } from '@/lib/portal';
import Decisions from '../../components/Decisions';

export const metadata: Metadata = portalMetadata({ title: 'Your decisions', path: '/portal/decisions' });

const PortalDecisions = () => (
    <>
        <h1>Your decisions</h1>
        <p className='portal__intro'>What you have told us so far. Change anything, as often as you like.</p>
        <Decisions intake={PORTAL_INTAKE} />
    </>
);

export default PortalDecisions;
