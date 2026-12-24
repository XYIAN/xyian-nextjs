import { expect, test, type Page } from '@playwright/test';

// Unlike the smoke tests, these start with motion allowed.
test.use({ contextOptions: { reducedMotion: 'no-preference' } });

test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
        route.fulfill({ status: 204, body: '' })
    );
});

const stop = (page: Page) => page.getByRole('button', { name: 'Stop all motion' });
const start = (page: Page) => page.getByRole('button', { name: 'Turn motion on' });
/** Animations that are still going, on any element or pseudo-element. */
const moving = (page: Page) =>
    page.evaluate(() => document.getAnimations().filter(({ playState }) => playState === 'running').length);

test('one button stops all motion on every page, and is remembered', async ({ page }) => {
    test.slow(); // Opens ten pages.
    await page.goto('/about');
    expect(await moving(page)).toBeGreaterThan(0);
    await stop(page).focus();
    await page.keyboard.press('Enter');
    await expect(start(page)).toBeFocused();
    await expect.poll(() => moving(page)).toBe(0);

    for (const path of ['/', '/team', '/projectGallery', '/projectGallery/xyian-fitness', '/login', '/privacy', '/store']) {
        await page.goto(path);
        await expect(start(page)).toBeVisible();
        await expect.poll(() => moving(page)).toBe(0);
    }

    await start(page).click();
    await page.goto('/about');
    await expect(stop(page)).toBeVisible();
    expect(await moving(page)).toBeGreaterThan(0);
});

test('the first visit follows the system setting, and the visitor can overrule it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/about');
    await expect(start(page)).toBeVisible();
    await expect.poll(() => moving(page)).toBe(0);

    await start(page).click();
    await expect.poll(() => moving(page)).toBeGreaterThan(0);
});

test('without JavaScript the system setting decides, and there is no dead button', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, javaScriptEnabled: false, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/projectGallery');
    await expect(page.locator('.motion-toggle')).toBeHidden();
    await expect(page.locator('.projects-grid > li').first()).toHaveCSS('animation-name', 'none');
    await context.close();
});

test('the menu background moves without layout work, comes to rest within 5 seconds, and can start at rest', async ({
    page,
}) => {
    const logos = page.locator('.menu-logos img');
    const openMenu = async () => {
        await page.goto('/');
        await page.getByRole('button', { name: 'Open menu' }).click();
        await expect(logos.first()).toBeAttached();
    };

    await openMenu();
    const animations = await logos.evaluateAll((images) =>
        images.flatMap((image) => image.getAnimations()).map((animation) => {
            const effect = animation.effect as KeyframeEffect;
            const ignored = ['offset', 'computedOffset', 'easing', 'composite'];
            return {
                end: Number(effect.getComputedTiming().endTime),
                moves: [...new Set(effect.getKeyframes().flatMap(Object.keys))].filter((key) => !ignored.includes(key)),
            };
        })
    );
    expect(animations).toHaveLength(await logos.count());
    for (const { end, moves } of animations) {
        expect(end).toBeLessThan(5000);
        expect(moves).toEqual(['transform']);
    }

    const places = () => logos.evaluateAll((images) => images.map((image) => image.getBoundingClientRect().toJSON()));
    await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finish())));
    const atRest = await places();

    // With motion off, the same picture is there at once.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openMenu();
    expect(await logos.evaluateAll((images) => images.flatMap((image) => image.getAnimations()).length)).toBe(0);
    await expect.poll(places).toEqual(atRest);
});
