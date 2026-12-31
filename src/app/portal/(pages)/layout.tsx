import { PORTAL_SIGN_IN } from '@/lib/portalAuth';
import PortalPages from '../components/PortalPages';

/** The pages a client works in. Sign-in is not one of them: it sits beside this folder. */
const PortalPagesLayout = ({ children }: { children: React.ReactNode }) => (
    <PortalPages signIn={PORTAL_SIGN_IN}>{children}</PortalPages>
);

export default PortalPagesLayout;
