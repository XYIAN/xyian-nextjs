import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { carried, openPortal, quiet } from './portal';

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

/** The line on every portal page that says where the answers are kept. */
const PORTAL_KEPT = 'Your answers are kept in this browser, on this device, until you remove them. The site sends them nowhere.';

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
        await expect(page.getByText(PORTAL_KEPT)).toBeVisible();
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

/** The portal's own keys in the browser's storage that outlasts the tab. */
const keptOnDevice = (page: Page) =>
    page.evaluate(() => Object.keys(window.localStorage).filter((key) => key.startsWith('xyian-portal:')));
/** What a mail app would read from the "Send by email" link. */
const mailLink = async (page: Page) => {
    const href = (await page.getByRole('link', { name: 'Send by email', exact: true }).getAttribute('href')) ?? '';
    const link = new URL(href);
    return { href, to: link.pathname, fields: [...link.searchParams.keys()], body: link.searchParams.get('body') ?? '' };
};

test('answers stay on the device: after a reload, in another tab, and not in another browser', async ({
    page,
    context,
    browser,
    baseURL,
}) => {
    await field(page, ASKED.name).fill(CLIENT.name);
    await saveAndContinue(page);
    await expect(page.getByText('Question 2 of 5')).toBeVisible();

    await page.reload();
    await expect(page.locator('[data-portal][data-ready]')).toBeVisible();
    await expect(page.getByText('Question 2 of 5')).toBeVisible();
    await openPortal(page, '/portal/decisions');
    await expect(decision(page, ASKED.name)).toContainText(CLIENT.name);

    // Another tab of the same browser is the same device: it has the answers, as a tab opened another day would.
    const other = await context.newPage();
    await quiet(other);
    await openPortal(other, '/portal/decisions');
    await expect(decision(other, ASKED.name)).toContainText(CLIENT.name);
    await expect(other.getByText('1 of 5 answered.')).toBeVisible();

    // Another browser is another device, as far as the portal can tell: it has none.
    const elsewhere = await browser.newContext({ baseURL });
    const stranger = await elsewhere.newPage();
    await quiet(stranger);
    await openPortal(stranger, '/portal/decisions');
    await expect(stranger.getByText('0 of 5 answered.')).toBeVisible();
    await elsewhere.close();
});

/**
 * For each part under the list that has another part after it: the space, in pixels, between the lowest
 * thing in it and the rule that starts the next part.
 */
const spaceUnderParts = (page: Page) =>
    page.locator('.portal-more').evaluateAll((parts) =>
        parts.slice(0, -1).map((part, index) => {
            const lowest = Math.max(...[...part.querySelectorAll('*')].map((inside) => inside.getBoundingClientRect().bottom));
            return Math.round(parts[index + 1].getBoundingClientRect().top - lowest);
        })
    );

for (const width of [390, 768, 1280, 2560]) {
    test(`each part under the list keeps clear of the next part's rule (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });

        // With nothing answered a part ends in a line of text.
        await openPortal(page, '/portal/decisions');
        await expect(page.getByText('There is nothing to send yet.')).toBeVisible();
        const empty = await spaceUnderParts(page);
        expect(empty).toHaveLength(2);
        for (const space of empty) expect(space).toBeGreaterThanOrEqual(16);

        // With answers a part ends in a button.
        await page.goto('/portal');
        await answerAll(page);
        await page.goto('/portal/decisions');
        await expect(page.getByRole('link', { name: 'Send by email' })).toBeVisible();
        const answered = await spaceUnderParts(page);
        expect(answered).toHaveLength(2);
        for (const space of answered) expect(space).toBeGreaterThanOrEqual(16);
    });
}

for (const width of [320, 390, 1280]) {
    test(`"Forget my answers" asks once and removes them from the device (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await answerAll(page);
        await openPortal(page, '/portal/decisions');
        await expect(page.getByText('5 of 5 answered.')).toBeVisible();
        await expect(page.getByText(PORTAL_KEPT)).toBeVisible();
        expect(await keptOnDevice(page)).toEqual(['xyian-portal:website']);
        await page.waitForLoadState('networkidle');
        const requests: string[] = [];
        page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));

        // Asking removes nothing, and "Keep them" leaves everything as it was.
        await button(page, 'Forget my answers').click();
        const ask = page.getByRole('group', { name: 'Remove all 5 answers from this device? This cannot be undone.' });
        await expect(ask).toBeFocused();
        expect(await pageWidth(page)).toBeLessThanOrEqual(width);
        expect(await axeViolations(page)).toEqual([]);
        await ask.getByRole('button', { name: 'Keep them', exact: true }).click();
        await expect(ask).toHaveCount(0);
        await expect(button(page, 'Forget my answers')).toBeFocused();
        await expect(decision(page, ASKED.name)).toContainText(CLIENT.name);

        await button(page, 'Forget my answers').click();
        await ask.getByRole('button', { name: 'Yes, remove them', exact: true }).click();
        await expect(page.getByRole('status').filter({ hasText: 'Your answers are removed from this device.' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'On this device', exact: true })).toBeFocused();
        await expect(page.getByText('0 of 5 answered.')).toBeVisible();
        for (const question of Object.values(ASKED)) {
            await expect(decision(page, question)).toContainText('No answer yet');
        }
        await expect(button(page, 'Forget my answers')).toHaveCount(0);
        await expect(page.getByText('Nothing is kept yet.')).toBeVisible();
        expect(await keptOnDevice(page)).toEqual([]);
        expect(carried(requests)).toEqual([]);
        expect(await axeViolations(page)).toEqual([]);

        // They are gone for good: a reload brings nothing back.
        await page.reload();
        await expect(page.locator('[data-portal][data-ready]')).toBeVisible();
        await expect(page.getByText('0 of 5 answered.')).toBeVisible();
    });
}

test('"Forget my answers" works from the keyboard alone', async ({ page }) => {
    await field(page, ASKED.name).fill(CLIENT.name);
    await saveAndContinue(page);
    await openPortal(page, '/portal/decisions');

    await button(page, 'Forget my answers').focus();
    await page.keyboard.press('Enter');
    const ask = page.getByRole('group', { name: 'Remove your answer from this device? This cannot be undone.' });
    await expect(ask).toBeFocused();
    await ask.getByRole('button', { name: 'Keep them', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(button(page, 'Forget my answers')).toBeFocused();

    await page.keyboard.press('Enter');
    await ask.getByRole('button', { name: 'Yes, remove them', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'On this device', exact: true })).toBeFocused();
    await expect(page.getByText('0 of 5 answered.')).toBeVisible();
});

test('"Send by email" opens the client\'s own mail with the answers, and the page sends nothing', async ({ page }) => {
    await openPortal(page, '/portal/decisions');
    // With nothing answered there is nothing to send.
    await expect(page.getByText('There is nothing to send yet.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Send by email', exact: true })).toHaveCount(0);

    await openPortal(page);
    await answerAll(page);
    await openPortal(page, '/portal/decisions');
    await page.waitForLoadState('networkidle');
    const requests: string[] = [];
    page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));

    await expect(page.getByText(/This opens your own mail app/)).toContainText('Nothing is sent until you press send there.');
    const mail = await mailLink(page);
    expect(mail.href.startsWith('mailto:')).toBe(true);
    expect(mail.to).toBe('support@xyian.com');
    expect(mail.fields).toEqual(['subject', 'body']);
    for (const [id, question] of Object.entries(ASKED)) {
        expect(mail.body).toContain(`${question}\r\n${CLIENT[id as keyof typeof CLIENT]}`);
    }
    // The link is the only place an answer goes: not the address, and not the network.
    for (const answer of Object.values(CLIENT)) {
        expect(decodeURIComponent(page.url())).not.toContain(answer);
    }
    expect(carried(requests)).toEqual([]);
});

test('nothing a client types can add a recipient to the mail', async ({ page }) => {
    const typed = 'Bread&cc=someone@example.com&bcc=other@example.com?subject=Changed';
    await field(page, ASKED.name).fill(typed);
    await saveAndContinue(page);
    await openPortal(page, '/portal/decisions');

    const mail = await mailLink(page);
    expect(mail.to).toBe('support@xyian.com');
    expect(mail.fields).toEqual(['subject', 'body']);
    expect(mail.body).toContain(typed);
});

test('answers too long for a mail link are asked for as the file instead', async ({ page }) => {
    await field(page, ASKED.name).fill(CLIENT.name);
    await saveAndContinue(page);
    await button(page, 'Skip for now').click();
    await field(page, ASKED.customers).fill('Families nearby. '.repeat(35));
    await saveAndContinue(page);
    await button(page, 'Skip for now').click();
    await field(page, ASKED.more).fill('We open in March. '.repeat(55));
    await saveAndContinue(page);
    await openPortal(page, '/portal/decisions');

    await expect(
        page.getByText('Your answers are too long for a mail link. Download the Markdown file and attach it to the message.')
    ).toBeVisible();
    const mail = await mailLink(page);
    expect(mail.href.length).toBeLessThanOrEqual(1900);
    expect(mail.body).toContain('My answers are in the attached file.');
    expect(mail.body).not.toContain('Families nearby');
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

// The heading changes size at 768px, and a scrollbar takes the window under that. If the new size lands a
// frame late, the two chase each other without end. It shows in WebKit, which draws the scrollbar.
test('the question page holds still where it is about as tall as the window (768px)', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 600 });
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let height = tall - 12; height <= tall + 12; height += 2) {
        await page.setViewportSize({ width: 768, height });
        const widths = await page.evaluate(async () => {
            const frame = () => new Promise(requestAnimationFrame);
            for (let i = 0; i < 5; i++) await frame();
            const seen = new Set<number>();
            for (let i = 0; i < 12; i++) {
                await frame();
                seen.add(document.documentElement.clientWidth);
            }
            return [...seen];
        });
        expect(widths, `the page's width in a window ${height}px high`).toHaveLength(1);
    }
});

test('nothing leaves the page, and no answer reaches the address or the title', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    const requests: string[] = [];
    page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
    // What the page asked for that could carry something away: see `carried`.
    const sent = () => carried(requests);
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
    await expect(page.getByText(PORTAL_KEPT)).toBeVisible();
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

    const controls = page.locator('.portal a, .portal button, .portal label.idea-choice, .portal textarea, .portal input:not([type="radio"])');
    const bigEnough = async () => {
        for (const box of await controls.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON()))) {
            // A finger, not a pointer: 44px, the size the portal's document names.
            expect(Math.min(box.width, box.height), JSON.stringify(box)).toBeGreaterThanOrEqual(44);
        }
    };
    await expect(page.getByRole('link', { name: 'Send by email', exact: true })).toBeVisible();
    await bigEnough();

    // The step that asks before forgetting, by touch.
    await button(page, 'Forget my answers').tap();
    await expect(button(page, 'Yes, remove them')).toBeVisible();
    await bigEnough();
    await button(page, 'Yes, remove them').tap();
    await expect(page.getByText('0 of 5 answered.')).toBeVisible();
    await bigEnough();
    await context.close();
});
