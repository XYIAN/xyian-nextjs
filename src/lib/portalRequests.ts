/**
 * The portal's requests from the browser. One of these serves a whole page, so that signing in can wait
 * for everything asked before it: see "The browser's side" in docs/client-portal-server.md.
 */

/** How long a request waits for its reply, in milliseconds. The server gives up on its database at 8,000. */
export const PORTAL_WAIT = 15_000;

type Sends = { method: 'POST' | 'DELETE'; body?: unknown };

export interface PortalReply {
    status: number;
    /** The reply's JSON, or nothing when it is not JSON. */
    body: unknown;
}

export interface PortalRequests {
    /** Rejects when no reply came: offline, too slow, or the connection broke. */
    send(path: string, sends?: Sends): Promise<PortalReply>;
    /**
     * The same, for a request that sets or takes the cookie: it goes out after every earlier one has
     * ended, and later ones wait for it. A late reply cannot then undo what it did.
     */
    sendAlone(path: string, sends: Sends): Promise<PortalReply>;
}

export const createPortalRequests = (fetcher: typeof fetch = (input, init) => fetch(input, init), wait = PORTAL_WAIT): PortalRequests => {
    const open = new Set<Promise<void>>();
    /** Ends when the request that is alone has ended. */
    let held: Promise<void> | undefined;

    const ask = async (path: string, sends?: Sends): Promise<PortalReply> => {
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

    const start = (path: string, sends?: Sends): Promise<PortalReply> => {
        const asked = ask(path, sends);
        const ended = asked.then(
            () => {},
            () => {}
        );
        open.add(ended);
        void ended.then(() => open.delete(ended));
        return asked;
    };

    return {
        async send(path, sends) {
            while (held) await held;
            return start(path, sends);
        },
        async sendAlone(path, sends) {
            while (held) await held;
            let release = () => {};
            held = new Promise((done) => (release = done));
            try {
                await Promise.all(open);
                return await start(path, sends);
            } finally {
                held = undefined;
                release();
            }
        },
    };
};
