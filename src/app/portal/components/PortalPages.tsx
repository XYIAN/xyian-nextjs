import type { SignInMode } from '@/lib/portalAuth';
import PortalGate from './PortalGate';
import PortalNav from './PortalNav';

/** The portal's pages and the way between them: open to all, or behind sign-in. */
const PortalPages = ({ signIn, children }: { signIn: SignInMode; children: React.ReactNode }) => {
    const pages = (
        <>
            <PortalNav />
            {children}
        </>
    );
    return signIn === 'off' ? pages : <PortalGate>{pages}</PortalGate>;
};

export default PortalPages;
