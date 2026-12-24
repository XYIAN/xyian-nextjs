import { expect, test, type Page } from '@playwright/test';

// Lives here because, like the store, the sky only exists in the build these tests use.
test.use({ contextOptions: { reducedMotion: 'no-preference' } });

test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
        route.fulfill({ status: 204, body: '' })
    );
    await page.goto('/');
});

/** Pixels drawn on the whole canvas, those behind text, and a print of the picture. */
const look = (page: Page) =>
    page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
        const scale = canvas.width / canvas.clientWidth;
        const context = canvas.getContext('2d')!;
        const drawn = (x: number, y: number, w: number, h: number) => {
            if (w * scale < 1 || h * scale < 1) return 0;
            const { data } = context.getImageData(x * scale, y * scale, w * scale, h * scale);
            return data.filter((value, i) => i % 4 === 3 && value > 0).length;
        };
        const lines = [...document.querySelectorAll('main :is(h3, h6, p, a), .site-footer button')].flatMap((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return [...range.getClientRects()];
        });
        return {
            all: drawn(0, 0, canvas.clientWidth, canvas.clientHeight),
            behindText: lines.reduce((sum, r) => sum + drawn(r.x, r.y, r.width, r.height), 0),
            print: canvas.toDataURL(),
        };
    });

test('stars drift behind the home page, never behind its text', async ({ page }) => {
    await expect.poll(async () => (await look(page)).all).toBeGreaterThan(50);
    const prints = new Set<string>();
    for (let i = 0; i < 5; i++) {
        const { behindText, print } = await look(page);
        expect(behindText).toBe(0);
        prints.add(print);
        await page.waitForTimeout(300);
    }
    expect(prints.size).toBeGreaterThan(1);
});

test('the sky is empty while motion is off, and comes back', async ({ page }) => {
    await expect.poll(async () => (await look(page)).all).toBeGreaterThan(50);
    await page.getByRole('button', { name: 'Stop all motion' }).click();
    await expect.poll(async () => (await look(page)).all).toBe(0);
    await page.waitForTimeout(300);
    expect((await look(page)).all).toBe(0);
    await page.getByRole('button', { name: 'Turn motion on' }).click();
    await expect.poll(async () => (await look(page)).all).toBeGreaterThan(50);
});

test('it stops drawing in a hidden tab', async ({ page }) => {
    await expect.poll(async () => (await look(page)).all).toBeGreaterThan(50);
    await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
    });
    const { print } = await look(page);
    await page.waitForTimeout(500);
    expect((await look(page)).print).toBe(print);
});
