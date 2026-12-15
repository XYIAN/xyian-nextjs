import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.ts';

const base = { STRIPE_SECRET_KEY: 'sk_test_abc123' };

describe('loadConfig', () => {
    it('applies safe defaults for local development', () => {
        expect(loadConfig(base)).toEqual({
            env: 'development',
            port: 3001,
            stripeSecretKey: 'sk_test_abc123',
            stripeWebhookSecret: undefined,
            siteUrl: 'http://localhost:3003',
            corsOrigins: ['http://localhost:3003'],
            trustProxyHops: 0,
        });
    });

    it('parses a comma-separated CORS allowlist', () => {
        const config = loadConfig({ ...base, CORS_ORIGINS: 'https://xyian.com, https://www.xyian.com' });
        expect(config.corsOrigins).toEqual(['https://xyian.com', 'https://www.xyian.com']);
    });

    it('accepts restricted keys', () => {
        expect(loadConfig({ STRIPE_SECRET_KEY: 'rk_test_abc123' }).stripeSecretKey).toBe('rk_test_abc123');
    });

    it.each([
        ['a missing key', {}, /STRIPE_SECRET_KEY/],
        ['a publishable key', { STRIPE_SECRET_KEY: 'pk_test_abc123' }, /secret \(sk_\) or restricted/],
        ['a live key outside production', { STRIPE_SECRET_KEY: 'sk_live_abc123' }, /only allowed when NODE_ENV=production/],
        ['production without a webhook secret', { ...base, NODE_ENV: 'production' }, /STRIPE_WEBHOOK_SECRET/],
        ['a non-http CORS origin', { ...base, CORS_ORIGINS: 'javascript:alert(1)' }, /CORS_ORIGINS/],
        ['an out-of-range port', { ...base, PORT: '70000' }, /PORT/],
    ])('rejects %s', (_label, env, message) => {
        expect(() => loadConfig(env)).toThrow(message);
    });

    it('lists every problem at once', () => {
        expect(() => loadConfig({ PORT: 'abc', SITE_URL: 'not a url' })).toThrow(
            /STRIPE_SECRET_KEY[\s\S]*PORT|PORT[\s\S]*STRIPE_SECRET_KEY/
        );
    });
});
