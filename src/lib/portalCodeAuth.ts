import type { PortalAuth, PortalClient } from './portalAuth';
import { tidyCode } from './portalCode';
import { createPortalRequests, type PortalRequests } from './portalRequests';

/** What trying a code came to. `new-code`: this one may be spent without a session, so ask for another. */
export type CodeSignIn = 'in' | 'refused' | 'new-code' | 'unavailable' | 'offline';

/**
 * Signing out, when this browser is no longer signed in and the server ended nothing: an earlier try may
 * have taken the cookie and failed, and its session's row then stays until it runs out.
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
    /** The sign-out under way, which a second press joins. */
    let leaving: Promise<void> | undefined;

    const end = async (): Promise<void> => {
        const reply = await requests.sendAlone('session', { method: 'DELETE' });
        const body = record(reply.body);
        if (reply.status !== 200 || body?.ok !== true) throw new Error('signing out could not be confirmed');
        if (body.ended !== true) throw new SessionMayRemain();
    };

    const auth: CodeAuth = {
        async signInWithCode(code) {
            // Nothing leaves the browser, so the code is certainly still good.
            if (!online()) return 'offline';
            // Asked first: a lost reply may count as "in" only in a browser that had nobody.
            const nobody = await auth.client().then(
                (who) => who === null,
                () => false
            );
            const tidy = tidyCode(code);
            const reply = await requests.sendAlone('session', { method: 'POST', body: { code } }).catch(() => undefined);
            const traded = reply?.status === 200 && record(reply.body)?.ok === true;
            if (reply?.status === 401) return unsure.has(tidy) ? 'new-code' : 'refused';
            // With no clear reply the cookie may have arrived all the same, so ask before saying it failed.
            if (!traded && !(nobody && (await auth.client().catch(() => null)))) {
                unsure.add(tidy);
                return 'unavailable';
            }
            unsure.delete(tidy);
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

        signOut() {
            return (leaving ??= end().finally(() => (leaving = undefined)));
        },
    };
    return auth;
};

let shared: CodeAuth | undefined;

/** The browser's sign-in by code. One for every page, so that their requests wait for each other. */
export const openCodeAuth = (): CodeAuth => (shared ??= createCodeAuth(createPortalRequests()));
