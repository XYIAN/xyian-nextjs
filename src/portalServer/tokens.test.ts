// @vitest-environment node
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ownerKeyMatches, portalKeys } from './settings';
import { CODE_ALPHABET, makeCode, makeSession, readCode, readSession, renewSession } from './tokens';

// Made up for these tests. No database is at this address.
const settings = (password = 'npg_madeUpForTests01', ownerKey = 'a made-up passphrase of forty characters!') => ({
    PORTAL_DATABASE_URL: `postgresql://portal:${password}@db.example.test/portal?sslmode=require`,
    PORTAL_OWNER_KEY: ownerKey,
});
const keys = portalKeys(settings())!;
const other = portalKeys(settings('npg_anotherPassword02'))!;
const NOW = new Date('2027-03-01T23:30:00Z');
const later = (days: number, from = NOW) => new Date(from.getTime() + days * 86_400_000);

describe('the server settings', () => {
    it('are there only when both are set, the address has a password, and the owner key is long enough', () => {
        expect(keys).toBeDefined();
        expect(portalKeys({})).toBeUndefined();
        expect(portalKeys({ PORTAL_DATABASE_URL: settings().PORTAL_DATABASE_URL })).toBeUndefined();
        expect(portalKeys({ PORTAL_OWNER_KEY: settings().PORTAL_OWNER_KEY })).toBeUndefined();
        expect(portalKeys(settings(undefined, 'x'.repeat(31)))).toBeUndefined();
        expect(portalKeys(settings(undefined, 'x'.repeat(32)))).toBeDefined();
        expect(portalKeys({ ...settings(), PORTAL_DATABASE_URL: 'postgresql://portal@db.example.test/portal' })).toBeUndefined();
        expect(portalKeys({ ...settings(), PORTAL_DATABASE_URL: 'postgresql://portal:short@db.example.test/portal' })).toBeUndefined();
        expect(portalKeys({ ...settings(), PORTAL_DATABASE_URL: 'not an address' })).toBeUndefined();
    });

    it('give a tag key that follows the database password, and nothing else in the address', () => {
        const moved = portalKeys({ ...settings(), PORTAL_DATABASE_URL: 'postgres://someone:npg_madeUpForTests01@elsewhere.example.test/other' })!;
        expect(moved.tagKey.equals(keys.tagKey)).toBe(true);
        expect(other.tagKey.equals(keys.tagKey)).toBe(false);
        expect(keys.tagKey).toHaveLength(32);
        expect(keys.tagKey.toString('latin1')).not.toContain('npg_madeUpForTests01');
    });

    it('know the owner key only when it is given whole', () => {
        const right = settings().PORTAL_OWNER_KEY;
        expect(ownerKeyMatches(keys, right)).toBe(true);
        for (const wrong of ['', right.slice(0, -1), `${right} `, right.toUpperCase(), 'x'.repeat(right.length)]) {
            expect(ownerKeyMatches(keys, wrong)).toBe(false);
        }
    });
});

describe('a one-time code', () => {
    it('is 28 letters and digits, shown in groups of four, and differs each time', () => {
        const one = makeCode(keys.tagKey, NOW);
        const two = makeCode(keys.tagKey, NOW);
        expect(one.code).toMatch(new RegExp(`^[${CODE_ALPHABET}]{28}$`));
        expect(one.shown).toBe(one.code.match(/.{4}/g)!.join('-'));
        expect(two.code).not.toBe(one.code);
        expect(one.expires).toEqual(later(7));
    });

    it('takes its 20 random characters from the random source, five bits each', () => {
        const from = (fill: number) => makeCode(keys.tagKey, NOW, (size) => Buffer.alloc(size, fill)).code.slice(0, 20);
        expect(from(0)).toBe(CODE_ALPHABET[0].repeat(20));
        expect(from(255)).toBe(CODE_ALPHABET[31].repeat(20));
        expect(from(33)).toBe(CODE_ALPHABET[1].repeat(20));
    });

    it('is kept only as a hash, which is not the code', () => {
        const { code, hash } = makeCode(keys.tagKey, NOW);
        expect(hash).toMatch(/^[0-9a-f]{64}$/);
        expect(hash).not.toContain(code.toLowerCase());
        expect(hash).not.toBe(createHash('sha256').update(code).digest('hex'));
        expect(readCode(keys.tagKey, code, NOW)).toEqual({ hash });
    });

    it('reads the same however it is typed', () => {
        const { code, shown, hash } = makeCode(keys.tagKey, NOW, (size) => Buffer.from(Array.from({ length: size }, (_, at) => at)));
        // The fixed source gives a code with a 0 and a 1 in it: the two that people type as letters.
        expect(code).toContain('0');
        expect(code).toContain('1');
        const typed = [shown, shown.toLowerCase(), ` ${code.match(/.{7}/g)!.join('  ')}\n`, code.replace(/0/g, 'O').replace(/1/g, 'l'), code.replace(/1/g, 'I')];
        for (const form of typed) expect(readCode(keys.tagKey, form, NOW)).toEqual({ hash });
    });

    it('is refused when any one character is changed', () => {
        const { code } = makeCode(keys.tagKey, NOW);
        for (let at = 0; at < code.length; at += 1) {
            const swapped = CODE_ALPHABET[(CODE_ALPHABET.indexOf(code[at]) + 7) % 32];
            expect(readCode(keys.tagKey, code.slice(0, at) + swapped + code.slice(at + 1), NOW)).toBeUndefined();
        }
    });

    it('is refused when it is made up, too short, too long, or holds something else', () => {
        const { code } = makeCode(keys.tagKey, NOW);
        for (const typed of ['', 'A', code.slice(1), `${code}A`, code.replace(/.$/, 'U'), code.replace(/.$/, '!'), 'A'.repeat(28), 'A'.repeat(100_000)]) {
            expect(readCode(keys.tagKey, typed, NOW)).toBeUndefined();
        }
    });

    it('is not read when it is padded past any way of typing it', () => {
        const { code } = makeCode(keys.tagKey, NOW);
        expect(readCode(keys.tagKey, [...code].join(' '), NOW)).toBeDefined();
        expect(readCode(keys.tagKey, [...code].join('     '), NOW)).toBeUndefined();
    });

    it('is void under another database password', () => {
        expect(readCode(other.tagKey, makeCode(keys.tagKey, NOW).code, NOW)).toBeUndefined();
    });

    it('is refused once its last day is over, without asking anything', () => {
        const { code } = makeCode(keys.tagKey, NOW);
        expect(readCode(keys.tagKey, code, later(6.9))).toBeDefined();
        // The day in the code is coarse: the table holds the exact moment.
        expect(readCode(keys.tagKey, code, later(7.01))).toBeDefined();
        expect(readCode(keys.tagKey, code, later(8))).toBeUndefined();
        expect(readCode(keys.tagKey, code, later(400))).toBeUndefined();
        expect(readCode(keys.tagKey, code, later(-2))).toBeUndefined();
        // Two characters hold the day, counted round in 1,024. For one week 2.8 years on this check
        // alone would pass again; the table, which holds the exact moment, refuses it then.
        expect(readCode(keys.tagKey, code, later(1016))).toBeUndefined();
        expect(readCode(keys.tagKey, code, later(1024))).toBeDefined();
    });
});

describe('what is given in place of text', () => {
    it('is refused, not thrown at', () => {
        for (const given of [null, undefined, 7, {}, ['x']] as unknown as string[]) {
            expect(readCode(keys.tagKey, given, NOW)).toBeUndefined();
            expect(readSession(keys.tagKey, given, NOW)).toBeUndefined();
            expect(renewSession(keys.tagKey, given, NOW, later(30))).toBeUndefined();
            expect(ownerKeyMatches(keys, given)).toBe(false);
        }
    });
});

describe('a session', () => {
    it('gives back who it is for and a hash, never the value', () => {
        const made = makeSession(keys.tagKey, 'person', NOW);
        expect(made.hash).toMatch(/^[0-9a-f]{64}$/);
        expect(made.value).not.toContain(made.hash);
        expect(made.until).toEqual(later(7));
        expect(made.ends).toEqual(later(60));
        expect(readSession(keys.tagKey, made.value, NOW)).toEqual({ role: 'person', hash: made.hash, until: made.until });
        expect(makeSession(keys.tagKey, 'person', NOW).hash).not.toBe(made.hash);
    });

    it('lasts 14 days for the owner, and says "owner" inside the tagged value', () => {
        const made = makeSession(keys.tagKey, 'owner', NOW);
        expect(made.until).toEqual(later(14));
        expect(made.ends).toEqual(later(14));
        expect(readSession(keys.tagKey, made.value, later(13.9))?.role).toBe('owner');
        expect(readSession(keys.tagKey, made.value, later(14.1))).toBeUndefined();
    });

    it('is refused when any part of it is changed', () => {
        const person = makeSession(keys.tagKey, 'person', NOW).value;
        const owner = makeSession(keys.tagKey, 'owner', NOW).value;
        const parts = person.split('.');
        expect(parts).toHaveLength(4);
        const withPart = (at: number, part: string) => parts.map((kept, index) => (index === at ? part : kept)).join('.');
        const refused = [
            withPart(0, owner.split('.')[0]),
            withPart(1, owner.split('.')[1]),
            withPart(2, owner.split('.')[2]),
            withPart(3, owner.split('.')[3]),
            withPart(3, ''),
            `${person}.x`,
            parts.slice(0, 3).join('.'),
            person.slice(0, -1),
            `${person}A`,
            '',
            '...',
            'x'.repeat(100_000),
        ];
        for (const value of refused) expect(readSession(keys.tagKey, value, NOW)).toBeUndefined();
        expect(readSession(keys.tagKey, person, NOW)).toBeDefined();
    });

    it('is void under another database password, and once its days are over', () => {
        const { value } = makeSession(keys.tagKey, 'person', NOW);
        expect(readSession(other.tagKey, value, NOW)).toBeUndefined();
        expect(readSession(keys.tagKey, value, later(6.9))).toBeDefined();
        expect(readSession(keys.tagKey, value, later(7.1))).toBeUndefined();
    });

    it('is renewed as it is used: at most once a day, with the same hash, and never past its end', () => {
        const made = makeSession(keys.tagKey, 'person', NOW);
        expect(renewSession(keys.tagKey, made.value, later(0.5), made.ends)).toBeUndefined();
        const again = renewSession(keys.tagKey, made.value, later(2), made.ends)!;
        expect(again.until).toEqual(later(9));
        expect(readSession(keys.tagKey, again.value, later(8))).toEqual({ role: 'person', hash: made.hash, until: later(9) });
        const last = renewSession(keys.tagKey, again.value, later(8), later(10))!;
        expect(last.until).toEqual(later(10));
        expect(readSession(keys.tagKey, last.value, later(10.1))).toBeUndefined();
        expect(renewSession(keys.tagKey, last.value, later(9.5), later(10))).toBeUndefined();
        // A value that does not read is not renewed, and the owner's never is: 14 days, then the key again.
        expect(renewSession(other.tagKey, made.value, later(2), made.ends)).toBeUndefined();
        expect(renewSession(keys.tagKey, made.value, later(7.5), made.ends)).toBeUndefined();
        const owner = makeSession(keys.tagKey, 'owner', NOW);
        expect(renewSession(keys.tagKey, owner.value, later(10), later(30))).toBeUndefined();
        expect(renewSession(keys.tagKey, made.value, later(5), later(30))).toBeDefined();
    });
});
