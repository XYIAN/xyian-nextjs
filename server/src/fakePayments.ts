import { randomUUID } from 'node:crypto';
import { PaymentProviderError, type PaymentsPort } from './payments.ts';

/**
 * An in-memory stand-in for Stripe, for local demos and end-to-end tests. "Paying" is instant:
 * the checkout URL is the confirmation page itself. No network, no key, no money.
 * Config refuses to select it when NODE_ENV=production or SITE_URL is not localhost.
 */
export function createFakePayments(): PaymentsPort {
    const sessions = new Set<string>();

    return {
        webhooksEnabled: false,

        async createCheckoutSession({ successUrl }) {
            const id = `cs_fake_${randomUUID().replaceAll('-', '')}`;
            sessions.add(id);
            return { id, url: `${successUrl}?session_id=${id}` };
        },

        async getCheckoutSession(id) {
            return sessions.has(id) ? { status: 'complete', paid: true } : null;
        },

        verifyWebhook() {
            throw new PaymentProviderError('The fake provider has no webhooks');
        },
    };
}
