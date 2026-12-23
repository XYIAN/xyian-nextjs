import { CATALOG, MAX_QUANTITY_PER_ITEM, type ProductId } from '../../server/src/catalog';

/** Product id to quantity. Products that are not in the cart have no key. */
export type Cart = Partial<Record<ProductId, number>>;

export const EMPTY_CART: Cart = {};

const isProductId = (id: string): id is ProductId => Object.hasOwn(CATALOG, id);

export const cartItems = (cart: Cart): { id: ProductId; quantity: number }[] =>
    Object.entries(cart).flatMap(([id, quantity]) =>
        isProductId(id) && quantity ? [{ id, quantity }] : []
    );

/** Sets a quantity, capped at the server's limit. Zero or less removes the product. */
export const setQuantity = (cart: Cart, id: ProductId, quantity: number): Cart => {
    const next = { ...cart };
    if (quantity <= 0) delete next[id];
    else next[id] = Math.min(quantity, MAX_QUANTITY_PER_ITEM);
    return next;
};

export const cartCount = (cart: Cart): number =>
    cartItems(cart).reduce((sum, item) => sum + item.quantity, 0);

/** Total in cents, for display. The server prices the order again at checkout. */
export const cartTotal = (cart: Cart): number =>
    cartItems(cart).reduce((sum, { id, quantity }) => sum + CATALOG[id].unitAmount * quantity, 0);

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatPrice = (cents: number): string => usd.format(cents / 100);

/** Reads a saved cart, dropping anything unknown or invalid (old products, hand-edited storage). */
export const parseCart = (json: string | null): Cart => {
    if (!json) return EMPTY_CART;
    try {
        const saved: unknown = JSON.parse(json);
        if (typeof saved !== 'object' || saved === null) return EMPTY_CART;
        return Object.entries(saved).reduce<Cart>(
            (cart, [id, quantity]) =>
                isProductId(id) && Number.isInteger(quantity) ? setQuantity(cart, id, quantity) : cart,
            {}
        );
    } catch {
        return EMPTY_CART;
    }
};
