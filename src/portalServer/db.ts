import 'server-only';
/**
 * The one shape every database engine is given to the portal in: a statement and its values in, rows
 * out. One call is one statement, and so one transaction. Neon's driver, the test database inside the
 * process and a real Postgres all fit it.
 */
export type Row = Record<string, unknown>;
export type Run = (text: string, values?: unknown[]) => Promise<Row[]>;

/** A moment as text, the same from every engine: drivers disagree about how they hand back a time. */
export const iso = (column: string): string => `to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** Whether text can be an id. Anything else would make Postgres raise an error that quotes it. */
export const isId = (text: unknown): text is string =>
    typeof text === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(text);

/** Postgres's code for an error: five letters and digits, safe to log. Its text is not: it can quote what was typed. */
export const errorCode = (problem: unknown): string | undefined => {
    const code = (problem as { code?: unknown } | null)?.code;
    return typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code) ? code : undefined;
};

/**
 * What the portal's SQL throws when a statement fails: Postgres's code and nothing else. An engine's own
 * error can hold the statement's values, the row it refused, or a hash, and an error that is not caught
 * may be logged whole.
 */
export class DbProblem extends Error {
    readonly code?: string;
    constructor(code?: string) {
        super(`portal: the database refused a statement (${code ?? 'no code'})`);
        this.name = 'DbProblem';
        this.code = code;
    }
}

/** Runs one statement, and lets nothing of a failure out but its code. */
export const ask = async (run: Run, text: string, values?: unknown[]): Promise<Row[]> => {
    try {
        return await run(text, values);
    } catch (problem) {
        throw new DbProblem(errorCode(problem));
    }
};

/** A table that is not there yet. */
export const NO_TABLE = '42P01';

/** JSON as a value, whichever way the engine handed it back. */
export const fromJson = <T>(value: unknown): T => (typeof value === 'string' ? JSON.parse(value) : value) as T;
