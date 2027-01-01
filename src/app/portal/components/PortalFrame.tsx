import { PORTAL_WORDS } from '@/constants/portalIntake';
import { SIGN_IN_WORDS } from '@/constants/portalSignIn';
import type { SignInMode } from '@/lib/portalAuth';
import PortalClosed from './PortalClosed';

/**
 * What is around everything in the portal, sign-in included: where the answers are kept and, with the
 * stand-in, that its sign-in is a demo. A closed portal shows one line and no page.
 */
const PortalFrame = ({ signIn, children }: { signIn: SignInMode; children: React.ReactNode }) => (
    <main className='portal' data-sign-in={signIn}>
        {signIn === 'closed' ? (
            <PortalClosed />
        ) : (
            <>
                {children}
                {/* With codes nothing is kept in the browser. */}
                {signIn !== 'codes' && <p className='portal-note'>{PORTAL_WORDS.kept}</p>}
                {signIn === 'standin' && <p className='portal-note'>{SIGN_IN_WORDS.demo}</p>}
            </>
        )}
    </main>
);

export default PortalFrame;
