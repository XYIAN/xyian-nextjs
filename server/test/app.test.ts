import Stripe from 'stripe';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.ts';
import { createLogger } from '../src/logger.ts';
import { PaymentProviderError, type PaymentsPort } from '../src/payments.ts';

const WEBHOOK_SECRET = 'whsec_test_secret';
// Only used offline, to sign and verify webhook payloads. Never sent anywhere.
const stripeOffline = new Stripe('sk_test_offline');

const SITE = 'https://xyian.com';

function setup(
    overrides: Partial<PaymentsPort> = {},
    rateLimit = { limit: 100, windowMs: 60_000 },
    webhookRateLimit = { limit: 100, windowMs: 60_000 }
) {
    const payments = {
        webhooksEnabled: true,
        createCheckoutSession: vi.fn(async () => ({ id: 'cs_test_123', clientSecret: 'cs_test_123_secret' })),
        verifyWebhook: vi.fn((payload: Buffer, signature: string) =>
            stripeOffline.webhooks.constructEvent(payload, signature, WEBHOOK_SECRET)
        ),
        ...overrides,
    } satisfies PaymentsPort;
    const app = createApp({
        config: { siteUrl: SITE, corsOrigins: [SITE], trustProxyHops: 0 },
        payments,
        logger: createLogger('test'),
        checkoutRateLimit: rateLimit,
        webhookRateLimit,
    });
    return { app, payments };
}

const checkout = (app: ReturnType<typeof setup>['app']) =>
    request(app).post('/api/checkout/sessions').set('Origin', SITE);

describe('GET /healthz', () => {
    it('reports ok', async () => {
        const { app } = setup();
        await request(app).get('/healthz').expect(200, { status: 'ok' });
    });
});

describe('POST /api/checkout/sessions', () => {
    let ctx: ReturnType<typeof setup>;
    beforeEach(() => {
        ctx = setup();
    });

    it('creates a session priced from the server catalog', async () => {
        const res = await checkout(ctx.app)
            .send({ items: [{ id: 'xys-brushed-hoodie', quantity: 2 }, { id: 'start-up-bro-mug', quantity: 1 }] })
            .expect(201);

        expect(res.body).toEqual({ id: 'cs_test_123', clientSecret: 'cs_test_123_secret' });
        expect(ctx.payments.createCheckoutSession).toHaveBeenCalledWith({
            lineItems: [
                { name: 'XYS Brushed Hoodie', unitAmount: 5500, currency: 'usd', quantity: 2 },
                { name: 'Start-Up Bro Mug', unitAmount: 1776, currency: 'usd', quantity: 1 },
            ],
            returnUrl: 'https://xyian.com/store/confirmation',
        });
    });

    it('rejects a client-supplied price instead of trusting it', async () => {
        const res = await checkout(ctx.app)
            .send({ items: [{ id: 'xys-drone-tee', quantity: 1, unit_amount: 1 }] })
            .expect(400);
        expect(res.body.error).toBe('Invalid request');
        expect(ctx.payments.createCheckoutSession).not.toHaveBeenCalled();
    });

    it.each([
        ['an unknown product', { items: [{ id: 'free-laptop', quantity: 1 }] }],
        ['a zero quantity', { items: [{ id: 'xys-drone-tee', quantity: 0 }] }],
        ['a quantity over the cap', { items: [{ id: 'xys-drone-tee', quantity: 11 }] }],
        ['a fractional quantity', { items: [{ id: 'xys-drone-tee', quantity: 1.5 }] }],
        ['an empty cart', { items: [] }],
        ['a duplicated product', { items: [{ id: 'xys-drone-tee', quantity: 1 }, { id: 'xys-drone-tee', quantity: 1 }] }],
        ['the legacy lineItems shape', { lineItems: [{ price: 'price_123', quantity: 1 }] }],
    ])('rejects %s with 400', async (_label, body) => {
        const res = await checkout(ctx.app).send(body).expect(400);
        expect(res.body.issues.length).toBeGreaterThan(0);
        expect(ctx.payments.createCheckoutSession).not.toHaveBeenCalled();
    });

    it('rejects malformed JSON and oversized bodies', async () => {
        await checkout(ctx.app).set('Content-Type', 'application/json').send('{"items":').expect(400);
        const huge = { items: [{ id: 'xys-drone-tee', quantity: 1 }], pad: 'x'.repeat(20_000) };
        await checkout(ctx.app).send(huge).expect(413);
    });

    it('namespaces a valid Idempotency-Key and rejects a malformed one', async () => {
        const items = [{ id: 'xys-drone-tee', quantity: 1 }];
        const key = '7f3c2a9e-1b4d-4c8e-9a2f-5d6e7f8a9b0c';
        await checkout(ctx.app).set('Idempotency-Key', key).send({ items }).expect(201);
        await checkout(ctx.app).set('Idempotency-Key', key).send({ items }).expect(201);
        await checkout(ctx.app)
            .set('Idempotency-Key', key)
            .send({ items: [{ id: 'xys-drone-tee', quantity: 2 }] })
            .expect(201);

        const sent = vi.mocked(ctx.payments.createCheckoutSession).mock.calls.map(([input]) => input.idempotencyKey);
        // Never the raw client key; stable for an identical retry; different for a different cart.
        expect(sent[0]).toMatch(/^checkout-[0-9a-f]{64}$/);
        expect(sent[0]).not.toContain(key);
        expect(sent[1]).toBe(sent[0]);
        expect(sent[2]).not.toBe(sent[0]);

        await checkout(ctx.app).set('Idempotency-Key', 'bad key!').send({ items }).expect(400);
        await checkout(ctx.app).set('Idempotency-Key', 'order-1234').send({ items }).expect(400);
    });

    it('maps a Stripe idempotency conflict to 409', async () => {
        const conflicting = setup({
            createCheckoutSession: vi.fn(async () => {
                throw Object.assign(new Error('Keys for idempotent requests can only be used with the same parameters'), {
                    type: 'StripeIdempotencyError',
                });
            }),
        });
        const res = await checkout(conflicting.app)
            .set('Idempotency-Key', crypto.randomUUID())
            .send({ items: [{ id: 'xys-drone-tee', quantity: 1 }] })
            .expect(409);
        expect(res.body.error).toMatch(/new checkout attempt/);
    });

    it('returns 502 without leaking provider details when Stripe fails', async () => {
        const failing = setup({
            createCheckoutSession: vi.fn(async () => {
                throw new PaymentProviderError('sk_test_… invalid api key, request req_123');
            }),
        });
        const res = await checkout(failing.app)
            .send({ items: [{ id: 'xys-drone-tee', quantity: 1 }] })
            .expect(502);
        expect(res.body).toEqual({ error: 'Payment provider unavailable' });
        expect(JSON.stringify(res.body)).not.toContain('sk_test');
    });

    it('allows the site origin and withholds CORS headers from others', async () => {
        const items = [{ id: 'xys-drone-tee', quantity: 1 }];
        const ok = await checkout(ctx.app).send({ items });
        expect(ok.headers['access-control-allow-origin']).toBe(SITE);

        const preflight = await request(ctx.app)
            .options('/api/checkout/sessions')
            .set('Origin', 'https://evil.example')
            .set('Access-Control-Request-Method', 'POST');
        expect(preflight.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('rate-limits checkout attempts per client', async () => {
        const limited = setup({}, { limit: 2, windowMs: 60_000 });
        const items = [{ id: 'xys-drone-tee', quantity: 1 }];
        await checkout(limited.app).send({ items }).expect(201);
        await checkout(limited.app).send({ items }).expect(201);
        const res = await checkout(limited.app).send({ items }).expect(429);
        expect(res.headers['ratelimit-policy']).toBeDefined();
    });

    it('sets security headers', async () => {
        const res = await request(ctx.app).get('/healthz');
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['x-powered-by']).toBeUndefined();
    });
});

describe('POST /api/webhooks/stripe', () => {
    const event = {
        id: 'evt_test_1',
        object: 'event',
        type: 'checkout.session.completed',
        data: { object: { id: 'cs_test_123', object: 'checkout.session' } },
    };
    const payload = JSON.stringify(event);
    const sign = (body: string, secret = WEBHOOK_SECRET) =>
        stripeOffline.webhooks.generateTestHeaderString({ payload: body, secret });

    it('accepts an event signed with the endpoint secret', async () => {
        const { app, payments } = setup();
        await request(app)
            .post('/api/webhooks/stripe')
            .set('Content-Type', 'application/json')
            .set('Stripe-Signature', sign(payload))
            .send(payload)
            .expect(200, { received: true });
        expect(payments.verifyWebhook).toHaveBeenCalledOnce();
    });

    it('rejects a forged or tampered event', async () => {
        const { app } = setup();
        await request(app)
            .post('/api/webhooks/stripe')
            .set('Content-Type', 'application/json')
            .set('Stripe-Signature', sign(payload, 'whsec_attacker'))
            .send(payload)
            .expect(400, { error: 'Invalid Stripe signature' });

        const tampered = payload.replace('cs_test_123', 'cs_test_999');
        await request(app)
            .post('/api/webhooks/stripe')
            .set('Content-Type', 'application/json')
            .set('Stripe-Signature', sign(payload))
            .send(tampered)
            .expect(400);
    });

    it('rejects a request with no signature', async () => {
        const { app } = setup();
        await request(app)
            .post('/api/webhooks/stripe')
            .set('Content-Type', 'application/json')
            .send(payload)
            .expect(400);
    });

    it('is disabled (503) when no webhook secret is configured', async () => {
        const { app } = setup({ webhooksEnabled: false });
        await request(app)
            .post('/api/webhooks/stripe')
            .set('Content-Type', 'application/json')
            .set('Stripe-Signature', sign(payload))
            .send(payload)
            .expect(503);
    });

    it('rate-limits anonymous callers before verifying signatures', async () => {
        const { app, payments } = setup({}, undefined, { limit: 2, windowMs: 60_000 });
        const post = () =>
            request(app).post('/api/webhooks/stripe').set('Content-Type', 'application/json').send(payload);
        await post().expect(400);
        await post().expect(400);
        await post().expect(429);
        expect(payments.verifyWebhook).not.toHaveBeenCalled();
    });
});

describe('unknown routes', () => {
    it('404 as JSON', async () => {
        const { app } = setup();
        await request(app).get('/api/nope').expect(404, { error: 'Not found' });
    });
});
