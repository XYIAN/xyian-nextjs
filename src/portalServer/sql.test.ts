// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PORTAL_INTAKE } from '@/constants/portalIntake';
import { pgliteDb, postgresDb, type TestDb } from '@/test/portalDb';
import type { Run } from './db';
import { LAYOUT, LAYOUT_VERSION } from './layout';
import { portalKeys } from './settings';
import { codeSignIn, ownerSignIn, whoAsks } from './signIn';
import { addAnswer, firstOwner, layoutState, makeCompany, makeProject, mine, setUp, signOut, signOutEverywhere, whoIs, type Owner, type Person } from './sql';
import { makeCode, makeSession, readSession, type NewCode } from './tokens';

// Everything here is made up: two companies that do not exist, and settings that open nothing.
const OWNER_KEY = 'a made-up passphrase of forty characters!';
const keys = portalKeys({ PORTAL_DATABASE_URL: 'postgresql://portal:npg_madeUpForTests01@db.example.test/portal', PORTAL_OWNER_KEY: OWNER_KEY })!;

/** Who a cookie is from, where the tables are there. */
const from = async (run: Run, cookie: string, at: Date) => {
    const found = await whoAsks(run, keys, cookie, at);
    return found === 'no tables' ? undefined : found;
};
const NOW = new Date('2027-03-01T10:00:00.000Z');
const later = (days: number, from = NOW) => new Date(from.getTime() + days * 86_400_000);
const NO_SUCH = '00000000-0000-4000-8000-000000000000';

const real = process.env.PORTAL_TEST_POSTGRES_URL;
// The CI job that starts a real Postgres says so, so that it can never pass by quietly leaving it out.
if (process.env.PORTAL_TEST_POSTGRES_NEEDED && !real) throw new Error('This run is meant for a real Postgres, and no address for one is set.');
// Two requests at once need two connections, which only the real one has.
const engines: Array<{ name: string; twice: boolean; open: () => Promise<TestDb> }> = [
    { name: 'Postgres inside the test process', twice: false, open: pgliteDb },
    ...(real ? [{ name: 'a real Postgres', twice: true, open: () => postgresDb(real) }] : []),
];

describe.each(engines)('the portal on $name', ({ open, twice }) => {
    let db: TestDb;
    let owner: Owner;
    let ownerCookie: string;

    beforeAll(async () => {
        db = await open();
    }, 60_000);
    afterAll(() => db.close());

    /** The owner signs in before there are tables, sets them up, and is then the owner by a row. */
    const start = async () => {
        ownerCookie = (await ownerSignIn(db.run, keys, OWNER_KEY, NOW))!.cookie;
        const first = await firstOwner(db.run, readSession(keys.tagKey, ownerCookie, NOW)!);
        await setUp(db.run, first!, NOW);
        owner = (await from(db.run, ownerCookie, NOW))!.who as Owner;
    };
    beforeEach(async () => {
        await db.reset();
        await start();
    });

    const company = async (name: string, first: string, at = NOW) => {
        const code = makeCode(keys.tagKey, at);
        const made = (await makeCompany(db.run, owner, { name, seats: 3, first }, code, at))!;
        return { ...made, code };
    };
    const project = async (to: string, name = 'Website', at = NOW) =>
        (await makeProject(db.run, owner, { company: to, name, title: PORTAL_INTAKE.title, questions: PORTAL_INTAKE.questions }, at))!;
    /** A teammate put straight into the tables: inviting is a later slice. */
    const teammate = async (to: string, name: string, at = NOW): Promise<NewCode> => {
        const code = makeCode(keys.tagKey, at);
        const [{ id }] = await db.run(`INSERT INTO portal_person (company, name, invited_at) VALUES ($1::text::uuid, $2, $3::text::timestamptz) RETURNING id`, [to, name, at.toISOString()]);
        await db.run(`INSERT INTO portal_code (hash, person, made_at, expires_at) VALUES ($1, $2::text::uuid, $3::text::timestamptz, $4::text::timestamptz)`, [code.hash, id, at.toISOString(), code.expires.toISOString()]);
        return code;
    };
    const signIn = async (code: NewCode, at = NOW, run = db.run) => {
        const session = await codeSignIn(run, keys, code.code, at);
        if (!session) return undefined;
        return { cookie: session.cookie, who: (await from(run, session.cookie, at))!.who as Person };
    };
    const asks = async (cookie: string, at = NOW) => (await from(db.run, cookie, at))?.who;
    const count = async (table: string, where = 'true') => Number((await db.run(`SELECT count(*)::int AS n FROM ${table} WHERE ${where}`))[0].n);
    /** Two made-up companies, each with a project, a form and somebody signed in. */
    const two = async () => {
        const bakery = await company('Example Bakery', 'Robin');
        const garage = await company('Example Garage', 'Sam');
        const [bread, cars] = [await project(bakery.company), await project(garage.company)];
        return { bakery, garage, bread, cars, robin: (await signIn(bakery.code))!, sam: (await signIn(garage.code))! };
    };

    describe('the layout', () => {
        it('is not there, then set up by the owner, and running it again changes nothing', async () => {
            await db.reset();
            expect(await layoutState(db.run)).toBe('none');
            await start();
            expect(await layoutState(db.run)).toBe('current');
            const { bakery } = await two();
            for (const statement of LAYOUT) await db.run(statement);
            expect(await layoutState(db.run)).toBe('current');
            expect(await count('portal_company', `id = '${bakery.company}'`)).toBe(1);
            await db.run(`UPDATE portal_meta SET version = ${LAYOUT_VERSION - 1}`);
            expect(await layoutState(db.run)).toBe('behind');
        });

        it("opens to the owner's cookie alone only while there are no tables, and never to a person's", async () => {
            await db.reset();
            const person = readSession(keys.tagKey, makeSession(keys.tagKey, 'person', NOW).value, NOW)!;
            expect(await firstOwner(db.run, person)).toBeUndefined();
            // No tables: the owner's cookie is nobody everywhere else.
            const cookie = (await ownerSignIn(db.run, keys, OWNER_KEY, NOW))!.cookie;
            expect(await asks(cookie)).toBeUndefined();
            const first = await firstOwner(db.run, readSession(keys.tagKey, cookie, NOW)!);
            expect(first).toBeDefined();
            await setUp(db.run, first!, NOW);
            expect((await asks(cookie))?.role).toBe('owner');
            // Tables there: a tagged cookie with no row is nobody, and sets nothing up.
            const stray = readSession(keys.tagKey, makeSession(keys.tagKey, 'owner', NOW).value, NOW)!;
            expect(await firstOwner(db.run, stray)).toBeUndefined();
            await expect(setUp(db.run, first!, NOW)).rejects.toThrow();
        });

        it('cannot store a session that names the owner and a person, or a person and nobody', async () => {
            const { bakery, bread } = await two();
            const row = (role: string, person: string | null, code: string | null) =>
                db.run(
                    `INSERT INTO portal_session (hash, role, person, code, made_at, expires_at) VALUES ($1, $2, $3::text::uuid, $4, now(), now())`,
                    ['f'.repeat(64), role, person, code]
                );
            await expect(row('owner', bakery.person, bakery.code.hash)).rejects.toThrow();
            await expect(row('owner', bakery.person, null)).rejects.toThrow();
            await expect(row('person', null, null)).rejects.toThrow();
            await expect(row('person', bakery.person, null)).rejects.toThrow();
            await expect(row('admin', null, null)).rejects.toThrow();
            // A hash is a hash, and an answer is the owner's or a person's.
            await expect(db.run(`INSERT INTO portal_session (hash, role, made_at, expires_at) VALUES ('not a hash', 'owner', now(), now())`)).rejects.toThrow();
            await expect(db.run(`INSERT INTO portal_code (hash, person, made_at, expires_at) VALUES ('not a hash', $1::text::uuid, now(), now())`, [bakery.person])).rejects.toThrow();
            const answer = (role: string, person: string | null) =>
                db.run(`INSERT INTO portal_answer (form, question, version, value, given_at, role, person) VALUES ($1::text::uuid, 'name', 1, 'x', now(), $2, $3::text::uuid)`, [bread.form, role, person]);
            await expect(answer('owner', bakery.person)).rejects.toThrow();
            await expect(answer('person', null)).rejects.toThrow();
            await expect(answer('admin', null)).rejects.toThrow();
        });

        it('takes everything of a company with it when the company is deleted, and nothing of another', async () => {
            const { bakery, garage, bread, cars, robin, sam } = await two();
            await addAnswer(db.run, robin.who, { form: bread.form, question: 'name', seen: 0, value: 'Example Bakery' }, NOW);
            await addAnswer(db.run, sam.who, { form: cars.form, question: 'name', seen: 0, value: 'Example Garage' }, NOW);
            await db.run(`DELETE FROM portal_company WHERE id = $1::text::uuid`, [bakery.company]);
            for (const table of ['portal_company', 'portal_person', 'portal_code', 'portal_project', 'portal_form', 'portal_answer']) {
                expect(await count(table), table).toBe(1);
            }
            // The owner's session and the other company's.
            expect(await count('portal_session')).toBe(2);
            expect(await asks(robin.cookie)).toBeUndefined();
            expect((await mine(db.run, sam.who)).projects[0].forms[0].answers.name.value).toBe('Example Garage');
            expect(garage.company).not.toBe(bakery.company);
        });
    });

    describe('the owner', () => {
        it('signs in with the key, and with nothing else', async () => {
            const asked = db.asked();
            for (const wrong of ['', 'x'.repeat(40), OWNER_KEY.slice(1), makeCode(keys.tagKey, NOW).code]) {
                expect(await ownerSignIn(db.run, keys, wrong, NOW)).toBeUndefined();
            }
            expect(db.asked()).toBe(asked);
            expect(owner.role).toBe('owner');
            expect(await count('portal_session', `role = 'owner'`)).toBe(1);
        });

        it('is signed in for 14 days, signs out, and signs out everywhere', async () => {
            expect((await asks(ownerCookie, later(13.9)))?.role).toBe('owner');
            expect(await asks(ownerCookie, later(14.1))).toBeUndefined();
            const phone = (await ownerSignIn(db.run, keys, OWNER_KEY, NOW))!.cookie;
            const { robin } = await two();
            await signOut(db.run, readSession(keys.tagKey, phone, NOW)!);
            expect(await asks(phone)).toBeUndefined();
            expect((await asks(ownerCookie))?.role).toBe('owner');
            await ownerSignIn(db.run, keys, OWNER_KEY, NOW);
            await signOutEverywhere(db.run, owner);
            expect(await asks(ownerCookie)).toBeUndefined();
            expect(await count('portal_session', `role = 'owner'`)).toBe(0);
            // Nobody else is signed out by it.
            expect((await asks(robin.cookie))?.role).toBe('person');
        });

        it('makes a company with its first person, who is its admin, and a project with its first form', async () => {
            const { bakery, bread, robin } = await two();
            expect(robin.who).toMatchObject({ role: 'person', person: bakery.person, company: bakery.company, name: 'Robin', companyName: 'Example Bakery', admin: true });
            const mineNow = await mine(db.run, robin.who);
            expect(mineNow.projects).toEqual([{ id: bread.project, name: 'Website', state: 'intake', note: '', forms: [{ id: bread.form, title: 'Website intake', questions: PORTAL_INTAKE.questions, answers: {} }] }]);
        });

        it('cannot make a company or a project with a name that is empty or too long, or with questions that are not questions', async () => {
            const code = () => makeCode(keys.tagKey, NOW);
            expect(await makeCompany(db.run, owner, { name: ' ', seats: 3, first: 'Robin' }, code(), NOW)).toBeUndefined();
            expect(await makeCompany(db.run, owner, { name: 'x'.repeat(81), seats: 3, first: 'Robin' }, code(), NOW)).toBeUndefined();
            expect(await makeCompany(db.run, owner, { name: 'Example Bakery', seats: 0, first: 'Robin' }, code(), NOW)).toBeUndefined();
            expect(await makeCompany(db.run, owner, { name: 'Example Bakery', seats: 3, first: '' }, code(), NOW)).toBeUndefined();
            expect(await makeCompany(db.run, owner, { name: 'Example Bakery', seats: 51, first: 'Robin' }, code(), NOW)).toBeUndefined();
            expect(await makeCompany(db.run, owner, { name: 'Example\u0000Bakery', seats: 3, first: 'Robin' }, code(), NOW)).toBeUndefined();
            expect(await makeCompany(db.run, owner, { name: 7 as never, seats: 3, first: 'Robin' }, code(), NOW)).toBeUndefined();
            expect(await count('portal_company')).toBe(0);
            const { company: to } = await company('Example Bakery', 'Robin');
            const ask = (questions: unknown) => makeProject(db.run, owner, { company: to, name: 'Website', title: 'Website intake', questions: questions as never }, NOW);
            const options = PORTAL_INTAKE.questions[1] as unknown as { id: string; prompt: string; choices: Array<Record<string, string>> };
            const withOption = (option: Record<string, string>) => [{ ...options, choices: [options.choices[0], option] }];
            const long = (id: string) => ({ id, prompt: 'A?', choices: Array.from({ length: 12 }, (_, at) => ({ id: `c${at}`, label: 'x'.repeat(120), hint: 'y'.repeat(300), icon: 'pi-star' })) });
            const more = [
                withOption({ ...options.choices[1], icon: 'star' }),
                withOption({ ...options.choices[1], id: options.choices[0].id }),
                withOption({ ...options.choices[1], markup: '<b>' }),
                Array.from({ length: 41 }, (_, at) => ({ id: `q${at}`, kind: 'text', prompt: 'A?', limit: 80 })),
                [{ id: 'constructor', kind: 'text', prompt: 'A?', limit: 80 }],
                [{ id: 'a', kind: 'text', prompt: 'A\u0000?', limit: 80 }],
                // Each question is allowed; together they are more than the table takes.
                Array.from({ length: 40 }, (_, at) => long(`q${at}`)),
            ];
            for (const bad of [...more, [], 'name', [{ id: 'a', kind: 'text', prompt: 'A?', limit: 5000 }], [{ id: 'a', prompt: 'A?', choices: [] }], [{ id: '', kind: 'text', prompt: 'A?', limit: 80 }], [PORTAL_INTAKE.questions[0], PORTAL_INTAKE.questions[0]], [{ id: 'a', kind: 'text', prompt: 'A?', limit: 80, markup: '<b>' }]]) {
                expect(await ask(bad), JSON.stringify(bad)).toBeUndefined();
            }
            expect(await makeProject(db.run, owner, { company: NO_SUCH, name: 'Website', title: 'Website intake', questions: PORTAL_INTAKE.questions }, NOW)).toBeUndefined();
            expect(await makeProject(db.run, owner, { company: 'not an id', name: 'Website', title: 'Website intake', questions: PORTAL_INTAKE.questions }, NOW)).toBeUndefined();
            expect(await count('portal_project')).toBe(0);
        });

        it("refuses a person who calls what is the owner's", async () => {
            const { robin, bakery, garage, bread } = await two();
            const asOwner = robin.who as unknown as Owner;
            await expect(makeCompany(db.run, asOwner, { name: 'Example Florist', seats: 3, first: 'Kim' }, makeCode(keys.tagKey, NOW), NOW)).rejects.toThrow();
            await expect(makeProject(db.run, asOwner, { company: bakery.company, name: 'Shop', title: 'Shop', questions: PORTAL_INTAKE.questions }, NOW)).rejects.toThrow();
            await expect(mine(db.run, owner as unknown as Person)).rejects.toThrow();
            // Somebody a handler made up, and not this module, is nobody.
            await expect(mine(db.run, { ...robin.who })).rejects.toThrow();
            await expect(addAnswer(db.run, { ...robin.who }, { form: bread.form, question: 'name', seen: 0, value: 'x' }, NOW)).rejects.toThrow();
            await expect(addAnswer(db.run, { role: 'owner' }, { form: bread.form, question: 'name', seen: 0, value: 'x' }, NOW)).rejects.toThrow();
            await expect(signOutEverywhere(db.run, { role: 'owner' })).rejects.toThrow();
            await expect(setUp(db.run, asOwner, NOW)).rejects.toThrow();
            await expect(setUp(db.run, { role: 'owner' }, NOW)).rejects.toThrow();
            // Who somebody is cannot be changed once it is read.
            expect(() => {
                (robin.who as { company: string }).company = garage.company;
            }).toThrow();
            expect(robin.who.company).toBe(bakery.company);
            expect(await count('portal_answer')).toBe(0);
            expect(await count('portal_session', `role = 'owner'`)).toBe(1);
            expect(await count('portal_company')).toBe(2);
            expect(await count('portal_project')).toBe(2);
        });
    });

    describe('a code', () => {
        it('works once', async () => {
            const { code } = await company('Example Bakery', 'Robin');
            expect(await count('portal_person', 'joined_at IS NOT NULL')).toBe(0);
            expect((await signIn(code))?.who.name).toBe('Robin');
            expect(await count('portal_person', 'joined_at IS NOT NULL')).toBe(1);
            expect(await signIn(code)).toBeUndefined();
            expect(await count('portal_session', `role = 'person'`)).toBe(1);
        });

        it('that is used, void, run out, made up, or of a person removed or a company switched off reads the same: nothing', async () => {
            const used = await company('Example Bakery', 'Robin');
            await signIn(used.code);
            const voided = await teammate(used.company, 'Kim');
            await db.run(`UPDATE portal_code SET void_at = now() WHERE hash = $1`, [voided.hash]);
            const old = await teammate(used.company, 'Lee', later(-6.9));
            const removed = await teammate(used.company, 'Max');
            await db.run(`UPDATE portal_person SET removed_at = now() WHERE name = 'Max'`);
            const off = await company('Example Garage', 'Sam');
            await db.run(`UPDATE portal_company SET off_at = now() WHERE id = $1::text::uuid`, [off.company]);
            const unknown = makeCode(keys.tagKey, NOW);
            const answers = [];
            for (const code of [used.code, voided, removed, off.code, unknown]) answers.push(await codeSignIn(db.run, keys, code.code, NOW));
            // The day inside the code is still good; the moment in the table is over.
            answers.push(await codeSignIn(db.run, keys, old.code, later(0.2)));
            expect(answers).toEqual(Array(6).fill(undefined));
            expect(await count('portal_session', `role = 'person'`)).toBe(1);
            expect(await count('portal_code', 'used_at IS NOT NULL')).toBe(1);
            // The old one was good until its moment.
            expect(await codeSignIn(db.run, keys, old.code, later(0.05))).toBeDefined();
        });

        it('that is made up or run out is refused without a single statement; a real one takes one', async () => {
            const { code } = await company('Example Bakery', 'Robin');
            const old = await teammate((await company('Example Garage', 'Sam')).company, 'Lee', later(-20));
            const asked = db.asked();
            for (const typed of ['', 'A'.repeat(28), code.code.replace(/.$/, (last) => (last === 'A' ? 'B' : 'A')), old.code, makeCode(Buffer.alloc(32, 7), NOW).code]) {
                expect(await codeSignIn(db.run, keys, typed, NOW)).toBeUndefined();
            }
            expect(db.asked()).toBe(asked);
            expect(await codeSignIn(db.run, keys, code.shown.toLowerCase(), NOW)).toBeDefined();
            expect(db.asked()).toBe(asked + 1);
        });

        it('gives a person at most five sessions: a sixth ends the oldest', async () => {
            const { company: to, code } = await company('Example Bakery', 'Robin');
            const first = (await signIn(code))!;
            const [{ id }] = await db.run(`SELECT id FROM portal_person WHERE company = $1::text::uuid`, [to]);
            const cookies = [first.cookie];
            for (let at = 1; at <= 5; at += 1) {
                const next = makeCode(keys.tagKey, NOW);
                await db.run(`INSERT INTO portal_code (hash, person, made_at, expires_at) VALUES ($1, $2::text::uuid, now(), $3::text::timestamptz)`, [next.hash, id, next.expires.toISOString()]);
                cookies.push((await signIn(next, new Date(NOW.getTime() + at * 60_000)))!.cookie);
            }
            expect(await count('portal_session', `role = 'person'`)).toBe(5);
            expect(await asks(cookies[0])).toBeUndefined();
            for (const cookie of cookies.slice(1)) expect((await asks(cookie))?.role).toBe('person');
        });
    });

    describe('a session', () => {
        it('takes one statement to read, and none when the cookie is made up, changed or run out', async () => {
            const { robin } = await two();
            const asked = db.asked();
            const stranger = makeSession(Buffer.alloc(32, 7), 'person', NOW).value;
            for (const cookie of ['', 'p.x.y.z', stranger, robin.cookie.slice(0, -2), robin.cookie.replace(/^p/, 'o')]) expect(await asks(cookie)).toBeUndefined();
            expect(await asks(robin.cookie, later(7.5))).toBeUndefined();
            expect(db.asked()).toBe(asked);
            expect((await asks(robin.cookie))?.role).toBe('person');
            expect(db.asked()).toBe(asked + 1);
        });

        it('is refused at once when the person is removed, and when their company is switched off', async () => {
            const { bakery, robin, sam } = await two();
            const kim = (await signIn(await teammate(bakery.company, 'Kim')))!;
            await db.run(`UPDATE portal_person SET removed_at = now() WHERE id = $1::text::uuid`, [kim.who.person]);
            expect(await asks(kim.cookie)).toBeUndefined();
            expect((await asks(robin.cookie))?.role).toBe('person');
            await db.run(`UPDATE portal_company SET off_at = now() WHERE id = $1::text::uuid`, [bakery.company]);
            expect(await asks(robin.cookie)).toBeUndefined();
            expect((await asks(sam.cookie))?.role).toBe('person');
        });

        it('is nobody once its row is over, and under another role than its row has', async () => {
            const { robin } = await two();
            const read = readSession(keys.tagKey, robin.cookie, NOW)!;
            expect(await whoIs(db.run, { role: 'owner', hash: read.hash }, NOW)).toBeUndefined();
            expect(await whoIs(db.run, read, NOW)).toMatchObject({ who: { role: 'person' } });
            await db.run(`UPDATE portal_session SET expires_at = $1::text::timestamptz WHERE hash = $2`, [later(1).toISOString(), read.hash]);
            expect((await asks(robin.cookie, later(0.9)))?.role).toBe('person');
            expect(await asks(robin.cookie, later(1.1))).toBeUndefined();
        });

        it('ends after 60 days however much it is used, and its cookie is renewed on the way', async () => {
            const { robin } = await two();
            let cookie = robin.cookie;
            for (let day = 5; day < 60; day += 5) {
                const asked = await from(db.run, cookie, later(day));
                expect(asked?.who.role, `day ${day}`).toBe('person');
                expect(asked?.renewed, `day ${day}`).toBeDefined();
                cookie = asked!.renewed!.value;
            }
            expect(readSession(keys.tagKey, cookie, later(59.9))).toBeDefined();
            expect(readSession(keys.tagKey, cookie, later(60.1))).toBeUndefined();
            expect(await asks(cookie, later(60.1))).toBeUndefined();
        });

        it('is over after "Sign out", and all of a person\'s after "Sign out everywhere"', async () => {
            const { bakery, robin, sam } = await two();
            const kim = (await signIn(await teammate(bakery.company, 'Kim')))!;
            await signOut(db.run, readSession(keys.tagKey, robin.cookie, NOW)!);
            expect(await asks(robin.cookie)).toBeUndefined();
            expect((await asks(kim.cookie))?.role).toBe('person');
            await signOutEverywhere(db.run, kim.who);
            expect(await asks(kim.cookie)).toBeUndefined();
            expect((await asks(sam.cookie))?.role).toBe('person');
            expect((await asks(ownerCookie))?.role).toBe('owner');
        });

        it('notes when a person was last there, an hour apart at most', async () => {
            const { robin } = await two();
            const seen = async () => (await db.run(`SELECT seen_at FROM portal_person WHERE id = $1::text::uuid`, [robin.who.person]))[0].seen_at;
            const before = String(await seen());
            await asks(robin.cookie, new Date(NOW.getTime() + 30 * 60_000));
            expect(String(await seen())).toBe(before);
            await asks(robin.cookie, new Date(NOW.getTime() + 90 * 60_000));
            const after = String(await seen());
            expect(after).not.toBe(before);
            // Nobody of a company that is switched off is noted as there.
            await db.run(`UPDATE portal_company SET off_at = now() WHERE id = $1::text::uuid`, [robin.who.company]);
            expect(await asks(robin.cookie, later(1))).toBeUndefined();
            expect(String(await seen())).toBe(after);
        });
    });

    describe('the indexes', () => {
        it('has an index on every column that points at another table', async () => {
            const made = (await db.run(`SELECT indexname FROM pg_indexes WHERE schemaname = current_schema() AND indexname LIKE 'portal%'`)).map((row) => String(row.indexname));
            // Without one, removing a person or a company reads every row of the table that points at it.
            expect(made).toEqual(
                expect.arrayContaining([
                    'portal_person_company',
                    'portal_code_person',
                    'portal_code_made_by',
                    'portal_session_person',
                    'portal_session_code',
                    'portal_project_company',
                    'portal_form_project',
                    'portal_answer_person',
                ])
            );
        });
    });

    describe('before there are tables', () => {
        it('says so about a session, and not that the session is gone', async () => {
            const session = makeSession(keys.tagKey, 'owner', NOW);
            await db.reset();
            expect(await whoIs(db.run, { role: 'owner', hash: session.hash }, NOW)).toBe('no tables');
            expect(await whoAsks(db.run, keys, session.value, NOW)).toBe('no tables');
            // A cookie with a wrong tag is nobody's, tables or not, and asks the database nothing.
            const before = db.asked();
            expect(await whoAsks(db.run, keys, `${session.value}x`, NOW)).toBeUndefined();
            expect(db.asked() - before).toBe(0);
        });
    });

    describe('text that is not text', () => {
        // Half of a pair of characters, alone. Postgres refuses it; so does the function, before it gets there.
        const HALF = 'Example \ud800 Bakery';

        it('is refused in a name, a question and an answer, and nothing is asked of the database for it', async () => {
            const { bakery, bread, robin } = await two();
            const before = db.asked();
            expect(await makeCompany(db.run, owner, { name: HALF, seats: 3, first: 'Robin' }, makeCode(keys.tagKey, NOW), NOW)).toBeUndefined();
            expect(await makeCompany(db.run, owner, { name: 'Example Florist', seats: 3, first: HALF }, makeCode(keys.tagKey, NOW), NOW)).toBeUndefined();
            const questions = [{ ...PORTAL_INTAKE.questions[0], prompt: HALF }];
            expect(await makeProject(db.run, owner, { company: bakery.company, name: 'Website', title: 'Intake', questions }, NOW)).toBeUndefined();
            expect(db.asked() - before).toBe(0);
            const name = PORTAL_INTAKE.questions[0].id;
            expect(await addAnswer(db.run, robin.who, { form: bread.form, question: name, seen: 0, value: HALF }, NOW)).toMatchObject({ ok: false, why: 'invalid' });
            expect(await count('portal_answer')).toBe(0);
        });
    });

    describe('answers', () => {
        it('are kept for the company: a teammate sees them, with who gave each', async () => {
            const { bakery, bread, robin } = await two();
            const kim = (await signIn(await teammate(bakery.company, 'Kim')))!;
            expect(await addAnswer(db.run, robin.who, { form: bread.form, question: 'name', seen: 0, value: '  Example\nBakery ' }, NOW)).toEqual({ ok: true, version: 1 });
            expect(await addAnswer(db.run, kim.who, { form: bread.form, question: 'purpose', seen: 0, value: 'bookings' }, later(1))).toEqual({ ok: true, version: 1 });
            const { answers } = (await mine(db.run, kim.who)).projects[0].forms[0];
            // Kept as the browser keeps it: no space at the ends, one line where one is asked for.
            expect(answers).toEqual({
                name: { value: 'Example Bakery', version: 1, changed: NOW.toISOString(), role: 'person', by: 'Robin' },
                purpose: { value: 'bookings', version: 1, changed: later(1).toISOString(), role: 'person', by: 'Kim' },
            });
        });

        it('of one company are nothing to another: not seen, not changed, and the same as something that does not exist', async () => {
            const { bread, cars, robin, sam } = await two();
            await addAnswer(db.run, robin.who, { form: bread.form, question: 'name', seen: 0, value: 'Example Bakery' }, NOW);
            const seenBySam = JSON.stringify(await mine(db.run, sam.who));
            expect(seenBySam).not.toContain('Example Bakery');
            expect(seenBySam).not.toContain(bread.form);
            expect(seenBySam).not.toContain(bread.project);
            expect(seenBySam).toContain(cars.form);
            const theirs = await addAnswer(db.run, sam.who, { form: bread.form, question: 'name', seen: 1, value: 'Example Garage' }, NOW);
            const none = await addAnswer(db.run, sam.who, { form: NO_SUCH, question: 'name', seen: 1, value: 'Example Garage' }, NOW);
            expect(theirs).toEqual({ ok: false, why: 'not found' });
            expect(none).toEqual(theirs);
            expect(await addAnswer(db.run, sam.who, { form: "'; DROP TABLE portal_answer; --", question: 'name', seen: 0, value: 'x' }, NOW)).toEqual(theirs);
            expect(await count('portal_answer')).toBe(1);
            expect((await mine(db.run, robin.who)).projects[0].forms[0].answers.name.value).toBe('Example Bakery');
        });

        it('are not taken or shown once the person is removed or the company switched off, even for somebody read a moment before', async () => {
            const { bakery, bread, robin, sam } = await two();
            const kim = (await signIn(await teammate(bakery.company, 'Kim')))!;
            const add = (who: Person | Owner, seen: number) => addAnswer(db.run, who, { form: bread.form, question: 'name', seen, value: 'Example Bakery' }, NOW);
            await db.run(`UPDATE portal_person SET removed_at = now() WHERE id = $1::text::uuid`, [kim.who.person]);
            expect(await add(kim.who, 0)).toEqual({ ok: false, why: 'not found' });
            expect(await mine(db.run, kim.who)).toEqual({ projects: [] });
            expect(await add(robin.who, 0)).toEqual({ ok: true, version: 1 });
            await db.run(`UPDATE portal_company SET off_at = now() WHERE id = $1::text::uuid`, [bakery.company]);
            expect(await add(robin.who, 1)).toEqual({ ok: false, why: 'not found' });
            expect(await add(owner, 1)).toEqual({ ok: false, why: 'not found' });
            expect(await mine(db.run, robin.who)).toEqual({ projects: [] });
            expect(await count('portal_answer')).toBe(1);
            expect((await mine(db.run, sam.who)).projects).toHaveLength(1);
        });

        it('that are far too long are refused before any work is done on them', async () => {
            const { bread, robin } = await two();
            const started = Date.now();
            const long = await addAnswer(db.run, robin.who, { form: bread.form, question: 'name', seen: 0, value: `a${' '.repeat(200_000)}b` }, NOW);
            expect(long).toMatchObject({ ok: false, why: 'invalid' });
            expect(Date.now() - started).toBeLessThan(2000);
        });

        it('let nothing typed or kept out in an error', async () => {
            const { bread, robin } = await two();
            // A character Postgres cannot store is refused as an answer, not thrown.
            expect(await addAnswer(db.run, robin.who, { form: bread.form, question: 'name', seen: 0, value: 'Example\u0000Bakery' }, NOW)).toMatchObject({ ok: false, why: 'invalid' });
            const secret = 'f'.repeat(64);
            const whole = (problem: unknown) => JSON.stringify(problem, Object.getOwnPropertyNames(problem as object));
            const failing: Run = () => Promise.reject(Object.assign(new Error(`the engine quotes ${secret}`), { code: 'XX000', params: [secret], detail: secret }));
            const problem = await signOut(failing, { hash: secret }).catch((thrown: unknown) => thrown);
            expect(problem).toBeInstanceOf(Error);
            expect(whole(problem)).not.toContain(secret);
            expect((problem as { code?: string }).code).toBe('XX000');
            // A fault that is not "no tables yet" is not taken for it.
            await expect(ownerSignIn(failing, keys, OWNER_KEY, NOW)).rejects.toThrow();
            // The same from a real engine: with no tables, signing out fails, and says only the code.
            await db.reset();
            const real = await signOut(db.run, { hash: secret }).catch((thrown: unknown) => thrown);
            expect(real).toBeInstanceOf(Error);
            expect(whole(real)).not.toContain(secret);
            expect((real as { code?: string }).code).toBe('42P01');
        });

        it('are not taken for a form that is still a draft', async () => {
            const { bread, robin } = await two();
            await db.run(`UPDATE portal_form SET sent_at = NULL WHERE id = $1::text::uuid`, [bread.form]);
            expect(await addAnswer(db.run, robin.who, { form: bread.form, question: 'name', seen: 0, value: 'Example Bakery' }, NOW)).toEqual({ ok: false, why: 'not found' });
            expect((await mine(db.run, robin.who)).projects[0].forms).toEqual([]);
        });

        it('are checked as the browser checks them: a known question, a known choice, within the length', async () => {
            const { bread, robin } = await two();
            const add = (question: string, value: unknown) => addAnswer(db.run, robin.who, { form: bread.form, question, seen: 0, value: value as string }, NOW);
            expect(await add('nothing-asked', 'x')).toEqual({ ok: false, why: 'invalid', problem: 'That is not one of the questions.' });
            expect(await add('purpose', 'everything')).toEqual({ ok: false, why: 'invalid', problem: 'That is not one of the answers.' });
            expect(await add('name', 'x'.repeat(81))).toEqual({ ok: false, why: 'invalid', problem: 'That is longer than 80 characters.' });
            expect(await add('name', 7)).toMatchObject({ ok: false, why: 'invalid' });
            expect(await add('__proto__', 'x')).toMatchObject({ ok: false, why: 'invalid' });
            expect(await count('portal_answer')).toBe(0);
            expect(await add('name', 'x'.repeat(80))).toEqual({ ok: true, version: 1 });
        });

        it('are added, never changed: the older ones stay as the history', async () => {
            const { bread, robin } = await two();
            const add = (seen: number, value: string) => addAnswer(db.run, robin.who, { form: bread.form, question: 'name', seen, value }, later(seen));
            expect(await add(0, 'Example Bakery')).toEqual({ ok: true, version: 1 });
            expect(await add(1, 'Example Bakery & Cafe')).toEqual({ ok: true, version: 2 });
            expect(await add(2, '')).toEqual({ ok: true, version: 3 });
            const history = await db.run(`SELECT version, value FROM portal_answer ORDER BY version`);
            expect(history).toEqual([
                { version: 1, value: 'Example Bakery' },
                { version: 2, value: 'Example Bakery & Cafe' },
                { version: 3, value: '' },
            ]);
            expect((await mine(db.run, robin.who)).projects[0].forms[0].answers.name).toMatchObject({ value: '', version: 3 });
        });

        it('changed by somebody else meanwhile are not overwritten: the second is refused and nothing is lost', async () => {
            const { bakery, bread, robin } = await two();
            const kim = (await signIn(await teammate(bakery.company, 'Kim')))!;
            const add = (who: Person, seen: number, value: string) => addAnswer(db.run, who, { form: bread.form, question: 'name', seen, value }, NOW);
            await add(robin.who, 0, 'Example Bakery');
            expect(await add(kim.who, 1, 'Example Bakery & Cafe')).toEqual({ ok: true, version: 2 });
            expect(await add(robin.who, 1, 'The Example Bakery')).toEqual({ ok: false, why: 'changed' });
            // Looking at a version that is not there yet is refused too.
            expect(await add(robin.who, 5, 'The Example Bakery')).toEqual({ ok: false, why: 'changed' });
            expect(await add(robin.who, -1, 'The Example Bakery')).toEqual({ ok: false, why: 'changed' });
            expect(await add(robin.who, 1.5, 'The Example Bakery')).toEqual({ ok: false, why: 'changed' });
            expect(await count('portal_answer')).toBe(2);
            expect((await mine(db.run, robin.who)).projects[0].forms[0].answers.name).toMatchObject({ value: 'Example Bakery & Cafe', version: 2, by: 'Kim' });
        });

        it("changed by the owner carry the owner's mark, whatever anybody is called", async () => {
            const impostor = await company('Example Bakery', 'XYIAN');
            const bread = await project(impostor.company);
            const person = (await signIn(impostor.code))!;
            await addAnswer(db.run, person.who, { form: bread.form, question: 'name', seen: 0, value: 'Example Bakery' }, NOW);
            expect(await addAnswer(db.run, owner, { form: bread.form, question: 'name', seen: 1, value: 'The Example Bakery' }, NOW)).toEqual({ ok: true, version: 2 });
            const { answers } = (await mine(db.run, person.who)).projects[0].forms[0];
            expect(answers.name).toMatchObject({ value: 'The Example Bakery', role: 'owner', by: '' });
            expect((await db.run(`SELECT role, person FROM portal_answer WHERE version = 1`))[0]).toMatchObject({ role: 'person', person: person.who.person });
        });

        it('stop for the day when a company has added its share, and another company is not held up', async () => {
            const { bread, cars, robin, sam } = await two();
            const add = (who: Person, form: string, seen: number, at: Date) => addAnswer(db.run, who, { form, question: 'name', seen, value: `v${seen}` }, at, 3);
            for (const seen of [0, 1, 2]) expect((await add(robin.who, bread.form, seen, NOW)).ok).toBe(true);
            expect(await add(robin.who, bread.form, 3, NOW)).toEqual({ ok: false, why: 'too many' });
            expect((await add(sam.who, cars.form, 0, NOW)).ok).toBe(true);
            expect((await add(robin.who, bread.form, 3, later(1.01))).ok).toBe(true);
        });
    });

    describe.runIf(twice)('two requests at once', () => {
        it('with the same code give one session', async () => {
            for (let round = 0; round < 15; round += 1) {
                const { code } = await company(`Example Bakery ${round}`, 'Robin');
                const got = await Promise.all([codeSignIn(db.run, keys, code.code, NOW), codeSignIn(db.second!, keys, code.code, NOW)]);
                expect(got.filter(Boolean)).toHaveLength(1);
            }
            expect(await count('portal_session', `role = 'person'`)).toBe(15);
        });

        it('changing the same answer give one new version; the other is told it changed', async () => {
            const { bakery, bread, robin } = await two();
            const kim = (await signIn(await teammate(bakery.company, 'Kim')))!;
            for (let seen = 0; seen < 15; seen += 1) {
                const got = await Promise.all([
                    addAnswer(db.run, robin.who, { form: bread.form, question: 'name', seen, value: `Robin ${seen}` }, NOW),
                    addAnswer(db.second!, kim.who, { form: bread.form, question: 'name', seen, value: `Kim ${seen}` }, NOW),
                ]);
                expect(got.filter(({ ok }) => ok)).toHaveLength(1);
                expect(got.find(({ ok }) => !ok)).toEqual({ ok: false, why: 'changed' });
            }
            expect(await count('portal_answer')).toBe(15);
        });
    });
});
