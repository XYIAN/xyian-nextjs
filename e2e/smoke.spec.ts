import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PAGES = [
    { path: '/', title: 'Xyian Engineering' },
    { path: '/team', title: 'Our Team · Xyian Engineering' },
    { path: '/about', title: 'About · Xyian Engineering' },
    { path: '/projectGallery', title: 'Project Gallery · Xyian Engineering' },
    { path: '/projectGallery/xyian-fitness', title: 'XYIAN Fitness · Xyian Engineering' },
    { path: '/login', title: 'Client Portal · Xyian Engineering' },
    { path: '/privacy', title: 'Privacy & Terms · Xyian Engineering' },
    { path: '/store', title: 'Store · Xyian Engineering' },
];

/** Collects console errors (including CSP violations) and uncaught page errors. */
const trackErrors = (page: Page) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));
    return errors;
};

// Third-party analytics can fail in CI sandboxes; that is not a site defect.
const isThirdPartyNoise = (message: string) =>
    /googletagmanager|google-analytics|net::ERR_/.test(message);

test.beforeEach(async ({ page }) => {
    // Keep tests hermetic: never call out to analytics.
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
        route.fulfill({ status: 204, body: '' })
    );
});

for (const { path, title } of PAGES) {
    test(`${path} renders without errors or serious a11y violations`, async ({ page }) => {
        const errors = trackErrors(page);
        const response = await page.goto(path);

        expect(response?.status()).toBe(200);
        await expect(page).toHaveTitle(title);
        await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible();

        const { violations } = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa'])
            .analyze();
        const serious = violations.filter((v) =>
            ['serious', 'critical'].includes(v.impact ?? '')
        );
        expect(
            serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`),
            'serious/critical axe violations'
        ).toEqual([]);

        expect(errors.filter((e) => !isThirdPartyNoise(e))).toEqual([]);
    });
}

test('the store stays closed unless the build switches it on', async ({ page }) => {
    await page.goto('/store');
    await expect(page.getByText(/Store inventory in rotation/)).toBeVisible();
    expect((await page.goto('/store/confirmation'))?.status()).toBe(404);
});

test('the showcase prototype is missing unless the build switches it on', async ({ page }) => {
    expect((await page.goto('/showcase'))?.status()).toBe(404);
});

test('the client portal is missing unless the build switches it on', async ({ page }) => {
    expect((await page.goto('/portal'))?.status()).toBe(404);
    expect((await page.goto('/portal/decisions'))?.status()).toBe(404);
    expect((await page.goto('/portal/sign-in'))?.status()).toBe(404);
});

test('without the portal, the sign-in page is the one it always was', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { level: 1, name: 'XYS Client Portal' })).toBeVisible();
    await expect(page.getByLabel('XYS client token')).toBeVisible();
    await expect(page.locator('[data-sign-in], [data-sign-in-form]')).toHaveCount(0);
});

test('unknown routes and unknown projects return 404', async ({ page }) => {
    expect((await page.goto('/does-not-exist'))?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: /404 Page Not Found/ })).toBeVisible();
    expect((await page.goto('/projectGallery/does-not-exist'))?.status()).toBe(404);
});

test('each page has its own canonical URL and Open Graph card', async ({ page }) => {
    await page.goto('/projectGallery/xyian-fitness');
    const url = 'https://xyian.com/projectGallery/xyian-fitness';
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        'content',
        'XYIAN Fitness · Xyian Engineering'
    );
});

test('a gallery card opens its project page', async ({ page }) => {
    await page.goto('/projectGallery');
    await page.getByRole('link', { name: /XYIAN Fitness/ }).click();
    await expect(page).toHaveURL('/projectGallery/xyian-fitness');
    await expect(page.getByRole('heading', { level: 1, name: 'XYIAN Fitness' })).toBeVisible();
});

test('the menu navigates between pages', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Project Gallery' }).click();
    await expect(page).toHaveURL('/projectGallery');
    await expect(page.getByRole('heading', { name: 'Our Projects' })).toBeVisible();
});

test('responses carry the security headers', async ({ request }) => {
    const headers = (await request.get('/')).headers();
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
});

test('sitemap lists project pages', async ({ request }) => {
    const body = await (await request.get('/sitemap.xml')).text();
    expect(body).toContain('https://xyian.com/projectGallery/xyian-fitness');
});

for (const width of [390, 1280]) {
    test(`About images hold their place before they load (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        // Never answer, so every image stays unloaded.
        await page.route(/\/_next\/image/, () => {});
        await page.goto('/about', { waitUntil: 'domcontentloaded' });

        const images = page.locator('.about-split img');
        await expect(images).toHaveCount(2);
        for (const image of await images.all()) {
            const box = await image.boundingBox();
            expect(box?.width).toBeGreaterThan(200);
            expect(box?.height).toBeCloseTo(box?.width ?? 0, 0);
        }
    });
}

for (const width of [390, 768, 1280]) {
    test(`the menu still works after arriving at the gallery (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        const menu = page.getByRole('navigation', { name: 'Main' });
        const openMenu = page.getByRole('button', { name: 'Open menu' });

        await page.goto('/about');
        await openMenu.click();
        await menu.getByRole('link', { name: 'Project Gallery' }).click();
        await expect(page).toHaveURL('/projectGallery');
        await expect(menu).toBeHidden();

        await openMenu.click();
        await expect(menu).toBeVisible();
        await page.getByRole('button', { name: /close/i }).click();
        await expect(menu).toBeHidden();

        // The button stays in reach once the page has scrolled.
        await page.evaluate(() => window.scrollTo(0, 900));
        await expect(openMenu).toBeInViewport();
        await openMenu.click();
        await menu.getByRole('link', { name: 'Our Team' }).click();
        await expect(page).toHaveURL('/team');
    });
}

test('no page scrolls sideways on a 320px screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const path of [...PAGES.map((page) => page.path), '/does-not-exist']) {
        await page.goto(path);
        // Measured on the body too, because Chromium lets the page grow when content is wider.
        const width = await page.evaluate(() =>
            Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
        );
        expect.soft(width, path).toBeLessThanOrEqual(320);
    }
});

test('pages load pictures only from this site', async ({ page }) => {
    const pictures: string[] = [];
    page.on('request', (request) => {
        if (request.resourceType() === 'image' && !isThirdPartyNoise(request.url())) pictures.push(request.url());
    });
    for (const path of ['/team', '/about']) {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
    }
    const origin = new URL(page.url()).origin;
    expect(pictures.length).toBeGreaterThan(0);
    expect(pictures.filter((url) => !url.startsWith(origin) && !url.startsWith('data:'))).toEqual([]);
});

test('a team photo opens larger', async ({ page }) => {
    await page.goto('/team');
    const photo = page.getByAltText('Headshot of Kyle Dilbeck');
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(200);
    await page.getByRole('button', { name: /zoom|preview/i }).nth(1).click();
    const large = page.locator('.p-image-preview');
    await expect.poll(() => large.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(900);
});
