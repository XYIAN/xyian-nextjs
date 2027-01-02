import { PASSWORD_MIN, SIGN_IN_LOCK_MINUTES, SIGN_IN_TRIES, STAND_IN_CLIENT } from '@/constants/portalSignIn';
import { PORTAL_ENABLED } from './portal';

/** A signed-in client, by the name we show them. */
export interface PortalClient {
    /** The stand-in's only. The server gives a page no ids. */
    id?: string;
    name: string;
    /** With sign-in by code: the person's company, and whether they are its admin. */
    company?: string;
    admin?: boolean;
}

/**
 * Sign-in, as the portal's pages see it. They talk to this and to nothing behind it, as they talk to
 * `PortalStore` for the answers. A real sign-in takes the stand-in's place later, and the pages do not change.
 */
export interface PortalAuth {
    /** Trades an address and a password for a session. `locked` means: too many tries, wait. */
    signIn(email: string, password: string): Promise<'in' | 'refused' | 'locked' | 'unavailable'>;
    /** Sets the password of a client who was invited, and signs them in. An invitation works once. */
    accept(invitation: string, password: string): Promise<'in' | 'refused' | 'unavailable'>;
    /** Who is signed in, if anybody. Rejects when it cannot be asked: `null` means it answered "nobody". */
    client(): Promise<PortalClient | null>;
    /** Ends the session. Rejects when it cannot tell that the session ended. */
    signOut(): Promise<void>;
}

/** How a page gets its sign-in, once it is in a browser. */
export type OpenAuth = () => PortalAuth;

/**
 * What the portal does about sign-in: `off` opens it without, `standin` asks the stand-in, `codes` shows
 * sign-in by code and, until the answers are kept on the server, no other page, and `closed` shows no
 * portal at all.
 */
export type SignInMode = 'off' | 'standin' | 'codes' | 'closed';

/**
 * Reads the setting. A value this build does not know closes the portal, so that a typing mistake, or a
 * sign-in that is not built yet, never opens it to everybody.
 */
export const portalSignInMode = (value?: string): SignInMode => {
    if (!value || value === 'off') return 'off';
    return value === 'standin' || value === 'codes' ? value : 'closed';
};

/** Chosen when the site is built, like the portal's own switch. Without the portal there is no sign-in. */
export const PORTAL_SIGN_IN: SignInMode = PORTAL_ENABLED
    ? portalSignInMode(process.env.NEXT_PUBLIC_PORTAL_SIGN_IN)
    : 'off';

/** The two calls of the browser's storage that the stand-in needs. */
type Keep = Pick<Storage, 'getItem' | 'setItem'>;
/** Turns text into something the text cannot be read back from. */
type Scramble = (text: string) => Promise<string>;

/** What the stand-in keeps. Never a password: its scrambled form, and the salt it was scrambled with. */
interface Kept {
    password?: { salt: string; scrambled: string };
    /** Wrong tries in a row. */
    tries: number;
    /** Until when sign-in is locked, as an ISO time. */
    lockedUntil?: string;
    in: boolean;
}

const KEY = 'xyian-portal-sign-in';

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const sha256: Scramble = async (text) =>
    hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));

const isPassword = (kept: unknown): kept is NonNullable<Kept['password']> =>
    typeof kept === 'object' &&
    kept !== null &&
    typeof (kept as { salt: unknown }).salt === 'string' &&
    typeof (kept as { scrambled: unknown }).scrambled === 'string';

/**
 * The stand-in sign-in: one made-up client, in the browser's own storage. It needs no account, key or
 * network, sends no mail, and **keeps nobody out**: whoever has the browser has the portal. It is there
 * so that the pages, the words and the tests are ready for a real sign-in.
 *
 * It checks what it is given and what it reads back, as a real one must. A browser that cannot keep or
 * scramble anything gets "unavailable", never a way in.
 */
export const createStandInAuth = (
    keep: Keep,
    now: () => Date = () => new Date(),
    scramble: Scramble = sha256
): PortalAuth => {
    const read = (): Kept => {
        const none: Kept = { tries: 0, in: false };
        const raw = keep.getItem(KEY);
        if (!raw) return none;
        let kept: Partial<Record<keyof Kept, unknown>>;
        try {
            kept = JSON.parse(raw);
        } catch {
            return none;
        }
        if (typeof kept !== 'object' || kept === null) return none;
        const password = isPassword(kept.password) ? kept.password : undefined;
        return {
            password,
            tries: typeof kept.tries === 'number' && Number.isInteger(kept.tries) && kept.tries > 0 ? kept.tries : 0,
            lockedUntil:
                typeof kept.lockedUntil === 'string' && !Number.isNaN(Date.parse(kept.lockedUntil))
                    ? kept.lockedUntil
                    : undefined,
            // Nobody is signed in who never chose a password.
            in: kept.in === true && password !== undefined,
        };
    };
    const write = (kept: Kept) => keep.setItem(KEY, JSON.stringify(kept));

    return {
        async signIn(email, password) {
            try {
                const kept = read();
                if (kept.lockedUntil && now().getTime() < Date.parse(kept.lockedUntil)) return 'locked';
                const right =
                    kept.password !== undefined &&
                    (await scramble(kept.password.salt + password)) === kept.password.scrambled &&
                    email.trim().toLowerCase() === STAND_IN_CLIENT.email;
                if (right) {
                    write({ password: kept.password, tries: 0, in: true });
                    return 'in';
                }
                const tries = kept.tries + 1;
                const lockedUntil = new Date(now().getTime() + SIGN_IN_LOCK_MINUTES * 60_000).toISOString();
                write(
                    tries >= SIGN_IN_TRIES
                        ? { ...kept, tries: 0, lockedUntil }
                        : { ...kept, tries, lockedUntil: undefined }
                );
                return 'refused';
            } catch {
                return 'unavailable';
            }
        },

        async accept(invitation, password) {
            try {
                const kept = read();
                // The invitation is used up once a password was chosen with it.
                if (invitation !== STAND_IN_CLIENT.invitation || kept.password || password.length < PASSWORD_MIN) {
                    return 'refused';
                }
                const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
                write({ password: { salt, scrambled: await scramble(salt + password) }, tries: 0, in: true });
                return 'in';
            } catch {
                return 'unavailable';
            }
        },

        async client() {
            try {
                return read().in ? { id: STAND_IN_CLIENT.id, name: STAND_IN_CLIENT.name } : null;
            } catch {
                return null;
            }
        },

        async signOut() {
            try {
                write({ ...read(), in: false });
            } catch {
                // Nothing could be kept, so nobody was signed in.
            }
        },
    };
};

/**
 * The stand-in on this browser tab: its session outlasts a reload and ends with the tab, like the answers
 * of the stand-in store.
 */
export const openStandInAuth: OpenAuth = () => createStandInAuth(window.sessionStorage);
