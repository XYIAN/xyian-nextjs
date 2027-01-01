/** The stand-in's one client. Made up: no real client is ever named in this repo. */
export const STAND_IN_CLIENT = {
    id: 'example-bakery',
    name: 'Example Bakery',
    email: 'client@example.com',
    /** What the link in an invitation would carry. */
    invitation: 'example-invitation',
};

/** The shortest password a client may choose. */
export const PASSWORD_MIN = 8;
/** Wrong tries in a row before sign-in locks, and for how many minutes. */
export const SIGN_IN_TRIES = 5;
export const SIGN_IN_LOCK_MINUTES = 10;

/** What sign-in says. One line for a wrong address and a wrong password: it never says which half was wrong. */
export const SIGN_IN_WORDS = {
    title: 'Sign in to your portal',
    invited: 'Choose a password',
    email: 'Email address',
    password: 'Password',
    hint: `At least ${PASSWORD_MIN} characters.`,
    show: 'Show password',
    signIn: 'Sign in',
    create: 'Create my sign-in',
    signOut: 'Sign out',
    signedOut: 'You are signed out.',
    // Says nothing of whether the session still runs: a server can drop the cookie and fail after it.
    signOutFailed: 'Signing out did not work. Try again.',
    who: (name: string) => `Signed in as ${name}.`,
    checking: 'Checking who is signed in.',
    empty: 'Type your email address and your password.',
    short: `Use at least ${PASSWORD_MIN} characters.`,
    refused: 'That did not work. Check the address and the password.',
    locked: `Too many tries. Wait ${SIGN_IN_LOCK_MINUTES} minutes, then try again.`,
    unavailable: 'Sign-in is not available right now. Try again in a moment.',
    invitationRefused: 'That invitation does not work. If you have chosen a password already, sign in.',
    closed: 'The portal is not available right now.',
    /** True of the stand-in only. A real sign-in gets its own line, or none. */
    demo: 'Demo: no mail is sent, and this sign-in keeps nobody out.',
    demoInvitation: 'No mail is sent in this demo. This is the link an invitation would hold:',
    demoLink: 'Open the invitation',
    demoAfter: (email: string) => `After that, the address to sign in with is ${email}.`,
};

/** What sign-in by code says. The words drawn for the owner: one field, one button. */
export const CODE_SIGN_IN_WORDS = {
    title: 'Sign in',
    lead: 'Paste the code you were sent.',
    code: 'Your code',
    placeholder: '28 letters and digits',
    signIn: 'Sign in',
    noCode: 'No code? Ask the person who invited you.',
    checking: SIGN_IN_WORDS.checking,
    signingIn: 'Signing in.',
    empty: 'Paste your code first.',
    refused: 'That code did not work. Check it, or ask for a new one.',
    'new-code': 'That code did not work. Ask for a new one.',
    unavailable: SIGN_IN_WORDS.unavailable,
    offline: 'You are offline. Nothing was sent. Connect, then try again.',
    held: (name: string) => `This device is signed in as ${name}.`,
    go: 'Go to your portal',
    again: 'Sign in again',
    out: { title: 'You are signed out', line: 'You can close this page now.' },
    here: { title: 'You are signed out on this device', line: 'The server could not confirm that it ended your session.' },
};
