// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { STAND_IN_CLIENT } from '@/constants/portalSignIn';
import { describePortalAuth } from '@/test/portalAuth.contract';
import { createStandInAuth, portalSignInMode } from './portalAuth';

/** Stands in for the browser's storage. */
const memory = (items: Record<string, string> = {}) => ({
    items,
    getItem: (key: string) => items[key] ?? null,
    setItem: (key: string, value: string) => {
        items[key] = value;
    },
});
const broken = () => ({
    getItem: (): string | null => {
        throw new Error('No storage here.');
    },
    setItem: () => {
        throw new Error('No storage here.');
    },
});

const { email, invitation } = STAND_IN_CLIENT;
const PASSWORD = 'bread-and-butter';

describePortalAuth('the stand-in', (now) => {
    const keep = memory();
    return { open: () => createStandInAuth(keep, now), email, invitation };
});

describe('the stand-in', () => {
    it('has one client, and it is made up', async () => {
        const auth = createStandInAuth(memory());
        await auth.accept(invitation, PASSWORD);
        expect(await auth.client()).toEqual({ id: 'example-bakery', name: 'Example Bakery' });
        expect(email).toBe('client@example.com');
    });

    it('keeps everything under one key, and never the password itself', async () => {
        const keep = memory();
        await createStandInAuth(keep).accept(invitation, PASSWORD);
        expect(Object.keys(keep.items)).toEqual(['xyian-portal-sign-in']);
        expect(keep.items['xyian-portal-sign-in']).not.toContain(PASSWORD);
    });

    it('scrambles the same password differently each time it is chosen', async () => {
        const [one, two] = [memory(), memory()];
        await createStandInAuth(one).accept(invitation, PASSWORD);
        await createStandInAuth(two).accept(invitation, PASSWORD);
        const kept = (keep: ReturnType<typeof memory>) => JSON.parse(keep.items['xyian-portal-sign-in']).password;
        expect(kept(one)).not.toEqual(kept(two));
    });

    it.each(['not json', '[]', '{"in":"yes"}', '{"in":true}', '{"in":true,"password":{"salt":1,"scrambled":2}}'])(
        'reads %s in its storage as nobody signed in and no password chosen',
        async (kept) => {
            const auth = createStandInAuth(memory({ 'xyian-portal-sign-in': kept }));
            expect(await auth.client()).toBeNull();
            expect(await auth.signIn(email, PASSWORD)).toBe('refused');
        }
    );

    it('says so when the browser gives it nowhere to keep anything', async () => {
        const auth = createStandInAuth(broken());
        expect(await auth.client()).toBeNull();
        expect(await auth.signIn(email, PASSWORD)).toBe('unavailable');
        expect(await auth.accept(invitation, PASSWORD)).toBe('unavailable');
        await expect(auth.signOut()).resolves.toBeUndefined();
    });

    it('says so when the browser cannot scramble a password', async () => {
        const fails = () => Promise.reject(new Error('No crypto here.'));
        const keep = memory();
        expect(await createStandInAuth(keep, undefined, fails).accept(invitation, PASSWORD)).toBe('unavailable');
        // The invitation was not used up by the failure.
        expect(await createStandInAuth(keep).accept(invitation, PASSWORD)).toBe('in');
    });
});

describe('the sign-in setting', () => {
    it.each([undefined, '', 'off'])('is off for %j: the portal opens without sign-in', (value) => {
        expect(portalSignInMode(value)).toBe('off');
    });

    it('is the stand-in for "standin"', () => {
        expect(portalSignInMode('standin')).toBe('standin');
    });

    it('is sign-in by code for "codes"', () => {
        expect(portalSignInMode('codes')).toBe('codes');
    });

    it.each(['on', 'OFF', 'Standin', ' standin', 'netlify', 'true', '0'])(
        'closes the portal for %j, so that it never opens without sign-in by mistake',
        (value) => {
            expect(portalSignInMode(value)).toBe('closed');
        }
    );
});
