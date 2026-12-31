import { describe, expect, it } from 'vitest';
import type { Intake } from '@/constants/portalIntake';
import { PortalStoreError, type PortalStore } from '@/lib/portalStore';

/** A made-up set of questions, with one of each kind. No client is asked these. */
export const TEST_INTAKE: Intake = {
    id: 'test',
    title: 'Test intake',
    questions: [
        { id: 'name', kind: 'text', prompt: 'What is it called?', limit: 20 },
        {
            id: 'colour',
            prompt: 'Which colour?',
            choices: [
                { id: 'red', label: 'Red', hint: 'Warm', icon: 'pi-circle' },
                { id: 'blue', label: 'Blue', hint: 'Cool', icon: 'pi-circle' },
            ],
        },
        { id: 'story', kind: 'text', prompt: 'Tell us more', hint: 'A few lines will do.', limit: 200, long: true },
    ],
};

/** A clock a test can move. */
export const testClock = (start = '2026-01-01T09:00:00.000Z') => {
    let time = new Date(start).getTime();
    return {
        now: () => new Date(time),
        /** Moves the clock on by a minute and gives the new time as the store writes it. */
        tick: () => new Date((time += 60_000)).toISOString(),
    };
};

/**
 * What every portal store does, whatever is behind it. `make` sets up somewhere to keep answers for
 * TEST_INTAKE and gives back a function that opens a store on it, so a test can open it twice.
 */
export const describePortalStore = (name: string, make: (now: () => Date) => () => PortalStore) => {
    describe(`${name}: what every portal store does`, () => {
        it('starts with no answers', async () => {
            const store = make(testClock().now)();
            expect(await store.load()).toEqual({ intake: 'test', answers: {} });
        });

        it('keeps an answer, with when it changed, and gives back the record as it now stands', async () => {
            const clock = testClock();
            const store = make(clock.now)();
            const at = clock.tick();
            expect(await store.save('name', 'Example Bakery')).toEqual({
                intake: 'test',
                answers: { name: { value: 'Example Bakery', changed: at } },
            });
        });

        it('has the answers when it is opened again', async () => {
            const open = make(testClock().now);
            await open().save('name', 'Example Bakery');
            await open().save('colour', 'blue');
            const { answers } = await open().load();
            expect(Object.keys(answers).sort()).toEqual(['colour', 'name']);
            expect(answers.colour.value).toBe('blue');
        });

        it('replaces an answer, and the time it changed moves on', async () => {
            const clock = testClock();
            const store = make(clock.now)();
            await store.save('colour', 'red');
            const later = clock.tick();
            const { answers } = await store.save('colour', 'blue');
            expect(answers.colour).toEqual({ value: 'blue', changed: later });
        });

        it('removes an answer when it is given an empty one', async () => {
            const store = make(testClock().now)();
            await store.save('name', 'Example Bakery');
            expect((await store.save('name', '   ')).answers).toEqual({});
            expect((await store.load()).answers).toEqual({});
        });

        it('refuses a question it does not know, and keeps nothing', async () => {
            const store = make(testClock().now)();
            await expect(store.save('budget', 'a lot')).rejects.toBeInstanceOf(PortalStoreError);
            expect((await store.load()).answers).toEqual({});
        });

        it('refuses a choice it does not know', async () => {
            const store = make(testClock().now)();
            await expect(store.save('colour', 'green')).rejects.toBeInstanceOf(PortalStoreError);
            expect((await store.load()).answers).toEqual({});
        });

        it('refuses a typed answer over its limit', async () => {
            const store = make(testClock().now)();
            await expect(store.save('name', 'x'.repeat(21))).rejects.toBeInstanceOf(PortalStoreError);
            expect((await store.save('name', 'x'.repeat(20))).answers.name.value).toHaveLength(20);
        });

        it('keeps typed text as text, whatever it looks like', async () => {
            const store = make(testClock().now)();
            const typed = '<b>Bold</b> & "quoted"';
            expect((await store.save('story', typed)).answers.story.value).toBe(typed);
        });

        it('removes every answer at once, and gives back the record, now empty', async () => {
            const open = make(testClock().now);
            await open().save('name', 'Example Bakery');
            await open().save('colour', 'blue');
            expect(await open().clear()).toEqual({ intake: 'test', answers: {} });
            expect(await open().load()).toEqual({ intake: 'test', answers: {} });
        });

        it('removes nothing, and says so the same way, when nothing was kept', async () => {
            const store = make(testClock().now)();
            expect(await store.clear()).toEqual({ intake: 'test', answers: {} });
        });

        it('keeps an answer given after everything was removed', async () => {
            const store = make(testClock().now)();
            await store.save('name', 'Example Bakery');
            await store.clear();
            expect(Object.keys((await store.save('colour', 'red')).answers)).toEqual(['colour']);
        });

        it('has no way to say whose answers are wanted', () => {
            const store = make(testClock().now)();
            expect(store.load).toHaveLength(0);
            expect(store.save).toHaveLength(2);
            expect(store.clear).toHaveLength(0);
        });
    });
};
