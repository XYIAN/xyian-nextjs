import { expect, test, type Locator, type Page } from '@playwright/test';
import { SIGN_IN, axeViolations, quiet } from './portal';

// Sign-in by code, as the owner picked it: a dark card over the star warp. The server is answered for by
// the test, which holds no account and no database: what the addresses do is tested in src/portalServer.

test.skip(SIGN_IN !== 'codes', 'needs a build with sign-in by code: npm run test:e2e:portal-codes');

const CODE = 'MADE-UPCO-DE01';
const field = (page: Page) => page.getByRole('textbox', { name: 'Your code', exact: true });
const button = (page: Page, name = 'Sign in') => page.getByRole('button', { name, exact: true });
const card = (page: Page) => page.locator('.portal-sign__card');
const size = async (locator: Locator) => (await locator.boundingBox())!;
const sky = (page: Page) => page.locator('canvas.portal-sign__sky').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

test.beforeEach(async ({ page }) => {
    await quiet(page);
    await page.route('**/api/portal/session', (route) =>
        route.request().method() === 'GET'
            ? route.fulfill({ json: { signedIn: null } })
            : route.fulfill({ status: 401, json: { ok: false } })
    );
});

test('signed out, the other pages lead to sign-in', async ({ page }) => {
    for (const path of ['/portal', '/portal/decisions']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/portal\/sign-in/);
        await expect(field(page)).toBeVisible();
    }
    await expect(page.locator('main.portal')).toHaveAttribute('data-sign-in', 'codes');
});

test('after signing in there is a way out again, though no other page is open yet', async ({ page }) => {
    let signedIn: object | null = null;
    await page.route('**/api/portal/session', (route) => {
        const method = route.request().method();
        if (method === 'GET') return route.fulfill({ json: { signedIn } });
        signedIn = method === 'POST' ? { role: 'person', name: 'Maya', company: 'Example Bakery', admin: false } : null;
        return route.fulfill({ json: method === 'POST' ? { ok: true } : { ok: true, ended: true } });
    });
    await page.goto('/portal/sign-in');
    await field(page).fill(CODE);
    await button(page).click();
    await expect(page.getByText('Signed in as Maya.')).toBeVisible();
    await expect(page.getByText('The portal is not available right now.')).toBeVisible();
    expect((await size(button(page, 'Sign out'))).height).toBeGreaterThanOrEqual(44);
    expect(await axeViolations(page)).toEqual([]);
    await button(page, 'Sign out').click();
    await expect(page.getByRole('heading', { level: 1, name: 'You are signed out' })).toBeFocused();
});

// It stands over the stars, outside the card.
test('the motion button at the foot has a ground behind its words', async ({ page }) => {
    await page.goto('/portal/sign-in');
    const ground = await page.locator('.motion-toggle').evaluate((button) => getComputedStyle(button).backgroundColor);
    expect(ground).not.toBe('rgba(0, 0, 0, 0)');
});

for (const [name, width, height] of [
    ['phone', 375, 812],
    ['tablet', 768, 1024],
    ['desktop', 1280, 800],
    ['ultrawide', 2560, 1440],
] as const) {
    test(`at ${name} size, the card fits, its controls are 44px and each state passes the accessibility check`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        const fits = async () => {
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
            const box = await size(card(page));
            expect(box.width).toBeLessThanOrEqual(448);
            expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThanOrEqual(8);
        };

        await page.goto('/portal/sign-in');
        await expect(field(page)).toBeInViewport({ ratio: 1 });
        await expect(button(page)).toBeInViewport({ ratio: 1 });
        await fits();
        // A screen that holds the card does not scroll.
        expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
        for (const control of [field(page), button(page)]) expect((await size(control)).height).toBeGreaterThanOrEqual(44);
        // The button runs across the card, as drawn.
        expect((await size(button(page))).width).toBeGreaterThanOrEqual((await size(field(page))).width - 1);
        expect(await axeViolations(page)).toEqual([]);

        await field(page).fill(CODE);
        await button(page).click();
        await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
        await fits();
        expect(await axeViolations(page)).toEqual([]);

        await page.goto('/portal/sign-in?signed=out');
        await expect(page.getByRole('heading', { level: 1, name: 'You are signed out' })).toBeFocused();
        expect((await size(button(page, 'Sign in again'))).height).toBeGreaterThanOrEqual(44);
        await fits();
        expect(await axeViolations(page)).toEqual([]);
    });
}

test('the words stay readable over a white star behind the card', async ({ page }) => {
    await page.goto('/portal/sign-in');
    await expect(field(page)).toBeVisible();
    // The accessibility check cannot judge words over a moving canvas, so the worst case is worked out.
    const worst = await card(page).evaluate((element) => {
        const parse = (color: string) => {
            const probe = document.createElement('canvas');
            probe.width = probe.height = 1;
            const pen = probe.getContext('2d', { willReadFrequently: true })!;
            const over = (backdrop: string) => {
                pen.fillStyle = backdrop;
                pen.fillRect(0, 0, 1, 1);
                pen.fillStyle = color;
                pen.fillRect(0, 0, 1, 1);
                return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
            };
            return over('white');
        };
        const light = (rgb: number[]) => {
            const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const behind = light(parse(getComputedStyle(element).backgroundColor));
        const words = [...element.querySelectorAll('h1, p, label')].filter((node) => node.textContent);
        return Math.min(...words.map((node) => (light(parse(getComputedStyle(node).color)) + 0.05) / (behind + 0.05)));
    });
    expect(worst).toBeGreaterThanOrEqual(4.5);
});

test('the stars rush and then hold still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/portal/sign-in');
    await expect(field(page)).toBeVisible();
    const early = await sky(page);
    await page.waitForTimeout(300);
    expect(await sky(page)).not.toBe(early);
    await page.waitForTimeout(3000);
    const rest = await sky(page);
    await page.waitForTimeout(500);
    expect(await sky(page)).toBe(rest);
});

test('with reduced motion the stars are still from the start', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/portal/sign-in');
    await expect(field(page)).toBeVisible();
    const first = await sky(page);
    // Something is drawn: an empty canvas would be still too.
    expect(first).not.toBe(await page.evaluate(() => {
        const sky = document.querySelector<HTMLCanvasElement>('canvas.portal-sign__sky')!;
        const blank = document.createElement('canvas');
        blank.width = sky.width;
        blank.height = sky.height;
        return blank.toDataURL();
    }));
    await page.waitForTimeout(700);
    expect(await sky(page)).toBe(first);
});

test('a code in a link is in the field and in no request, for a second link too', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (request) => asked.push(`${request.url()} ${request.postData() ?? ''} ${request.headers().referer ?? ''}`));
    await page.goto(`/portal/sign-in#code=${CODE}`);
    await expect(field(page)).toHaveValue(CODE);
    await expect(page).toHaveURL(/\/portal\/sign-in$/);
    await page.goto('/portal/sign-in#code=SECO-NDCO-DE02');
    await expect(field(page)).toHaveValue('SECO-NDCO-DE02');
    await expect(page).toHaveURL(/\/portal\/sign-in$/);
    // The page's own first request names the address as typed into the test; a browser never sends what follows "#".
    const leaked = asked.filter((line) => /MADE-UPCO|SECO-NDCO/.test(line.replace(/^\S*\/portal\/sign-in#\S*/, '')));
    expect(leaked).toEqual([]);
});
