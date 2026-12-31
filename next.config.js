// @ts-check

const isProd = process.env.NODE_ENV === 'production';

// Set only on builds with the store switched on (see src/lib/store.ts).
const checkoutApiOrigin = process.env.NEXT_PUBLIC_CHECKOUT_API_URL
    ? ` ${new URL(process.env.NEXT_PUBLIC_CHECKOUT_API_URL).origin}`
    : '';

/**
 * Content Security Policy.
 * - 'unsafe-inline' scripts: the site is fully static, so per-request nonces are not
 *   available; Next.js inlines its hydration payload and GA needs its init snippet.
 * - 'unsafe-eval' is only needed by the dev server (React Refresh), never in production.
 */
const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"} https://www.googletagmanager.com`,
    "style-src 'self' 'unsafe-inline'",
    // GA4 hosts per Google's CSP guide, including the Google Signals ones (*.g.doubleclick.net, www.google.com).
    "img-src 'self' data: blob: https://*.googletagmanager.com https://*.google-analytics.com https://*.g.doubleclick.net https://www.google.com",
    "font-src 'self' data:",
    `connect-src 'self'${checkoutApiOrigin} https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    },
];

/**
 * Whether this build has the portal's addresses under /api/portal: both switches, read here, when the
 * build is made. Next writes a `NEXT_PUBLIC_` setting into the server's code only when it is set at
 * build time; left unset, the code would read it when it runs, and a setting at run time could then
 * switch the addresses on in a build made without them. A value given under `env` is written in always.
 */
const portalAddresses =
    process.env.NEXT_PUBLIC_PORTAL === 'on' && process.env.NEXT_PUBLIC_PORTAL_SIGN_IN === 'codes' ? 'on' : 'off';

/** @type {import('next').NextConfig} */
const nextConfig = {
    poweredByHeader: false,

    env: { PORTAL_ADDRESSES: portalAddresses },

    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'raw.githubusercontent.com',
                pathname: '/XYIANSoftware/images/**',
            },
            {
                protocol: 'https',
                hostname: 'github.com',
                pathname: '/XYIANSoftware/images/**',
            },
            {
                protocol: 'https',
                hostname: 'github.com',
                pathname: '/XYIAN/headshots/**',
            },
        ],
        formats: ['image/avif', 'image/webp'],
        minimumCacheTTL: 60 * 60 * 24 * 30,
    },

    sassOptions: {
        includePaths: ['./src/styles'],
        outputStyle: 'compressed',
    },

    experimental: {
        scrollRestoration: true,
    },

    async headers() {
        return [{ source: '/:path*', headers: securityHeaders }];
    },
};

module.exports = nextConfig;
