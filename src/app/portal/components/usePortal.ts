'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PORTAL_INTAKE, PORTAL_WORDS } from '@/constants/portalIntake';
import type { PortalRecord } from '@/lib/portal';
import { createBrowserStore, PortalStoreError, type PortalStore } from '@/lib/portalStore';

export type OpenStore = () => PortalStore;

/**
 * The store in the browser: the answers stay on this device, in this browser, until the client removes
 * them (the owner, 2026-12-31). A store on a server can take its place later, and the pages do not change.
 */
export const openBrowserStore: OpenStore = () => createBrowserStore(PORTAL_INTAKE, window.localStorage);

/**
 * A portal page's answers: read once the page is in a browser, and kept through the store. `said` is
 * what the last change did, in words, for the page's status line.
 */
export const usePortal = (open: OpenStore) => {
    // The store a page opens with is the one it keeps.
    const opener = useRef(open);
    const store = useRef<PortalStore | null>(null);
    const [record, setRecord] = useState<PortalRecord>();
    const [said, setSaid] = useState('');

    useEffect(() => {
        let wanted = true;
        Promise.resolve()
            .then(() => (store.current = opener.current()).load())
            .then(
                (loaded) => wanted && setRecord(loaded),
                () => wanted && setSaid(PORTAL_WORDS.unread)
            );
        return () => {
            wanted = false;
        };
    }, []);

    /** Keeps one answer. Gives back the record as it now stands, or nothing when it could not be kept. */
    const save = useCallback(async (question: string, value: string): Promise<PortalRecord | undefined> => {
        try {
            if (!store.current) throw new Error('The store is not open yet.');
            const next = await store.current.save(question, value);
            setRecord(next);
            setSaid(PORTAL_WORDS.saved);
            return next;
        } catch (problem) {
            setSaid(problem instanceof PortalStoreError ? problem.message : PORTAL_WORDS.unsaved);
            return undefined;
        }
    }, []);

    /** Removes every answer. Gives back the record, now empty, or nothing when they could not be removed. */
    const clear = useCallback(async (): Promise<PortalRecord | undefined> => {
        try {
            if (!store.current) throw new Error('The store is not open yet.');
            const next = await store.current.clear();
            setRecord(next);
            setSaid(PORTAL_WORDS.forgotten);
            return next;
        } catch {
            setSaid(PORTAL_WORDS.unforgotten);
            return undefined;
        }
    }, []);

    return { record, said, setSaid, save, clear };
};
