import { PGlite } from '@electric-sql/pglite';
import postgres from 'postgres';
import type { Row, Run } from '@/portalServer/db';

/** A database for tests: made up, emptied between tests, and never anybody's real one. */
export interface TestDb {
    name: string;
    run: Run;
    /** A second connection, where the engine has more than one: for two requests at once. */
    second?: Run;
    /** How many statements have been run since the last reset. */
    asked: () => number;
    /** Drops every table of the portal. */
    reset: () => Promise<void>;
    close: () => Promise<void>;
}

const TABLES = ['portal_answer', 'portal_form', 'portal_project', 'portal_session', 'portal_code', 'portal_person', 'portal_company', 'portal_meta'];

const counting = (engines: Run[]) => {
    let asked = 0;
    const counted = engines.map(
        (run): Run =>
            (text, values) => {
                asked += 1;
                return run(text, values);
            }
    );
    const reset = async () => {
        for (const table of TABLES) await engines[0](`DROP TABLE IF EXISTS ${table} CASCADE`);
        asked = 0;
    };
    return { counted, asked: () => asked, reset };
};

/** Postgres inside the test process: no server, no account, no network. It has one connection. */
export const pgliteDb = async (): Promise<TestDb> => {
    const db = await PGlite.create();
    const { counted, asked, reset } = counting([async (text, values = []) => (await db.query<Row>(text, values)).rows]);
    return { name: 'Postgres inside the test process', run: counted[0], asked, reset, close: () => db.close() };
};

/** A real Postgres that the CI job starts for itself, over two connections. */
export const postgresDb = async (url: string): Promise<TestDb> => {
    const open = () => postgres(url, { max: 1, onnotice: () => {} });
    const clients = [open(), open()];
    const engines = clients.map((sql): Run => async (text, values = []) => [...(await sql.unsafe<Row[]>(text, values as never[]))]);
    const { counted, asked, reset } = counting(engines);
    return {
        name: 'a real Postgres',
        run: counted[0],
        second: counted[1],
        asked,
        reset,
        close: async () => {
            await Promise.all(clients.map((sql) => sql.end()));
        },
    };
};
