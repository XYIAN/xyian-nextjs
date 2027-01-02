import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// What the portal's browser tests share. Not a test file: its name does not end in ".spec.ts".

/**
 * Which sign-in the build under test was made with: "standin" (as `npm run test:e2e:store` builds it),
 * "off" (as `npm run test:e2e:portal-open` does) or "codes" (as `npm run test:e2e:portal-codes` does). A run says which it expects, and one test holds the
 * build to it, so that a test is never skipped by mistake.
 */
export const SIGN_IN = process.env.E2E_PORTAL_SIGN_IN ?? 'standin';

/** The stand-in's made-up client. No real client is ever in a test. */
export const STAND_IN = {
    name: 'Example Bakery',
    email: 'client@example.com',
    invitation: '/portal/sign-in?invitation=example-invitation',
    password: 'bread-and-butter',
};

/** Keeps the site's analytics from the network. */
export const quiet = (page: Page) =>
    page.route(/googletagmanager\.com|google-analytics\.com/, (route) => route.fulfill({ status: 204, body: '' }));

/**
 * A file of the build under test, asked for by its whole address. Nothing can ride in such an address: one
 * with an answer in it names no file in the build.
 */
const ownFile = (request: string) => {
    const path = /^GET http:\/\/localhost:\d+\/_next\/static\/((?:[\w~-][\w.~-]*\/)*[\w~-][\w.~-]*)$/.exec(request)?.[1];
    return path !== undefined && existsSync(join('.next', 'static', path));
};

/**
 * Of the requests a page made, those that could carry something away. Left out are the ones that cannot:
 * a download made in the page reads its own data (`blob:`), Firefox fetches the site's icon again after a
 * move between pages, and a browser fetches one of the build's own files, a font or a script, whenever it
 * first needs it.
 */
export const carried = (requests: string[]) =>
    requests.filter((request) => !/^GET (blob:\S*|\S*\/icon\.png\?\S*)$/.test(request) && !ownFile(request));

export const passwordField = (page: Page) => page.getByLabel('Password', { exact: true });
const ready = (page: Page) => page.locator('[data-portal][data-ready]');

/** Follows the invitation, chooses a password and waits for the portal. */
export const acceptInvitation = async (page: Page, password = STAND_IN.password) => {
    await page.goto(STAND_IN.invitation);
    await passwordField(page).fill(password);
    await page.getByRole('button', { name: 'Create my sign-in', exact: true }).click();
    await expect(ready(page)).toBeVisible();
};

/**
 * Opens a portal page and waits until the answers kept in the tab have been read. In a build with
 * sign-in, a tab where nobody is signed in goes through the invitation first, as a client would.
 */
export const openPortal = async (page: Page, address = '/portal') => {
    await page.goto(address);
    if (SIGN_IN === 'standin') {
        const form = page.locator('[data-sign-in-form]');
        await expect(ready(page).or(form)).toBeVisible();
        if (await form.isVisible()) {
            await acceptInvitation(page);
            if (address !== '/portal') await page.goto(address);
        }
    }
    await expect(ready(page)).toBeVisible();
};

/** What the accessibility check finds against the page as it stands. */
export const axeViolations = async (page: Page) => {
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
