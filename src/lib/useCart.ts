'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { ProductId } from '../../server/src/catalog';
import { EMPTY_CART, parseCart, setQuantity, type Cart } from './cart';

const STORAGE_KEY = 'xys-cart';
/** Id of the checkout session opened for the cart exactly as it is now. */
const PENDING_KEY = 'xys-pending-order';

const listeners = new Set<() => void>();
let current: Cart | undefined;

// Storage can be blocked (private mode, strict settings). The cart then lasts until the page closes.
const load = (): Cart => {
    try {
        return parseCart(localStorage.getItem(STORAGE_KEY));
    } catch {
        return EMPTY_CART;
    }
};

const getCart = (): Cart => (current ??= load());

const saveCart = (cart: Cart) => {
    current = cart;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
        // Keep the in-memory cart.
    }
    listeners.forEach((notify) => notify());
};

const setPendingOrder = (sessionId: string | null) => {
    try {
        if (sessionId) localStorage.setItem(PENDING_KEY, sessionId);
        else localStorage.removeItem(PENDING_KEY);
    } catch {
        // Without storage the cart does not outlive the page either.
    }
};

const getPendingOrder = (): string | null => {
    try {
        return localStorage.getItem(PENDING_KEY);
    } catch {
        return null;
    }
};

// Another tab changed the cart (key is null when storage was cleared).
const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    current = undefined;
    listeners.forEach((notify) => notify());
};

const subscribe = (notify: () => void) => {
    if (listeners.size === 0) window.addEventListener('storage', onStorage);
    listeners.add(notify);
    return () => {
        listeners.delete(notify);
        if (listeners.size === 0) window.removeEventListener('storage', onStorage);
    };
};

/** The visitor's cart, saved in their browser and shared between tabs. */
export const useCart = () => {
    const cart = useSyncExternalStore(subscribe, getCart, () => EMPTY_CART);

    const setItem = useCallback(
        (id: ProductId, quantity: number) => {
            setPendingOrder(null);
            saveCart(setQuantity(getCart(), id, quantity));
        },
        []
    );
    /**
     * Empties the cart if it is the one that order was placed for. Reopening an old
     * confirmation page must not throw away a cart filled since.
     */
    const completeOrder = useCallback((sessionId: string) => {
        if (getPendingOrder() !== sessionId) return;
        setPendingOrder(null);
        saveCart(EMPTY_CART);
    }, []);

    return { cart, setItem, setPendingOrder, completeOrder };
};
