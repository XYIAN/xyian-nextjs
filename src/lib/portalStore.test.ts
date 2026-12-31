import { describe, expect, it } from 'vitest';
import { TEST_INTAKE, describePortalStore, testClock } from '@/test/portalStore.contract';
import { createBrowserStore } from './portalStore';

/** Stands in for the browser's storage. */
const memory = (items: Record<string, string> = {}) => ({
    items,
    getItem: (key: string) => items[key] ?? null,
    setItem: (key: string, value: string) => {
        items[key] = value;
    },
    removeItem: (key: string) => {
        delete items[key];
    },
});

describePortalStore('the stand-in store', (now) => {
    const keep = memory();
    return () => createBrowserStore(TEST_INTAKE, keep, now);
});

describe('the stand-in store', () => {
    it('keeps the answers under one key, named after the questions and after nobody', async () => {
        const keep = memory();
        await createBrowserStore(TEST_INTAKE, keep).save('name', 'Example Bakery');
        expect(Object.keys(keep.items)).toEqual(['xyian-portal:test']);
    });

    it('keeps two sets of questions apart', async () => {
        const keep = memory();
        const other = { ...TEST_INTAKE, id: 'other' };
        await createBrowserStore(TEST_INTAKE, keep).save('name', 'Example Bakery');
        expect((await createBrowserStore(other, keep).load()).answers).toEqual({});
    });

    it('takes its own key out of storage when everything is removed, and leaves the rest alone', async () => {
        const keep = memory({ motion: 'still' });
        const store = createBrowserStore(TEST_INTAKE, keep);
        await store.save('name', 'Example Bakery');
        await store.clear();
        expect(keep.items).toEqual({ motion: 'still' });
    });

    it('starts afresh when what is kept cannot be read', async () => {
        const store = createBrowserStore(TEST_INTAKE, memory({ 'xyian-portal:test': '{not json' }));
        expect(await store.load()).toEqual({ intake: 'test', answers: {} });
    });

    it('drops what it would not have kept itself', async () => {
        const changed = testClock().tick();
        const kept = {
            intake: 'test',
            answers: {
                name: { value: 'Example Bakery', changed },
                colour: { value: 'green', changed },
                budget: { value: 'a lot', changed },
                story: { value: 7, changed },
            },
        };
        const store = createBrowserStore(TEST_INTAKE, memory({ 'xyian-portal:test': JSON.stringify(kept) }));
        expect((await store.load()).answers).toEqual({ name: { value: 'Example Bakery', changed } });
    });
});
