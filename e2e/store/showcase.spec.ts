import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Lives here because, like the store, /showcase only exists in the build these tests use.

test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
        route.fulfill({ status: 204, body: '' })
    );
    await page.goto('/showcase');
});

for (const width of [320, 390, 768, 1280]) {
    test(`an idea can be built, sent and cleared (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const status = page.getByRole('status');
        await expect(status).toHaveText('Nothing here yet. Pick a piece to start.');

        await page.getByRole('checkbox', { name: /^Bookings/ }).check();
        await page.getByRole('checkbox', { name: /^Payments/ }).check();
        await expect(status).toContainText('Bookings, Payments. 2 projects like it.');
        await expect(page.locator('.idea-matches a').first()).toHaveText('Looks Delivered');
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

test('it works from the keyboard', async ({ page }) => {
    await page.getByRole('checkbox', { name: /Bookings/ }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(page.getByRole('status')).toContainText('Bookings, Payments.');
    await expect(page.getByRole('checkbox', { name: /Payments/ })).toBeFocused();
});

test('a surprise picks three pieces', async ({ page }) => {
    await page.getByRole('button', { name: 'Surprise me' }).click();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(3);
});

test('pieces drop into place, unless the visitor asked for less motion', async ({ page }) => {
    const animation = async () => {
        await page.goto('/showcase');
        await page.getByRole('checkbox', { name: /^Blog/ }).check();
        return page.locator('.idea-sketch__block').evaluate((el) => getComputedStyle(el).animationName);
    };
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect(await animation()).toBe('idea-drop');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await animation()).toBe('none');
});
