import { describe, expect, it, vi } from 'vitest';
import { createPortalRequests, PORTAL_WAIT } from './portalRequests';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
/** A server that never answers, and gives up only when it is told to, as `fetch` does. */
const silent: typeof fetch = (_input, init) =>
    new Promise((_resolve, reject) => init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason)));

describe('a request to the portal', () => {
    it('waits longer than the server takes', () => {
        expect(PORTAL_WAIT).toBeGreaterThan(8_000);
    });

    it('sends JSON to this site only, keeps nothing and follows no redirect', async () => {
        const fetcher = vi.fn<typeof fetch>(async () => json(200, { ok: true }));
        await createPortalRequests(fetcher).send('session', { method: 'POST', body: { code: 'x' } });
        const [address, init] = fetcher.mock.calls[0];
        expect(address).toBe('/api/portal/session');
        expect(init).toMatchObject({
            method: 'POST',
            body: '{"code":"x"}',
            cache: 'no-store',
            credentials: 'same-origin',
            redirect: 'error',
            headers: { 'content-type': 'application/json' },
        });
    });

    it('gives the status and the body', async () => {
        const requests = createPortalRequests(async () => json(401, { error: 'refused' }));
        expect(await requests.send('session')).toEqual({ status: 401, body: { error: 'refused' } });
    });

    it('gives no body for a reply that is not JSON', async () => {
        const requests = createPortalRequests(async () => new Response('<html>', { status: 200 }));
        expect(await requests.send('session')).toEqual({ status: 200, body: undefined });
    });

    it('rejects when no reply comes in time, or at all', async () => {
        await expect(createPortalRequests(silent, 20).send('session')).rejects.toBeDefined();
        await expect(createPortalRequests(async () => Promise.reject(new TypeError('offline'))).send('session')).rejects.toBeDefined();
    });

    it('is settled only when every request sent so far has ended, well or badly', async () => {
        const ends: Array<(reply: Response) => void> = [];
        const fails: Array<(reason: Error) => void> = [];
        const requests = createPortalRequests(
            () => new Promise<Response>((resolve, reject) => (ends.push(resolve), fails.push(reject)))
        );
        const first = requests.send('mine');
        const second = requests.send('mine').catch(() => 'failed');
        let settled = false;
        const waiting = requests.settled().then(() => (settled = true));

        ends[0](json(200, {}));
        await first;
        await new Promise((done) => setTimeout(done, 5));
        expect(settled).toBe(false);

        fails[1](new Error('broke'));
        await second;
        await waiting;
        expect(settled).toBe(true);
    });
});
