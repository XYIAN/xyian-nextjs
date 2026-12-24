import Stripe from 'stripe';
import type { CheckoutSession, CheckoutStatus } from './contract.ts';

export interface CheckoutLineItem {
    name: string;
    unitAmount: number;
    currency: string;
    quantity: number;
}

export interface CreateCheckoutSessionInput {
    lineItems: CheckoutLineItem[];
    /** Where Stripe sends the customer after paying; `?session_id=...` is appended. */
    successUrl: string;
    /** Where Stripe's back link goes. */
    cancelUrl: string;
    idempotencyKey?: string;
}

export interface WebhookEvent {
    id: string;
    type: string;
    data: { object: unknown };
}

/**
 * The only payment operations the app needs. Routes depend on this interface, not on
 * the Stripe SDK, so tests can supply a fake and no request ever reaches Stripe.
 */
export interface PaymentsPort {
    createCheckoutSession(input: CreateCheckoutSessionInput): Promise<CheckoutSession>;
    /** Null when the provider has no session with this id. */
    getCheckoutSession(id: string): Promise<CheckoutStatus | null>;
    /** Throws if the payload was not signed by Stripe with the endpoint's secret. */
    verifyWebhook(payload: Buffer, signature: string): WebhookEvent;
    readonly webhooksEnabled: boolean;
}

export class PaymentProviderError extends Error {
    override name = 'PaymentProviderError';
}

export function createStripePayments(options: {
    secretKey: string;
    webhookSecret: string | undefined;
    /** Tests pass a client pointed at a local stub. */
    stripe?: Stripe;
}): PaymentsPort {
    // The SDK pins the API version it was built for; retries reuse an idempotency key.
    const stripe = options.stripe ?? new Stripe(options.secretKey, { maxNetworkRetries: 2, timeout: 10_000 });

    return {
        webhooksEnabled: Boolean(options.webhookSecret),

        async createCheckoutSession({ lineItems, successUrl, cancelUrl, idempotencyKey }) {
            const session = await stripe.checkout.sessions.create(
                {
                    mode: 'payment',
                    // The only method we have tested. Without this, the page offers all that the Stripe dashboard has on.
                    allowed_payment_method_types: ['card'],
                    // Link comes with cards unless turned off. Apple Pay does too, but only the dashboard can turn it off.
                    wallet_options: { link: { display: 'never' } },
                    success_url: `${successUrl}?session_id={CHECKOUT_SESSION_ID}`,
                    cancel_url: cancelUrl,
                    line_items: lineItems.map((item) => ({
                        quantity: item.quantity,
                        price_data: {
                            currency: item.currency,
                            unit_amount: item.unitAmount,
                            product_data: { name: item.name },
                        },
                    })),
                },
                idempotencyKey ? { idempotencyKey } : undefined
            );
            if (!session.url) {
                throw new PaymentProviderError('Stripe returned a session without a URL');
            }
            return { id: session.id, url: session.url };
        },

        async getCheckoutSession(id) {
            try {
                const session = await stripe.checkout.sessions.retrieve(id);
                const { status, payment_status } = session;
                // Anything unrecognised counts as still open and unpaid, never as a sale.
                return {
                    status: (['complete', 'expired'] as const).find((known) => known === status) ?? 'open',
                    paid: payment_status === 'paid' || payment_status === 'no_payment_required',
                };
            } catch (err) {
                if (err instanceof Stripe.errors.StripeInvalidRequestError && err.code === 'resource_missing') {
                    return null;
                }
                throw err;
            }
        },

        verifyWebhook(payload, signature) {
            if (!options.webhookSecret) {
                throw new PaymentProviderError('Webhook secret is not configured');
            }
            return stripe.webhooks.constructEvent(payload, signature, options.webhookSecret);
        },
    };
}
