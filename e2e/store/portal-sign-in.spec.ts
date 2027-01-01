import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { SIGN_IN, STAND_IN, acceptInvitation, openPortal, passwordField, quiet } from './portal';

// Sign-in to the client portal. Which tests run follows the build: see SIGN_IN in ./portal.

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const address = (page: Page) => page.getByRole('textbox', { name: 'Email address', exact: true });
const said = (page: Page) => page.locator('.portal-sign-in [role="status"]');
const signedIn = (page: Page) => page.getByText(`Signed in as ${STAND_IN.name}.`);
const signInHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'Sign in to your portal' });
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);
const nextControl = (browser: string) => (browser === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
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
const signIn = async (page: Page, email: string, password: string) => {
    await address(page).fill(email);
    await passwordField(page).fill(password);
    await button(page, 'Sign in').click();
};
const signOut = async (page: Page) => {
    await button(page, 'Sign out').click();
    await expect(signInHeading(page)).toBeVisible();
};

test.beforeEach(async ({ page }) => {
    await quiet(page);
});

test('the build has the sign-in this run expects', async ({ page }) => {
    await page.goto('/portal');
    await expect(page.locator('main.portal')).toHaveAttribute('data-sign-in', SIGN_IN);
});

test.describe('with sign-in on', () => {
    test.skip(SIGN_IN !== 'standin', 'This build opens the portal without sign-in.');

    test('nobody gets to a portal page without signing in', async ({ page }) => {
        for (const portalPage of ['/portal', '/portal/decisions']) {
            await page.goto(portalPage);
            await expect(signInHeading(page)).toBeVisible();
            // The address of sign-in keeps the page that was asked for, unless it is the first one.
            const asked = portalPage === '/portal' ? '' : `?next=${encodeURIComponent(portalPage)}`;
            await expect(page).toHaveURL(new URL(`/portal/sign-in${asked}`, page.url()).href);
            await expect(page.locator('[data-portal]')).toHaveCount(0);
            await expect(page.getByRole('navigation', { name: 'Client portal' })).toHaveCount(0);
        }
    });

    for (const width of [320, 390, 1280]) {
        test(`a client follows the invitation, chooses a password, signs out and in again (${width}px)`, async ({
            page,
        }) => {
            await page.setViewportSize({ width, height: 800 });
            // The site's own sign-in address leads to the portal's.
            await page.goto('/login');
            await expect(page).toHaveURL(/\/portal\/sign-in$/);
            await expect(signInHeading(page)).toBeVisible();
            await expect(page.getByText('Demo: no mail is sent, and this sign-in keeps nobody out.')).toBeVisible();
            expect(await axeViolations(page)).toEqual([]);
            expect(await pageWidth(page)).toBeLessThanOrEqual(width);

            await page.getByRole('link', { name: 'Open the invitation' }).click();
            await expect(page.getByRole('heading', { level: 1, name: 'Choose a password' })).toBeVisible();
            await expect(address(page)).toHaveCount(0);

            await passwordField(page).fill('short');
            await button(page, 'Create my sign-in').click();
            await expect(said(page)).toHaveText('Use at least 8 characters.');
            await expect(passwordField(page)).toHaveAttribute('aria-invalid', 'true');
            expect(await axeViolations(page)).toEqual([]);
            expect(await pageWidth(page)).toBeLessThanOrEqual(width);

            await passwordField(page).fill(STAND_IN.password);
            await button(page, 'Create my sign-in').click();
            await expect(page).toHaveURL(/\/portal$/);
            await expect(signedIn(page)).toBeVisible();
            await page.getByRole('textbox', { name: 'What is your business called?' }).fill(STAND_IN.name);
            await button(page, 'Save and continue').click();
            await expect(page.getByText('Question 2 of 5')).toBeVisible();
            expect(await axeViolations(page)).toEqual([]);
            expect(await pageWidth(page)).toBeLessThanOrEqual(width);

            await signOut(page);
            await page.goto('/portal/decisions');
            await expect(signInHeading(page)).toBeVisible();

            // Signed out and asking for the decisions: signing in lands on them.
            await signIn(page, STAND_IN.email, STAND_IN.password);
            await expect(page).toHaveURL(/\/portal\/decisions$/);
            await expect(signedIn(page)).toBeVisible();
            // The answers are the tab's, as before: signing out does not throw them away.
            await expect(page.getByText('1 of 5 answered.')).toBeVisible();
        });
    }

    test('a wrong address and a wrong password read the same, and five wrong tries lock sign-in for 10 minutes', async ({
        page,
    }) => {
        await page.clock.install();
        await acceptInvitation(page);
        await signOut(page);

        await signIn(page, 'somebody@example.com', STAND_IN.password);
        await expect(said(page)).toHaveText('That did not work. Check the address and the password.');
        for (let tries = 2; tries <= 5; tries += 1) {
            await signIn(page, STAND_IN.email, `not-the-password-${tries}`);
            await expect(said(page)).toHaveText('That did not work. Check the address and the password.');
        }
        await signIn(page, STAND_IN.email, STAND_IN.password);
        await expect(said(page)).toHaveText('Too many tries. Wait 10 minutes, then try again.');
        // Still on sign-in, at the address that signing out left.
        await expect(page).toHaveURL(/\/portal\/sign-in\?signed=out$/);

        await page.clock.fastForward('10:30');
        await signIn(page, STAND_IN.email, STAND_IN.password);
        await expect(signedIn(page)).toBeVisible();
    });

    test('signing out says so, and a link to sign-in never leads away from the portal', async ({ page }) => {
        await acceptInvitation(page);
        await signOut(page);
        await expect(said(page)).toHaveText('You are signed out.');
        await expect(signInHeading(page)).toBeFocused();
        expect(await axeViolations(page)).toEqual([]);

        await page.goto(`/portal/sign-in?next=${encodeURIComponent('https://example.com/')}`);
        await signIn(page, STAND_IN.email, STAND_IN.password);
        await expect(signedIn(page)).toBeVisible();
        await expect(page).toHaveURL(/localhost:\d+\/portal$/);
    });

    test('an invitation works once', async ({ page }) => {
        await acceptInvitation(page);
        await signOut(page);

        await page.goto(STAND_IN.invitation);
        await passwordField(page).fill('another-password');
        await button(page, 'Create my sign-in').click();
        await expect(said(page)).toHaveText(
            'That invitation does not work. If you have chosen a password already, sign in.'
        );
        await page.locator('.portal-sign-in').getByRole('link', { name: 'Sign in', exact: true }).click();
        await signIn(page, STAND_IN.email, 'another-password');
        await expect(said(page)).toHaveText('That did not work. Check the address and the password.');
        await signIn(page, STAND_IN.email, STAND_IN.password);
        await expect(signedIn(page)).toBeVisible();
    });

    test('the sign-in page is kept out of search results', async ({ page }) => {
        await page.goto('/portal/sign-in');
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
        expect(await page.title()).toMatch(/^Sign in/);
    });

    test('a reload keeps a client signed in, and another tab is nobody', async ({ page, context }) => {
        await acceptInvitation(page);
        await page.reload();
        await expect(signedIn(page)).toBeVisible();

        const other = await context.newPage();
        await quiet(other);
        await other.goto('/portal');
        await expect(signInHeading(other)).toBeVisible();
    });

    test('signing out leaves the answers on the device, and says nothing of them to nobody', async ({ page }) => {
        await acceptInvitation(page);
        await page.getByRole('textbox', { name: 'What is your business called?', exact: true }).fill('Example Bakery');
        await button(page, 'Save and continue').click();
        await expect(page.getByText('Question 2 of 5')).toBeVisible();

        await signOut(page);
        // Signed out, no page of the portal shows an answer.
        await page.goto('/portal/decisions');
        await expect(signInHeading(page)).toBeVisible();
        await expect(page.getByText('Example Bakery', { exact: true })).toHaveCount(0);

        await signIn(page, STAND_IN.email, STAND_IN.password);
        await expect(signedIn(page)).toBeVisible();
        await page.goto('/portal/decisions');
        await expect(page.locator('[data-portal][data-ready]')).toBeVisible();
        await expect(page.getByText('1 of 5 answered.')).toBeVisible();
    });

    test('somebody who is signed in is taken from sign-in to the portal', async ({ page }) => {
        await acceptInvitation(page);
        await page.goto('/portal/sign-in');
        await expect(page).toHaveURL(/\/portal$/);
        await expect(signedIn(page)).toBeVisible();
    });

    test('sign-in works from the keyboard alone', async ({ page, browserName }) => {
        await page.goto(STAND_IN.invitation);
        await passwordField(page).focus();
        await page.keyboard.type(STAND_IN.password);
        await page.keyboard.press('Enter');
        await expect(signedIn(page)).toBeVisible();

        await button(page, 'Sign out').focus();
        await page.keyboard.press('Enter');
        await expect(signInHeading(page)).toBeVisible();

        await address(page).focus();
        await page.keyboard.type(STAND_IN.email);
        await page.keyboard.press(nextControl(browserName));
        await expect(passwordField(page)).toBeFocused();
        await page.keyboard.type(STAND_IN.password);
        await page.keyboard.press(nextControl(browserName));
        await expect(page.getByRole('checkbox', { name: 'Show password' })).toBeFocused();
        await page.keyboard.press('Space');
        await expect(passwordField(page)).toHaveAttribute('type', 'text');
        await page.keyboard.press(nextControl(browserName));
        await expect(button(page, 'Sign in')).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(signedIn(page)).toBeVisible();
    });

    test('signing in sends nothing anywhere, and no password reaches an address', async ({ page, baseURL }) => {
        const requests: string[] = [];
        page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
        await acceptInvitation(page);
        await signOut(page);
        await signIn(page, STAND_IN.email, STAND_IN.password);
        await expect(signedIn(page)).toBeVisible();

        // Pages and their files, fetched from the site itself: nothing is posted, and nothing goes elsewhere.
        // One exception, which is not sign-in's doing: every page of the site asks for its analytics tag as
        // it loads, the portal's pages too. That is an open question in docs/client-portal.md, and the tag is
        // kept from the network here.
        const elsewhere = requests.filter(
            (request) =>
                !request.startsWith(`GET ${baseURL}/`) &&
                !/^GET (blob|data):/.test(request) &&
                !/^GET https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=[\w-]+$/.test(request)
        );
        expect(elsewhere).toEqual([]);
        expect(requests.filter((request) => request.includes(STAND_IN.password))).toEqual([]);
        expect(page.url()).not.toContain(STAND_IN.password);
    });

    test('sign-in works by touch, on controls big enough to hit', async ({ browser, baseURL }) => {
        const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
        const page = await context.newPage();
        await quiet(page);
        await page.goto('/portal/sign-in');
        await page.getByRole('link', { name: 'Open the invitation' }).tap();
        await passwordField(page).tap();
        await passwordField(page).fill(STAND_IN.password);
        await page.locator('label', { has: page.getByRole('checkbox', { name: 'Show password' }) }).tap();
        await expect(passwordField(page)).toHaveAttribute('type', 'text');
        await button(page, 'Create my sign-in').tap();
        await expect(signedIn(page)).toBeVisible();
        await button(page, 'Sign out').tap();
        await expect(signInHeading(page)).toBeVisible();

        for (const at of ['/portal/sign-in', STAND_IN.invitation]) {
            await page.goto(at);
            await expect(passwordField(page)).toBeVisible();
            const controls = page.locator('.portal a, .portal button, .portal input:not([type="checkbox"]), .portal label.portal-show');
            for (const box of await controls.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON()))) {
                expect(Math.min(box.width, box.height), JSON.stringify(box)).toBeGreaterThanOrEqual(44);
            }
        }
        await context.close();
    });
});

test.describe('with sign-in off', () => {
    test.skip(SIGN_IN !== 'off', 'This build asks for sign-in.');

    test('the portal opens with no sign-in, and offers none', async ({ page }) => {
        await openPortal(page);
        await expect(page).toHaveURL(/\/portal$/);
        await expect(button(page, 'Sign out')).toHaveCount(0);
        await expect(page.getByText(/keeps nobody out/)).toHaveCount(0);
        await openPortal(page, '/portal/decisions');
        await expect(page.getByRole('heading', { level: 1, name: 'Your decisions' })).toBeVisible();
    });

    test('the site\'s sign-in page is the one it always was, and the portal\'s leads to the portal', async ({ page }) => {
        await page.goto('/login');
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByRole('heading', { level: 1, name: 'XYS Client Portal' })).toBeVisible();
        await expect(page.getByLabel('XYS client token')).toBeVisible();
        await expect(page.locator('[data-sign-in-form]')).toHaveCount(0);

        await page.goto('/portal/sign-in');
        await expect(page).toHaveURL(/\/portal$/);
        await expect(page.locator('[data-portal][data-ready]')).toBeVisible();
    });
});
