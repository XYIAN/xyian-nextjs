import 'server-only';
import { neon } from '@neondatabase/serverless';
import type { Row, Run } from './db';

/**
 * The real database: Neon, asked over HTTPS. Opening it sends nothing; each statement is one request
 * and holds no connection afterwards, which suits a function that starts cold.
 *
 * Values go as they are given, and the SQL module gives text or nothing. What comes back is whatever
 * the driver makes of each column; the SQL module asks for text and whole numbers only.
 *
 * Every statement of one request stops at that request's `budget`, so that the function can still
 * answer. Stopping ends the wait, not always the statement: see "A reply that never came" in
 * docs/client-portal-server.md.
 */
export const openNeon = (url: string): ((budget: AbortSignal) => Run) => {
    const sql = neon(url);
    return (budget) =>
        async (text, values = []) =>
            (await sql.query(text, values, { fetchOptions: { signal: budget } })) as Row[];
};
