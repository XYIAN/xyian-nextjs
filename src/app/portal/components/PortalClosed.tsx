import { SIGN_IN_WORDS } from '@/constants/portalSignIn';

/** In place of a portal page that cannot be opened. */
const PortalClosed = () => (
    <>
        <h1>Client portal</h1>
        <p>{SIGN_IN_WORDS.closed}</p>
    </>
);

export default PortalClosed;
