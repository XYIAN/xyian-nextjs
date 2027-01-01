import type { PortalAuth, PortalClient } from './portalAuth';
import { tidyCode } from './portalCode';
import type { PortalRequests } from './portalRequests';

/** What trying a code came to. `new-code`: this one may be spent without a session, so ask for another. */
export type CodeSignIn = 'in' | 'refused' | 'new-code' | 'unavailable' | 'offline';

/** Sign-in by code: no password, and nothing kept in the browser but the cookie no script can read. */
export interface CodeAuth extends Pick<PortalAuth, 'client' | 'signOut'> {
    signInWithCode(code: string): Promise<CodeSignIn>;
}

const record = (value: unknown): Record<string, unknown> | undefined =>
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

export const createCodeAuth = (requests: PortalRequests, online: () => boolean = () => navigator.onLine): CodeAuth => {
    /** Codes whose try got no clear answer. The server may have spent any of them. */
    const unsure = new Set<string>();

    return {
        async signInWithCode(code) {
            // Nothing leaves the browser, so the code is certainly still good.
            if (!online()) return 'offline';
            await requests.settled();
            const tidy = tidyCode(code);
            const reply = await requests.send('session', { method: 'POST', body: { code } }).catch(() => undefined);
            if (reply?.status === 200 && record(reply.body)?.ok === true) {
                unsure.delete(tidy);
                return 'in';
            }
            if (reply?.status === 401) return unsure.has(tidy) ? 'new-code' : 'refused';
            unsure.add(tidy);
            return 'unavailable';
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
            const reply = await requests.send('session', { method: 'DELETE' });
            if (reply.status !== 200) throw new Error('signing out could not be confirmed');
        },
    };
};
