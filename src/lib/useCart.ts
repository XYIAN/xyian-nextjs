'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { ProductId } from '../../server/src/catalog';
import { EMPTY_CART, parseCart, setQuantity, type Cart } from './cart';

const STORAGE_KEY = 'xys-cart';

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
        (id: ProductId, quantity: number) => saveCart(setQuantity(getCart(), id, quantity)),
        []
    );
    const clear = useCallback(() => saveCart(EMPTY_CART), []);

    return { cart, setItem, clear };
};
