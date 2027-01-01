// @vitest-environment node
import { inspect } from 'node:util';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PORTAL_INTAKE } from '@/constants/portalIntake';
import { pgliteDb, type TestDb } from '@/test/portalDb';
import type { Run } from './db';
import { answersPost, mineGet, REQUEST_BUDGET, sessionDelete, sessionGet, sessionPost, type Setting } from './http';
import { portalKeys } from './settings';
import { ownerSignIn, whoAsks } from './signIn';
import { firstOwner, makeCompany, makeProject, setUp, type Owner } from './sql';
import { makeCode, readSession, type NewCode } from './tokens';

// Everything here is made up: two companies that do not exist, and settings that open nothing.
const OWNER_KEY = 'a made-up passphrase of forty characters!';
const ENV = { PORTAL_DATABASE_URL: 'postgresql://portal:npg_madeUpForTests01@db.example.test/portal', PORTAL_OWNER_KEY: OWNER_KEY };
const keys = portalKeys(ENV)!;

/** Who a cookie is from, where the tables are there. */
const from = async (run: Run, cookie: string, at: Date) => {
    const found = await whoAsks(run, keys, cookie, at);
    return found === 'no tables' ? undefined : found;
};
const NOW = new Date('2027-03-01T10:00:00.000Z');
const later = (days: number) => new Date(NOW.getTime() + days * 86_400_000);
const LIVE = 'xyian.com';
const LOCAL = 'localhost:3130';
const NAME = PORTAL_INTAKE.questions[0].id;

type Handler = (request: Request, setting: Setting) => Promise<Response>;
interface Asked {
    method?: string;
    host?: string;
    /** `null` leaves the header out. */
    origin?: string | null;
    cookie?: string;
    body?: unknown;
    /** The body as sent, in place of `body` as JSON. */
    raw?: string;
    headers?: Record<string, string>;
    /** Sends no host header, and this host in the address. */
    url?: string;
    /** The body in pieces, as a slow or careful sender gives it. */
    pieces?: string[];
}

let db: TestDb;
let opened = 0;
/** What each opening was given to stop its statements with. */
let budgets: unknown[] = [];
let at = NOW;
let owner: Owner;
let ownerCookie: string;

const setting = (over: Partial<Setting> = {}): Setting => ({
    on: true,
    env: ENV,
    open: (_url, budget) => {
        opened += 1;
        budgets.push(budget);
        return db.run;
    },
    now: () => at,
    ...over,
});

const request = (path: string, asked: Asked = {}): Request => {
    const method = asked.method ?? 'GET';
    const host = asked.host ?? LIVE;
    const headers: Record<string, string> = { ...(asked.url ? {} : { host }), ...asked.headers };
    const changes = method !== 'GET';
    const origin = asked.origin === undefined ? (changes ? `https://${host}` : null) : asked.origin;
    if (origin !== null) headers.origin = origin;
    if (asked.cookie) headers.cookie = asked.cookie;
    const text = asked.raw ?? (asked.body === undefined ? undefined : JSON.stringify(asked.body));
    const body = asked.pieces
        ? new ReadableStream<Uint8Array>({
              start(controller) {
                  for (const piece of asked.pieces!) controller.enqueue(new TextEncoder().encode(piece));
                  controller.close();
              },
          })
        : text;
    if (body !== undefined && !('content-type' in headers)) headers['content-type'] = 'application/json';
    // The host is what the request says it is, as on a real server, and not what the address holds.
    return new Request(`https://${asked.url ?? LIVE}/api/portal/${path}`, { method, headers, body, ...(asked.pieces && { duplex: 'half' }) } as RequestInit);
};

/** Every reply, whatever it says, is JSON that nothing may keep. */
const call = async (handler: Handler, path: string, asked: Asked = {}, over: Partial<Setting> = {}) => {
    const reply = await handler(request(path, asked), setting(over));
    expect(reply.headers.get('cache-control')).toBe('no-store');
    expect(reply.headers.get('content-type')).toBe('application/json; charset=utf-8');
    const text = await reply.text();
    return { status: reply.status, text, json: JSON.parse(text) as Record<string, unknown>, set: reply.headers.get('set-cookie') };
};

/** The cookie a reply set, as a browser would send it back. */
const kept = (set: string | null) => set!.split(';')[0];

const ALL: Array<[string, Handler, string, Asked]> = [
    ['GET session', sessionGet, 'session', {}],
    ['POST session', sessionPost, 'session', { method: 'POST', body: { code: 'x' } }],
    ['DELETE session', sessionDelete, 'session', { method: 'DELETE' }],
    ['GET mine', mineGet, 'mine', {}],
    ['POST answers', answersPost, 'answers', { method: 'POST', body: { form: 'x', question: 'x', seen: 0, value: 'x' } }],
];
const CHANGING = ALL.filter(([, , , asked]) => asked.method);
const WITH_BODY = ALL.filter(([, , , asked]) => asked.body);

beforeAll(async () => {
    db = await pgliteDb();
}, 60_000);
afterAll(() => db.close());

beforeEach(async () => {
    await db.reset();
    at = NOW;
    ownerCookie = (await ownerSignIn(db.run, keys, OWNER_KEY, NOW))!.cookie;
    await setUp(db.run, (await firstOwner(db.run, readSession(keys.tagKey, ownerCookie, NOW)!))!, NOW);
    owner = (await from(db.run, ownerCookie, NOW))!.who as Owner;
    opened = 0;
    budgets = [];
});
afterEach(() => vi.restoreAllMocks());

const company = async (name: string, first: string) => {
    const code = makeCode(keys.tagKey, NOW);
    const made = (await makeCompany(db.run, owner, { name, seats: 3, first }, code, NOW))!;
    const project = (await makeProject(db.run, owner, { company: made.company, name: 'Website', title: PORTAL_INTAKE.title, questions: PORTAL_INTAKE.questions }, NOW))!;
    return { ...made, ...project, code };
};
/** Signs in at the address, as a page would, and gives the cookie as a browser sends it back. */
const signIn = async (code: NewCode, over: Partial<Setting> = {}, host = LIVE) => {
    const reply = await call(sessionPost, 'session', { method: 'POST', body: { code: code.shown }, host }, over);
    expect(reply.status).toBe(200);
    return kept(reply.set);
};
const statements = async (work: () => Promise<unknown>) => {
    const before = db.asked();
    await work();
    return db.asked() - before;
};

describe('before anything else', () => {
    it.each(ALL)('%s is not there in a build without both switches, and opens nothing', async (_name, handler, path, asked) => {
        const reply = await call(handler, path, asked, { on: false });
        expect(reply.status).toBe(404);
        expect(opened).toBe(0);
    });

    it.each(ALL)('%s is not there on any host but the live one', async (_name, handler, path, asked) => {
        for (const host of ['6990aa11bb22cc33dd44ee55--xyian.netlify.app', 'xyian.netlify.app', 'www.xyian.com', 'xyian.com.example', LOCAL]) {
            expect((await call(handler, path, { ...asked, host })).status).toBe(404);
        }
        // A proxy that says the visitor asked for another host is believed, too.
        expect((await call(handler, path, { ...asked, headers: { 'x-forwarded-host': 'xyian.netlify.app' } })).status).toBe(404);
        // But what a proxy header says never makes another host the live one.
        expect((await call(handler, path, { ...asked, host: '6990aa11bb22cc33dd44ee55--xyian.netlify.app', headers: { 'x-forwarded-host': LIVE } })).status).toBe(404);
        expect(opened).toBe(0);
    });

    it('judges a request that names no host by its address', async () => {
        expect((await call(sessionGet, 'session', { url: LIVE })).status).toBe(200);
        expect((await call(sessionGet, 'session', { url: 'xyian.netlify.app' })).status).toBe(404);
    });

    it('serves another host only when the setting names this machine', async () => {
        const local = { env: { ...ENV, PORTAL_HOST: LOCAL } };
        expect((await call(sessionGet, 'session', { host: LOCAL }, local)).status).toBe(200);
        expect((await call(sessionGet, 'session', { host: LIVE }, local)).status).toBe(404);
        expect((await call(sessionGet, 'session', { host: '127.0.0.1:3130' }, { env: { ...ENV, PORTAL_HOST: '127.0.0.1:3130' } })).status).toBe(200);
        for (const PORTAL_HOST of ['xyian.netlify.app', 'evil.example', 'localhost.evil.example', 'localhost:3130.evil.example', 'evil-localhost:3130', 'localhost']) {
            const other = { env: { ...ENV, PORTAL_HOST } };
            expect((await call(sessionGet, 'session', { host: PORTAL_HOST }, other)).status).toBe(404);
            expect((await call(sessionGet, 'session', { host: LIVE }, other)).status).toBe(200);
        }
    });

    it.each(ALL)('%s says "unavailable" without both server settings, and opens nothing', async (_name, handler, path, asked) => {
        for (const env of [{}, { PORTAL_DATABASE_URL: ENV.PORTAL_DATABASE_URL }, { ...ENV, PORTAL_OWNER_KEY: 'too short' }]) {
            const reply = await call(handler, path, asked, { env });
            expect(reply.status).toBe(503);
            expect(reply.json).toEqual({ error: 'unavailable' });
        }
        expect(opened).toBe(0);
    });

    it.each(CHANGING)('%s is refused unless it comes from the site itself', async (_name, handler, path, asked) => {
        for (const origin of [null, 'https://evil.example', 'http://xyian.com', 'https://xyian.com.evil.example', 'null']) {
            expect((await call(handler, path, { ...asked, origin })).status).toBe(403);
        }
        for (const from of ['cross-site', 'same-site', 'none']) {
            expect((await call(handler, path, { ...asked, headers: { 'sec-fetch-site': from } })).status).toBe(403);
        }
        expect(opened).toBe(0);
    });

    it.each(WITH_BODY)('%s takes a JSON object of a sensible size and nothing else', async (_name, handler, path, asked) => {
        const post = (over: Asked) => call(handler, path, { ...asked, body: undefined, ...over });
        expect((await post({ raw: '{"code":"x"}', headers: { 'content-type': 'text/plain' } })).status).toBe(415);
        expect((await post({ raw: 'code=x', headers: { 'content-type': 'application/x-www-form-urlencoded' } })).status).toBe(415);
        for (const type of ['text/plain; application/json', 'application/jsonx', 'xapplication/json', 'multipart/form-data; boundary=application/json']) {
            expect((await post({ raw: '{"code":"x"}', headers: { 'content-type': type } })).status, type).toBe(415);
        }
        expect((await post({ raw: '{"code":', headers: { 'content-type': 'application/json; charset=utf-8' } })).status).toBe(400);
        expect((await post({ raw: '{"code":' })).status).toBe(400);
        for (const raw of ['[]', '"text"', 'null', '7']) expect((await post({ raw })).status).toBe(400);
        expect((await post({ raw: JSON.stringify({ code: 'x'.repeat(40_000) }) })).status).toBe(413);
        // What the request says about its length is not believed over its length.
        expect((await post({ raw: JSON.stringify({ code: 'x'.repeat(40_000) }), headers: { 'content-length': '12' } })).status).toBe(413);
        // Nor is a body that comes in small pieces: the pieces are added up.
        expect((await post({ pieces: ['{"code":"', ...Array.from({ length: 50 }, () => 'x'.repeat(1000)), '"}'] })).status).toBe(413);
        expect(opened).toBe(0);
    });
});

describe('session', () => {
    it('says nobody is signed in, without asking the database, to a visitor with no cookie or a made-up one', async () => {
        const made = ['__Host-xyian-portal=nonsense', '__Host-xyian-portal=p.zzzz.' + 'A'.repeat(43) + '.AAAAAAAAAAAAAAAAAAAAAA', 'other=1'];
        expect(
            await statements(async () => {
                expect((await call(sessionGet, 'session')).json).toEqual({ signedIn: null });
                for (const cookie of made) expect((await call(sessionGet, 'session', { cookie })).json).toEqual({ signedIn: null });
            })
        ).toBe(0);
        expect(opened).toBe(0);
    });

    it('trades a code for a cookie scripts cannot read, once', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const reply = await call(sessionPost, 'session', { method: 'POST', body: { code: bakery.code.shown } });
        expect(reply.status).toBe(200);
        expect(reply.json).toEqual({ ok: true });
        expect(reply.set).toMatch(/^__Host-xyian-portal=p\.[^;]+; Path=\/; Expires=[^;]+; HttpOnly; Secure; SameSite=Lax$/);
        expect(reply.set).not.toMatch(/domain/i);
        // The code itself is nowhere in the reply.
        expect(reply.text + reply.set).not.toContain(bakery.code.code);

        const again = await call(sessionPost, 'session', { method: 'POST', body: { code: bakery.code.shown } });
        const junk = await call(sessionPost, 'session', { method: 'POST', body: { code: 'ABCD-EFGH-JKMN-PQRS-TVWX-YZ01-2345' } });
        expect(again.status).toBe(401);
        expect([again.status, again.text, again.set]).toEqual([junk.status, junk.text, junk.set]);
        expect(junk.json).toEqual({ error: 'refused' });
    });

    it('asks the database nothing about a code this server did not make', async () => {
        await company('Example Bakery', 'Robin');
        opened = 0;
        const asked = await statements(async () => {
            for (const code of ['ABCD-EFGH-JKMN-PQRS-TVWX-YZ01-2345', '', 'x'.repeat(500)]) {
                expect((await call(sessionPost, 'session', { method: 'POST', body: { code } })).status).toBe(401);
            }
        });
        expect([asked, opened]).toEqual([0, 0]);
    });

    it('takes a code as text and nothing else, and not the owner key', async () => {
        for (const body of [{}, { code: 7 }, { code: null }, { code: ['x'] }, { code: { toString: 'x' } }, { ownerKey: OWNER_KEY }, { code: 'x', ownerKey: OWNER_KEY }]) {
            const reply = await call(sessionPost, 'session', { method: 'POST', body });
            expect(reply.status).toBe(400);
            expect(reply.set).toBeNull();
        }
        expect(opened).toBe(0);
    });

    it('says who is signed in by name and company, with no ids', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const cookie = await signIn(bakery.code);
        const reply = await call(sessionGet, 'session', { cookie });
        expect(reply.json).toEqual({ signedIn: { role: 'person', name: 'Robin', company: 'Example Bakery', admin: true } });
        expect(reply.text).not.toContain(bakery.person);
        expect(reply.text).not.toContain(bakery.company);
        expect((await call(sessionGet, 'session', { cookie: `__Host-xyian-portal=${ownerCookie}` })).json).toEqual({ signedIn: { role: 'owner' } });
    });

    it('finds its cookie among others, and does not take one of another name', async () => {
        const cookie = await signIn((await company('Example Bakery', 'Robin')).code);
        const value = cookie.split('=')[1];
        expect((await call(sessionGet, 'session', { cookie: `theme=dark; ${cookie}; other=1` })).json.signedIn).not.toBeNull();
        expect((await call(sessionGet, 'session', { cookie: `xyian-portal=${value}; xyian-portal-local=${value}; x__Host-xyian-portal=${value}` })).json).toEqual({ signedIn: null });
    });

    it('takes no cookie when two of its name are sent, or when the name only looks like its own', async () => {
        const mine = await signIn((await company('Example Bakery', 'Robin')).code);
        const theirs = await signIn((await company('Example Garage', 'Sam')).code);
        expect((await call(sessionGet, 'session', { cookie: mine })).json.signedIn).toMatchObject({ name: 'Robin' });
        for (const cookie of [`${theirs}; ${mine}`, `${mine}; ${theirs}`, `${mine}; ${mine}`]) {
            expect((await call(sessionGet, 'session', { cookie })).json, cookie.length.toString()).toEqual({ signedIn: null });
        }
        // A name padded with a space that is not a plain one is another name, which a browser lets any subdomain set.
        for (const pad of ['\u00a0', '\u000b', '\u000c', '\u0085']) {
            const reply = await call(sessionGet, 'session', { cookie: `${pad}${theirs}; ${mine}` });
            expect(reply.json.signedIn, escape(pad)).toMatchObject({ name: 'Robin' });
        }
        // Plain spaces and tabs around a cookie are how a browser may send it.
        expect((await call(sessionGet, 'session', { cookie: `other=1;\t ${mine} ` })).json.signedIn).toMatchObject({ name: 'Robin' });
    });

    it("leaves the owner's cookie alone while there are no tables to hold its row", async () => {
        await db.reset();
        const cookie = `__Host-xyian-portal=${(await ownerSignIn(db.run, keys, OWNER_KEY, NOW))!.cookie}`;
        // That cookie is the one thing that opens the database's setup: taking it away would sign the owner out before it.
        const who = await call(sessionGet, 'session', { cookie });
        expect([who.json, who.set]).toEqual([{ signedIn: null }, null]);
        const none = await call(mineGet, 'mine', { cookie });
        expect([none.status, none.set]).toEqual([401, null]);
    });

    it('gives a longer-lived cookie when one is due, and not before', async () => {
        const cookie = await signIn((await company('Example Bakery', 'Robin')).code);
        expect((await call(sessionGet, 'session', { cookie })).set).toBeNull();
        at = later(2);
        const renewed = await call(sessionGet, 'session', { cookie });
        expect(renewed.set).toMatch(/^__Host-xyian-portal=p\.[^;]+; Path=\/; Expires=[^;]+; HttpOnly; Secure; SameSite=Lax$/);
        expect(kept(renewed.set)).not.toBe(cookie);
        expect((await call(sessionGet, 'session', { cookie: kept(renewed.set) })).json.signedIn).not.toBeNull();
    });

    it('signs out: the row is removed, the cookie taken away, and the old cookie opens nothing', async () => {
        const cookie = await signIn((await company('Example Bakery', 'Robin')).code);
        const out = await call(sessionDelete, 'session', { method: 'DELETE', cookie });
        expect(out.status).toBe(200);
        expect(out.json).toEqual({ ok: true, ended: true });
        expect(out.set).toBe('__Host-xyian-portal=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
        expect(Number((await db.run(`SELECT count(*)::int AS n FROM portal_session WHERE role = 'person'`))[0].n)).toBe(0);

        const after = await call(sessionGet, 'session', { cookie });
        expect(after.json).toEqual({ signedIn: null });
        // A cookie that no longer counts is taken away, so the browser stops sending it.
        expect(after.set).toBe(out.set);
        expect((await call(mineGet, 'mine', { cookie })).status).toBe(401);
    });

    it('signing out with no cookie, or a made-up one, asks the database nothing', async () => {
        const asked = await statements(async () => {
            for (const cookie of [undefined, '__Host-xyian-portal=nonsense']) {
                const out = await call(sessionDelete, 'session', { method: 'DELETE', cookie });
                expect([out.status, out.set]).toEqual([200, '__Host-xyian-portal=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax']);
                // It says that it ended nothing, so that no page claims more than happened.
                expect(out.json).toEqual({ ok: true, ended: false });
            }
        });
        expect([asked, opened]).toEqual([0, 0]);
    });

    it('on this machine the cookie has a plain name and no Secure, and the live name does not count there', async () => {
        const local = { env: { ...ENV, PORTAL_HOST: LOCAL } };
        const bakery = await company('Example Bakery', 'Robin');
        const reply = await call(sessionPost, 'session', { method: 'POST', body: { code: bakery.code.shown }, host: LOCAL, origin: `http://${LOCAL}` }, local);
        expect(reply.set).toMatch(/^xyian-portal-local=p\.[^;]+; Path=\/; Expires=[^;]+; HttpOnly; SameSite=Lax$/);
        const value = kept(reply.set).split('=')[1];
        expect((await call(sessionGet, 'session', { host: LOCAL, cookie: kept(reply.set) }, local)).json.signedIn).not.toBeNull();
        expect((await call(sessionGet, 'session', { host: LOCAL, cookie: `__Host-xyian-portal=${value}` }, local)).json).toEqual({ signedIn: null });
        // And the plain name never counts on the live host.
        expect((await call(sessionGet, 'session', { cookie: `xyian-portal-local=${value}` })).json).toEqual({ signedIn: null });
        // On this machine a page is served over http, and only its own origin counts.
        const out = (origin: string) => call(sessionDelete, 'session', { method: 'DELETE', host: LOCAL, origin }, local);
        expect((await out(`https://${LIVE}`)).status).toBe(403);
        expect((await out(`http://${LOCAL}`)).status).toBe(200);
    });
});

describe('mine', () => {
    it('is for a person who is signed in: nobody gets 401 and the owner 403', async () => {
        await company('Example Bakery', 'Robin');
        expect((await call(mineGet, 'mine')).status).toBe(401);
        expect((await call(mineGet, 'mine', { cookie: '__Host-xyian-portal=nonsense' })).status).toBe(401);
        expect((await call(mineGet, 'mine', { cookie: `__Host-xyian-portal=${ownerCookie}` })).status).toBe(403);
    });

    it("gives a person their own company's projects and nothing of another's", async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const garage = await company('Example Garage', 'Sam');
        const [robin, sam] = [await signIn(bakery.code), await signIn(garage.code)];
        await call(answersPost, 'answers', { method: 'POST', cookie: robin, body: { form: bakery.form, question: NAME, seen: 0, value: 'Example Bakery' } });

        const hers = await call(mineGet, 'mine', { cookie: robin });
        expect(hers.status).toBe(200);
        const projects = hers.json.projects as Array<{ id: string; forms: Array<{ id: string; answers: Record<string, { value: string; version: number; by: string }> }> }>;
        expect(projects.map(({ id }) => id)).toEqual([bakery.project]);
        expect(projects[0].forms[0].answers[NAME]).toMatchObject({ value: 'Example Bakery', version: 1, by: 'Robin' });

        const his = await call(mineGet, 'mine', { cookie: sam });
        expect(his.text).toContain(garage.project);
        for (const hidden of [bakery.project, bakery.form, 'Example Bakery', 'Robin']) expect(his.text).not.toContain(hidden);
    });
});

describe('a cookie on the way back', () => {
    it('is taken away by mine and by answers when it no longer counts', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const cookie = await signIn(bakery.code);
        await call(sessionDelete, 'session', { method: 'DELETE', cookie });
        const clear = '__Host-xyian-portal=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
        const mine = await call(mineGet, 'mine', { cookie });
        expect([mine.status, mine.set]).toEqual([401, clear]);
        const answer = await call(answersPost, 'answers', { method: 'POST', cookie, body: { form: bakery.form, question: NAME, seen: 0, value: 'Example Bakery' } });
        expect([answer.status, answer.set]).toEqual([401, clear]);
        // Somebody with no cookie has none to take away.
        expect((await call(mineGet, 'mine')).set).toBeNull();
    });

    it('is renewed by mine and by answers when it is due', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const cookie = await signIn(bakery.code);
        at = later(2);
        const mine = await call(mineGet, 'mine', { cookie });
        expect(mine.set).toMatch(/^__Host-xyian-portal=p\.[^;]+; Path=\/; Expires=/);
        const answer = await call(answersPost, 'answers', { method: 'POST', cookie, body: { form: bakery.form, question: NAME, seen: 0, value: 'Example Bakery' } });
        expect([answer.status, answer.set?.slice(0, 22)]).toEqual([200, '__Host-xyian-portal=p.']);
    });
});

describe('the database, for somebody past the tag', () => {
    it('is opened once a request, however many statements the request runs, and given one time to be done by', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const cookie = await signIn(bakery.code);
        opened = 0;
        budgets = [];
        const limit = vi.spyOn(AbortSignal, 'timeout');
        const asked = await statements(() => call(answersPost, 'answers', { method: 'POST', cookie, body: { form: bakery.form, question: NAME, seen: 0, value: 'Example Bakery' } }));
        expect(asked).toBeGreaterThan(1);
        expect(opened).toBe(1);
        expect(budgets[0]).toBeInstanceOf(AbortSignal);
        expect(limit.mock.calls).toEqual([[REQUEST_BUDGET]]);
        // Well inside what a function is given to answer in.
        expect(REQUEST_BUDGET).toBeLessThanOrEqual(9_000);
    });
});

describe('answers', () => {
    const answer = (cookie: string | undefined, body: unknown, over: Partial<Setting> = {}) => call(answersPost, 'answers', { method: 'POST', cookie, body }, over);

    it('is for somebody signed in', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const body = { form: bakery.form, question: NAME, seen: 0, value: 'Example Bakery' };
        expect((await answer(undefined, body)).status).toBe(401);
        expect((await answer('__Host-xyian-portal=nonsense', body)).status).toBe(401);
        expect(Number((await db.run('SELECT count(*)::int AS n FROM portal_answer'))[0].n)).toBe(0);
    });

    it('adds a version, and says so when the answer changed meanwhile', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const robin = await signIn(bakery.code);
        const body = { form: bakery.form, question: NAME, seen: 0, value: 'Example Bakery' };
        const first = await answer(robin, body);
        expect([first.status, first.json]).toEqual([200, { version: 1 }]);
        const stale = await answer(robin, { ...body, value: 'Another name' });
        expect([stale.status, stale.json]).toEqual([409, { error: 'changed' }]);
        expect((await answer(robin, { ...body, seen: 1, value: 'Another name' })).json).toEqual({ version: 2 });
    });

    it("answers 404 for another company's form, and for no form at all, in the same words", async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const garage = await company('Example Garage', 'Sam');
        const sam = await signIn(garage.code);
        const theirs = await answer(sam, { form: bakery.form, question: NAME, seen: 0, value: 'Example Garage' });
        const none = await answer(sam, { form: '00000000-0000-4000-8000-000000000000', question: NAME, seen: 0, value: 'Example Garage' });
        expect(theirs.status).toBe(404);
        expect([theirs.status, theirs.text]).toEqual([none.status, none.text]);
        expect(Number((await db.run('SELECT count(*)::int AS n FROM portal_answer'))[0].n)).toBe(0);
    });

    it('says in words why an answer does not fit, and refuses what is not an answer at all', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const robin = await signIn(bakery.code);
        const body = { form: bakery.form, question: NAME, seen: 0, value: 'x' };
        const long = await answer(robin, { ...body, value: 'x'.repeat(5000) });
        expect(long.status).toBe(422);
        expect(typeof long.json.problem).toBe('string');
        expect((await answer(robin, { ...body, question: 'no-such-question' })).status).toBe(422);
        for (const wrong of [{ ...body, person: bakery.person }, { ...body, company: bakery.company }, { ...body, role: 'owner' }, { ...body, value: 7 }, { ...body, value: null }, { ...body, form: 7 }, { ...body, question: {} }, { ...body, seen: '0' }, { ...body, seen: 1.5 }, { form: bakery.form }, {}]) {
            const reply = await answer(robin, wrong);
            expect(reply.status).toBe(400);
        }
        expect(Number((await db.run('SELECT count(*)::int AS n FROM portal_answer'))[0].n)).toBe(0);
    });

    it('takes an answer from the owner, marked as the owner\'s whatever anybody is called', async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const reply = await answer(`__Host-xyian-portal=${ownerCookie}`, { form: bakery.form, question: NAME, seen: 0, value: 'Example Bakery' });
        expect([reply.status, reply.json]).toEqual([200, { version: 1 }]);
        const hers = await call(mineGet, 'mine', { cookie: await signIn(bakery.code) });
        const [project] = hers.json.projects as Array<{ forms: Array<{ answers: Record<string, { role: string; by: string }> }> }>;
        expect(project.forms[0].answers[NAME]).toMatchObject({ role: 'owner', by: '' });
    });

    it("says 429 when the company's day is full", async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const robin = await signIn(bakery.code);
        const body = { form: bakery.form, question: NAME, seen: 0, value: 'Example Bakery' };
        expect((await answer(robin, body, { daily: 1 })).status).toBe(200);
        const full = await answer(robin, { ...body, seen: 1, value: 'Another name' }, { daily: 1 });
        expect([full.status, full.json]).toEqual([429, { error: 'too many' }]);
    });
});

describe('when something fails inside', () => {
    it('a statement the database refuses is answered with "unavailable" and logged by its code alone', async () => {
        const cookie = await signIn((await company('Example Bakery', 'Robin')).code);
        const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
        const refuse = () => async () => {
            throw Object.assign(new Error('duplicate key: (hash)=(a-secret-hash) for Example Bakery'), { code: '23505' });
        };
        for (const [, handler, path, asked] of ALL) {
            const body = path === 'session' && asked.method === 'POST' ? { code: makeCode(keys.tagKey, NOW).shown } : asked.body;
            const reply = await call(handler, path, { ...asked, body, cookie }, { open: refuse });
            expect([path, asked.method, reply.status, reply.json]).toEqual([path, asked.method, 503, { error: 'unavailable' }]);
            // Signing out takes the cookie away even so: a page's scripts cannot, and on a shared computer
            // the session would work again once the database is back.
            const out = path === 'session' && asked.method === 'DELETE';
            expect(reply.set).toBe(out ? '__Host-xyian-portal=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax' : null);
        }
        // Everything that was logged, as a log would show it: an error among it shows its words.
        const said = inspect(logged.mock.calls, { depth: 6 });
        expect(said).toContain('23505');
        for (const secret of ['a-secret-hash', 'Example Bakery', 'duplicate key']) expect(said).not.toContain(secret);
    });

    it('anything else unexpected is answered with "failed" and logged by its kind alone', async () => {
        const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
        const reply = await call(sessionGet, 'session', {}, {
            now: () => {
                throw new TypeError('a detail that must not get out');
            },
        });
        expect([reply.status, reply.json]).toEqual([500, { error: 'failed' }]);
        const said = inspect(logged.mock.calls, { depth: 6 });
        expect(said).toContain('TypeError');
        expect(said + reply.text).not.toContain('a detail');
    });
});
