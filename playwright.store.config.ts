import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * The store, the showcase prototype and the client portal, end to end, in a build with all three switched on. The portal's
 * tests follow the sign-in the build was made with: see SIGN_IN in e2e/store/portal.ts. The store talks
 * to the real checkout server with its in-memory payment provider. No Stripe account or network needed.
 * Run `npm run test:e2e:store`, which builds first (and leaves a store-enabled build in .next).
 */
const SITE = 'http://localhost:3101';
const API_PORT = '3102';

export default defineConfig(base, {
    testDir: './e2e/store',
    testIgnore: [],
    use: { baseURL: SITE },
    webServer: [
        {
            command: 'npx next start -p 3101',
            url: SITE,
            reuseExistingServer: false,
            timeout: 60_000,
        },
        {
            command: 'npm start --prefix server',
            url: `http://localhost:${API_PORT}/healthz`,
            reuseExistingServer: false,
            timeout: 30_000,
            env: { PAYMENTS_PROVIDER: 'fake', NODE_ENV: 'test', PORT: API_PORT, SITE_URL: SITE, CORS_ORIGINS: SITE },
        },
    ],
});
