import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Lives here because, like the store, /showcase only exists in the build these tests use.

/** Opens the showcase and waits until it can be used. Before that, the board is inert and ignores input. */
const openShowcase = async (page: Page, address = '/showcase') => {
    await page.goto(address);
    await expect(page.locator('[inert] .idea')).toHaveCount(0);
};

test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
        route.fulfill({ status: 204, body: '' })
    );
    await openShowcase(page);
});

for (const width of [320, 390, 768, 1280]) {
    test(`an idea can be built, sent and cleared (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const status = page.getByRole('status');
        await expect(status).toHaveText('Nothing here yet. Pick a piece to start.');

        await page.getByRole('checkbox', { name: /^Bookings/ }).check();
        await expect(status).toHaveText('Bookings. No projects like it yet.');
        await expect(page.getByRole('heading', { name: 'Projects like it' })).toBeHidden();
        await page.getByRole('checkbox', { name: /^Payments/ }).check();
        await expect(status).toHaveText('Bookings, Payments. 1 project like it.');
        await expect(page.locator('.idea-matches li').first()).toHaveText(
            /XYIAN Photography\s*Payments · Coming Soon/i
        );
        await expect(page.locator('.idea-sketch__block')).toHaveText(['Bookings', 'Payments']);
        await expect(page.locator('.idea-sketch__block i').last()).toBeVisible();
        await expect(page.getByRole('link', { name: 'Email us this idea' })).toHaveAttribute(
            'href',
            /^mailto:support@xyian\.com\?.*Bookings.*Payments/
        );

        const { violations } = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
            .analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

        await page.getByRole('button', { name: 'Start over' }).click();
        await expect(status).toContainText('Nothing here yet');
    });
}

// Safari on a Mac skips checkboxes, buttons and links with Tab unless the visitor changes a setting.
// Option+Tab reaches them by default.
const nextControl = (browser: string) =>
    browser === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';

test('it works from the keyboard', async ({ page, browserName }) => {
    await page.getByRole('checkbox', { name: /Bookings/ }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press(nextControl(browserName));
    await page.keyboard.press('Space');
    await expect(page.getByRole('status')).toContainText('Bookings, Payments.');
    const payments = page.getByRole('checkbox', { name: /Payments/ });
    await expect(payments).toBeFocused();

    // A picked tile shows a tick, and the focused one an outline.
    const tile = page.locator('.idea-piece').filter({ has: payments });
    expect(
        await tile.evaluate((el) => [getComputedStyle(el, '::after').content, getComputedStyle(el).outlineStyle])
    ).toEqual([expect.stringContaining('✓'), 'solid']);
});

test('a surprise picks three pieces', async ({ page }) => {
    await page.getByRole('button', { name: 'Surprise me' }).click();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(3);
});

test('pieces drop into place, unless the visitor asked for less motion', async ({ page }) => {
    const animation = async () => {
        await openShowcase(page);
        await page.getByRole('checkbox', { name: /^Blog/ }).check();
        return page.locator('.idea-sketch__block').evaluate((el) => getComputedStyle(el).animationName);
    };
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect(await animation()).toBe('idea-drop');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await animation()).toBe('none');
});

for (const width of [320, 390, 1280]) {
    test(`nothing overflows or overlaps with text at 200% (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
        for (const piece of await page.getByRole('checkbox').all()) await piece.check();

        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const [pieces, result] = await Promise.all(
            ['.idea-pieces', '.idea-result'].map((part) => page.locator(part).boundingBox())
        );
        const beside = pieces!.x + pieces!.width <= result!.x;
        const below = pieces!.y + pieces!.height <= result!.y;
        expect(beside || below).toBe(true);
    });
}

for (const width of [320, 390]) {
    test(`on a phone, every pick is seen to land (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 700 });
        const pieces = await page.getByRole('checkbox').all();
        for (const [index, piece] of pieces.entries()) {
            await piece.focus();
            // The pinned sketch must not cover the piece in use.
            const [tile, sketch] = await Promise.all([
                page.locator('.idea-piece').nth(index).boundingBox(),
                page.locator('.idea-sketch').boundingBox(),
            ]);
            expect(tile!.y + tile!.height).toBeLessThanOrEqual(sketch!.y);

            const before = await page.evaluate(() => window.scrollY);
            await page.keyboard.press('Space');
            await expect(page.locator('.idea-sketch__block').nth(index)).toBeInViewport({ ratio: 1 });
            expect(await page.evaluate(() => window.scrollY)).toBe(before);
        }
    });
}

test('a link brings back the same idea', async ({ page, browser }) => {
    await page.getByRole('checkbox', { name: /^AI help/ }).check();
    await page.getByRole('checkbox', { name: /^Bookings/ }).check();
    await expect(page).toHaveURL('/showcase?with=ai,bookings');

    // Clipboard access differs by browser, so watch what the page hands over.
    await page.evaluate(() => {
        navigator.clipboard.writeText = async (text) => void document.body.setAttribute('data-copied', text);
    });
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByText('Link copied.')).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-copied', page.url());

    const friend = await browser.newPage();
    await openShowcase(friend, page.url());
    await expect(friend.getByRole('status')).toContainText('AI help, Bookings.');
    await friend.close();

    // The message goes when the idea changes, and doesn't come back with it.
    await page.getByRole('checkbox', { name: /^Blog/ }).check();
    await expect(page.getByText('Link copied.')).toBeHidden();
    await page.getByRole('checkbox', { name: /^Blog/ }).uncheck();
    await expect(page).toHaveURL('/showcase?with=ai,bookings');
    await expect(page.getByText('Link copied.')).toBeHidden();
    await page.getByRole('button', { name: 'Start over' }).click();
    await expect(page).toHaveURL('/showcase');
});

test('a link with unknown pieces still opens, and Back leaves the page', async ({ page }) => {
    await page.goto('/privacy');
    await openShowcase(page, '/showcase?with=nope,blog');
    await expect(page.getByRole('status')).toContainText('Blog.');
    await page.getByRole('checkbox', { name: /^Bookings/ }).check();
    await expect(page).toHaveURL('/showcase?with=blog,bookings');
    await page.goBack();
    await expect(page).toHaveURL('/privacy');
});

for (const [reason, hasClipboard] of [
    ['the browser refuses', true],
    ['there is no clipboard, as on plain http', false],
] as const) {
    test(`it says so when the link cannot be copied: ${reason}`, async ({ page }) => {
        await page.getByRole('checkbox', { name: /^Blog/ }).check();
        await page.evaluate((exists) => {
            const value = exists ? { writeText: () => Promise.reject(new Error('blocked')) } : undefined;
            Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
        }, hasClipboard);
        await page.getByRole('button', { name: 'Copy link' }).click();
        await expect(page.getByText('Could not copy. The link is in your address bar.')).toBeVisible();
    });
}

test('nothing can be picked before the page is ready to keep it', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
    await page.goto('/showcase');
    await expect(page.locator('[inert] .idea')).toHaveCount(1);
    await page.close();
});
