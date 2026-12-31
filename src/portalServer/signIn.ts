import 'server-only';
import type { Run } from './db';
import { ownerKeyMatches, type PortalKeys } from './settings';
import { ownerSignedIn, tradeCode, whoIs, type Who } from './sql';
import { makeSession, readCode, readSession, renewSession } from './tokens';

/**
 * Signing in, and working out who is asking. Each checks the tag and the day first, and asks the
 * database only for something this server made: a stranger costs no statement.
 */

export interface SignedIn {
    /** The cookie's value. It goes into the reply's cookie once, and nowhere else. */
    cookie: string;
    until: Date;
}

/** A person trades a code for a session. Whatever is wrong with the code, the answer is the same: nothing. */
export const codeSignIn = async (run: Run, keys: PortalKeys, typed: string, now: Date): Promise<SignedIn | undefined> => {
    const code = readCode(keys.tagKey, typed, now);
    if (!code) return undefined;
    const session = makeSession(keys.tagKey, 'person', now);
    return (await tradeCode(run, code.hash, session, now)) ? { cookie: session.value, until: session.until } : undefined;
};

/**
 * The owner gives the key. It is compared here, in constant time, and the database is asked nothing
 * before that. With no tables yet the cookie has no row; it then opens the database's setup and nothing else.
 */
export const ownerSignIn = async (run: Run, keys: PortalKeys, given: string, now: Date): Promise<SignedIn | undefined> => {
    if (!ownerKeyMatches(keys, given)) return undefined;
    const session = makeSession(keys.tagKey, 'owner', now);
    await ownerSignedIn(run, session, now);
    return { cookie: session.value, until: session.until };
};

/** Who a request is from, by its cookie and nothing else, and a longer-lived cookie when one is due. */
export const whoAsks = async (
    run: Run,
    keys: PortalKeys,
    cookie: string,
    now: Date
): Promise<{ who: Who; renewed?: { value: string; until: Date } } | 'no tables' | undefined> => {
    const read = readSession(keys.tagKey, cookie, now);
    if (!read) return undefined;
    const found = await whoIs(run, read, now);
    if (!found || found === 'no tables') return found;
    return { who: found.who, renewed: renewSession(keys.tagKey, cookie, now, found.ends) };
};
