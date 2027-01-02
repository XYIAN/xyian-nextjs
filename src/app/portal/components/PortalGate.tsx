'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SIGN_IN_WORDS } from '@/constants/portalSignIn';
import { openStandInAuth, type PortalAuth, type PortalClient } from '@/lib/portalAuth';
import { openCodeAuth, SessionMayRemain } from '@/lib/portalCodeAuth';
import { SIGNED_OUT, SIGNED_OUT_HERE, signInFor } from '@/lib/portalPaths';

/** What the gate needs of a sign-in, whichever it is. */
type Gatekeeper = Pick<PortalAuth, 'client' | 'signOut'>;

interface Props {
    /** Ask sign-in by code, not the stand-in. */
    codes?: boolean;
    open?: () => Gatekeeper;
    children: React.ReactNode;
}

/**
 * Asks who is signed in before it shows a portal page, and sends everybody else to sign-in.
 *
 * This runs in the browser, so it is a courtesy and not a lock: with the stand-in there is nothing to
 * protect, and a store on a server must ask again for every request.
 */
const PortalGate = ({ codes, open = codes ? openCodeAuth : openStandInAuth, children }: Props) => {
    const router = useRouter();
    // The sign-in a page opens with is the one it keeps.
    const opener = useRef(open);
    const auth = useRef<Gatekeeper | null>(null);
    const [client, setClient] = useState<PortalClient | null>(null);
    const [stuck, setStuck] = useState(false);

    useEffect(() => {
        let wanted = true;
        Promise.resolve()
            .then(() => (auth.current = opener.current()).client())
            // A sign-in that cannot be asked has nobody signed in.
            .catch(() => null)
            .then((found) => {
                if (!wanted) return;
                if (found) setClient(found);
                else router.replace(signInFor(window.location.pathname));
            });
        return () => {
            wanted = false;
        };
    }, [router]);

    const signOut = async () => {
        setStuck(false);
        let to: string = SIGNED_OUT;
        try {
            await auth.current?.signOut();
        } catch (problem) {
            if (!(problem instanceof SessionMayRemain)) return setStuck(true);
            to = SIGNED_OUT_HERE;
        }
        setClient(null);
        router.replace(to);
    };

    if (!client) {
        return (
            <p role='status' className='portal-status'>
                {SIGN_IN_WORDS.checking}
            </p>
        );
    }
    return (
        <>
            <p className='portal-who'>
                {SIGN_IN_WORDS.who(client.name)}
                <button type='button' onClick={signOut}>
                    {SIGN_IN_WORDS.signOut}
                </button>
            </p>
            {stuck && (
                <p role='alert' className='portal-status'>
                    {SIGN_IN_WORDS.signOutFailed}
                </p>
            )}
            {children}
        </>
    );
};

export default PortalGate;
