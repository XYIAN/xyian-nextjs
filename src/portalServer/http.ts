import 'server-only';
import { SITE } from '@/constants/site';
import { DbProblem, type Run } from './db';
import { portalKeys, type PortalKeys } from './settings';
import { codeSignIn, whoAsks } from './signIn';
import { addAnswer, mine, signOut, type Who } from './sql';
import { readSession } from './tokens';

/**
 * The portal's addresses, as functions from a request to a reply. A route file hands its request to
 * one of these and does nothing else, so that everything a request can do is here and under test.
 *
 * Every one checks the same things first, in the same order, and opens no connection until somebody
 * is past the tag: see "What every address checks first" in docs/client-portal-server.md.
 */

/** What an address runs with. The route files give the live one; a test gives its own. */
export interface Setting {
    /** Whether the build has both of the portal's switches. Read when the site is built. */
    on: boolean;
    /** The server's settings. */
    env: Record<string, string | undefined>;
    /**
     * Opens the database. Called at most once a request, and only for somebody past the tag. Every
     * statement of the request stops when `budget` does.
     */
    open: (url: string, budget: AbortSignal) => Run;
    now: () => Date;
    /** A company's answers in a day, where a test wants fewer. */
    daily?: number;
}

/** The longest body an address reads, in bytes. The longest answer is 4,000 characters. */
const BODY_MOST = 40_000;
/**
 * How long all the statements of one request may take together, in milliseconds. A database that was
 * asleep wakes well within it, and the function still has time to answer.
 */
export const REQUEST_BUDGET = 8_000;

const LIVE_HOST = new URL(SITE.url).host;
/** This machine and nothing that only looks like it. */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1):\d{2,5}$/;

/**
 * The one host that is served. `PORTAL_HOST` counts only when it names this machine, for local runs
 * and tests: it can never make an older deploy's address a second door.
 */
const servedHost = (env: Setting['env']): { host: string; local: boolean } => {
    const named = env.PORTAL_HOST;
    return named && LOCAL_HOST.test(named) ? { host: named, local: true } : { host: LIVE_HOST, local: false };
};

/** The cookie as this host has it. Not every browser keeps a `Secure` cookie on http://localhost. */
const cookieOf = (local: boolean) =>
    local ? { name: 'xyian-portal-local', ends: 'HttpOnly; SameSite=Lax' } : { name: '__Host-xyian-portal', ends: 'HttpOnly; Secure; SameSite=Lax' };

const reply = (status: number, body: unknown, cookie?: string): Response => {
    const headers = new Headers({ 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' });
    if (cookie) headers.set('set-cookie', cookie);
    return new Response(JSON.stringify(body), { status, headers });
};

/** A stop on the way: the reply to give in place of going on. */
class Stop {
    constructor(readonly reply: Response) {}
}
const stop = (status: number, error: string, cookie?: string): never => {
    throw new Stop(reply(status, { error }, cookie));
};

/** What a request is allowed to work with once it is past the first checks. */
interface Past {
    keys: PortalKeys;
    run: Run;
    now: Date;
    /** The session cookie's value, if the request has one. */
    cookie: string | undefined;
    setCookie: (value: string, until: Date) => string;
    clearCookie: string;
}

/** Steps 1 to 4. `changes` is for a request that changes something. */
const past = (request: Request, setting: Setting, changes: boolean): Past => {
    if (!setting.on) stop(404, 'not found');

    const { host, local } = servedHost(setting.env);
    const asked = request.headers.get('host') ?? new URL(request.url).host;
    const forwarded = request.headers.get('x-forwarded-host');
    if (asked !== host || (forwarded !== null && forwarded !== host)) stop(404, 'not found');

    const keys = portalKeys(setting.env);
    if (!keys) return stop(503, 'unavailable');

    if (changes) {
        const from = request.headers.get('sec-fetch-site');
        if (request.headers.get('origin') !== `${local ? 'http' : 'https'}://${host}` || (from !== null && from !== 'same-origin')) {
            stop(403, 'not allowed');
        }
    }

    const { name, ends } = cookieOf(local);
    // Plain spaces and tabs only are taken off a name: a browser holds a name padded with any other
    // space to none of the `__Host-` rules, so any subdomain could set one. And two cookies of the
    // name are no cookie: which of them a browser sends first is not ours to rely on.
    const sent = (request.headers.get('cookie') ?? '')
        .split(';')
        .map((part) => part.replace(/^[ \t]+|[ \t]+$/g, ''))
        .filter((part) => part.startsWith(`${name}=`));
    const cookie = sent.length === 1 ? sent[0].slice(name.length + 1) : '';
    let opened: Run | undefined;
    return {
        keys,
        run: (text, values) => (opened ??= setting.open(keys.url, AbortSignal.timeout(REQUEST_BUDGET)))(text, values),
        now: setting.now(),
        cookie: cookie || undefined,
        setCookie: (value, until) => `${name}=${value}; Path=/; Expires=${until.toUTCString()}; ${ends}`,
        clearCookie: `${name}=; Path=/; Max-Age=0; ${ends}`,
    };
};

/** A body: JSON, an object, with these keys and no others, and no longer than an answer could need. */
const bodyOf = async (request: Request, allowed: string[]): Promise<Record<string, unknown>> => {
    if (!/^application\/json\s*(;|$)/i.test(request.headers.get('content-type') ?? '')) stop(415, 'not JSON');
    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = request.body?.getReader();
    while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > BODY_MOST) {
            await reader.cancel();
            stop(413, 'too long');
        }
        chunks.push(value);
    }
    let body: unknown;
    try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
        stop(400, 'not JSON');
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body) || !Object.keys(body).every((key) => allowed.includes(key))) {
        stop(400, 'not understood');
    }
    return body as Record<string, unknown>;
};

/**
 * Who is asking, by the cookie and nothing else, and the cookie to send back: a longer-lived one when
 * it is due, and for nobody the one that takes a dead cookie away. While there are no tables, nothing
 * is taken away: the owner's first cookie is from before them, and it is what opens their setup.
 */
const asker = async ({ keys, run, now, cookie, setCookie, clearCookie }: Past): Promise<{ who?: Who; cookie?: string }> => {
    if (!cookie) return {};
    const found = await whoAsks(run, keys, cookie, now);
    if (found === 'no tables') return {};
    if (!found) return { cookie: clearCookie };
    return { who: found.who, cookie: found.renewed && setCookie(found.renewed.value, found.renewed.until) };
};

/** Somebody who is signed in, or a 401 that also takes away a cookie that no longer counts. */
const signedIn = async (through: Past): Promise<{ who: Who; cookie?: string }> => {
    const { who, cookie } = await asker(through);
    return who ? { who, cookie } : stop(401, 'signed out', cookie);
};

/** The reply to a statement the database refused, and its code in the log: nothing of its words. */
const unavailable = (problem: DbProblem, cookie?: string): Response => {
    console.error(`portal: the database refused a statement (${problem.code ?? 'no code'})`);
    return reply(503, { error: 'unavailable' }, cookie);
};

/** Runs an address, and makes sure that nothing from inside gets out when it fails. */
const answered = async (work: () => Promise<Response>): Promise<Response> => {
    try {
        return await work();
    } catch (problem) {
        if (problem instanceof Stop) return problem.reply;
        if (problem instanceof DbProblem) return unavailable(problem);
        const kind = problem instanceof Error && /^[A-Za-z]{1,40}$/.test(problem.name) ? problem.name : 'unknown';
        console.error(`portal: an address failed (${kind})`);
        return reply(500, { error: 'failed' });
    }
};

/** Who is signed in: a name, a company's name and whether they are its admin. No ids. */
export const sessionGet = (request: Request, setting: Setting): Promise<Response> =>
    answered(async () => {
        const through = past(request, setting, false);
        const { who, cookie } = await asker(through);
        if (!who) return reply(200, { signedIn: null }, cookie);
        const signedIn = who.role === 'owner' ? { role: who.role } : { role: who.role, name: who.name, company: who.companyName, admin: who.admin };
        return reply(200, { signedIn }, cookie);
    });

/** Trades a code for a session. Whatever is wrong with the code, the reply is the same. */
export const sessionPost = (request: Request, setting: Setting): Promise<Response> =>
    answered(async () => {
        const through = past(request, setting, true);
        const { code } = await bodyOf(request, ['code']);
        if (typeof code !== 'string') return stop(400, 'not understood');
        const session = await codeSignIn(through.run, through.keys, code, through.now);
        if (!session) return stop(401, 'refused');
        return reply(200, { ok: true }, through.setCookie(session.cookie, session.until));
    });

/**
 * Signs out: the session's row is removed and the cookie taken away. The cookie goes even when the
 * database cannot be reached, and the reply still says so: a page's scripts cannot take it away, and on
 * a shared computer the session would otherwise work again once the database is back. Its row then
 * lasts until it runs out.
 */
export const sessionDelete = (request: Request, setting: Setting): Promise<Response> =>
    answered(async () => {
        const through = past(request, setting, true);
        const read = through.cookie && readSession(through.keys.tagKey, through.cookie, through.now);
        try {
            if (read) await signOut(through.run, read);
        } catch (problem) {
            if (problem instanceof DbProblem) return unavailable(problem, through.clearCookie);
            throw problem;
        }
        // `ended`: the cookie named a session, and its row is gone. Without one, nothing was ended.
        return reply(200, { ok: true, ended: Boolean(read) }, through.clearCookie);
    });

/** Everything of the asking person's company. */
export const mineGet = (request: Request, setting: Setting): Promise<Response> =>
    answered(async () => {
        const through = past(request, setting, false);
        const { who, cookie } = await signedIn(through);
        if (who.role !== 'person') return stop(403, 'not allowed');
        return reply(200, await mine(through.run, who), cookie);
    });

const WHY = { 'not found': 404, changed: 409, 'too many': 429 } as const;

/** Adds one answer to one form. */
export const answersPost = (request: Request, setting: Setting): Promise<Response> =>
    answered(async () => {
        const through = past(request, setting, true);
        const { form, question, seen, value } = await bodyOf(request, ['form', 'question', 'seen', 'value']);
        if (typeof form !== 'string' || typeof question !== 'string' || typeof value !== 'string' || typeof seen !== 'number' || !Number.isInteger(seen)) {
            return stop(400, 'not understood');
        }
        const { who, cookie } = await signedIn(through);
        const added = await addAnswer(through.run, who, { form, question, seen, value }, through.now, setting.daily);
        if (added.ok) return reply(200, { version: added.version }, cookie);
        if (added.why === 'invalid') return reply(422, { error: 'invalid', problem: added.problem }, cookie);
        return reply(WHY[added.why], { error: added.why }, cookie);
    });
