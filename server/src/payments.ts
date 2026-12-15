import Stripe from 'stripe';

export interface CheckoutLineItem {
    name: string;
    unitAmount: number;
    currency: string;
    quantity: number;
}

export interface CreateCheckoutSessionInput {
    lineItems: CheckoutLineItem[];
    returnUrl: string;
    idempotencyKey?: string;
}

export interface CheckoutSession {
    id: string;
    clientSecret: string;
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
}): PaymentsPort {
    // The SDK pins the API version it was built for; retries reuse an idempotency key.
    const stripe = new Stripe(options.secretKey, { maxNetworkRetries: 2, timeout: 10_000 });

    return {
        webhooksEnabled: Boolean(options.webhookSecret),

        async createCheckoutSession({ lineItems, returnUrl, idempotencyKey }) {
            const session = await stripe.checkout.sessions.create(
                {
                    ui_mode: 'embedded_page',
                    mode: 'payment',
                    return_url: `${returnUrl}?session_id={CHECKOUT_SESSION_ID}`,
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
            if (!session.client_secret) {
                throw new PaymentProviderError('Stripe returned a session without a client secret');
            }
            return { id: session.id, clientSecret: session.client_secret };
        },

        verifyWebhook(payload, signature) {
            if (!options.webhookSecret) {
                throw new PaymentProviderError('Webhook secret is not configured');
            }
            return stripe.webhooks.constructEvent(payload, signature, options.webhookSecret);
        },
    };
}
