import { notFound } from 'next/navigation';
import { PORTAL_ENABLED } from '@/lib/portal';
import { PORTAL_SIGN_IN } from '@/lib/portalAuth';
import PortalFrame from './components/PortalFrame';

/** Every portal page. Without the switch there is no portal: each of its pages answers 404. */
const PortalLayout = ({ children }: { children: React.ReactNode }) => {
    if (!PORTAL_ENABLED) notFound();
    return <PortalFrame signIn={PORTAL_SIGN_IN}>{children}</PortalFrame>;
};

export default PortalLayout;
