// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PORTAL_INTAKE } from '@/constants/portalIntake';
import { sessionDelete, sessionGet, sessionPost, type Setting } from './http';
import { portalKeys } from './settings';
import { ownerSignIn, whoAsks } from './signIn';
import { firstOwner, makeCompany, makeProject, setUp, type Owner } from './sql';
import { makeCode, readSession } from './tokens';
import { pgliteDb, type TestDb } from '@/test/portalDb';
import { createCodeAuth, SessionMayRemain } from '@/lib/portalCodeAuth';
import { createPortalRequests } from '@/lib/portalRequests';

// The browser's sign-in against the real addresses and a database inside the test. Everything is made up.
const OWNER_KEY = 'a made-up passphrase of forty characters!';
const ENV = { PORTAL_DATABASE_URL: 'postgresql://portal:npg_madeUpForTests01@db.example.test/portal', PORTAL_OWNER_KEY: OWNER_KEY };
const keys = portalKeys(ENV)!;
const NOW = new Date('2027-03-01T10:00:00.000Z');
const HANDLERS = { GET: sessionGet, POST: sessionPost, DELETE: sessionDelete };

let db: TestDb;
let code: string;
/** Makes one more made-up person and gives their code. */
let another: () => Promise<string>;
/** The database, cut off from the addresses: every statement of theirs fails. */
let down = false;

const setting = (): Setting => ({
    on: true,
    env: ENV,
    open: () => (down ? () => Promise.reject(new Error('the database is away')) : db.run),
    now: () => NOW,
});

/** What can happen between a request and its reply. */
type Between = 'fine' | 'never sent' | 'reply lost' | 'body lost';

/** A browser: one cookie jar, and the addresses behind `fetch`. */
const browser = () => {
    let jar = '';
    /** What goes wrong, and with which next request of that method. */
    const wrong: Array<{ what: Between; method: string }> = [];
    const sent: string[] = [];
    const fetcher: typeof fetch = async (input, init) => {
        const method = (init?.method ?? 'GET') as keyof typeof HANDLERS;
        const at = wrong.findIndex((one) => one.method === method);
        const between = at < 0 ? 'fine' : wrong.splice(at, 1)[0].what;
        if (between === 'never sent') throw new TypeError('no connection');
        sent.push(method);
        const headers = new Headers(init?.headers);
        headers.set('host', 'xyian.com');
        if (method !== 'GET') headers.set('origin', 'https://xyian.com');
        if (jar) headers.set('cookie', jar);
        const reply = await HANDLERS[method](new Request(`https://xyian.com${input}`, { method, headers, body: init?.body }), setting());
        // A reply that is lost takes its cookie with it, and the server has done its part all the same.
        if (between === 'reply lost') throw new TypeError('the connection broke');
        const set = reply.headers.get('set-cookie')?.split(';')[0];
        if (set) jar = set.endsWith('=') ? '' : set;
        // The headers arrived, cookie and all, and the rest of the reply did not.
        if (between === 'body lost') return new Response('{"ok":', { status: reply.status });
        return reply;
    };
    let isOnline = true;
    return {
        auth: createCodeAuth(createPortalRequests(fetcher), () => isOnline),
        /** Another tab of the same browser: the same cookie, and nothing else shared. */
        tab: () => createCodeAuth(createPortalRequests(fetcher), () => true),
        sent,
        then: (what: Between, method = 'POST') => wrong.push({ what, method }),
        offline: () => (isOnline = false),
        hasCookie: () => jar !== '',
    };
};

const PERSON = { name: 'Pat Example', company: 'Example Bakery', admin: true };

beforeAll(async () => {
    db = await pgliteDb();
}, 60_000);
afterAll(() => db.close());

beforeEach(async () => {
    down = false;
    await db.reset();
    const cookie = (await ownerSignIn(db.run, keys, OWNER_KEY, NOW))!.cookie;
    await setUp(db.run, (await firstOwner(db.run, readSession(keys.tagKey, cookie, NOW)!))!, NOW);
    const found = await whoAsks(db.run, keys, cookie, NOW);
    const owner = (found as Exclude<typeof found, 'no tables' | undefined>).who as Owner;
    const made = makeCode(keys.tagKey, NOW);
    const company = (await makeCompany(db.run, owner, { name: 'Example Bakery', seats: 3, first: 'Pat Example' }, made, NOW))!;
    await makeProject(db.run, owner, { company: company.company, name: 'Website', title: PORTAL_INTAKE.title, questions: PORTAL_INTAKE.questions }, NOW);
    code = made.shown;
    another = async () => {
        const next = makeCode(keys.tagKey, NOW);
        await makeCompany(db.run, owner, { name: 'Example Garage', seats: 3, first: 'Sam Example' }, next, NOW);
        return next.shown;
    };
});

describe('signing in with a code', () => {
    it('signs in, says who, and signs out', async () => {
        const { auth, hasCookie } = browser();
        expect(await auth.client()).toBeNull();
        expect(await auth.signInWithCode(code)).toBe('in');
        expect(await auth.client()).toEqual(PERSON);
        await auth.signOut();
        expect(hasCookie()).toBe(false);
        expect(await auth.client()).toBeNull();
    });

    it('reads a code that did not work, and one already used, the same way', async () => {
        expect(await browser().auth.signInWithCode('NOT-A-CODE')).toBe('refused');
        expect(await browser().auth.signInWithCode(code)).toBe('in');
        expect(await browser().auth.signInWithCode(code)).toBe('refused');
    });

    it('says to ask for a new code when the reply to the first try was lost', async () => {
        const pat = browser();
        pat.then('reply lost');
        expect(await pat.auth.signInWithCode(code)).toBe('unavailable');
        // Typed again, without dashes and in small letters: the same code.
        expect(await pat.auth.signInWithCode(code.replace(/-/g, '').toLowerCase())).toBe('new-code');
    });

    it('still just refuses a different code after a lost reply', async () => {
        const pat = browser();
        pat.then('reply lost');
        await pat.auth.signInWithCode(code);
        expect(await pat.auth.signInWithCode('ANOTHER-WRONG-ONE')).toBe('refused');
    });

    it('can try the same code again when the database was away', async () => {
        const pat = browser();
        down = true;
        expect(await pat.auth.signInWithCode(code)).toBe('unavailable');
        down = false;
        expect(await pat.auth.signInWithCode(code)).toBe('in');
    });

    it('sends nothing while offline, so no code is spent', async () => {
        const pat = browser();
        pat.offline();
        expect(await pat.auth.signInWithCode(code)).toBe('offline');
        expect(pat.sent).toEqual([]);
    });

    it('waits for its earlier requests to end before it sends a code', async () => {
        const order: string[] = [];
        let release = () => {};
        let first = true;
        const requests = createPortalRequests(async (_input, init) => {
            const method = init?.method ?? 'GET';
            if (first) {
                first = false;
                await new Promise<void>((done) => (release = done));
            }
            order.push(method);
            return new Response('{"ok":true,"signedIn":null}', { status: 200 });
        });
        const auth = createCodeAuth(requests, () => true);
        const asking = auth.client();
        const signing = auth.signInWithCode(code);
        await new Promise((done) => setTimeout(done, 10));
        expect(order).not.toContain('POST');
        release();
        await Promise.all([asking, signing]);
        expect(order.at(-1)).toBe('POST');
    });
});

describe('when there is no clear answer', () => {
    it('asking who is signed in rejects, and never says "nobody"', async () => {
        const pat = browser();
        await pat.auth.signInWithCode(code);
        pat.then('never sent', 'GET');
        await expect(pat.auth.client()).rejects.toBeDefined();
        down = true;
        await expect(pat.auth.client()).rejects.toBeDefined();
    });

    it.each([
        ['a page of some other site', new Response('<html>', { status: 200 })],
        ['no "signedIn" at all', new Response('{}', { status: 200 })],
        ['a person without a name', new Response('{"signedIn":{"role":"person","company":"Example Bakery","admin":true}}', { status: 200 })],
        ['a person without a company', new Response('{"signedIn":{"role":"person","name":"Pat Example","admin":true}}', { status: 200 })],
        ['a person with no word on being admin', new Response('{"signedIn":{"role":"person","name":"Pat Example","company":"Example Bakery"}}', { status: 200 })],
        ['an address that is not there', new Response('{"error":"not found"}', { status: 404 })],
    ])('rejects %s', async (_what, reply) => {
        const auth = createCodeAuth(createPortalRequests(async () => reply), () => true);
        await expect(auth.client()).rejects.toBeDefined();
    });

    it('reads the owner as nobody, until his pages are built', async () => {
        const auth = createCodeAuth(
            createPortalRequests(async () => new Response('{"signedIn":{"role":"owner"}}', { status: 200 })),
            () => true
        );
        expect(await auth.client()).toBeNull();
    });

    it('sign-out rejects when the database cannot end the session, even though the cookie is gone', async () => {
        const pat = browser();
        await pat.auth.signInWithCode(code);
        down = true;
        await expect(pat.auth.signOut()).rejects.toBeDefined();
        expect(pat.hasCookie()).toBe(false);
    });

    it('never calls it signed out on a retry, once the server may still hold the session', async () => {
        const pat = browser();
        await pat.auth.signInWithCode(code);
        down = true;
        await expect(pat.auth.signOut()).rejects.toBeDefined();
        down = false;
        // The cookie is gone, so a second try can end nothing. The session's row is still there.
        await expect(pat.auth.signOut()).rejects.toBeInstanceOf(SessionMayRemain);
        // Nor from another tab, or after a reload, which know nothing of the first try.
        await expect(pat.tab().signOut()).rejects.toBeInstanceOf(SessionMayRemain);
    });

    it('counts two presses of "Sign out" as one', async () => {
        const pat = browser();
        await pat.auth.signInWithCode(code);
        await Promise.all([pat.auth.signOut(), pat.auth.signOut()]);
        expect(pat.sent.filter((method) => method === 'DELETE')).toHaveLength(1);
    });

    it("never lets a failed try open somebody else's session as if it were one's own", async () => {
        const pat = browser();
        await pat.auth.signInWithCode(code);
        pat.then('never sent');
        expect(await pat.tab().signInWithCode(await another())).toBe('unavailable');
    });

    it('does not say "in" when it could not ask who was here before', async () => {
        const pat = browser();
        await pat.auth.signInWithCode(code);
        pat.then('never sent', 'GET');
        pat.then('never sent');
        expect(await pat.tab().signInWithCode(await another())).toBe('unavailable');
    });

    it('signs out as usual once somebody signs in again', async () => {
        const pat = browser();
        await pat.auth.signInWithCode(code);
        down = true;
        await expect(pat.auth.signOut()).rejects.toBeDefined();
        down = false;
        expect(await pat.auth.signInWithCode(await another())).toBe('in');
        await pat.auth.signOut();
        expect(pat.hasCookie()).toBe(false);
    });

    it('does not take just any 200 for a sign-out', async () => {
        const auth = createCodeAuth(createPortalRequests(async () => new Response('<html>', { status: 200 })), () => true);
        await expect(auth.signOut()).rejects.toBeDefined();
    });

    it('says "in" when the cookie arrived and the rest of the reply did not', async () => {
        const pat = browser();
        pat.then('body lost');
        expect(await pat.auth.signInWithCode(code)).toBe('in');
        expect(await pat.auth.client()).toEqual(PERSON);
    });

    it('sign-out rejects when the request never left, and works on the next try', async () => {
        const pat = browser();
        await pat.auth.signInWithCode(code);
        pat.then('never sent', 'DELETE');
        await expect(pat.auth.signOut()).rejects.toBeDefined();
        expect(pat.hasCookie()).toBe(true);
        await pat.auth.signOut();
        expect(pat.hasCookie()).toBe(false);
    });

    it('never writes a code anywhere', async () => {
        const said: unknown[] = [];
        const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((how) =>
            vi.spyOn(console, how).mockImplementation((...words) => void said.push(words))
        );
        const pat = browser();
        down = true;
        await pat.auth.signInWithCode(code);
        spies.forEach((spy) => spy.mockRestore());
        expect(JSON.stringify(said)).not.toContain(code);
        expect(JSON.stringify(said)).not.toContain(code.replace(/-/g, ''));
    });
});
