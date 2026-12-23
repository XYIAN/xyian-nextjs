import { cartItems, type Cart } from './cart';
import { CHECKOUT_API_URL } from './store';

const SESSIONS_URL = `${CHECKOUT_API_URL}/api/checkout/sessions`;

/** Only Stripe's payment page, or this site itself (the demo provider), may receive the customer. */
const isTrustedCheckoutUrl = (value: string): boolean => {
    const { origin } = new URL(value);
    return origin === 'https://checkout.stripe.com' || origin === window.location.origin;
};

/** Starts a checkout and returns the payment page to send the customer to. */
export const createCheckout = async (cart: Cart): Promise<string> => {
    const response = await fetch(SESSIONS_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({ items: cartItems(cart) }),
    });
    if (!response.ok) throw new Error(`Checkout failed with status ${response.status}`);
    const { url } = (await response.json()) as { url: string };
    if (!isTrustedCheckoutUrl(url)) throw new Error('Unexpected checkout URL');
    return url;
};

export type OrderState = 'paid' | 'processing' | 'unpaid' | 'unknown';

export const getOrderState = async (sessionId: string): Promise<OrderState> => {
    const response = await fetch(`${SESSIONS_URL}/${encodeURIComponent(sessionId)}`);
    if (response.status === 400 || response.status === 404) return 'unknown';
    if (!response.ok) throw new Error(`Order lookup failed with status ${response.status}`);
    const { status, paid } = (await response.json()) as { status: string; paid: boolean };
    if (status !== 'complete') return 'unpaid';
    return paid ? 'paid' : 'processing';
};
