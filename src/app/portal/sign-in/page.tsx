import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { STAND_IN_CLIENT } from '@/constants/portalSignIn';
import { portalMetadata } from '@/lib/portal';
import { PORTAL_SIGN_IN } from '@/lib/portalAuth';
import PortalCodeSignIn, { CodeSignInWaiting } from '../components/PortalCodeSignIn';
import PortalSignIn from '../components/PortalSignIn';
import PortalSignShell from '../components/PortalSignShell';
import SignInWaiting from '../components/SignInWaiting';

export const metadata: Metadata = portalMetadata({ title: 'Sign in', path: '/portal/sign-in' });

const SignIn = () => {
    // A portal that asks for no sign-in has nothing to sign in to.
    if (PORTAL_SIGN_IN === 'off') redirect('/portal');
    if (PORTAL_SIGN_IN === 'codes') {
        return (
            <PortalSignShell>
                <Suspense fallback={<CodeSignInWaiting />}>
                    <PortalCodeSignIn />
                </Suspense>
            </PortalSignShell>
        );
    }
    return (
        // The form reads the invitation from the address, which only a browser has.
        <Suspense fallback={<SignInWaiting />}>
            <PortalSignIn demo={{ invitation: STAND_IN_CLIENT.invitation, email: STAND_IN_CLIENT.email }} />
        </Suspense>
    );
};

export default SignIn;
