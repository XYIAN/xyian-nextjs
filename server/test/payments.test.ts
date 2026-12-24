import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import Stripe from 'stripe';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createStripePayments, type PaymentsPort } from '../src/payments.ts';

/** The real Stripe SDK talking to a local stub, so the exact request we send is checked offline. */
describe('Stripe adapter', () => {
    let payments: PaymentsPort;
    let requests: { method: string; url: string; body: URLSearchParams }[];
    let reply: { status: number; body: unknown };
    let server: ReturnType<typeof createServer>;

    const read = async (req: IncomingMessage) => {
        let body = '';
        for await (const chunk of req) body += chunk;
        return new URLSearchParams(body);
    };

    beforeEach(async () => {
        requests = [];
        server = createServer(async (req, res) => {
            requests.push({ method: req.method ?? '', url: req.url ?? '', body: await read(req) });
            res.writeHead(reply.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(reply.body));
        });
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        const stripe = new Stripe('sk_test_offline', {
            host: '127.0.0.1',
            port: (server.address() as AddressInfo).port,
            protocol: 'http',
            maxNetworkRetries: 0,
            telemetry: false,
        });
        payments = createStripePayments({ secretKey: 'sk_test_offline', webhookSecret: undefined, stripe });
    });
    afterEach(() => new Promise((resolve) => server.close(resolve)));

    it('creates a Stripe-hosted session and returns its URL', async () => {
        reply = { status: 200, body: { id: 'cs_test_1', object: 'checkout.session', url: 'https://checkout.stripe.com/c/pay/cs_test_1' } };
        const session = await payments.createCheckoutSession({
            lineItems: [{ name: 'Tee', unitAmount: 3000, currency: 'usd', quantity: 2 }],
            successUrl: 'https://xyian.com/store/confirmation',
            cancelUrl: 'https://xyian.com/store',
        });

        expect(session).toEqual({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1' });
        expect(requests).toHaveLength(1);
        expect(requests[0]).toMatchObject({ method: 'POST', url: '/v1/checkout/sessions' });
        expect(Object.fromEntries(requests[0]!.body)).toEqual({
            mode: 'payment',
            'allowed_payment_method_types[0]': 'card',
            'wallet_options[link][display]': 'never',
            success_url: 'https://xyian.com/store/confirmation?session_id={CHECKOUT_SESSION_ID}',
            cancel_url: 'https://xyian.com/store',
            'line_items[0][quantity]': '2',
            'line_items[0][price_data][currency]': 'usd',
            'line_items[0][price_data][unit_amount]': '3000',
            'line_items[0][price_data][product_data][name]': 'Tee',
        });
    });

    it.each([
        [{ status: 'complete', payment_status: 'paid' }, { status: 'complete', paid: true }],
        [{ status: 'complete', payment_status: 'unpaid' }, { status: 'complete', paid: false }],
        [{ status: 'open', payment_status: 'unpaid' }, { status: 'open', paid: false }],
        [{ status: 'expired', payment_status: 'unpaid' }, { status: 'expired', paid: false }],
    ])('maps %o to %o', async (stripeSession, expected) => {
        reply = { status: 200, body: { id: 'cs_test_1', object: 'checkout.session', ...stripeSession } };
        await expect(payments.getCheckoutSession('cs_test_1')).resolves.toEqual(expected);
    });

    it('returns null for an unknown session and rethrows other failures', async () => {
        reply = { status: 404, body: { error: { type: 'invalid_request_error', code: 'resource_missing', message: 'No such session' } } };
        await expect(payments.getCheckoutSession('cs_test_x')).resolves.toBeNull();

        reply = { status: 401, body: { error: { type: 'invalid_request_error', message: 'Invalid API key' } } };
        await expect(payments.getCheckoutSession('cs_test_x')).rejects.toThrow('Invalid API key');
    });
});
