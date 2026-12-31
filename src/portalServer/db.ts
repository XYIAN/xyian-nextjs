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

/** Postgres's code for an error, which is safe to log. Its text is not: it can quote what was typed. */
export const errorCode = (problem: unknown): string | undefined => {
    const code = (problem as { code?: unknown } | null)?.code;
    return typeof code === 'string' ? code : undefined;
};

/** A table that is not there yet. */
export const NO_TABLE = '42P01';

/** JSON as a value, whichever way the engine handed it back. */
export const fromJson = <T>(value: unknown): T => (typeof value === 'string' ? JSON.parse(value) : value) as T;
