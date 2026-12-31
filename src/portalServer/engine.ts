import { neon } from '@neondatabase/serverless';
import type { Row, Run } from './db';

/** How long one statement may take, in milliseconds. A database that was asleep wakes well within it. */
const WAIT = 8_000;

/**
 * The real database: Neon, asked over HTTPS. Opening it sends nothing; each statement is one request
 * and holds no connection afterwards, which suits a function that starts cold.
 *
 * Values go as they are given, and the SQL module gives text or nothing. What comes back is whatever
 * the driver makes of each column; the SQL module asks for text and whole numbers only.
 */
export const openNeon = (url: string): Run => {
    const sql = neon(url);
    return async (text, values = []) => (await sql.query(text, values, { fetchOptions: { signal: AbortSignal.timeout(WAIT) } })) as Row[];
};
