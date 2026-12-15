import { z } from 'zod';

const commaSeparatedOrigins = z
    .string()
    .transform((value) =>
        value
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean)
    )
    .pipe(z.array(z.url({ protocol: /^https?$/ })).min(1));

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
        /** Number of reverse proxies in front of the app, so rate limiting sees the real client IP. */
        TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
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
    const result = EnvSchema.safeParse(source);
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
        trustProxyHops: env.TRUST_PROXY_HOPS,
    };
}
