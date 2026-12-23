const configured = process.env.NEXT_PUBLIC_CHECKOUT_API_URL;

/**
 * Origin of the checkout API (see server/). The store exists only when this is set at build time,
 * so a deployment without it, such as production today, keeps the "come back later" page.
 */
export const CHECKOUT_API_URL = configured ? new URL(configured).origin : '';

export const STORE_ENABLED = CHECKOUT_API_URL !== '';
