/**
 * The portal's pages and the ways in and out of them. Where sign-in leads is read from its address, so
 * it is only ever one of the pages named here.
 */
export const PORTAL_PAGES = [
    { href: '/portal', label: 'Questions' },
    { href: '/portal/decisions', label: 'Your decisions' },
] as const;

const FIRST = PORTAL_PAGES[0].href;
const SIGN_IN = '/portal/sign-in';

/** Sign-in, as somebody who has just signed out reaches it. */
export const SIGNED_OUT = `${SIGN_IN}?signed=out`;
/** The same, when the server could not confirm that it ended the session. */
export const SIGNED_OUT_HERE = `${SIGN_IN}?signed=here`;

/**
 * Where signing in leads, from the `next` of the sign-in page's address. Compared letter for letter: a
 * link to sign-in can never send anybody anywhere but to a page of the portal.
 */
export const afterSignIn = (next: string | null): string => PORTAL_PAGES.find(({ href }) => href === next)?.href ?? FIRST;

/** Sign-in, remembering the page that was asked for when it is not the first one anyway. */
export const signInFor = (path: string): string => {
    const asked = afterSignIn(path);
    return asked === FIRST ? SIGN_IN : `${SIGN_IN}?next=${encodeURIComponent(asked)}`;
};
