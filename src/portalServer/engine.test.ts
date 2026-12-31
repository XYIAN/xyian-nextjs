// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ask, DbProblem } from './db';
import { openNeon } from './engine';

// A made-up address: nothing answers at it, and nothing is sent there. Every request is caught here.
const URL_ = 'postgresql://portal:npg_madeUpForTests01@ep-made-up-123.us-east-2.aws.example.test/portal';

interface Sent {
    url: string;
    method?: string;
    body: unknown;
    headers: Record<string, string>;
    signal: unknown;
}
const caught = (status: number, body: unknown) => {
    const sent: Sent[] = [];
    vi.stubGlobal('fetch', async (url: unknown, init: RequestInit) => {
        sent.push({ url: String(url), method: init.method, body: JSON.parse(String(init.body)), headers: init.headers as Record<string, string>, signal: init.signal });
        return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    });
    return sent;
};
const ROWS = { command: 'SELECT', rowCount: 1, rowAsArray: true, fields: [{ name: 'name', dataTypeID: 25 }, { name: 'n', dataTypeID: 23 }], rows: [['Example Bakery', '7']] };

afterEach(() => vi.unstubAllGlobals());

describe("Neon's driver behind the one function type", () => {
    it('sends nothing when it is opened', () => {
        const sent = caught(200, ROWS);
        openNeon(URL_)(AbortSignal.timeout(1000));
        expect(sent).toHaveLength(0);
    });

    it('sends one statement as one request over HTTPS, values apart from the text, and gives rows by column name', async () => {
        const sent = caught(200, ROWS);
        const budget = AbortSignal.timeout(1000);
        const rows = await openNeon(URL_)(budget)('SELECT $1::text AS name, $2::text::int AS n', ['Example Bakery', null]);
        expect(rows).toEqual([{ name: 'Example Bakery', n: 7 }]);
        expect(sent).toHaveLength(1);
        expect(sent[0].url).toMatch(/^https:\/\/[^/]*example\.test\/sql$/);
        expect(sent[0].method).toBe('POST');
        expect(sent[0].body).toEqual({ query: 'SELECT $1::text AS name, $2::text::int AS n', params: ['Example Bakery', null] });
        // A statement that hangs is given up on at the request's own time, so the function can still answer.
        expect(sent[0].signal).toBe(budget);
    });

    it('with no values sends none', async () => {
        const sent = caught(200, ROWS);
        await openNeon(URL_)(AbortSignal.timeout(1000))('SELECT 1');
        expect(sent[0].body).toEqual({ query: 'SELECT 1', params: [] });
    });

    it("a statement the database refuses comes out as its code and nothing of the database's words", async () => {
        caught(400, { message: 'duplicate key value violates unique constraint: (hash)=(a-secret-hash)', code: '23505', detail: 'Key (hash)=(a-secret-hash) already exists.' });
        const problem = await ask(openNeon(URL_)(AbortSignal.timeout(1000)), 'SELECT 1', []).catch((thrown: unknown) => thrown);
        expect(problem).toBeInstanceOf(DbProblem);
        expect((problem as DbProblem).code).toBe('23505');
        expect(JSON.stringify(problem) + String(problem)).not.toContain('secret');
    });
});
