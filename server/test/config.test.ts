import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.ts';

const base = { STRIPE_SECRET_KEY: 'sk_test_abc123' };

describe('loadConfig', () => {
    it('applies safe defaults for local development', () => {
        expect(loadConfig(base)).toEqual({
            env: 'development',
            port: 3001,
            payments: { provider: 'stripe', secretKey: 'sk_test_abc123', webhookSecret: undefined },
            siteUrl: 'http://localhost:3003',
            corsOrigins: ['http://localhost:3003'],
            trustProxyHops: 0,
        });
    });

    it('parses a comma-separated CORS allowlist', () => {
        const config = loadConfig({ ...base, CORS_ORIGINS: 'https://xyian.com, https://www.xyian.com' });
        expect(config.corsOrigins).toEqual(['https://xyian.com', 'https://www.xyian.com']);
    });

    it('normalises a trailing slash on CORS origins', () => {
        expect(loadConfig({ ...base, CORS_ORIGINS: 'https://xyian.com/' }).corsOrigins).toEqual(['https://xyian.com']);
    });

    it('treats empty values from a copied .env.example as unset', () => {
        const config = loadConfig({ ...base, STRIPE_WEBHOOK_SECRET: '', SITE_URL: '', CORS_ORIGINS: '', TRUST_PROXY_HOPS: '' });
        expect(config).toMatchObject({
            payments: { provider: 'stripe', webhookSecret: undefined },
            siteUrl: 'http://localhost:3003',
            corsOrigins: ['http://localhost:3003'],
            trustProxyHops: 0,
        });
    });

    it('accepts an explicit production setup', () => {
        const config = loadConfig({
            STRIPE_SECRET_KEY: 'rk_live_abc123',
            NODE_ENV: 'production',
            STRIPE_WEBHOOK_SECRET: 'whsec_abc',
            SITE_URL: 'https://xyian.com',
            TRUST_PROXY_HOPS: '1',
        });
        expect(config).toMatchObject({ env: 'production', trustProxyHops: 1, corsOrigins: ['https://xyian.com'] });
    });

    it('accepts restricted keys', () => {
        expect(loadConfig({ STRIPE_SECRET_KEY: 'rk_test_abc123' }).payments).toMatchObject({ secretKey: 'rk_test_abc123' });
    });

    it('needs no Stripe key for the fake provider', () => {
        expect(loadConfig({ PAYMENTS_PROVIDER: 'fake' }).payments).toEqual({ provider: 'fake' });
    });

    it.each([
        ['a missing key', {}, /STRIPE_SECRET_KEY/],
        [
            'the fake provider in production',
            { ...base, PAYMENTS_PROVIDER: 'fake', NODE_ENV: 'production', STRIPE_WEBHOOK_SECRET: 'whsec_abc', TRUST_PROXY_HOPS: '1' },
            /only allowed locally/,
        ],
        [
            'the fake provider for a public site, even without NODE_ENV',
            { PAYMENTS_PROVIDER: 'fake', SITE_URL: 'https://xyian.com' },
            /only allowed locally/,
        ],
        ['a publishable key', { STRIPE_SECRET_KEY: 'pk_test_abc123' }, /secret \(sk_\) or restricted/],
        ['a live key outside production', { STRIPE_SECRET_KEY: 'sk_live_abc123' }, /only allowed when NODE_ENV=production/],
        ['production without a webhook secret', { ...base, NODE_ENV: 'production' }, /STRIPE_WEBHOOK_SECRET/],
        [
            'production without TRUST_PROXY_HOPS',
            { ...base, NODE_ENV: 'production', STRIPE_WEBHOOK_SECRET: 'whsec_abc' },
            /TRUST_PROXY_HOPS/,
        ],
        [
            'production without SITE_URL',
            { ...base, NODE_ENV: 'production', STRIPE_WEBHOOK_SECRET: 'whsec_abc', TRUST_PROXY_HOPS: '1' },
            /SITE_URL/,
        ],
        [
            'a localhost SITE_URL in production',
            { ...base, NODE_ENV: 'production', STRIPE_WEBHOOK_SECRET: 'whsec_abc', TRUST_PROXY_HOPS: '1', SITE_URL: 'https://localhost:3003' },
            /SITE_URL/,
        ],
        [
            'a SITE_URL without https in production',
            { ...base, NODE_ENV: 'production', STRIPE_WEBHOOK_SECRET: 'whsec_abc', TRUST_PROXY_HOPS: '1', SITE_URL: 'http://192.168.1.5' },
            /SITE_URL/,
        ],
        ['a CORS origin with a path', { ...base, CORS_ORIGINS: 'https://xyian.com/store' }, /bare origin/],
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
