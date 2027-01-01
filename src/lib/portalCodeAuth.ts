import type { PortalAuth, PortalClient } from './portalAuth';
import { tidyCode } from './portalCode';
import type { PortalRequests } from './portalRequests';

/** What trying a code came to. `new-code`: this one may be spent without a session, so ask for another. */
export type CodeSignIn = 'in' | 'refused' | 'new-code' | 'unavailable' | 'offline';

/**
 * Signing out, when this browser is no longer signed in and the server never confirmed that it ended the
 * session. Its row may stay until it runs out, and no further try from here can end it.
 */
export class SessionMayRemain extends Error {
    name = 'SessionMayRemain';
}

/** Sign-in by code: no password, and nothing kept in the browser but the cookie no script can read. */
export interface CodeAuth extends Pick<PortalAuth, 'client' | 'signOut'> {
    signInWithCode(code: string): Promise<CodeSignIn>;
}

const record = (value: unknown): Record<string, unknown> | undefined =>
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

export const createCodeAuth = (requests: PortalRequests, online: () => boolean = () => navigator.onLine): CodeAuth => {
    /** Codes whose try got no clear answer. The server may have spent any of them. */
    const unsure = new Set<string>();
    /** A sign-out was sent and not confirmed. */
    let unended = false;

    const auth: CodeAuth = {
        async signInWithCode(code) {
            // Nothing leaves the browser, so the code is certainly still good.
            if (!online()) return 'offline';
            const tidy = tidyCode(code);
            const reply = await requests.sendAlone('session', { method: 'POST', body: { code } }).catch(() => undefined);
            const traded = reply?.status === 200 && record(reply.body)?.ok === true;
            if (reply?.status === 401) return unsure.has(tidy) ? 'new-code' : 'refused';
            // With no clear reply the cookie may have arrived all the same, so ask before saying it failed.
            if (!traded && !(await auth.client().catch(() => null))) {
                unsure.add(tidy);
                return 'unavailable';
            }
            unsure.delete(tidy);
            unended = false;
            return 'in';
        },

        async client(): Promise<PortalClient | null> {
            const reply = await requests.send('session');
            const signedIn = record(reply.body)?.signedIn;
            if (reply.status === 200 && signedIn === null) return null;
            const who = record(signedIn);
            // The owner's pages come later. Until then the portal has nothing to show him.
            if (reply.status === 200 && who?.role === 'owner') return null;
            const { role, name, company, admin } = who ?? {};
            if (reply.status !== 200 || role !== 'person' || typeof name !== 'string' || typeof company !== 'string' || typeof admin !== 'boolean') {
                throw new Error('who is signed in could not be asked');
            }
            return { name, company, admin };
        },

        async signOut() {
            // After an unconfirmed try, a second one ends something only if the browser still holds the cookie.
            if (unended && !(await auth.client())) throw new SessionMayRemain();
            unended = true;
            const reply = await requests.sendAlone('session', { method: 'DELETE' });
            if (reply.status !== 200 || record(reply.body)?.ok !== true) throw new Error('signing out could not be confirmed');
            unended = false;
        },
    };
    return auth;
};
