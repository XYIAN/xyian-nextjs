import { describe, expect, it } from 'vitest';
import { CATALOG } from '../../server/src/catalog';
import { PRODUCTS } from '@/constants/products';
import { cartCount, cartItems, cartTotal, formatPrice, parseCart, setQuantity } from './cart';

describe('cart', () => {
    it('adds, caps and removes products', () => {
        const one = setQuantity({}, 'xys-drone-tee', 1);
        expect(cartItems(one)).toEqual([{ id: 'xys-drone-tee', quantity: 1 }]);
        expect(setQuantity(one, 'xys-drone-tee', 99)).toEqual({ 'xys-drone-tee': 10 });
        expect(setQuantity(one, 'xys-drone-tee', 0)).toEqual({});
    });

    it('totals in cents', () => {
        const cart = { 'xys-drone-tee': 2, 'start-up-bro-mug': 1 };
        expect(cartCount(cart)).toBe(3);
        expect(cartTotal(cart)).toBe(7776);
        expect(formatPrice(cartTotal(cart))).toBe('$77.76');
    });

    it('drops anything invalid from a saved cart', () => {
        const saved = { 'xys-drone-tee': 2, 'old-product': 1, 'start-up-bro-mug': -1, 'xys-brushed-hoodie': 1.5, toString: 1 };
        expect(parseCart(JSON.stringify(saved))).toEqual({ 'xys-drone-tee': 2 });
        for (const bad of [null, '', 'not json', 'null', '5']) expect(parseCart(bad)).toEqual({});
    });

    it('sells every product in the server catalog', () => {
        expect(PRODUCTS.map((p) => p.id)).toEqual(Object.keys(CATALOG));
    });
});
