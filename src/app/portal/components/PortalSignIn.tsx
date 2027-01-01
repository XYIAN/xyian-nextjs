'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { PASSWORD_MIN, SIGN_IN_WORDS } from '@/constants/portalSignIn';
import { openStandInAuth, type OpenAuth, type PortalAuth } from '@/lib/portalAuth';
import { afterSignIn } from '@/lib/portalPaths';
import SignInWaiting from './SignInWaiting';

/** What a demo shows beside the form, because it sends no mail: the invitation, and the address to use. */
interface Demo {
    invitation: string;
    email: string;
}

interface FormProps {
    auth: () => PortalAuth | null;
    /** From the link in an invitation: the client chooses a password. Without one: the client signs in. */
    invitation: string | null;
    demo?: Demo;
    /** Somebody has just signed out: say so, and put the keyboard at the top. */
    signedOut: boolean;
    onIn: () => void;
}

const SignInForm = ({ auth, invitation, demo, signedOut, onIn }: FormProps) => {
    const id = useId();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [shown, setShown] = useState(false);
    const [busy, setBusy] = useState(false);
    const [said, setSaid] = useState('');
    const [short, setShort] = useState(false);
    const [refused, setRefused] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);

    // Said after the page is there, so that a screen reader hears the line change.
    useEffect(() => {
        if (!signedOut) return;
        heading.current?.focus();
        const later = setTimeout(() => setSaid(SIGN_IN_WORDS.signedOut));
        return () => clearTimeout(later);
    }, [signedOut]);

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const signIn = auth();
        if (busy) return;
        if (!signIn) return setSaid(SIGN_IN_WORDS.unavailable);
        if (invitation && password.length < PASSWORD_MIN) {
            setShort(true);
            return setSaid(SIGN_IN_WORDS.short);
        }
        if (!invitation && (!email.trim() || !password)) return setSaid(SIGN_IN_WORDS.empty);

        setBusy(true);
        // Emptied first, so that the same words are read out again when they are said twice.
        setSaid('');
        const answer = await (invitation ? signIn.accept(invitation, password) : signIn.signIn(email, password));
        if (answer === 'in') return onIn();
        setBusy(false);
        setRefused(Boolean(invitation) && answer === 'refused');
        setSaid(invitation && answer === 'refused' ? SIGN_IN_WORDS.invitationRefused : SIGN_IN_WORDS[answer]);
    };

    return (
        <section className='portal-sign-in' data-sign-in-form={invitation ? 'invited' : 'in'}>
            <h1 ref={heading} tabIndex={-1}>
                {invitation ? SIGN_IN_WORDS.invited : SIGN_IN_WORDS.title}
            </h1>
            <form className='portal-form' onSubmit={submit} noValidate>
                {!invitation && (
                    <div className='portal-field'>
                        <label htmlFor={`${id}-email`}>{SIGN_IN_WORDS.email}</label>
                        <input
                            id={`${id}-email`}
                            type='email'
                            autoComplete='username'
                            autoCapitalize='none'
                            spellCheck={false}
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                        />
                    </div>
                )}
                <div className='portal-field'>
                    <label htmlFor={`${id}-password`}>{SIGN_IN_WORDS.password}</label>
                    {invitation && (
                        <p id={`${id}-hint`} className='portal-field__hint'>
                            {SIGN_IN_WORDS.hint}
                        </p>
                    )}
                    <input
                        id={`${id}-password`}
                        type={shown ? 'text' : 'password'}
                        autoComplete={invitation ? 'new-password' : 'current-password'}
                        autoCapitalize='none'
                        spellCheck={false}
                        aria-describedby={invitation ? `${id}-hint` : undefined}
                        aria-invalid={short || undefined}
                        value={password}
                        onChange={(event) => {
                            setPassword(event.target.value);
                            setShort(false);
                        }}
                    />
                </div>
                <label className='portal-show'>
                    <input type='checkbox' checked={shown} onChange={(event) => setShown(event.target.checked)} />
                    {SIGN_IN_WORDS.show}
                </label>
                <div className='portal-actions'>
                    <Button
                        type='submit'
                        label={invitation ? SIGN_IN_WORDS.create : SIGN_IN_WORDS.signIn}
                        disabled={busy}
                    />
                </div>
            </form>
            <p role='status' className='portal-status'>
                {said}
            </p>
            {refused && (
                <Link href='/portal/sign-in' prefetch={false} className='portal-link'>
                    {SIGN_IN_WORDS.signIn}
                </Link>
            )}
            {demo && !invitation && (
                // The link has a line of its own: inside a sentence it would be too small to hit with a thumb.
                <div className='portal-demo'>
                    <p>{SIGN_IN_WORDS.demoInvitation}</p>
                    <Link href={`/portal/sign-in?invitation=${demo.invitation}`} prefetch={false} className='portal-link'>
                        {SIGN_IN_WORDS.demoLink}
                    </Link>
                    <p>{SIGN_IN_WORDS.demoAfter(demo.email)}</p>
                </div>
            )}
        </section>
    );
};

/**
 * Sign-in to the portal: an address and a password, or, from the link in an invitation, a new password.
 * Somebody who is signed in already is taken straight to the portal.
 */
const PortalSignIn = ({ open = openStandInAuth, demo }: { open?: OpenAuth; demo?: Demo }) => {
    const router = useRouter();
    const address = useSearchParams();
    const invitation = address.get('invitation');
    const to = afterSignIn(address.get('next'));
    // The sign-in a page opens with is the one it keeps.
    const opener = useRef(open);
    const auth = useRef<PortalAuth | null>(null);
    const [asked, setAsked] = useState(false);

    useEffect(() => {
        let wanted = true;
        Promise.resolve()
            .then(() => (auth.current = opener.current()).client())
            // A sign-in that cannot be asked has nobody signed in. The form says so when it is used.
            .catch(() => null)
            .then((client) => {
                if (!wanted) return;
                if (client) router.replace(to);
                else setAsked(true);
            });
        return () => {
            wanted = false;
        };
    }, [router, to]);

    if (!asked) return <SignInWaiting />;
    return (
        // A new form for a new invitation: nothing typed into one is carried into the other.
        <SignInForm
            key={invitation ?? ''}
            auth={() => auth.current}
            invitation={invitation}
            demo={demo}
            signedOut={address.get('signed') === 'out'}
            onIn={() => router.replace(to)}
        />
    );
};

export default PortalSignIn;
