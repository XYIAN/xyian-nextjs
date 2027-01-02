import { expect, test, type Locator } from '@playwright/test';

// A finger needs 44 by 44 pixels. The menu, its links and the motion button are on every page.

test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
        route.fulfill({ status: 204, body: '' })
    );
});

const size = async (control: Locator) => {
    await expect(control).toBeVisible();
    const { width, height } = (await control.boundingBox())!;
    return { width: Math.round(width), height: Math.round(height) };
};

const SCREENS = [
    ['phone', 390, 844],
    ['tablet', 768, 1024],
    ['desktop', 1280, 800],
    ['ultrawide', 2560, 1080],
] as const;

for (const [screen, width, height] of SCREENS) {
    test(`the menu, its links and the motion button are big enough to tap on a ${screen}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto('/about');

        const menu = page.getByRole('button', { name: 'Open menu' });
        const motion = page.locator('.motion-toggle');
        const sizes = { menu: await size(menu), motion: await size(motion) };

        await menu.click();
        const close = page.locator('.p-sidebar-close');
        // The menu slides in. A button's size is read once it has arrived.
        await expect(close).toBeInViewport({ ratio: 1 });
        Object.assign(sizes, { close: await size(close) });
        const links = page.locator('.sideMenu .p-sidebar-content :is(a, button)');
        await expect(links).toHaveCount(5);
        for (const link of await links.all()) {
            Object.assign(sizes, { [await link.innerText()]: await size(link) });
        }

        for (const [name, box] of Object.entries(sizes)) {
            expect.soft(box.width, `${name} width`).toBeGreaterThanOrEqual(44);
            expect.soft(box.height, `${name} height`).toBeGreaterThanOrEqual(44);
        }
    });
}
