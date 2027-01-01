import 'server-only';
import { answerProblem, cleanAnswer } from '@/lib/portal';
import type { Question } from '@/types';
import { ask, errorCode, fromJson, isId, iso, NO_TABLE, type Run } from './db';
import { LAYOUT, LAYOUT_VERSION, LIMITS } from './layout';
import type { Role } from './tokens';

/**
 * All of the portal's SQL. Nothing else may run a statement.
 *
 * Every function that reads or changes a company's things takes who is asking as its first value after
 * the engine, and puts that person's company into the statement itself: one statement, both conditions.
 * Somebody else's thing and a thing that does not exist then read the same. "Who" can only be made
 * here, from a session's row, and cannot be changed afterwards. One function trusts its caller:
 * `ownerSignedIn` keeps the owner's row for whoever has compared the owner key first. Only signIn.ts may
 * call it.
 *
 * A statement that fails throws Postgres's code and nothing else: see `ask`.
 *
 * Every value goes in as text or as nothing, and is cast in the statement, so that every engine sends it
 * the same way. Moments come from the caller, never from the database's clock, so a test can set them.
 */

export interface Owner {
    readonly role: 'owner';
}
export interface Person {
    readonly role: 'person';
    readonly person: string;
    readonly company: string;
    readonly name: string;
    readonly companyName: string;
    readonly admin: boolean;
}
export type Who = Owner | Person;

/** The owner with a tagged cookie and no row yet, because there are no tables to hold one. */
export interface FirstOwner {
    readonly first: true;
}

const known = new WeakSet<object>();
const firsts = new WeakMap<object, { hash: string; until: Date }>();
const NOT_ALLOWED = 'portal: not allowed';

/** Refuses anybody this module did not make itself, and anybody in the wrong role. It is a fault in the code, not a reply. */
function mustBe(who: Who, role: 'owner'): asserts who is Owner;
function mustBe(who: Who, role: 'person'): asserts who is Person;
function mustBe(who: Who, role?: undefined): void;
function mustBe(who: Who, role?: Role): void {
    if (!known.has(who) || (role && who.role !== role)) throw new Error(NOT_ALLOWED);
}

const when = (moment: Date): string => moment.toISOString();
/**
 * Text Postgres can store. It cannot store a zero character or half of a pair of characters, and would
 * say so in an error that quotes the rest.
 */
const storable = (text: string): boolean => !text.includes('\u0000') && text.isWellFormed();
const named = (text: unknown, most: number): string | undefined => {
    if (typeof text !== 'string' || text.length > 10 * most || !storable(text)) return undefined;
    const name = text.replace(/\s+/g, ' ').trim();
    return name.length >= 1 && name.length <= most ? name : undefined;
};

/** Whether the tables are there, and whether they are the ones this code expects. */
export const layoutState = async (run: Run): Promise<'none' | 'behind' | 'current'> => {
    // Sessions are what the owner needs a table for, so they decide whether there is "none".
    const [{ there }] = await ask(run, `SELECT to_regclass('portal_session') IS NOT NULL AS there`);
    if (!there) return 'none';
    const [{ meta }] = await ask(run, `SELECT to_regclass('portal_meta') IS NOT NULL AS meta`);
    const rows = meta ? await ask(run, `SELECT version FROM portal_meta`) : [];
    return rows.length && Number(rows[0].version) >= LAYOUT_VERSION ? 'current' : 'behind';
};

/** The owner by the tagged cookie alone. Only while there are no tables, and only to set them up. */
export const firstOwner = async (run: Run, read: { role: Role; hash: string; until: Date }): Promise<FirstOwner | undefined> => {
    if (read.role !== 'owner' || (await layoutState(run)) !== 'none') return undefined;
    const first: FirstOwner = Object.freeze({ first: true });
    firsts.set(first, { hash: read.hash, until: read.until });
    return first;
};

/** Makes the tables, or brings them up to this code. The first time, it also gives the owner the row their cookie lacked. */
export const setUp = async (run: Run, who: FirstOwner | Owner, now: Date): Promise<void> => {
    const first = firsts.get(who);
    if (first) {
        if ((await layoutState(run)) !== 'none') throw new Error(NOT_ALLOWED);
    } else {
        mustBe(who as Owner, 'owner');
    }
    for (const statement of LAYOUT) await ask(run, statement);
    if (first) await ownerSignedIn(run, { hash: first.hash, ends: first.until }, now);
};

/**
 * Keeps the owner's new session. The caller has compared the owner key first; nothing here can. With no
 * tables yet there is nowhere to keep it, and it says so.
 */
export const ownerSignedIn = async (run: Run, session: { hash: string; ends: Date }, now: Date): Promise<boolean> => {
    try {
        await ask(run, 
            `INSERT INTO portal_session (hash, role, made_at, expires_at)
             VALUES ($1, 'owner', $2::text::timestamptz, $3::text::timestamptz) ON CONFLICT DO NOTHING`,
            [session.hash, when(now), when(session.ends)]
        );
        return true;
    } catch (problem) {
        if (errorCode(problem) === NO_TABLE) return false;
        throw problem;
    }
};

/**
 * Trades a code for a session, once. One statement marks the code used, notes that its person joined,
 * ends that person's oldest sessions past five, and keeps the new one. A code that is used, void, run
 * out or unknown, or whose person is removed or whose company is switched off, finds nothing: all the same.
 *
 * Two requests with the same code at once: the second waits for the first, looks at the code again, and
 * finds it used. Two different codes of one person at once each count the sessions as they were, so six
 * can remain for a while; the next sign-in brings it back to five. That is accepted.
 */
export const tradeCode = async (run: Run, code: string, session: { hash: string; ends: Date }, now: Date): Promise<boolean> => {
    const rows = await ask(run, 
        `WITH used AS (
            UPDATE portal_code c SET used_at = $3::text::timestamptz
            FROM portal_person p, portal_company co
            WHERE c.hash = $1 AND p.id = c.person AND co.id = p.company
              AND c.used_at IS NULL AND c.void_at IS NULL AND c.expires_at > $3::text::timestamptz
              AND p.removed_at IS NULL AND co.off_at IS NULL
            RETURNING c.hash, c.person
        ), joined AS (
            UPDATE portal_person p SET joined_at = coalesce(p.joined_at, $3::text::timestamptz), seen_at = $3::text::timestamptz
            FROM used WHERE p.id = used.person
            RETURNING p.id
        ), ended AS (
            DELETE FROM portal_session s USING used
            WHERE s.person = used.person AND s.hash IN (
                SELECT o.hash FROM portal_session o WHERE o.person = used.person ORDER BY o.made_at DESC, o.hash OFFSET 4
            )
            RETURNING s.hash
        )
        INSERT INTO portal_session (hash, role, person, code, made_at, expires_at)
        SELECT $2, 'person', used.person, used.hash, $3::text::timestamptz, $4::text::timestamptz FROM used
        RETURNING person`,
        [code, session.hash, when(now), when(session.ends)]
    );
    return rows.length === 1;
};

/**
 * Who a session belongs to, read together with its person and company in one statement. A removed
 * person, a company switched off, a session that is over or was never kept: nobody. The role in the
 * cookie has to be the role in the row.
 */
export const whoIs = async (run: Run, read: { role: Role; hash: string }, now: Date): Promise<{ who: Who; ends: Date } | 'no tables' | undefined> => {
    let rows;
    try {
        rows = await ask(run, 
            `WITH s AS (
                SELECT role, person, expires_at FROM portal_session
                WHERE hash = $1 AND role = $2 AND expires_at > $3::text::timestamptz
            ), seen AS (
                UPDATE portal_person p SET seen_at = $3::text::timestamptz FROM s
                WHERE p.id = s.person AND p.removed_at IS NULL
                  AND EXISTS (SELECT 1 FROM portal_company co WHERE co.id = p.company AND co.off_at IS NULL)
                  AND (p.seen_at IS NULL OR p.seen_at < $3::text::timestamptz - interval '1 hour')
                RETURNING p.id
            )
            SELECT s.role, ${iso('s.expires_at')} AS ends, p.id AS person, p.name, p.admin, co.id AS company, co.name AS company_name
            FROM s LEFT JOIN portal_person p ON p.id = s.person LEFT JOIN portal_company co ON co.id = p.company
            WHERE (s.role = 'owner' AND s.person IS NULL)
               OR (s.role = 'person' AND p.id IS NOT NULL AND p.removed_at IS NULL AND co.id IS NOT NULL AND co.off_at IS NULL)`,
            [read.hash, read.role, when(now)]
        );
    } catch (problem) {
        // Not the same as a session that is gone: the owner's first cookie is from before the tables.
        if (errorCode(problem) === NO_TABLE) return 'no tables';
        throw problem;
    }
    if (rows.length !== 1) return undefined;
    const [row] = rows;
    const who: Who =
        row.role === 'owner'
            ? { role: 'owner' }
            : { role: 'person', person: String(row.person), company: String(row.company), name: String(row.name), companyName: String(row.company_name), admin: row.admin === true };
    known.add(who);
    return { who: Object.freeze(who), ends: new Date(String(row.ends)) };
};

/** Ends one session: the one whose cookie was sent. */
export const signOut = async (run: Run, read: { hash: string }): Promise<void> => {
    await ask(run, `DELETE FROM portal_session WHERE hash = $1`, [read.hash]);
};

/** Ends every session of whoever asks: all of that person's, or all of the owner's. */
export const signOutEverywhere = async (run: Run, who: Who): Promise<void> => {
    mustBe(who);
    if (who.role === 'owner') await ask(run, `DELETE FROM portal_session WHERE role = 'owner'`);
    else await ask(run, `DELETE FROM portal_session WHERE person = $1::text::uuid`, [who.person]);
};

/** The owner makes a company with its first person, who is its admin, and that person's code. */
export const makeCompany = async (
    run: Run,
    who: Owner,
    made: { name: string; seats: number; first: string },
    code: { hash: string; expires: Date },
    now: Date
): Promise<{ company: string; person: string } | undefined> => {
    mustBe(who, 'owner');
    const name = named(made.name, LIMITS.name);
    const first = named(made.first, LIMITS.name);
    if (!name || !first || !Number.isInteger(made.seats) || made.seats < 1 || made.seats > 50) return undefined;
    const [row] = await ask(run, 
        `WITH co AS (
            INSERT INTO portal_company (name, seats, made_at) VALUES ($1, $2::text::int, $5::text::timestamptz) RETURNING id
        ), p AS (
            INSERT INTO portal_person (company, name, admin, invited_at) SELECT co.id, $3, true, $5::text::timestamptz FROM co
            RETURNING id, company
        ), c AS (
            INSERT INTO portal_code (hash, person, made_at, expires_at) SELECT $4, p.id, $5::text::timestamptz, $6::text::timestamptz FROM p
            RETURNING person
        )
        SELECT p.company, p.id AS person FROM p`,
        [name, String(made.seats), first, code.hash, when(now), when(code.expires)]
    );
    return { company: String(row.company), person: String(row.person) };
};

const KEYS = {
    text: ['id', 'kind', 'prompt', 'hint', 'limit', 'long'],
    choice: ['id', 'kind', 'prompt', 'choices'],
    option: ['id', 'label', 'hint', 'icon'],
};
const plain = (value: unknown, keys: string[]): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).every((key) => keys.includes(key));
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
/** An id that is also a name every object has would read as answered when it is not. */
const id_ = (value: unknown): value is string => typeof value === 'string' && ID.test(value) && !(value in Object.prototype);
/** The most characters of a form's questions as JSON. The table takes a little more: it spaces them out. */
const QUESTIONS_MOST = 50_000;
const distinct = (ids: unknown[]): boolean => new Set(ids).size === ids.length;

/** Questions as a form may hold them: the shape of slice 1, and nothing besides. Anything else is refused whole. */
export const formQuestions = (given: unknown): Question[] | undefined => {
    if (!Array.isArray(given) || given.length < 1 || given.length > 40) return undefined;
    const questions: Question[] = [];
    for (const asked of given) {
        const text = (value: unknown, most: number): value is string =>
            typeof value === 'string' && value.length >= 1 && value.length <= most && storable(value);
        if (typeof asked !== 'object' || asked === null) return undefined;
        const { id, prompt } = asked as Record<string, unknown>;
        if (!id_(id) || !text(prompt, 300)) return undefined;
        if ((asked as { kind?: unknown }).kind === 'text') {
            if (!plain(asked, KEYS.text)) return undefined;
            const { hint, limit, long } = asked;
            if (!Number.isInteger(limit) || (limit as number) < 1 || (limit as number) > LIMITS.answer) return undefined;
            if ((hint !== undefined && !text(hint, 300)) || (long !== undefined && typeof long !== 'boolean')) return undefined;
            questions.push({ id, kind: 'text', prompt, limit: limit as number, ...(hint ? { hint } : {}), ...(long ? { long } : {}) });
        } else {
            if (!plain(asked, KEYS.choice) || (asked.kind !== undefined && asked.kind !== 'choice')) return undefined;
            const { choices } = asked;
            if (!Array.isArray(choices) || choices.length < 2 || choices.length > 12) return undefined;
            const options = [];
            for (const choice of choices) {
                if (!plain(choice, KEYS.option)) return undefined;
                const { id: option, label, hint, icon } = choice;
                if (!id_(option) || !text(label, 120) || !text(hint, 300)) return undefined;
                if (typeof icon !== 'string' || !/^pi-[a-z-]{1,40}$/.test(icon)) return undefined;
                options.push({ id: option, label, hint, icon });
            }
            if (!distinct(options.map((option) => option.id))) return undefined;
            questions.push({ id, prompt, choices: options });
        }
    }
    if (!distinct(questions.map((question) => question.id))) return undefined;
    return JSON.stringify(questions).length <= QUESTIONS_MOST ? questions : undefined;
};

/** The owner makes a project for a company, with its first form, sent at once. */
export const makeProject = async (
    run: Run,
    who: Owner,
    made: { company: string; name: string; title: string; questions: Question[] },
    now: Date
): Promise<{ project: string; form: string } | undefined> => {
    mustBe(who, 'owner');
    const name = named(made.name, LIMITS.title);
    const title = named(made.title, LIMITS.title);
    const questions = formQuestions(made.questions);
    if (!isId(made.company) || !name || !title || !questions) return undefined;
    const [row] = await ask(run, 
        `WITH pr AS (
            INSERT INTO portal_project (company, name, made_at, changed_at)
            SELECT co.id, $2, $5::text::timestamptz, $5::text::timestamptz FROM portal_company co WHERE co.id = $1::text::uuid
            RETURNING id
        ), f AS (
            INSERT INTO portal_form (project, title, questions, made_at, sent_at)
            SELECT pr.id, $3, $4::text::jsonb, $5::text::timestamptz, $5::text::timestamptz FROM pr
            RETURNING id, project
        )
        SELECT f.project, f.id AS form FROM f`,
        [made.company, name, title, JSON.stringify(questions), when(now)]
    );
    return row && { project: String(row.project), form: String(row.form) };
};

/** An answer as a person sees it: the newest version, when it was given, and by whom. */
export interface KeptAnswer {
    value: string;
    /** What a change has to say it was looking at. */
    version: number;
    changed: string;
    /** From the server, never from a name: the owner's changes carry `owner` whatever anybody is called. */
    role: Role;
    /** The person's name; empty for the owner. */
    by: string;
}
export interface MineForm {
    id: string;
    title: string;
    questions: Question[];
    /** By question id. A question nobody answered is absent. */
    answers: Record<string, KeptAnswer>;
}
export interface MineProject {
    id: string;
    name: string;
    state: string;
    note: string;
    forms: MineForm[];
}

/**
 * Everything of the asking person's company: its projects, the forms sent to it, and the newest answers.
 * The statement itself looks again: nothing for a person removed, or a company switched off, since they were read.
 */
export const mine = async (run: Run, who: Person): Promise<{ projects: MineProject[] }> => {
    mustBe(who, 'person');
    const rows = await ask(run, 
        `SELECT pr.id AS project, pr.name, pr.state, pr.note, f.id AS form, f.title, f.questions,
            (SELECT coalesce(json_object_agg(a.question, json_build_object(
                        'value', a.value, 'version', a.version, 'changed', ${iso('a.given_at')}, 'role', a.role, 'by', coalesce(p.name, ''))), '{}'::json)
             FROM portal_answer a LEFT JOIN portal_person p ON p.id = a.person
             WHERE a.form = f.id
               AND a.version = (SELECT max(b.version) FROM portal_answer b WHERE b.form = a.form AND b.question = a.question)) AS answers
         FROM portal_project pr
            JOIN portal_company co ON co.id = pr.company AND co.off_at IS NULL
            JOIN portal_person me ON me.id = $2::text::uuid AND me.company = pr.company AND me.removed_at IS NULL
            LEFT JOIN portal_form f ON f.project = pr.id AND f.sent_at IS NOT NULL
         WHERE pr.company = $1::text::uuid
         ORDER BY pr.made_at, pr.id, f.sent_at, f.id`,
        [who.company, who.person]
    );
    const projects: MineProject[] = [];
    for (const row of rows) {
        let project = projects.find(({ id }) => id === row.project);
        if (!project) {
            project = { id: String(row.project), name: String(row.name), state: String(row.state), note: String(row.note), forms: [] };
            projects.push(project);
        }
        if (row.form) {
            project.forms.push({
                id: String(row.form),
                title: String(row.title),
                questions: fromJson<Question[]>(row.questions),
                answers: fromJson<Record<string, KeptAnswer>>(row.answers),
            });
        }
    }
    return { projects };
};

/** How many answers one company may add in a day. One person cannot fill what all companies share. */
export const DAILY_ANSWERS = 500;

export type Added =
    | { ok: true; version: number }
    | { ok: false; why: 'not found' | 'changed' | 'too many' }
    | { ok: false; why: 'invalid'; problem: string };

/**
 * A form that is sent, of a company that is on, and, for a person, of their own company while they are
 * still in it. $1 is the form, $2 the person's company and $3 the person; both empty for the owner.
 */
const FORM_OF = `FROM portal_form f JOIN portal_project pr ON pr.id = f.project JOIN portal_company co ON co.id = pr.company
    WHERE f.id = $1::text::uuid AND f.sent_at IS NOT NULL AND co.off_at IS NULL
      AND ($2::text IS NULL OR (pr.company = $2::text::uuid AND EXISTS (
            SELECT 1 FROM portal_person me WHERE me.id = $3::text::uuid AND me.company = pr.company AND me.removed_at IS NULL)))`;

/**
 * Adds one answer as a new version. `seen` is the version the change was looking at, 0 for none. If the
 * newest is another by now, nothing is added and the answer says "changed": nothing is overwritten.
 * The answer is checked as the browser store checks it, against the form's own questions.
 *
 * Two changes to the same answer at once: both would add the same version, and the table takes one.
 * The day's share is counted as it was when the statement began, so requests at the same moment can go
 * past it by as many as are in flight. That is accepted: it bounds a day, not a single request.
 */
export const addAnswer = async (
    run: Run,
    who: Who,
    given: { form: string; question: string; seen: number; value: string },
    now: Date,
    daily = DAILY_ANSWERS
): Promise<Added> => {
    mustBe(who);
    const none = { ok: false, why: 'not found' } as const;
    if (!isId(given.form)) return none;
    const company = who.role === 'person' ? who.company : null;
    const person = who.role === 'person' ? who.person : null;
    const [found] = await ask(run, `SELECT f.questions ${FORM_OF}`, [given.form, company, person]);
    if (!found) return none;
    const invalid = (problem: string): Added => ({ ok: false, why: 'invalid', problem });
    const asked = fromJson<Question[]>(found.questions).find(({ id }) => id === given.question);
    if (!asked) return invalid('That is not one of the questions.');
    if (typeof given.value !== 'string' || !storable(given.value)) return invalid('That is not an answer.');
    // Before any work is done on it: nothing that could be kept is this long.
    if (given.value.length > 2 * LIMITS.answer) return invalid('That is too long.');
    const value = cleanAnswer(asked, given.value);
    const problem = answerProblem(asked, value);
    if (problem) return invalid(problem);
    if (!Number.isInteger(given.seen) || given.seen < 0 || given.seen > 1_000_000) return { ok: false, why: 'changed' };
    const [row] = await ask(run, 
        `WITH target AS (
            SELECT f.id, pr.company ${FORM_OF}
        ), newest AS (
            SELECT coalesce(max(a.version), 0) AS version FROM portal_answer a JOIN target ON a.form = target.id WHERE a.question = $4
        ), today AS (
            SELECT count(*)::int AS n
            FROM portal_answer a JOIN portal_form f ON f.id = a.form JOIN portal_project pr ON pr.id = f.project JOIN target ON pr.company = target.company
            WHERE a.given_at > $7::text::timestamptz - interval '1 day'
        ), added AS (
            INSERT INTO portal_answer (form, question, version, value, given_at, role, person)
            SELECT target.id, $4, newest.version + 1, $5, $7::text::timestamptz, $8, $3::text::uuid
            FROM target, newest, today
            WHERE newest.version = $6::text::int AND today.n < $9::text::int
            ON CONFLICT DO NOTHING
            RETURNING version
        )
        SELECT (SELECT count(*)::int FROM target) AS there, (SELECT n FROM today) AS today, (SELECT version FROM added) AS added`,
        [given.form, company, person, asked.id, value, String(given.seen), when(now), who.role, String(daily)]
    );
    if (!row || Number(row.there) !== 1) return none;
    if (row.added !== null && row.added !== undefined) return { ok: true, version: Number(row.added) };
    return Number(row.today) >= daily ? { ok: false, why: 'too many' } : { ok: false, why: 'changed' };
};
