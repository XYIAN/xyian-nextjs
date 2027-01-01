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

    it('sends one request alone: after every other has ended, and before any later one starts', async () => {
        const started: string[] = [];
        const ends: Array<(reply: Response) => void> = [];
        const requests = createPortalRequests((input) => {
            started.push(String(input).replace('/api/portal/', ''));
            return new Promise<Response>((resolve) => ends.push(resolve));
        });
        const pause = () => new Promise((done) => setTimeout(done, 5));
        const first = requests.send('first');
        const alone = requests.sendAlone('session', { method: 'POST' });
        const later = requests.send('later');
        await pause();
        expect(started).toEqual(['first']);

        ends[0](json(200, {}));
        await first;
        await pause();
        expect(started).toEqual(['first', 'session']);

        ends[1](json(200, {}));
        await alone;
        await pause();
        expect(started).toEqual(['first', 'session', 'later']);
        ends[2](json(200, {}));
        await later;
    });

    it('goes on after a request that was alone failed, and one before it did', async () => {
        let calls = 0;
        const requests = createPortalRequests(async () => {
            calls += 1;
            if (calls < 3) throw new Error('broke');
            return json(200, {});
        });
        await expect(requests.send('mine')).rejects.toBeDefined();
        await expect(requests.sendAlone('session', { method: 'DELETE' })).rejects.toBeDefined();
        expect((await requests.send('mine')).status).toBe(200);
    });
});
