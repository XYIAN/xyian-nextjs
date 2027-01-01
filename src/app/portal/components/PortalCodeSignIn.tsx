'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { CODE_SIGN_IN_WORDS as WORDS } from '@/constants/portalSignIn';
import { tidyCode } from '@/lib/portalCode';
import { openCodeAuth, type CodeAuth } from '@/lib/portalCodeAuth';
import { afterSignIn, signInFor } from '@/lib/portalPaths';

interface FormProps {
    auth: () => CodeAuth | null;
    /** The code a link carried. */
    carried: string;
    /** The page signing in leads to. */
    to: string;
    /** Somebody has just pressed "Sign in again": the keyboard goes to the field. */
    again: boolean;
    onIn: () => void;
}

const CodeForm = ({ auth, carried, to, again, onIn }: FormProps) => {
    const id = useId();
    const [code, setCode] = useState(carried);
    const [busy, setBusy] = useState(false);
    const [said, setSaid] = useState('');
    /** The field is marked as wrong: the words beside it are about the code. */
    const [wrong, setWrong] = useState(false);
    /** Who turned out to be signed in, after a try that looked as if it had failed. */
    const [holder, setHolder] = useState('');
    const field = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (again) field.current?.focus();
    }, [again]);

    const mark = (words: string) => {
        setWrong(true);
        setSaid(words);
        field.current?.focus();
    };

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (busy) return;
        const signIn = auth();
        setWrong(false);
        setHolder('');
        if (!signIn) return setSaid(WORDS.unavailable);
        if (!tidyCode(code)) return mark(WORDS.empty);

        setBusy(true);
        setSaid(WORDS.signingIn);
        const answer = await signIn.signInWithCode(code).catch(() => 'unavailable' as const);
        if (answer === 'in') return onIn();
        // A reply can be lost after the session arrived, so the page never suggests that nobody is here.
        const here = answer === 'unavailable' ? await signIn.client().catch(() => null) : null;
        setBusy(false);
        if (answer === 'refused' || answer === 'new-code') return mark(WORDS[answer]);
        setHolder(here?.name ?? '');
        setSaid(WORDS[answer]);
    };

    return (
        <section className='portal-sign-in' data-sign-in-form='code'>
            <h1>{WORDS.title}</h1>
            <p id={`${id}-lead`}>{WORDS.lead}</p>
            <form className='portal-form' onSubmit={submit} noValidate>
                <div className='portal-field'>
                    <label htmlFor={`${id}-code`}>{WORDS.code}</label>
                    <input
                        ref={field}
                        id={`${id}-code`}
                        type='text'
                        autoComplete='off'
                        autoCapitalize='characters'
                        autoCorrect='off'
                        spellCheck={false}
                        placeholder={WORDS.placeholder}
                        aria-invalid={wrong || undefined}
                        aria-describedby={wrong ? `${id}-said` : undefined}
                        value={code}
                        onChange={(event) => {
                            setCode(event.target.value);
                            if (busy) return;
                            setWrong(false);
                            setSaid('');
                            setHolder('');
                        }}
                    />
                    <p id={`${id}-said`} role='status' className='portal-status'>
                        {holder ? `${said} ${WORDS.held(holder)}` : said}
                    </p>
                </div>
                <div className='portal-actions'>
                    <Button type='submit' label={WORDS.signIn} disabled={busy} />
                </div>
            </form>
            {holder && (
                <Link href={to} prefetch={false} className='portal-link'>
                    {WORDS.go}
                </Link>
            )}
            <p className='portal-field__hint'>{WORDS.noCode}</p>
        </section>
    );
};

/** In place of the form, after a sign-out: says so, with one way back in. */
const SignedOut = ({ words, onAgain }: { words: (typeof WORDS)['out' | 'here']; onAgain: () => void }) => {
    const id = useId();
    const heading = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        heading.current?.focus();
    }, []);

    return (
        <section className='portal-sign-in' data-sign-in-form='out'>
            <h1 ref={heading} tabIndex={-1} aria-describedby={`${id}-line`}>
                {words.title}
            </h1>
            <p id={`${id}-line`}>{words.line}</p>
            <div className='portal-actions'>
                <Button type='button' label={WORDS.again} onClick={onAgain} />
            </div>
        </section>
    );
};

/** The code a link holds after its `#`, which a browser sends to no server. */
const carriedCode = () => new URLSearchParams(window.location.hash.slice(1)).get('code');

/**
 * Sign-in to the portal by code: one field and one button. It has no look of its own yet, and no page
 * shows it until the answers are kept on the server.
 */
const PortalCodeSignIn = ({ open = openCodeAuth }: { open?: () => CodeAuth }) => {
    const router = useRouter();
    const address = useSearchParams();
    const to = afterSignIn(address.get('next'));
    const signed = address.get('signed');
    // The sign-in a page opens with is the one it keeps.
    const opener = useRef(open);
    const auth = useRef<CodeAuth | null>(null);
    // Nobody: sign-in answered so. Unknown: it could not be asked.
    const [asked, setAsked] = useState<'nobody' | 'unknown' | null>(null);
    const [carried, setCarried] = useState('');
    const [again, setAgain] = useState(false);

    useEffect(() => {
        let later: ReturnType<typeof setTimeout>;
        const take = () => {
            const code = carriedCode();
            if (code === null) return;
            // Out of the address at once. A tick later, so that Next.js has its hands on the history too.
            later = setTimeout(() => {
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
                setCarried(code);
            });
        };
        take();
        window.addEventListener('hashchange', take);
        return () => {
            clearTimeout(later);
            window.removeEventListener('hashchange', take);
        };
    }, []);

    useEffect(() => {
        let wanted = true;
        Promise.resolve()
            .then(() => (auth.current = opener.current()).client())
            .then(
                (client) => {
                    if (!wanted) return;
                    if (client) router.replace(to);
                    else setAsked('nobody');
                },
                // A sign-in that cannot be asked still gets the form, which says so when it is used.
                () => wanted && setAsked('unknown'),
            );
        return () => {
            wanted = false;
        };
    }, [router, to]);

    if (!asked) {
        return (
            <section className='portal-sign-in'>
                <h1>{WORDS.title}</h1>
                <p role='status' className='portal-status'>
                    {WORDS.checking}
                </p>
            </section>
        );
    }
    // Not claimed when sign-in could not be asked: the session may still run.
    const out = asked === 'nobody' && !again && !carried && (signed === 'out' || signed === 'here') ? signed : null;
    if (out) {
        return (
            <SignedOut
                words={WORDS[out]}
                onAgain={() => {
                    setAgain(true);
                    router.replace(signInFor(to));
                }}
            />
        );
    }
    return (
        // A new form for a new code from a link.
        <CodeForm key={carried} auth={() => auth.current} carried={carried} to={to} again={again} onIn={() => router.replace(to)} />
    );
};

export default PortalCodeSignIn;
