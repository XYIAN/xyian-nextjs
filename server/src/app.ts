import { createHash } from 'node:crypto';
import cors from 'cors';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { z } from 'zod';
import { CATALOG, MAX_LINE_ITEMS, MAX_QUANTITY_PER_ITEM, PRODUCT_IDS, type CheckoutItem } from './catalog.ts';
import type { Config } from './config.ts';
import type { CheckoutSession, CheckoutStatus } from './contract.ts';
import type { Logger } from './logger.ts';
import { PaymentProviderError, type PaymentsPort } from './payments.ts';

/** POST /api/checkout/sessions body. `.strict()` rejects unknown keys such as a client-sent price. */
const CheckoutRequest: z.ZodType<{ items: CheckoutItem[] }> = z
    .object({
        items: z
            .array(
                z
                    .object({
                        id: z.enum(PRODUCT_IDS),
                        quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_ITEM),
                    })
                    .strict()
            )
            .min(1)
            .max(MAX_LINE_ITEMS)
            .refine((items) => new Set(items.map((i) => i.id)).size === items.length, {
                message: 'each product may appear only once; use quantity instead',
            }),
    })
    .strict();

/**
 * The browser sends a random UUID per checkout attempt (crypto.randomUUID()). A UUID can't be
 * guessed, unlike a short or deterministic key.
 */
const IdempotencyKey = z.uuid();

const CheckoutSessionId = z.string().max(255).regex(/^cs_(test|live|fake)_[A-Za-z0-9]+$/, 'not a checkout session id');

/**
 * Stripe idempotency keys are account-wide and replay the original response, checkout URL
 * included, for 24 hours. So the client's key is never sent as-is: it's hashed together with the
 * caller's IP and the exact cart. Another visitor can't replay someone else's session, and the
 * same key with a different cart becomes a new request instead of an idempotency error.
 */
function stripeIdempotencyKey(clientKey: string, clientIp: string, items: unknown): string {
    const digest = createHash('sha256')
        .update(JSON.stringify([clientKey, clientIp, items]))
        .digest('hex');
    return `checkout-${digest}`;
}

export interface AppDependencies {
    config: Pick<Config, 'siteUrl' | 'corsOrigins' | 'trustProxyHops'>;
    payments: PaymentsPort;
    logger: Logger;
    /** Requests per window per client IP on the checkout route. */
    checkoutRateLimit?: { limit: number; windowMs: number };
    /** Requests per window per client IP on the session-status route. */
    statusRateLimit?: { limit: number; windowMs: number };
    /**
     * Requests per window per IP on the webhook route. Generous, because Stripe delivers bursts from
     * a few IPs; it only caps how much signature checking an anonymous caller can trigger.
     */
    webhookRateLimit?: { limit: number; windowMs: number };
}

class HttpError extends Error {
    readonly status: number;
    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

export function createApp({
    config,
    payments,
    logger,
    checkoutRateLimit = { limit: 20, windowMs: 15 * 60_000 },
    statusRateLimit = { limit: 60, windowMs: 15 * 60_000 },
    webhookRateLimit = { limit: 600, windowMs: 60_000 },
}: AppDependencies) {
    const app = express();
    app.set('trust proxy', config.trustProxyHops);

    app.use(pinoHttp({ logger }));
    app.use(helmet());

    app.get('/healthz', (_req, res) => {
        res.json({ status: 'ok' });
    });

    // Stripe signs the exact bytes it sends, so the webhook route needs the raw body.
    // It is registered before express.json() and has no CORS: only Stripe's servers call it.
    const limitWebhooks: RequestHandler = rateLimit({
        ...webhookRateLimit,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: { error: 'Too many requests' },
    });
    app.post(
        '/api/webhooks/stripe',
        limitWebhooks,
        express.raw({ type: 'application/json', limit: '1mb' }),
        (req, res) => {
            if (!payments.webhooksEnabled) {
                throw new HttpError(503, 'Webhooks are not configured');
            }
            const signature = req.get('stripe-signature');
            if (!signature || !Buffer.isBuffer(req.body)) {
                throw new HttpError(400, 'Missing Stripe signature or body');
            }

            let event;
            try {
                event = payments.verifyWebhook(req.body, signature);
            } catch {
                throw new HttpError(400, 'Invalid Stripe signature');
            }

            switch (event.type) {
                case 'checkout.session.completed':
                case 'checkout.session.async_payment_succeeded':
                    // Fulfil here, idempotently keyed by event/session id: Stripe retries
                    // deliveries, so the same event can arrive more than once.
                    req.log.info({ eventId: event.id, type: event.type }, 'checkout paid');
                    break;
                default:
                    req.log.debug({ eventId: event.id, type: event.type }, 'ignored webhook event');
            }
            res.json({ received: true });
        }
    );

    const browserApi = express.Router();
    browserApi.use(
        cors({
            origin: config.corsOrigins,
            methods: ['GET', 'POST'],
            allowedHeaders: ['Content-Type', 'Idempotency-Key'],
            maxAge: 600,
        })
    );
    browserApi.use(express.json({ limit: '10kb' }));

    const limitCheckout: RequestHandler = rateLimit({
        ...checkoutRateLimit,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: { error: 'Too many checkout attempts, please try again later.' },
    });

    browserApi.post('/checkout/sessions', limitCheckout, async (req, res) => {
        const { items } = CheckoutRequest.parse(req.body);

        const rawKey = req.get('idempotency-key');
        const idempotencyKey =
            rawKey === undefined
                ? undefined
                : stripeIdempotencyKey(IdempotencyKey.parse(rawKey), req.ip ?? 'unknown', items);

        const session = await payments.createCheckoutSession({
            lineItems: items.map(({ id, quantity }) => ({ ...CATALOG[id], quantity })),
            successUrl: new URL('/store/confirmation', config.siteUrl).toString(),
            cancelUrl: new URL('/store', config.siteUrl).toString(),
            ...(idempotencyKey && { idempotencyKey }),
        });

        res.status(201).json({ id: session.id, url: session.url } satisfies CheckoutSession);
    });

    // Lets the confirmation page say whether payment went through. The unguessable session id is the
    // credential, and only the status leaves the server: no name, email, address or amount.
    const limitStatus: RequestHandler = rateLimit({
        ...statusRateLimit,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: { error: 'Too many requests' },
    });
    browserApi.get('/checkout/sessions/:id', limitStatus, async (req, res) => {
        const session = await payments.getCheckoutSession(CheckoutSessionId.parse(req.params.id));
        if (!session) throw new HttpError(404, 'Checkout session not found');
        res.set('Cache-Control', 'no-store').json({
            status: session.status,
            paid: session.paid,
        } satisfies CheckoutStatus);
    });

    app.use('/api', browserApi);

    app.use((_req, _res, next) => next(new HttpError(404, 'Not found')));

    // Express 5 forwards rejected promises from async handlers here.
    const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
        if (err instanceof z.ZodError) {
            res.status(400).json({
                error: 'Invalid request',
                issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
            });
            return;
        }
        if (err instanceof HttpError) {
            res.status(err.status).json({ error: err.message });
            return;
        }
        // body-parser errors (malformed JSON, payload too large) carry a 4xx status.
        const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : undefined;
        if (status) {
            res.status(status).json({ error: status === 413 ? 'Payload too large' : 'Malformed request' });
            return;
        }
        // A replayed key that Stripe still considers in flight or mismatched: a client problem, not an outage.
        if (err?.type === 'StripeIdempotencyError') {
            res.status(409).json({ error: 'Conflicting retry; start a new checkout attempt' });
            return;
        }
        const fromProvider = err instanceof PaymentProviderError || err?.type?.startsWith?.('Stripe');
        req.log.error({ err }, fromProvider ? 'payment provider error' : 'unhandled error');
        // Never echo internal or provider error messages to the client.
        res.status(fromProvider ? 502 : 500).json({
            error: fromProvider ? 'Payment provider unavailable' : 'Internal server error',
        });
    };
    app.use(errorHandler);

    return app;
}
