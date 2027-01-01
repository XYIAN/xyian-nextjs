'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SIGN_IN_WORDS } from '@/constants/portalSignIn';
import { openStandInAuth, type OpenAuth, type PortalAuth, type PortalClient } from '@/lib/portalAuth';
import { SIGNED_OUT, signInFor } from '@/lib/portalPaths';

/**
 * Asks who is signed in before it shows a portal page, and sends everybody else to sign-in.
 *
 * This runs in the browser, so it is a courtesy and not a lock: with the stand-in there is nothing to
 * protect, and a store on a server must ask again for every request.
 */
const PortalGate = ({ open = openStandInAuth, children }: { open?: OpenAuth; children: React.ReactNode }) => {
    const router = useRouter();
    // The sign-in a page opens with is the one it keeps.
    const opener = useRef(open);
    const auth = useRef<PortalAuth | null>(null);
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
        try {
            await auth.current?.signOut();
        } catch {
            return setStuck(true);
        }
        setClient(null);
        router.replace(SIGNED_OUT);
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
