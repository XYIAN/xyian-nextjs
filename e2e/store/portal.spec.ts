import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

// Lives here because, like the store and the showcase, /portal only exists in the build these tests use.

/** The five generic questions, in order. */
const ASKED = {
    name: 'What is your business called?',
    purpose: 'What is the site mainly for?',
    customers: 'Who are your customers?',
    tone: 'How should it sound?',
    more: 'Anything else we should know?',
};
/** A made-up client's answers. No real client is ever in a test. */
const CLIENT = {
    name: 'Example Bakery',
    purpose: 'Take bookings',
    customers: 'Families nearby who want fresh bread.',
    tone: 'Friendly',
    more: 'We open in March.',
};

/** Opens a portal page and waits until the answers kept in the tab have been read. */
const openPortal = async (page: Page, address = '/portal') => {
    await page.goto(address);
    await expect(page.locator('[data-portal][data-ready]')).toBeVisible();
};

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const choice = (page: Page, label: string) => page.getByRole('radio', { name: new RegExp(`^${label}`) });
const decision = (page: Page, question: string) =>
    page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: question, exact: true }) });
const saveAndContinue = (page: Page) => button(page, 'Save and continue').click();

/** Answers all five questions as the made-up client, from an empty portal. */
const answerAll = async (page: Page) => {
    await field(page, ASKED.name).fill(CLIENT.name);
    await saveAndContinue(page);
    await choice(page, CLIENT.purpose).check();
    await saveAndContinue(page);
    await field(page, ASKED.customers).fill(CLIENT.customers);
    await saveAndContinue(page);
    await choice(page, CLIENT.tone).check();
    await saveAndContinue(page);
    await field(page, ASKED.more).fill(CLIENT.more);
    await saveAndContinue(page);
    await expect(page.getByRole('heading', { name: 'That is all the questions' })).toBeVisible();
};

const axeViolations = async (page: Page) => {
    // Judged at rest: half-way through a fade, a colour is neither the one it was nor the one it will be.
    await page.waitForFunction(() =>
        document
            .getAnimations()
            .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity)
    );
    const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
    return violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`);
};
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);
const nextControl = (browser: string) => (browser === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');

test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
        route.fulfill({ status: 204, body: '' })
    );
    await openPortal(page);
});

for (const width of [320, 390, 768, 1280]) {
    test(`a client answers the questions, sees the decisions and changes one (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await expect(page.getByRole('heading', { level: 1, name: 'Your questions' })).toBeVisible();
        await expect(page.getByText('Question 1 of 5')).toBeVisible();
        await expect(page.getByText('Demo: your answers stay in this browser tab and are sent nowhere.')).toBeVisible();
        expect(await axeViolations(page)).toEqual([]);
        expect(await pageWidth(page)).toBeLessThanOrEqual(width);

        await field(page, ASKED.name).fill(CLIENT.name);
        await saveAndContinue(page);
        await expect(page.getByRole('status')).toHaveText('Saved.');
        await expect(page.getByText('Question 2 of 5')).toBeVisible();
        await expect(page.getByRole('group', { name: ASKED.purpose })).toBeVisible();
        expect(await axeViolations(page)).toEqual([]);
        expect(await pageWidth(page)).toBeLessThanOrEqual(width);

        await choice(page, CLIENT.purpose).check();
        await saveAndContinue(page);
        await field(page, ASKED.customers).fill(CLIENT.customers);
        await saveAndContinue(page);
        await choice(page, CLIENT.tone).check();
        await saveAndContinue(page);
        await field(page, ASKED.more).fill(CLIENT.more);
        await saveAndContinue(page);

        await expect(page.getByRole('heading', { name: 'That is all the questions' })).toBeVisible();
        await expect(page.getByText('5 of 5 answered.')).toBeVisible();
        expect(await axeViolations(page)).toEqual([]);

        await page.getByRole('link', { name: 'See your decisions' }).click();
        await expect(page).toHaveURL(/\/portal\/decisions$/);
        await expect(page.getByRole('heading', { level: 1, name: 'Your decisions' })).toBeVisible();
        for (const [id, question] of Object.entries(ASKED)) {
            await expect(decision(page, question)).toContainText(CLIENT[id as keyof typeof CLIENT]);
        }
        expect(await axeViolations(page)).toEqual([]);
        expect(await pageWidth(page)).toBeLessThanOrEqual(width);

        await button(page, `Change: ${ASKED.tone}`).click();
        await expect(choice(page, 'Friendly')).toBeChecked();
        expect(await axeViolations(page)).toEqual([]);
        await choice(page, 'Calm').check();
        await button(page, 'Save').click();
        await expect(decision(page, ASKED.tone)).toContainText('Calm');
        await expect(page.getByRole('status')).toHaveText('Saved.');
        expect(await pageWidth(page)).toBeLessThanOrEqual(width);
    });
}

test('answers outlast a reload, and stay in the tab that made them', async ({ page, context }) => {
    await field(page, ASKED.name).fill(CLIENT.name);
    await saveAndContinue(page);
    await expect(page.getByText('Question 2 of 5')).toBeVisible();

    await page.reload();
    await expect(page.locator('[data-portal][data-ready]')).toBeVisible();
    await expect(page.getByText('Question 2 of 5')).toBeVisible();
    await openPortal(page, '/portal/decisions');
    await expect(decision(page, ASKED.name)).toContainText(CLIENT.name);

    const other = await context.newPage();
    await openPortal(other, '/portal/decisions');
    await expect(decision(other, ASKED.name)).toContainText('No answer yet');
    await expect(other.getByText('0 of 5 answered.')).toBeVisible();
});

test('a question can be passed by and answered later', async ({ page }) => {
    await button(page, 'Skip for now').click();
    await expect(page.getByText('Question 2 of 5')).toBeVisible();
    await button(page, 'Back').click();
    await expect(field(page, ASKED.name)).toHaveValue('');

    await openPortal(page, '/portal/decisions');
    await expect(decision(page, ASKED.name)).toContainText('No answer yet');
    await button(page, `Change: ${ASKED.name}`).click();
    await field(page, ASKED.name).fill(CLIENT.name);
    await button(page, 'Save').click();
    await expect(decision(page, ASKED.name)).toContainText(CLIENT.name);
    await expect(page.getByText('1 of 5 answered.')).toBeVisible();

    await page.getByRole('link', { name: 'Answer the rest' }).click();
    await expect(page.getByText('Question 2 of 5')).toBeVisible();
});

test('"Cancel" leaves a decision as it was', async ({ page }) => {
    await field(page, ASKED.name).fill(CLIENT.name);
    await saveAndContinue(page);
    await openPortal(page, '/portal/decisions');
    await button(page, `Change: ${ASKED.name}`).click();
    await field(page, ASKED.name).fill('Something else');
    await button(page, 'Cancel').click();
    await expect(decision(page, ASKED.name)).toContainText(CLIENT.name);
    await expect(button(page, `Change: ${ASKED.name}`)).toBeFocused();
});

test('the answers download as JSON and as Markdown, the same in both', async ({ page }) => {
    await field(page, ASKED.name).fill(CLIENT.name);
    await saveAndContinue(page);
    await choice(page, CLIENT.purpose).check();
    await saveAndContinue(page);
    await openPortal(page, '/portal/decisions');

    const [jsonFile] = await Promise.all([page.waitForEvent('download'), button(page, 'Download as JSON').click()]);
    expect(jsonFile.suggestedFilename()).toBe('intake.json');
    const exported = JSON.parse(await readFile(await jsonFile.path(), 'utf8'));
    expect(exported).toMatchObject({ format: 'xyian-intake', version: 1 });
    expect(exported.answers.map(({ answer }: { answer: string | null }) => answer)).toEqual([
        CLIENT.name,
        CLIENT.purpose,
        null,
        null,
        null,
    ]);

    const [markdownFile] = await Promise.all([
        page.waitForEvent('download'),
        button(page, 'Download as Markdown').click(),
    ]);
    expect(markdownFile.suggestedFilename()).toBe('intake.md');
    const markdown = await readFile(await markdownFile.path(), 'utf8');
    for (const question of Object.values(ASKED)) expect(markdown).toContain(`## ${question}`);
    expect(markdown).toContain(`> ${CLIENT.name}`);
    expect(markdown).toContain(CLIENT.purpose);
    expect(markdown).toContain('2 of 5 answered.');
});

test('nothing leaves the page, and no answer reaches the address or the title', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    const requests: string[] = [];
    page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
    // What the page itself asked for. A download made in the page reads its own data, and Firefox
    // fetches the site's icon again after a move between pages: neither is the page sending anything.
    const sent = () => requests.filter((request) => !/ blob:|\/icon\.png\?/.test(request));
    const address = page.url();

    await answerAll(page);
    expect(sent()).toEqual([]);
    expect(page.url()).toBe(address);
    expect(await page.title()).not.toContain(CLIENT.name);

    await page.getByRole('link', { name: 'See your decisions' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Your decisions' })).toBeVisible();
    await page.waitForLoadState('networkidle');
    requests.length = 0;
    const decisions = page.url();
    await button(page, `Change: ${ASKED.name}`).click();
    await field(page, ASKED.name).fill('Example Bakery and Cafe');
    await button(page, 'Save').click();
    await expect(decision(page, ASKED.name)).toContainText('Example Bakery and Cafe');
    await Promise.all([page.waitForEvent('download'), button(page, 'Download as JSON').click()]);

    expect(sent()).toEqual([]);
    expect(page.url()).toBe(decisions);
    expect(await page.title()).not.toMatch(/Example|Bakery/);
    for (const answer of Object.values(CLIENT)) {
        expect(decodeURIComponent(page.url())).not.toContain(answer);
    }
});

test('the intake works from the keyboard alone', async ({ page, browserName }) => {
    await field(page, ASKED.name).focus();
    await page.keyboard.type(CLIENT.name);
    // "Enter" in a one-line answer saves it and moves on.
    await page.keyboard.press('Enter');
    await expect(page.getByText('Question 2 of 5')).toBeVisible();

    // The new question has the keyboard: the arrow keys pick an answer.
    await expect(page.getByRole('group', { name: ASKED.purpose }).getByRole('radio').first()).toBeFocused();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await expect(choice(page, CLIENT.purpose)).toBeChecked();
    await page.keyboard.press('Enter');

    await expect(field(page, ASKED.customers)).toBeFocused();
    await page.keyboard.type('First line.');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Second line.');
    await expect(field(page, ASKED.customers)).toHaveValue('First line.\nSecond line.');
    await page.keyboard.press(nextControl(browserName));
    await expect(button(page, 'Back')).toBeFocused();
    await page.keyboard.press(nextControl(browserName));
    await page.keyboard.press(nextControl(browserName));
    await expect(button(page, 'Save and continue')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Question 4 of 5')).toBeVisible();

    await openPortal(page, '/portal/decisions');
    await expect(decision(page, ASKED.customers)).toContainText('First line.');
    await expect(decision(page, ASKED.purpose)).toContainText(CLIENT.purpose);
});

test('a typed answer stops at its limit and says how much is left', async ({ page }) => {
    const name = field(page, ASKED.name);
    await expect(name).toHaveAccessibleDescription(/80 characters left$/);
    await name.fill('x'.repeat(120));
    await expect(name).toHaveValue('x'.repeat(80));
    await expect(name).toHaveAccessibleDescription(/0 characters left$/);
});

test('what a client types is shown as text, whatever it looks like', async ({ page }) => {
    const typed = '<img src=x onerror="document.title=1"> <b>Bold</b>';
    await field(page, ASKED.name).fill(typed);
    await saveAndContinue(page);
    await openPortal(page, '/portal/decisions');
    await expect(decision(page, ASKED.name)).toContainText(typed);
    await expect(page.locator('[data-portal] b, [data-portal] img')).toHaveCount(0);
    expect(await page.title()).not.toBe('1');
});

test('the portal pages are kept out of search results', async ({ page }) => {
    for (const address of ['/portal', '/portal/decisions']) {
        await page.goto(address);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /nofollow/);
    }
    const sitemap = await (await page.request.get('/sitemap.xml')).text();
    expect(sitemap).not.toContain('/portal');
});

test('the two pages lead to each other', async ({ page }) => {
    const portal = page.getByRole('navigation', { name: 'Client portal' });
    await expect(portal.getByRole('link', { name: 'Questions' })).toHaveAttribute('aria-current', 'page');
    await portal.getByRole('link', { name: 'Your decisions' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Your decisions' })).toBeVisible();
    await expect(portal.getByRole('link', { name: 'Your decisions' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByText('Demo: your answers stay in this browser tab and are sent nowhere.')).toBeVisible();
});

test('the portal works by touch, on controls big enough to hit', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) => route.fulfill({ status: 204, body: '' }));
    await openPortal(page);

    await field(page, ASKED.name).tap();
    await field(page, ASKED.name).fill(CLIENT.name);
    await button(page, 'Save and continue').tap();
    await page.locator('label', { has: choice(page, CLIENT.purpose) }).tap();
    await button(page, 'Save and continue').tap();
    await expect(page.getByText('Question 3 of 5')).toBeVisible();

    await page.getByRole('navigation', { name: 'Client portal' }).getByRole('link', { name: 'Your decisions' }).tap();
    await expect(page.getByRole('heading', { level: 1, name: 'Your decisions' })).toBeVisible();
    await expect(page.locator('[data-portal][data-ready]')).toBeVisible();
    await button(page, `Change: ${ASKED.purpose}`).tap();
    await page.locator('label', { has: choice(page, 'Sell online') }).tap();
    await button(page, 'Save').tap();
    await expect(decision(page, ASKED.purpose)).toContainText('Sell online');

    const controls = page.locator('.portal a, .portal button, .portal label.idea-choice');
    for (const box of await controls.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON()))) {
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    }
    await context.close();
});
