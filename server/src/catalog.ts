/**
 * The price list lives on the server. Clients send product ids and quantities only,
 * never amounts, so a tampered request can't change what a customer is charged.
 *
 * Amounts are integers in the currency's minor unit (cents), the way Stripe expects
 * them, which avoids floating-point rounding (0.1 + 0.2 !== 0.3).
 */
export interface Product {
    name: string;
    unitAmount: number;
    currency: 'usd';
}

export const CATALOG = {
    'xys-brushed-hoodie': { name: 'XYS Brushed Hoodie', unitAmount: 55_00, currency: 'usd' },
    'start-up-bro-mug': { name: 'Start-Up Bro Mug', unitAmount: 17_76, currency: 'usd' },
    'xys-drone-tee': { name: 'XYS Drone Tee', unitAmount: 30_00, currency: 'usd' },
} as const satisfies Record<string, Product>;

export type ProductId = keyof typeof CATALOG;

/** One line of an order, as the site sends it. */
export interface CheckoutItem {
    id: ProductId;
    quantity: number;
}

export const PRODUCT_IDS = Object.keys(CATALOG) as [ProductId, ...ProductId[]];

export const MAX_QUANTITY_PER_ITEM = 10;
export const MAX_LINE_ITEMS = 20;
