import { notFound } from 'next/navigation';
import { PORTAL_WORDS } from '@/constants/portalIntake';
import { PORTAL_ENABLED } from '@/lib/portal';
import PortalNav from './components/PortalNav';

/** Every portal page. Without the switch there is no portal: each of its pages answers 404. */
const PortalLayout = ({ children }: { children: React.ReactNode }) => {
    if (!PORTAL_ENABLED) notFound();
    return (
        <main className='portal'>
            <PortalNav />
            {children}
            <p className='portal-note'>{PORTAL_WORDS.demo}</p>
        </main>
    );
};

export default PortalLayout;
