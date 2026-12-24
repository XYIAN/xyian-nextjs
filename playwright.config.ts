import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 3100);

/**
 * Smoke tests against the production build (`next build` must run first;
 * CI does that in the build step). Locally: `npm run build && npm run test:e2e`.
 */
export default defineConfig({
    testDir: './e2e',
    // Needs a different build; see playwright.store.config.ts.
    testIgnore: 'store/**',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
    use: {
        baseURL: `http://localhost:${PORT}`,
        trace: 'on-first-retry',
        // Entrance animations respect prefers-reduced-motion; disabling them keeps
        // axe colour-contrast checks from sampling half-faded elements.
        contextOptions: { reducedMotion: 'reduce' },
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
        { name: 'mobile', use: { ...devices['Pixel 7'] } },
        // Run with `npm run test:e2e:browsers`. WebKit is the engine behind Safari.
        { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
        { name: 'webkit', use: { ...devices['Desktop Safari'] } },
        { name: 'webkit-iphone', use: { ...devices['iPhone 15'] } },
    ],
    webServer: {
        command: `npx next start -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
    },
});
