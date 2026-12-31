import { describe, expect, it } from 'vitest';
import type { PortalAuth } from '@/lib/portalAuth';

/** A clock a test can move, in minutes. */
export const authClock = (start = '2026-01-01T09:00:00.000Z') => {
    let time = new Date(start).getTime();
    return {
        now: () => new Date(time),
        move: (minutes: number) => {
            time += minutes * 60_000;
        },
    };
};

/** A made-up client who has been invited and has not chosen a password yet. */
export interface Invited {
    /** Opens sign-in on the same record each time, so a test can open it twice. */
    open: () => PortalAuth;
    email: string;
    invitation: string;
}

const PASSWORD = 'bread-and-butter';

/** What every sign-in does, whatever is behind it. `make` sets up one invited, made-up client. */
export const describePortalAuth = (name: string, make: (now: () => Date) => Invited) => {
    const invited = () => {
        const clock = authClock();
        return { clock, ...make(clock.now) };
    };
    /** The same, after the client chose a password and signed out again. */
    const known = async () => {
        const all = invited();
        const auth = all.open();
        await auth.accept(all.invitation, PASSWORD);
        await auth.signOut();
        return { ...all, auth };
    };

    describe(`${name}: what every sign-in does`, () => {
        it('starts with nobody signed in', async () => {
            expect(await invited().open().client()).toBeNull();
        });

        it('lets an invited client choose a password, and signs them in', async () => {
            const { open, invitation } = invited();
            const auth = open();
            expect(await auth.accept(invitation, PASSWORD)).toBe('in');
            const client = await auth.client();
            expect(client?.id).toBeTruthy();
            expect(client?.name).toBeTruthy();
        });

        it('still has the session when it is opened again', async () => {
            const { open, invitation } = invited();
            await open().accept(invitation, PASSWORD);
            expect(await open().client()).not.toBeNull();
        });

        it('has nobody signed in after "Sign out"', async () => {
            const { auth, open } = await known();
            expect(await auth.client()).toBeNull();
            expect(await open().client()).toBeNull();
        });

        it('signs a client in with their address and password', async () => {
            const { auth, email } = await known();
            expect(await auth.signIn(email, PASSWORD)).toBe('in');
            expect(await auth.client()).not.toBeNull();
        });

        it('takes the address in any case, with space around it', async () => {
            const { auth, email } = await known();
            expect(await auth.signIn(`  ${email.toUpperCase()} `, PASSWORD)).toBe('in');
        });

        it('gives a wrong address and a wrong password the same answer, and signs nobody in', async () => {
            const { auth, email } = await known();
            expect(await auth.signIn(email, 'not-the-password')).toBe('refused');
            expect(await auth.signIn('somebody@example.com', PASSWORD)).toBe('refused');
            expect(await auth.client()).toBeNull();
        });

        it('refuses a sign-in before a password was chosen, in the same way', async () => {
            const { open, email } = invited();
            expect(await open().signIn(email, PASSWORD)).toBe('refused');
        });

        it('refuses an invitation it does not know', async () => {
            const auth = invited().open();
            expect(await auth.accept('not-an-invitation', PASSWORD)).toBe('refused');
            expect(await auth.client()).toBeNull();
        });

        it('refuses a password shorter than 8 characters, and the invitation still works', async () => {
            const { open, invitation } = invited();
            const auth = open();
            expect(await auth.accept(invitation, 'short')).toBe('refused');
            expect(await auth.client()).toBeNull();
            expect(await auth.accept(invitation, PASSWORD)).toBe('in');
        });

        it('takes an invitation once: a second use changes nothing', async () => {
            const { auth, invitation, email } = await known();
            expect(await auth.accept(invitation, 'another-password')).toBe('refused');
            expect(await auth.client()).toBeNull();
            expect(await auth.signIn(email, 'another-password')).toBe('refused');
            expect(await auth.signIn(email, PASSWORD)).toBe('in');
        });

        it('locks after five wrong tries, even for the right password', async () => {
            const { auth, email } = await known();
            for (let tries = 0; tries < 5; tries += 1) {
                expect(await auth.signIn(email, 'not-the-password')).toBe('refused');
            }
            expect(await auth.signIn(email, PASSWORD)).toBe('locked');
            expect(await auth.client()).toBeNull();
        });

        it('ends the lock after 10 minutes', async () => {
            const { auth, email, clock } = await known();
            for (let tries = 0; tries < 5; tries += 1) await auth.signIn(email, 'not-the-password');
            clock.move(9);
            expect(await auth.signIn(email, PASSWORD)).toBe('locked');
            clock.move(2);
            expect(await auth.signIn(email, PASSWORD)).toBe('in');
        });

        it('forgets the wrong tries once a sign-in works', async () => {
            const { auth, email } = await known();
            for (let tries = 0; tries < 4; tries += 1) await auth.signIn(email, 'not-the-password');
            expect(await auth.signIn(email, PASSWORD)).toBe('in');
            await auth.signOut();
            for (let tries = 0; tries < 4; tries += 1) await auth.signIn(email, 'not-the-password');
            expect(await auth.signIn(email, PASSWORD)).toBe('in');
        });
    });
};
