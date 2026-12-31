import 'server-only';
import type { Run } from './db';
import { openNeon } from './engine';
import type { Setting } from './http';

let opened: { url: string; within: (budget: AbortSignal) => Run } | undefined;

/**
 * What the addresses run with on the site. Whether they are there at all is worked out from the two
 * switches when the build is made, and written into it (see next.config.js): a setting at run time
 * cannot turn them on. The server's own settings are read when a request comes.
 */
export const LIVE: Setting = {
    on: process.env.PORTAL_ADDRESSES === 'on',
    env: process.env,
    open: (url, budget) => (opened?.url === url ? opened : (opened = { url, within: openNeon(url) })).within(budget),
    now: () => new Date(),
};
