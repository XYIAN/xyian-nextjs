import type { SignInMode } from '@/lib/portalAuth';
import PortalClosed from './PortalClosed';
import PortalGate from './PortalGate';
import PortalNav from './PortalNav';

/** The portal's pages and the way between them: open to all, or behind sign-in. */
const PortalPages = ({ signIn, children }: { signIn: SignInMode; children: React.ReactNode }) => {
    // With codes the answers belong on the server, which no page asks yet. Somebody who has signed in
    // still needs the way out, so the gate stands in front of the closed page.
    if (signIn === 'codes') {
        return (
            <PortalGate codes>
                <PortalClosed />
            </PortalGate>
        );
    }
    const pages = (
        <>
            <PortalNav />
            {children}
        </>
    );
    return signIn === 'off' ? pages : <PortalGate>{pages}</PortalGate>;
};

export default PortalPages;
