import 'server-only';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * One-time codes and session cookies. Each carries a tag that only the server can make, and the day it
 * runs out. Both are checked here, before any query: a made-up or run-out one never reaches the database.
 * The database holds only hashes, so what it stores opens nothing.
 */

const DAY = 86_400_000;

/** How long a code can be used, a cookie is good for, and a session can last. In days. */
export const CODE_DAYS = 7;
const COOKIE_DAYS = 7;
const SESSION_DAYS = { person: 60, owner: 14 } as const;

export type Role = keyof typeof SESSION_DAYS;

/** Crockford's 32: no I, L, O or U, so a code read aloud or copied by hand is not mistaken. */
export const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const RANDOM = 20;
const DAYS = 2;
const TAG = 6;
const CODE_LENGTH = RANDOM + DAYS + TAG;
/** The day inside a code is counted round in this many. */
const DAY_ROUND = 32 ** DAYS;

const hmac = (key: Buffer, purpose: string, text: string): Buffer => createHmac('sha256', key).update(`${purpose}:${text}`).digest();
const sha256 = (purpose: string, text: string): string => createHash('sha256').update(`${purpose}:${text}`).digest('hex');
const same = (one: Buffer, two: Buffer): boolean => one.length === two.length && timingSafeEqual(one, two);
const dayOf = (moment: Date): number => Math.floor(moment.getTime() / DAY);
const after = (moment: Date, days: number): Date => new Date(moment.getTime() + days * DAY);

/** The first 30 bits of a tag, as six characters. */
const codeTag = (key: Buffer, body: string): string => {
    const bits = hmac(key, 'portal-code-v1', body).readUInt32BE(0) >>> 2;
    return Array.from({ length: TAG }, (_, at) => CODE_ALPHABET[(bits >>> (5 * (TAG - 1 - at))) & 31]).join('');
};

export interface NewCode {
    /** The 28 characters. Shown once to whoever made it, and never kept. */
    code: string;
    /** The same in groups of four, for reading aloud. */
    shown: string;
    /** What the database keeps. */
    hash: string;
    expires: Date;
}

/** A new code: 20 random characters (100 bits), 2 for the day it runs out, and 6 of tag over both. */
export const makeCode = (key: Buffer, now: Date, random: (size: number) => Buffer = randomBytes): NewCode => {
    const expires = after(now, CODE_DAYS);
    // 256 is a multiple of 32, so the low five bits of a random byte are an even draw.
    const drawn = Array.from(random(RANDOM), (byte) => CODE_ALPHABET[byte & 31]).join('');
    const day = dayOf(expires) % DAY_ROUND;
    const body = drawn + CODE_ALPHABET[day >>> 5] + CODE_ALPHABET[day & 31];
    const code = body + codeTag(key, body);
    return { code, shown: code.match(/.{4}/g)!.join('-'), hash: sha256('portal-code-v1', code), expires };
};

/**
 * A code as somebody typed it, if it could be one: the right length and letters, a tag made with this
 * key, and a day that is not over. Then, and only then, its hash is worth looking up.
 */
export const readCode = (key: Buffer, typed: string, now: Date): { hash: string } | undefined => {
    // Far longer than any way of typing a code. Nothing is done with more.
    if (typeof typed !== 'string' || typed.length > 4 * CODE_LENGTH) return undefined;
    const code = typed.replace(/[\s-]/g, '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1');
    if (code.length !== CODE_LENGTH || [...code].some((letter) => !CODE_ALPHABET.includes(letter))) return undefined;
    const body = code.slice(0, RANDOM + DAYS);
    if (!same(Buffer.from(codeTag(key, body)), Buffer.from(code.slice(RANDOM + DAYS)))) return undefined;
    const day = CODE_ALPHABET.indexOf(code[RANDOM]) * 32 + CODE_ALPHABET.indexOf(code[RANDOM + 1]);
    const left = (day - (dayOf(now) % DAY_ROUND) + DAY_ROUND) % DAY_ROUND;
    return left <= CODE_DAYS ? { hash: sha256('portal-code-v1', code) } : undefined;
};

const ROLE_LETTER: Record<Role, string> = { person: 'p', owner: 'o' };
const sessionTag = (key: Buffer, body: string): string => hmac(key, 'portal-session-v1', body).toString('base64url');
const sessionValue = (key: Buffer, role: Role, until: Date, id: string): string => {
    const body = `${ROLE_LETTER[role]}.${Math.floor(until.getTime() / 1000).toString(36)}.${id}`;
    return `${body}.${sessionTag(key, body)}`;
};

export interface NewSession {
    /** The cookie's value. */
    value: string;
    /** What the database keeps. */
    hash: string;
    /** When this cookie stops being good. */
    until: Date;
    /** When the session ends for good, however much it is used. */
    ends: Date;
}

/** A new session: 32 random bytes, the role, when the cookie runs out, and a tag over all three. */
export const makeSession = (key: Buffer, role: Role, now: Date): NewSession => {
    const id = randomBytes(32).toString('base64url');
    const ends = after(now, SESSION_DAYS[role]);
    const until = role === 'owner' ? ends : after(now, COOKIE_DAYS);
    return { value: sessionValue(key, role, until, id), hash: sha256('portal-session-v1', id), until, ends };
};

const parseSession = (key: Buffer, value: string, now: Date): { role: Role; id: string; until: Date } | undefined => {
    if (typeof value !== 'string' || value.length > 200) return undefined;
    const parts = value.split('.');
    if (parts.length !== 4) return undefined;
    const [letter, seconds, id, tag] = parts;
    const role = letter === 'p' ? 'person' : letter === 'o' ? 'owner' : undefined;
    if (!role || !/^[0-9a-z]{1,9}$/.test(seconds) || !/^[\w-]{43}$/.test(id)) return undefined;
    if (!same(Buffer.from(sessionTag(key, `${letter}.${seconds}.${id}`)), Buffer.from(tag))) return undefined;
    const until = new Date(parseInt(seconds, 36) * 1000);
    return until.getTime() > now.getTime() ? { role, id, until } : undefined;
};

/** A cookie's value, if this server made it and its days are not over. The hash is then worth looking up. */
export const readSession = (key: Buffer, value: string, now: Date): { role: Role; hash: string; until: Date } | undefined => {
    const read = parseSession(key, value, now);
    return read && { role: read.role, hash: sha256('portal-session-v1', read.id), until: read.until };
};

/**
 * The same session in a cookie that is good for longer, once a day at most, and never past the
 * session's end. The owner's is not renewed. Nothing when there is nothing to renew.
 */
export const renewSession = (key: Buffer, value: string, now: Date, ends: Date): { value: string; until: Date } | undefined => {
    const read = parseSession(key, value, now);
    if (!read || read.role === 'owner') return undefined;
    if (read.until.getTime() - now.getTime() > (COOKIE_DAYS - 1) * DAY) return undefined;
    const until = new Date(Math.min(after(now, COOKIE_DAYS).getTime(), ends.getTime()));
    if (until.getTime() <= read.until.getTime()) return undefined;
    return { value: sessionValue(key, read.role, until, read.id), until };
};
