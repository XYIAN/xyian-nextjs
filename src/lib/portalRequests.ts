/**
 * The portal's requests from the browser. One of these serves a whole page, so that signing in can wait
 * for everything asked before it: see "The browser's side" in docs/client-portal-server.md.
 */

/** How long a request waits for its reply, in milliseconds. The server gives up on its database at 8,000. */
export const PORTAL_WAIT = 15_000;

export interface PortalReply {
    status: number;
    /** The reply's JSON, or nothing when it is not JSON. */
    body: unknown;
}

export interface PortalRequests {
    /** Rejects when no reply came: offline, too slow, or the connection broke. */
    send(path: string, sends?: { method: 'POST' | 'DELETE'; body?: unknown }): Promise<PortalReply>;
    /** Resolves when every request sent so far has ended, well or badly. */
    settled(): Promise<void>;
}

export const createPortalRequests = (fetcher: typeof fetch = (input, init) => fetch(input, init), wait = PORTAL_WAIT): PortalRequests => {
    const open = new Set<Promise<unknown>>();

    const ask = async (path: string, sends?: { method: 'POST' | 'DELETE'; body?: unknown }): Promise<PortalReply> => {
        const body = sends?.body === undefined ? undefined : JSON.stringify(sends.body);
        const reply = await fetcher(`/api/portal/${path}`, {
            method: sends?.method ?? 'GET',
            body,
            headers: body === undefined ? {} : { 'content-type': 'application/json' },
            cache: 'no-store',
            credentials: 'same-origin',
            redirect: 'error',
            // Dropped by the browser, so that a late reply can neither set a cookie nor take one.
            signal: AbortSignal.timeout(wait),
        });
        return { status: reply.status, body: await reply.json().catch(() => undefined) };
    };

    return {
        send(path, sends) {
            const asked = ask(path, sends);
            const ended = asked.then(
                () => {},
                () => {}
            );
            open.add(ended);
            void ended.then(() => open.delete(ended));
            return asked;
        },
        async settled() {
            await Promise.all([...open]);
        },
    };
};
