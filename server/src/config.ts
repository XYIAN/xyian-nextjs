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

const EnvSchema = z
    .object({
        NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
        PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
        /** Secret or restricted key. Restricted (rk_) keys scoped to Checkout Sessions are preferred. */
        STRIPE_SECRET_KEY: z
            .string()
            .regex(/^(sk|rk)_(test|live)_[A-Za-z0-9]+$/, 'must be a Stripe secret (sk_) or restricted (rk_) key'),
        /** Signing secret of the webhook endpoint. Optional locally; without it the webhook route is disabled. */
        STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_').optional(),
        /** Public site that hosts the embedded checkout; used for return_url. */
        SITE_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:3003'),
        /** Browser origins allowed to call the API. Defaults to SITE_URL's origin. */
        CORS_ORIGINS: commaSeparatedOrigins.optional(),
        /**
         * Number of reverse proxies in front of the app, so rate limiting sees the real client IP.
         * Defaults to 0 locally; must be set explicitly in production (see below).
         */
        TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).optional(),
    })
    .superRefine((env, ctx) => {
        const live = /^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY);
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
    stripeSecretKey: string;
    stripeWebhookSecret: string | undefined;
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
        stripeSecretKey: env.STRIPE_SECRET_KEY,
        stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
        siteUrl: env.SITE_URL,
        corsOrigins: env.CORS_ORIGINS ?? [new URL(env.SITE_URL).origin],
        trustProxyHops: env.TRUST_PROXY_HOPS ?? 0,
    };
}
