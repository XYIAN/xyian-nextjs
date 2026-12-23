import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const expectNoSeriousA11yIssues = async (page: Page) => {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
};

test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
        route.fulfill({ status: 204, body: '' })
    );
});

test('a customer can fill a cart, check out and see the paid order', async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
    });

    await page.goto('/store');
    await expect(page.getByText('Test store.')).toBeVisible();
    await page.getByRole('button', { name: 'Add XYS Drone Tee to cart' }).click();
    await page.getByRole('button', { name: 'Add Start-Up Bro Mug to cart' }).click();
    await expect(page.getByText('2 items, $47.76')).toBeVisible();
    await expectNoSeriousA11yIssues(page);

    // The cart survives a reload.
    await page.reload();
    await expect(page.getByText('2 items, $47.76')).toBeVisible();

    await page.getByRole('button', { name: 'Check out' }).click();
    await expect(page).toHaveURL(/\/store\/confirmation\?session_id=cs_fake_/);
    await expect(page.getByRole('heading', { name: 'Thank you!' })).toBeVisible();
    await expectNoSeriousA11yIssues(page);

    await page.getByRole('link', { name: /Back to the store/ }).click();
    await expect(page.getByText('Your cart is empty.')).toBeVisible();
    expect(problems).toEqual([]);
});

test('a made-up order link is not shown as paid', async ({ page }) => {
    await page.goto('/store/confirmation?session_id=cs_fake_doesnotexist');
    await expect(page.getByRole('heading', { name: 'Order not found' })).toBeVisible();
});

test('the menu links to the store', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Store' }).click();
    await expect(page).toHaveURL('/store');
});
