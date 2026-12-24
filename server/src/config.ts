import { z } from 'zod';

/**
 * A browser origin: scheme + host + optional port, nothing else. `cors` compares origins as exact
 * strings, so `https://xyian.com/path` would never match and CORS would fail silently at runtime.
 * A trailing slash is tolerated and normalised away.
 */
const Origin = z
    .url({ protocol: /^https?$/ })
    .refine((value) => {
        const url = new URL(value);
        return url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password;
    }, 'must be a bare origin such as https://xyian.com (no path, query or credentials)')
    .transform((value) => new URL(value).origin);

const commaSeparatedOrigins = z
    .string()
    .transform((value) =>
        value
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean)
    )
    .pipe(z.array(Origin).min(1));

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

const EnvSchema = z
    .object({
        NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
        PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
        /** 'fake' is an in-memory stand-in for local demos and tests; it is refused anywhere else. */
        PAYMENTS_PROVIDER: z.enum(['stripe', 'fake']).default('stripe'),
        /** Required for the stripe provider. Secret or restricted key. Restricted (rk_) keys scoped to Checkout Sessions are preferred. */
        STRIPE_SECRET_KEY: z
            .string()
            .regex(/^(sk|rk)_(test|live)_[A-Za-z0-9]+$/, 'must be a Stripe secret (sk_) or restricted (rk_) key')
            .optional(),
        /** Signing secret of the webhook endpoint. Optional locally; without it the webhook route is disabled. */
        STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_').optional(),
        /** Public site that customers return to after Checkout; used for success_url and cancel_url. */
        SITE_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:3003'),
        /** Browser origins allowed to call the API. Defaults to SITE_URL's origin. */
        CORS_ORIGINS: commaSeparatedOrigins.optional(),
        /**
         * Number of reverse proxies in front of the app, so rate limiting sees the real client IP.
         * Defaults to 0 locally; must be set explicitly in production (see below).
         */
        TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).optional(),
    })
    .refine((env) => env.PAYMENTS_PROVIDER === 'fake' || Boolean(env.STRIPE_SECRET_KEY), {
        path: ['STRIPE_SECRET_KEY'],
        message: 'required unless PAYMENTS_PROVIDER=fake',
        // Run even when other fields are invalid, so every problem is listed at once.
        when: () => true,
    })
    .superRefine((env, ctx) => {
        // SITE_URL is checked too, because a host that forgets NODE_ENV runs as 'development'.
        const local = LOOPBACK_HOSTS.includes(new URL(env.SITE_URL).hostname);
        if (env.PAYMENTS_PROVIDER === 'fake' && (env.NODE_ENV === 'production' || !local)) {
            ctx.addIssue({
                code: 'custom',
                path: ['PAYMENTS_PROVIDER'],
                message: 'the fake provider marks orders as paid without charging; it is only allowed locally, never in production',
            });
        }
        const live = /^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY ?? '');
        if (live && env.NODE_ENV !== 'production') {
            ctx.addIssue({
                code: 'custom',
                path: ['STRIPE_SECRET_KEY'],
                message: 'live keys are only allowed when NODE_ENV=production',
            });
        }
        if (env.NODE_ENV === 'production' && !env.STRIPE_WEBHOOK_SECRET) {
            ctx.addIssue({
                code: 'custom',
                path: ['STRIPE_WEBHOOK_SECRET'],
                message: 'required in production: orders are fulfilled from verified webhooks',
            });
        }
        if (env.NODE_ENV === 'production' && (local || !env.SITE_URL.startsWith('https:'))) {
            ctx.addIssue({
                code: 'custom',
                path: ['SITE_URL'],
                message: 'must be the public https site in production: customers return there after paying',
            });
        }
        if (env.NODE_ENV === 'production' && env.TRUST_PROXY_HOPS === undefined) {
            ctx.addIssue({
                code: 'custom',
                path: ['TRUST_PROXY_HOPS'],
                message:
                    'required in production: behind a proxy, 0 would put every visitor in one rate-limit bucket (use 0 only if nothing sits in front)',
            });
        }
    });

export interface Config {
    env: 'development' | 'test' | 'production';
    port: number;
    payments:
        | { provider: 'stripe'; secretKey: string; webhookSecret: string | undefined }
        | { provider: 'fake' };
    siteUrl: string;
    corsOrigins: string[];
    trustProxyHops: number;
}

/**
 * Parse and validate configuration once, at startup. A bad value stops the process
 * with every problem listed, instead of failing later on the first request.
 */
export function loadConfig(source: NodeJS.ProcessEnv = process.env): Config {
    // `KEY=` in a .env file arrives as ''. Treat it as unset, so optional values and defaults apply.
    const defined = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
    const result = EnvSchema.safeParse(defined);
    if (!result.success) {
        const problems = result.error.issues
            .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
            .join('\n');
        throw new Error(`Invalid server configuration:\n${problems}`);
    }
    const env = result.data;
    return {
        env: env.NODE_ENV,
        port: env.PORT,
        payments:
            env.PAYMENTS_PROVIDER === 'stripe' && env.STRIPE_SECRET_KEY
                ? { provider: 'stripe', secretKey: env.STRIPE_SECRET_KEY, webhookSecret: env.STRIPE_WEBHOOK_SECRET }
                : { provider: 'fake' },
        siteUrl: env.SITE_URL,
        corsOrigins: env.CORS_ORIGINS ?? [new URL(env.SITE_URL).origin],
        trustProxyHops: env.TRUST_PROXY_HOPS ?? 0,
    };
}
