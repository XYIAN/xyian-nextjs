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

    await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');

    await start(page).click();
    await expect.poll(() => moving(page)).toBeGreaterThan(0);
    await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'smooth');
});

test('with motion off, a change of size is there at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/about');
    await expect(start(page)).toBeVisible();
    // A transition, however short, would still give the old size here.
    const size = await page.getByRole('heading', { level: 1 }).first().evaluate((heading) => {
        void getComputedStyle(heading).fontSize;
        heading.style.fontSize = '50px';
        return getComputedStyle(heading).fontSize;
    });
    expect(size).toBe('50px');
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

test('one project card at a time is lit, where the pointer is', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A touch screen has no pointer to follow.');
    await page.goto('/projectGallery');
    const cards = page.locator('.project-card');
    const light = (index: number) =>
        cards.nth(index).evaluate((card) => {
            const { opacity } = getComputedStyle(card, '::before');
            const x = getComputedStyle(card).getPropertyValue('--fx-light-x');
            return { opacity: Number(opacity), x };
        });
    await expect.poll(() => light(0)).toEqual({ opacity: 0, x: '50%' });

    await cards.nth(0).hover({ position: { x: 40, y: 60 } });
    await expect.poll(async () => (await light(0)).opacity).toBe(1);
    const left = parseFloat((await light(0)).x);
    await cards.nth(0).hover({ position: { x: 200, y: 60 } });
    await expect.poll(async () => parseFloat((await light(0)).x) - left).toBeGreaterThan(100);

    await cards.nth(1).hover();
    await expect.poll(async () => [(await light(0)).opacity, (await light(1)).opacity]).toEqual([0, 1]);

    // With motion off the light rests in the middle instead of following.
    await stop(page).click();
    await cards.nth(0).hover({ position: { x: 40, y: 60 } });
    await expect.poll(() => light(0)).toEqual({ opacity: 1, x: '50%' });
});

test('buttons give under a press, unless motion is off', async ({ page }) => {
    const scaleWhilePressed = async () => {
        await page.goto('/');
        const button = page.getByRole('button', { name: 'Open menu' });
        await button.hover();
        await page.mouse.down();
        await page.waitForTimeout(200);
        const scale = await button.evaluate((element) => getComputedStyle(element).scale);
        // Let go elsewhere, so the menu stays shut.
        await page.mouse.move(1, 1);
        await page.mouse.up();
        return scale;
    };
    expect(await scaleWhilePressed()).toBe('0.96');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await scaleWhilePressed()).toBe('none');
});

test.describe('the gallery picture', () => {
    /** Every named part that ran a visible animation in the page change that `go` causes. */
    const travellers = async (page: Page, go: () => Promise<void>) => {
        await page.evaluate(() => {
            const seen = new Set<string>();
            Object.assign(window, { seen });
            const watch = () => {
                for (const { effect, playState } of document.getAnimations()) {
                    const part = (effect as KeyframeEffect).pseudoElement;
                    const lasts = Number(effect?.getComputedTiming().endTime);
                    if (playState === 'running' && lasts > 50 && part?.startsWith('::view-transition-group')) seen.add(part);
                }
                requestAnimationFrame(watch);
            };
            watch();
        });
        await go();
        await page.waitForTimeout(700);
        return page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen]);
    };
    const open = async (page: Page) => {
        await page.getByRole('link', { name: /XYIAN Fitness/ }).click();
        await expect(page.getByRole('heading', { level: 1, name: 'XYIAN Fitness' })).toBeVisible();
    };

    test('grows into the project page, and shrinks back', async ({ page, isMobile }) => {
        await page.goto('/projectGallery');
        expect(await travellers(page, () => open(page))).toContain('::view-transition-group(project-xyian-fitness)');
        await expect(page).toHaveURL('/projectGallery/xyian-fitness');

        const back = async () => {
            await page.getByRole('link', { name: 'All projects' }).click();
            await expect(page).toHaveURL('/projectGallery');
        };
        const parts = await travellers(page, back);
        // On a phone the card is below the fold, so there is nowhere in view to shrink to.
        if (!isMobile) expect(parts).toContain('::view-transition-group(project-xyian-fitness)');
    });

    test('changes page at once when motion is off', async ({ page }) => {
        await page.goto('/projectGallery');
        await page.getByRole('button', { name: 'Stop all motion' }).click();
        expect(await travellers(page, () => open(page))).toEqual([]);
    });
});
