import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Lives here because, like the store, /showcase only exists in the build these tests use.

/** Opens the showcase and waits until it can be used. Before that, the board is inert and ignores input. */
const openShowcase = async (page: Page, address = '/showcase') => {
    await page.goto(address);
    await expect(page.locator('[inert] .idea')).toHaveCount(0);
};

/**
 * The first question's answers, the main part each one inks, and what the status line then says. Then
 * the parts of its finished mockup from the top down, how many places wait as blueprints after this
 * one answer, and its task: the group's name, what it says before and after the first pick.
 */
const KINDS = [
    {
        answer: /^See what I do/, kind: 'website', part: 'enquiry', says: 'A business website. The enquiry form is inked in.',
        parts: ['first-screen', 'cards', 'enquiry', 'prices'], waiting: 3,
        task: 'Try it: pick a topic', idle: 'Pick a topic to see a sample message.',
        done: 'Sample message: "Hello, I would like to ask about First visit." Nothing is sent.',
    },
    {
        answer: /^Pick a time/, kind: 'booking', part: 'time-picker', says: 'A booking site. The time picker is inked in.',
        parts: ['first-screen', 'cards', 'time-picker', 'prices'], waiting: 3,
        task: 'Try it: pick a time', idle: 'Pick a time to see a sample ticket.',
        done: 'Sample ticket: Mon 9:00. Nothing is booked.',
    },
    {
        answer: /^Shop my products/, kind: 'shop', part: 'basket', says: 'An online shop. The basket is inked in.',
        parts: ['first-screen', 'basket', 'prices'], waiting: 2,
        task: 'Try it: add to the basket', idle: 'The basket is empty.',
        done: '1 item in the basket. Sample total: $40.',
    },
    {
        answer: /^Check on their work/, kind: 'dashboard', part: 'work-queue', says: 'A web app or dashboard. The work queue is inked in.',
        parts: ['first-screen', 'work-queue', 'prices'], waiting: 2,
        task: 'Try it: tick a task', idle: '0 of 3 done.',
        done: '1 of 3 done.',
    },
] as const;
const [WEBSITE, BOOKING, SHOP] = KINDS;

/** One answer to each of the four questions, what it inks, and what the status line then says. */
const FOUR = [
    { question: 'What should someone be able to do first?', answer: BOOKING.answer, param: 'kind=booking', part: 'time-picker', says: BOOKING.says },
    { question: 'What do you work with?', answer: /^Health and movement/, param: 'subject=health', part: 'first-screen', says: 'Health and movement. The first screen is inked in. The card row is inked in.' },
    { question: 'What do customers ask you most?', answer: /^What does it cost/, param: 'ask=cost', part: 'prices', says: 'The price list is inked in.' },
    { question: 'How should it feel?', answer: /^Calm/, param: 'mood=calm', part: undefined, says: 'Colour mood: Calm.' },
] as const;
/** The address of that idea, and the parts it draws, from the top of the frame down. */
const FINISHED = `/showcase?${FOUR.map(({ param }) => param).join('&')}`;
const FINISHED_PARTS = [...BOOKING.parts];
/** The same idea as each kind of project. */
const finishedAs = (kind: string) => FINISHED.replace('kind=booking', `kind=${kind}`);
/** The task in the mockup, and the line in it that says what the last pick did. */
const taskGroup = (page: Page, name: string) => page.getByRole('group', { name, exact: true });
const taskResult = (page: Page, name: string) => taskGroup(page, name).locator('[aria-live="polite"]');
/**
 * What a task is done with: tick boxes in the work queue, buttons in the others. In a shop they are
 * "Add" and "Remove"; a product's name is a button too, and opens its card.
 */
const taskControls = (page: Page, { kind, task }: Pick<(typeof KINDS)[number], 'kind' | 'task'>) =>
    kind === 'dashboard'
        ? taskGroup(page, task).getByRole('checkbox')
        : taskGroup(page, task).getByRole('button', kind === 'shop' ? { name: /^(Add|Remove) / } : undefined);
/** The first thing to press in a task. */
const firstControl = (page: Page, kind: (typeof KINDS)[number]) => taskControls(page, kind).first();
/** One question at a time: the groups in the panel that asks. The mockup has a group of its own, the task. */
const asked = (page: Page) => page.locator('.idea-panel').locator('fieldset.idea-question, fieldset.idea-pieces');

const parts = (page: Page) =>
    page.locator('.idea-sketch [data-part]').evaluateAll((all) => all.map((part) => part.getAttribute('data-part')));
const swatch = (page: Page, number: number) => page.getByRole('button', { name: new RegExp(`^Question ${number}`) });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Opens a finished idea and goes deeper, to "What else should it do?". */
const openExtras = async (page: Page) => {
    await openShowcase(page, FINISHED);
    await swatch(page, 4).click();
    await button(page, 'Go a little deeper').click();
    await expect(page.getByRole('group', { name: 'What else should it do?' })).toBeVisible();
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
        await expect(status).toHaveText('Nothing here yet. Answer the question to start.');

        await openExtras(page);
        await page.getByRole('checkbox', { name: /^Bookings/ }).check();
        await expect(status).toHaveText('Bookings. No projects like it yet.');
        await expect(page.getByRole('heading', { name: 'Projects like it' })).toBeHidden();
        await page.getByRole('checkbox', { name: /^Payments/ }).check();
        // Payments is one of the four pieces that also add a sample part to the mockup.
        await expect(status).toHaveText('The sample receipt is added. Bookings, Payments. 1 project like it.');
        await expect(page.locator('.idea-matches li').first()).toHaveText(
            /XYIAN Photography\s*Payments · Coming Soon/i
        );
        await expect(page.locator('.idea-sketch__block')).toHaveText(['Bookings', 'Payments']);
        await expect(page.locator('.idea-sketch__block i').last()).toBeVisible();
        await expect(page.getByRole('link', { name: 'Email us this idea' })).toHaveAttribute(
            'href',
            /^mailto:support@xyian\.com\?.*Bookings.*Payments/
        );

        expect(await axeViolations(page)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

        await page.getByRole('button', { name: 'Start over' }).click();
        await expect(status).toContainText('Nothing here yet');
        await expect(page.getByRole('group', { name: FOUR[0].question })).toBeVisible();
    });
}

for (const width of [390, 768, 1280]) {
    test(`four answers finish the mockup, and each change is said in words (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const sketch = page.locator('.idea-sketch');

        for (const [index, { question, answer, part, says }] of FOUR.entries()) {
            // One question at a time.
            await expect(asked(page)).toHaveCount(1);
            await expect(page.getByRole('group', { name: question })).toBeVisible();
            await expect(swatch(page, index + 1)).toHaveAttribute('aria-current', 'step');
            await expect(button(page, 'Next')).toBeDisabled();
            await expect(sketch).not.toHaveAttribute('data-stage', 'finished');

            await page.getByRole('radio', { name: answer }).check();
            await expect(page.getByRole('status')).toHaveText(says);
            if (part) await expect(sketch.locator(`[data-part='${part}']`)).toBeInViewport({ ratio: 1 });
            await expect(swatch(page, index + 1)).toHaveAttribute('data-answered');
            if (index < FOUR.length - 1) await button(page, 'Next').click();
        }

        await expect(sketch).toHaveAttribute('data-stage', 'finished');
        await expect(sketch).toHaveAttribute('data-mood', 'calm');
        await expect(sketch.locator('.idea-blueprint')).toHaveCount(0);
        expect(await parts(page)).toEqual(FINISHED_PARTS);
        await expect(page).toHaveURL(FINISHED);
        expect(await axeViolations(page)).toEqual([]);

        // After question 4, and only then: see it, or answer a little more.
        await expect(button(page, 'Next')).toBeHidden();
        await expect(button(page, 'Go a little deeper')).toBeVisible();
        await button(page, 'See it now').click();
        await expect(page.getByRole('heading', { name: 'Your mockup is ready' })).toBeFocused();
        await expect(asked(page)).toHaveCount(0);
        await expect(page.locator('.idea-summary dd')).toHaveText([
            'Pick a time',
            'Health and movement',
            'What does it cost?',
            'Calm',
        ]);
        // Seen whole, also where it was small and pinned.
        const box = await sketch.boundingBox();
        expect(box!.width).toBeGreaterThanOrEqual(Math.min(width - 32, 300));
        await expect(sketch).toBeInViewport();

        expect(await axeViolations(page)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
}

for (const width of [320, 390, 768, 1280]) {
    test(`each kind of project has parts of its own, and says it is a sketch (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const lists: string[] = [];
        for (const { kind, parts: expected, task } of KINDS) {
            await openShowcase(page, finishedAs(kind));
            expect(await parts(page)).toEqual(expected);
            lists.push((await parts(page)).join(' '));
            // Outside the frame, so it is not taken for a part of the customer's site.
            const label = page.locator('.idea-frame').getByText('Interactive sketch', { exact: true });
            await expect(label).toBeVisible();
            await expect(page.locator('.idea-sketch').getByText('Interactive sketch')).toHaveCount(0);
            // Shown whole: every part in words, with its task ready to try.
            for (const part of expected) {
                await expect(page.locator(`.idea-sketch [data-part='${part}'] .idea-live`)).toBeVisible();
            }
            await expect(taskGroup(page, task)).toBeVisible();
            await expect(page.locator(".idea-sketch [data-part='prices']")).toContainText('Sample prices');
            expect(await axeViolations(page)).toEqual([]);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        }
        expect(new Set(lists).size).toBe(KINDS.length);
    });
}

for (const kind of KINDS) {
    test(`the task of ${kind.kind} works with a pointer and from the keyboard, can be undone, and sends nothing`, async ({
        page,
    }) => {
        await openShowcase(page, finishedAs(kind.kind));
        // Once the page has finished loading, anything it asks for would be the task's doing.
        await page.waitForLoadState('networkidle');
        const sent: string[] = [];
        page.on('request', (request) => sent.push(request.url()));
        const result = taskResult(page, kind.task);
        const control = firstControl(page, kind);
        await expect(result).toHaveText(kind.idle);

        // With a pointer: once to do it, once more to undo it.
        await control.click();
        await expect(result).toHaveText(kind.done);
        await firstControl(page, kind).click();
        await expect(result).toHaveText(kind.idle);

        // From the keyboard, with focus that can be seen.
        await firstControl(page, kind).focus();
        await page.keyboard.press('Space');
        await expect(result).toHaveText(kind.done);
        await expect(firstControl(page, kind)).toBeFocused();
        expect(await axeViolations(page)).toEqual([]);
        await page.keyboard.press('Space');
        await expect(result).toHaveText(kind.idle);

        // Nothing left the page, and the idea's address is as it was.
        await expect(page).toHaveURL(finishedAs(kind.kind));
        expect(sent).toEqual([]);
    });
}

test('each task works by touch, on controls large enough for a finger', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    for (const kind of KINDS) {
        await openShowcase(page, finishedAs(kind.kind));
        for (const control of await taskControls(page, kind).all()) {
            // A tick box is small; its label, which is what a finger lands on, is not.
            const target = kind.kind === 'dashboard' ? control.locator('xpath=ancestor::label') : control;
            const box = await target.boundingBox();
            expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(24);
        }
        await firstControl(page, kind).tap();
        await expect(taskResult(page, kind.task)).toHaveText(kind.done);
        await firstControl(page, kind).tap();
        await expect(taskResult(page, kind.task)).toHaveText(kind.idle);
    }
    await context.close();
});

test('the first screen leads to the task, and the task keeps its pick while other answers change', async ({ page }) => {
    await openShowcase(page, FINISHED);
    await page.locator(".idea-sketch [data-part='first-screen']").getByRole('button').click();
    await expect(taskGroup(page, BOOKING.task)).toBeFocused();

    await firstControl(page, BOOKING).click();
    await expect(taskResult(page, BOOKING.task)).toHaveText(BOOKING.done);
    // Another colour mood: the same mockup, the same pick. "See it now" shows it whole again on a phone.
    await swatch(page, 4).click();
    await page.getByRole('radio', { name: /^Warm/ }).check();
    await button(page, 'See it now').click();
    await expect(taskResult(page, BOOKING.task)).toHaveText(BOOKING.done);
    // Another kind of project: a new task, with nothing picked.
    await swatch(page, 1).click();
    await page.getByRole('radio', { name: SHOP.answer }).check();
    await button(page, 'See it now').click();
    await expect(taskResult(page, SHOP.task)).toHaveText(SHOP.idle);
});

test('the sample words follow the subject, and made-up reviews and tickets are marked', async ({ page }) => {
    await openShowcase(page, '/showcase?kind=shop&subject=food&ask=example&mood=warm');
    const sketch = page.locator('.idea-sketch');
    await expect(sketch.locator("[data-part='first-screen']")).toContainText('Fresh every morning');
    await expect(taskControls(page, SHOP)).toHaveText(['Add', 'Add', 'Add']);
    await expect(firstControl(page, SHOP)).toHaveAccessibleName('Add Sourdough loaf');
    await expect(sketch.locator("[data-part='examples']")).toContainText('Sample review');

    await swatch(page, 2).click();
    await page.getByRole('radio', { name: /^Creative work/ }).check();
    await button(page, 'See it now').click();
    await expect(sketch.locator("[data-part='first-screen']")).toContainText('Made by hand');
    await expect(firstControl(page, SHOP)).toHaveAccessibleName('Add Portrait session');
});

test('on a phone the mockup is a small drawing while a question is open, and can be tried once it is shown whole', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openShowcase(page, FINISHED);
    await expect(taskGroup(page, BOOKING.task)).toBeVisible();

    await swatch(page, 2).click();
    const sketch = page.locator('.idea-sketch');
    // Small and pinned: drawings only. Nothing in it takes focus or is read out.
    await expect(sketch.locator('.idea-drawing')).toHaveCount(FINISHED_PARTS.length);
    for (const drawing of await sketch.locator('.idea-drawing').all()) await expect(drawing).toBeVisible();
    await expect(sketch.locator('.idea-live').filter({ visible: true })).toHaveCount(0);
    await expect(taskGroup(page, BOOKING.task)).toHaveCount(0);
    await expect(page.getByText('Interactive sketch')).toBeHidden();
    expect(await axeViolations(page)).toEqual([]);

    await button(page, 'See it now').click();
    await expect(taskGroup(page, BOOKING.task)).toBeVisible();
    await expect(sketch.locator('.idea-drawing').filter({ visible: true })).toHaveCount(0);
});

test('the owner can see the whole mockup as a blueprint or inked, and a visitor is not offered it', async ({ page }) => {
    const view = page.getByRole('group', { name: "Owner's view" });
    await expect(view).toHaveCount(0);
    await openShowcase(page, FINISHED);
    await expect(view).toHaveCount(0);

    // Asked for in the address. It is no part of the idea, so the address drops it at the next answer.
    await openShowcase(page, `${FINISHED}&stage=blueprint`);
    const sketch = page.locator('.idea-sketch');
    await expect(view.getByRole('button', { name: 'All blueprint' })).toHaveAttribute('aria-pressed', 'true');
    await expect(sketch).toHaveAttribute('data-stage', 'blueprint');
    await expect(sketch.locator('[data-part]')).toHaveCount(0);
    await expect(sketch.locator('.idea-blueprint')).toHaveCount(FINISHED_PARTS.length);
    await expect(taskGroup(page, BOOKING.task)).toHaveCount(0);
    expect(await axeViolations(page)).toEqual([]);

    await view.getByRole('button', { name: 'All inked' }).click();
    await expect(sketch).toHaveAttribute('data-stage', 'finished');
    expect(await parts(page)).toEqual(FINISHED_PARTS);

    // A mockup with one answer: inked, it shows every part its kind has.
    await openShowcase(page, '/showcase?kind=website&stage=inked');
    expect(await parts(page)).toEqual(['first-screen', 'cards', 'enquiry']);
    await view.getByRole('button', { name: 'As answered' }).click();
    expect(await parts(page)).toEqual(['enquiry']);
    await page.getByRole('radio', { name: /^Homes and gardens/ }).check();
    await expect(page).toHaveURL('/showcase?kind=website&subject=homes');
    await expect(view).toBeVisible();
});

test('a swatch returns to its question and keeps the other answers', async ({ page }) => {
    await openShowcase(page, FINISHED);
    await expect(page.getByRole('heading', { name: 'Your mockup is ready' })).toBeVisible();
    await expect(swatch(page, 1)).toHaveAccessibleName('Question 1: Pick a time');

    await swatch(page, 1).click();
    await expect(page.getByRole('group', { name: FOUR[0].question })).toBeVisible();
    await expect(page.getByRole('radio', { name: BOOKING.answer })).toBeChecked();
    await expect(page.getByRole('radio', { name: BOOKING.answer })).toBeFocused();

    // The same products become a shop: the other three answers stay.
    await page.getByRole('radio', { name: SHOP.answer }).check();
    await expect(page.getByRole('status')).toHaveText(SHOP.says);
    expect(await parts(page)).toEqual(SHOP.parts);
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-mood', 'calm');
    await expect(page).toHaveURL(FINISHED.replace('kind=booking', 'kind=shop'));
    await expect(swatch(page, 1)).toHaveAccessibleName('Question 1: Shop my products');
    await expect(swatch(page, 3)).toHaveAccessibleName('Question 3: What does it cost?');

    // Nothing is left to ask, so the way on is the same as after question 4.
    await button(page, 'See it now').click();
    await expect(page.getByRole('heading', { name: 'Your mockup is ready' })).toBeVisible();
});

test('the same answers build the same mockup, whatever order they are given in', async ({ page }) => {
    // Last question first.
    for (const number of [4, 2, 3, 1]) {
        const { question, answer } = FOUR[number - 1];
        await swatch(page, number).click();
        await expect(page.getByRole('group', { name: question })).toBeVisible();
        await page.getByRole('radio', { name: answer }).check();
    }
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-stage', 'finished');
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-mood', 'calm');
    expect(await parts(page)).toEqual(FINISHED_PARTS);
    await expect(page).toHaveURL(FINISHED);
});

test('going deeper adds two questions, and neither has to be answered', async ({ page }) => {
    await openExtras(page);
    await expect(page.getByRole('checkbox')).toHaveCount(8);
    await page.getByRole('checkbox', { name: /^Blog/ }).check();
    await button(page, 'Next').click();

    const pages = page.getByRole('group', { name: 'How many pages?' });
    await expect(pages).toBeVisible();
    await expect(page.locator('.idea-sketch__tabs')).toHaveCount(0);
    await pages.getByRole('radio', { name: /^A few pages/ }).check();
    await expect(page.getByRole('status')).toHaveText('A few pages.');
    await expect(page.locator('.idea-sketch__tabs > *')).toHaveCount(3);
    await expect(page).toHaveURL(`${FINISHED}&pages=few&with=blog`);
    await expect(button(page, 'Next')).toBeHidden();
    await button(page, 'See it now').click();
    await expect(page.getByRole('heading', { name: 'Your mockup is ready' })).toBeFocused();
    await expect(page.locator('.idea-summary dd')).toHaveText([
        'Pick a time',
        'Health and movement',
        'What does it cost?',
        'Calm',
        'Blog',
        'A few pages',
    ]);

    // Both can be passed by.
    await openExtras(page);
    await button(page, 'Next').click();
    await button(page, 'See it now').click();
    await expect(page.getByRole('heading', { name: 'Your mockup is ready' })).toBeVisible();
    await expect(page).toHaveURL(FINISHED);
});

test('the four questions work from the keyboard, and focus follows each step', async ({ page, browserName }) => {
    await page.getByRole('radio', { name: WEBSITE.answer }).focus();
    for (const [index, { question }] of FOUR.entries()) {
        const first = page.getByRole('group', { name: question }).getByRole('radio').first();
        await expect(first).toBeFocused();
        await page.keyboard.press('Space');
        await expect(first).toBeChecked();
        await page.keyboard.press(nextControl(browserName));
        if (index === FOUR.length - 1) break;
        await expect(button(page, 'Next')).toBeFocused();
        await page.keyboard.press('Enter');
    }
    await expect(button(page, 'See it now')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Your mockup is ready' })).toBeFocused();
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-stage', 'finished');
});

for (const width of [390, 768, 1280]) {
    test(`each answer inks the main part of its kind (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const sketch = page.locator('.idea-sketch');
        await expect(sketch).toHaveAttribute('data-stage', 'blueprint');
        // A place for each part, as dashed lines.
        await expect(sketch.locator('.idea-blueprint')).toHaveCount(3);
        for (const place of await sketch.locator('.idea-blueprint').all()) {
            await expect(place).toBeInViewport({ ratio: 1 });
        }
        await expect(sketch.locator('[data-part]')).toHaveCount(0);

        for (const { answer, kind, part, says, waiting } of KINDS) {
            await page.getByRole('radio', { name: answer }).check();
            // One part at a time: a new answer takes the last one's place.
            await expect(sketch.locator('[data-part]')).toHaveAttribute('data-part', part);
            await expect(sketch.locator('[data-part]')).toBeInViewport({ ratio: 1 });
            // The kind lays out the frame: the places that wait for the other answers.
            await expect(sketch.locator('.idea-blueprint')).toHaveCount(waiting);
            await expect(page.getByRole('status')).toHaveText(says);
            await expect(page).toHaveURL(`/showcase?kind=${kind}`);
        }

        expect(await axeViolations(page)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
}

test('an answer can be given by touch', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await openShowcase(page);
    await page.getByRole('radio', { name: BOOKING.answer }).tap();
    await expect(page.getByRole('radio', { name: BOOKING.answer })).toBeChecked();
    await expect(page.locator(`.idea-sketch [data-part='${BOOKING.part}']`)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('status')).toHaveText(BOOKING.says);
    await context.close();
});

test('the question works from the keyboard', async ({ page }) => {
    await page.getByRole('radio', { name: WEBSITE.answer }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('status')).toHaveText(WEBSITE.says);

    // Arrow keys move through the answers, and the mockup follows.
    await page.keyboard.press('ArrowDown');
    const next = page.getByRole('radio', { name: BOOKING.answer });
    await expect(next).toBeFocused();
    await expect(next).toBeChecked();
    await expect(page.getByRole('status')).toHaveText(BOOKING.says);
    await expect(page.locator('.idea-sketch [data-part]')).toHaveAttribute('data-part', BOOKING.part);

    // The chosen answer shows a tick, and the focused one an outline.
    const tile = page.locator('.idea-choice').filter({ has: next });
    expect(
        await tile.evaluate((el) => [getComputedStyle(el, '::after').content, getComputedStyle(el).outlineStyle])
    ).toEqual([expect.stringContaining('✓'), 'solid']);
});

test('a part inks in, and is simply there when the visitor asked for less motion', async ({ page }) => {
    const shapes = async () => {
        await openShowcase(page);
        await page.getByRole('radio', { name: SHOP.answer }).check();
        // What is in view of the part: its words where there is room, its small drawing where there is not.
        return page
            .locator('.idea-sketch [data-part] :is(.idea-live, .idea-drawing) > *')
            .filter({ visible: true })
            .evaluateAll((all) =>
                [...new Set(all.map((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).opacity}`))]
            );
    };
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await shapes()).toEqual(['none 1']);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect((await shapes()).every((shape) => shape.startsWith('fx-ink '))).toBe(true);
    // It comes to rest: nothing is left moving.
    await expect
        .poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length))
        .toBe(0);
});

test('a link brings back the same mockup, and an answer it does not know is ignored', async ({ page }) => {
    await openShowcase(page, `/showcase?kind=${SHOP.kind}&with=blog`);
    // It opens at the first question that still has no answer.
    await expect(swatch(page, 1)).toHaveAccessibleName('Question 1: Shop my products');
    await expect(page.getByRole('group', { name: FOUR[1].question })).toBeVisible();
    await expect(page.locator('.idea-sketch [data-part]')).toHaveAttribute('data-part', SHOP.part);
    await expect(page.getByRole('status')).toContainText(`${SHOP.says} Blog.`);

    await openShowcase(page, '/showcase?kind=nope&with=blog');
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-stage', 'blueprint');
    await expect(page.getByRole('status')).toContainText('Blog.');
    await page.getByRole('radio', { name: BOOKING.answer }).check();
    await expect(page).toHaveURL(`/showcase?kind=${BOOKING.kind}&with=blog`);

    // A finished idea opens finished, with everything in it said once.
    await openShowcase(page, `${FINISHED}&pages=many&with=blog`);
    await expect(page.getByRole('heading', { name: 'Your mockup is ready' })).toBeVisible();
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-stage', 'finished');
    expect(await parts(page)).toEqual(FINISHED_PARTS);
    await expect(page.locator('.idea-sketch__tabs > *')).toHaveCount(5);
    await expect(page.getByRole('status')).toContainText(
        `${FOUR.map(({ says }) => says).join(' ')} Lots of pages. Blog.`
    );
});

test('an answer alone can be sent and shared, and Start over clears it', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeHidden();
    await page.getByRole('radio', { name: BOOKING.answer }).check();
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Email us this idea' })).toHaveAttribute(
        'href',
        /^mailto:support@xyian\.com\?.*a%20booking%20site/
    );

    await page.getByRole('button', { name: 'Start over' }).click();
    await expect(page).toHaveURL('/showcase');
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-stage', 'blueprint');
    await expect(page.getByRole('status')).toContainText('Nothing here yet');
});

// Safari on a Mac skips checkboxes, buttons and links with Tab unless the visitor changes a setting.
// Option+Tab reaches them by default.
const nextControl = (browser: string) =>
    browser === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';

test('the pieces work from the keyboard', async ({ page, browserName }) => {
    await openExtras(page);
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

test('a surprise answers all four questions, picks three pieces and shows the result', async ({ page }) => {
    await page.getByRole('button', { name: 'Surprise me' }).click();
    await expect(page.getByRole('heading', { name: 'Your mockup is ready' })).toBeFocused();
    await expect(page.locator('.idea-step[data-answered]')).toHaveCount(4);
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-stage', 'finished');
    await expect(page.locator('.idea-sketch .idea-blueprint')).toHaveCount(0);
    expect((await parts(page)).length).toBeGreaterThanOrEqual(3);
    await expect(page.locator('.idea-sketch__block')).toHaveCount(3);
    await expect(page).toHaveURL(/\/showcase\?kind=\w+&subject=\w+&ask=\w+&mood=\w+&with=[\w-]+,[\w-]+,[\w-]+$/);
    await expect(page.getByRole('status')).toContainText('is inked in.');

    // The pieces it picked are ticked where they are asked about.
    await swatch(page, 4).click();
    await button(page, 'Go a little deeper').click();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(3);
});

test('pieces drop into place, unless the visitor asked for less motion', async ({ page }) => {
    const animation = async () => {
        await openExtras(page);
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
        await openExtras(page);
        await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
        for (const piece of await page.getByRole('checkbox').all()) await piece.check();

        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const [pieces, result] = await Promise.all(
            ['.idea-pieces', '.idea-result'].map((part) => page.locator(part).boundingBox())
        );
        const beside = pieces!.x + pieces!.width <= result!.x;
        const below = pieces!.y + pieces!.height <= result!.y;
        expect(beside || below).toBe(true);

        // The questions too: none of them, and neither the swatches, runs off the side.
        for (const number of [1, 2, 3, 4]) {
            await swatch(page, number).click();
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        }
    });
}

for (const width of [320, 390]) {
    test(`on a phone, every pick is seen to land (${width}px)`, async ({ page, browserName }) => {
        await page.setViewportSize({ width, height: 700 });
        await openExtras(page);
        const pieces = await page.getByRole('checkbox').all();
        for (const [index, piece] of pieces.entries()) {
            // Going deeper puts focus on the first piece. The keyboard moves on from there, as a visitor would.
            if (index > 0) await page.keyboard.press(nextControl(browserName));
            await expect(piece).toBeFocused();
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
    await openExtras(page);
    await page.getByRole('checkbox', { name: /^AI help/ }).check();
    await page.getByRole('checkbox', { name: /^Bookings/ }).check();
    await expect(page).toHaveURL(`${FINISHED}&with=ai,bookings`);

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
    expect(await parts(friend)).toEqual(FINISHED_PARTS);
    await expect(friend.locator('.idea-sketch__block')).toHaveText(['AI help', 'Bookings']);
    await friend.close();

    // The message goes when the idea changes, and doesn't come back with it.
    await page.getByRole('checkbox', { name: /^Blog/ }).check();
    await expect(page.getByText('Link copied.')).toBeHidden();
    await page.getByRole('checkbox', { name: /^Blog/ }).uncheck();
    await expect(page).toHaveURL(`${FINISHED}&with=ai,bookings`);
    await expect(page.getByText('Link copied.')).toBeHidden();
    await page.getByRole('button', { name: 'Start over' }).click();
    await expect(page).toHaveURL('/showcase');
});

test('a link with unknown pieces still opens, and Back leaves the page', async ({ page }) => {
    await page.goto('/privacy');
    // A link from before there were questions holds pieces only. They are kept while the questions are asked.
    await openShowcase(page, '/showcase?with=nope,blog');
    await expect(page.getByRole('status')).toContainText('Blog.');
    await expect(page.locator('.idea-sketch__block')).toHaveText(['Blog']);
    await page.getByRole('radio', { name: BOOKING.answer }).check();
    await expect(page).toHaveURL('/showcase?kind=booking&with=blog');
    await page.goBack();
    await expect(page).toHaveURL('/privacy');
});

for (const [reason, hasClipboard] of [
    ['the browser refuses', true],
    ['there is no clipboard, as on plain http', false],
] as const) {
    test(`it says so when the link cannot be copied: ${reason}`, async ({ page }) => {
        await page.getByRole('radio', { name: BOOKING.answer }).check();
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

// The name and the colour mood: what a visitor changes by hand once the questions are done.

const NAME = 'Example Bakery';
const MOODS = ['Calm', 'Fresh', 'Warm', 'Soft'] as const;
const nameField = (page: Page) => page.getByRole('textbox', { name: 'Business name' });
const moodGroup = (page: Page) => page.getByRole('radiogroup', { name: 'Colour mood' });
const brand = (page: Page) => page.locator('.idea-sketch .idea-sketch__brand');
/** Where every part of the mockup sits and how large it is, and the colours the window is drawn in. */
const drawing = (page: Page) =>
    page.locator('.idea-sketch').evaluate((sketch) => {
        const box = (el: Element) => {
            const { x, y, width, height } = el.getBoundingClientRect();
            const top = sketch.getBoundingClientRect();
            return [x - top.x, y - top.y, width, height].map((n) => Math.round(n * 10) / 10).join(' ');
        };
        const look = getComputedStyle(sketch);
        // What is not drawn has no box: the small drawings wait, unseen, for the pinned mockup.
        const seen = [...sketch.querySelectorAll('[data-part], [data-part] *')].filter((el) => el.getClientRects().length > 0);
        return {
            boxes: [box(sketch), ...seen.map(box)],
            words: sketch.textContent,
            window: look.backgroundColor,
            ink: getComputedStyle(sketch.querySelector('.idea-button') ?? sketch).backgroundColor,
            font: `${look.fontFamily} ${look.fontSize}`,
        };
    });

for (const width of [320, 390, 768, 1280]) {
    test(`a typed name shows in the mockup and stays out of the address, the link and the email (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        // Nothing to tune until the questions are done.
        await expect(nameField(page)).toBeHidden();
        await expect(moodGroup(page)).toBeHidden();

        await openShowcase(page, FINISHED);
        await expect(brand(page)).toBeHidden();
        await nameField(page).fill(NAME);
        await expect(brand(page)).toHaveText(NAME);
        await expect(nameField(page)).toHaveAccessibleDescription(/not in the link/i);

        await expect(page).toHaveURL(FINISHED);
        await page.evaluate(() => {
            navigator.clipboard.writeText = async (text) => void document.body.setAttribute('data-copied', text);
        });
        await button(page, 'Copy link').click();
        await expect(page.locator('body')).toHaveAttribute('data-copied', page.url());
        const email = await page.getByRole('link', { name: 'Email us this idea' }).getAttribute('href');
        for (const out of [page.url(), await page.title(), decodeURIComponent(email!)]) {
            expect(out).not.toMatch(/example|bakery/i);
        }
        // The status line says what answers did, not what is typed.
        await expect(page.getByRole('status')).not.toContainText(NAME);

        expect(await axeViolations(page)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
}

test('a reload forgets the name, and nothing about it is kept in the browser or sent', async ({ page, context }) => {
    await openShowcase(page, FINISHED);
    const sent: string[] = [];
    page.on('request', (request) => sent.push(`${request.url()} ${request.postData() ?? ''}`));
    await nameField(page).fill(NAME);
    await expect(brand(page)).toHaveText(NAME);

    expect(await page.evaluate(() => [window.localStorage.length, window.sessionStorage.length])).toEqual([0, 0]);
    expect((await context.cookies()).filter(({ value }) => /example|bakery/i.test(decodeURIComponent(value)))).toEqual([]);
    expect(sent.filter((request) => /example|bakery/i.test(decodeURIComponent(request)))).toEqual([]);

    await page.reload();
    await expect(page.locator('[inert] .idea')).toHaveCount(0);
    await expect(nameField(page)).toHaveValue('');
    await expect(brand(page)).toBeHidden();
    // The answers are in the address, so they are still there.
    expect(await parts(page)).toEqual(FINISHED_PARTS);
});

/**
 * The boxes of one drawing that are not where the other has them. Firefox lays out in sixtieths of a
 * pixel, so a box can sit exactly on a rounding edge and read 126 in one mood and 126.1 in the next.
 * A fifth of a pixel is allowed; a part that moved or grew is far more than that.
 */
const movedBoxes = (one: string[], other: string[]) =>
    one.length !== other.length
        ? [`${one.length} boxes against ${other.length}`]
        : one.filter((box, at) => {
              const there = other[at].split(' ').map(Number);
              return box.split(' ').some((n, i) => Math.abs(Number(n) - there[i]) > 0.2);
          });

for (const width of [390, 1280]) {
    test(`a colour mood changes the colours and nothing else (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await openShowcase(page, FINISHED);
        await nameField(page).fill(NAME);
        await expect(moodGroup(page).getByRole('radio')).toHaveCount(MOODS.length);
        await expect(moodGroup(page).getByRole('radio', { name: 'Calm' })).toBeChecked();

        const seen = [];
        for (const mood of MOODS) {
            await moodGroup(page).getByRole('radio', { name: mood }).check();
            await expect(page.locator('.idea-sketch')).toHaveAttribute('data-mood', mood.toLowerCase());
            await expect(page).toHaveURL(FINISHED.replace('mood=calm', `mood=${mood.toLowerCase()}`));
            if (mood !== 'Calm') await expect(page.getByRole('status')).toHaveText(`Colour mood: ${mood}.`);
            // Judged at rest, in this mood's own colours.
            expect(await axeViolations(page)).toEqual([]);
            seen.push(await drawing(page));
        }

        const [calm, ...others] = seen;
        for (const other of others) {
            expect(movedBoxes(other.boxes, calm.boxes)).toEqual([]);
            expect(other.words).toBe(calm.words);
            expect(other.font).toBe(calm.font);
        }
        // Four windows and four inks, no two alike.
        expect(new Set(seen.map(({ window }) => window)).size).toBe(MOODS.length);
        expect(new Set(seen.map(({ ink }) => ink)).size).toBe(MOODS.length);
        expect(calm.words).toContain(NAME);

        // The mood is the answer to question 4, so the question shows the same choice.
        await swatch(page, 4).click();
        await expect(page.getByRole('radio', { name: /^Soft/ })).toBeChecked();
    });
}

test('the name and the colour mood work from the keyboard', async ({ page, browserName }) => {
    await openShowcase(page, FINISHED);
    await nameField(page).focus();
    await page.keyboard.type(NAME);
    await expect(brand(page)).toHaveText(NAME);

    // The four moods are one stop: Tab lands on the chosen one, and the arrows move on from it.
    await page.keyboard.press(nextControl(browserName));
    await expect(moodGroup(page).getByRole('radio', { name: 'Calm' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(moodGroup(page).getByRole('radio', { name: 'Fresh' })).toBeChecked();
    await expect(moodGroup(page).getByRole('radio', { name: 'Fresh' })).toBeFocused();
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-mood', 'fresh');
    await expect(page.getByRole('status')).toHaveText('Colour mood: Fresh.');
    // Focus stays in the panel: a change of colour moves nothing.
    await page.keyboard.press('ArrowLeft');
    await expect(moodGroup(page).getByRole('radio', { name: 'Calm' })).toBeFocused();
    await expect(brand(page)).toHaveText(NAME);
});

test('a long name stops at 40 characters and stays inside the window, and typed markup is shown as text', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await openShowcase(page, FINISHED);
    await nameField(page).focus();
    await page.keyboard.type('W'.repeat(60));
    await expect(nameField(page)).toHaveValue('W'.repeat(40));
    await expect(brand(page)).toHaveText('W'.repeat(40));
    const [window, name] = await Promise.all([page.locator('.idea-sketch').boundingBox(), brand(page).boundingBox()]);
    expect(name!.x).toBeGreaterThanOrEqual(window!.x);
    expect(name!.x + name!.width).toBeLessThanOrEqual(window!.x + window!.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    let alerted = false;
    page.on('dialog', (dialog) => {
        alerted = true;
        void dialog.dismiss();
    });
    await nameField(page).fill('<img src=x onerror=alert(1)>');
    await expect(brand(page)).toHaveText('<img src=x onerror=alert(1)>');
    await expect(brand(page).locator('img')).toHaveCount(0);
    expect(alerted).toBe(false);
});

test('"Start over" forgets the name, and a surprise keeps it', async ({ page }) => {
    await openShowcase(page, FINISHED);
    await nameField(page).fill(NAME);
    await button(page, 'Surprise me').click();
    await expect(brand(page)).toHaveText(NAME);
    // "example" is also the name of an answer, and a surprise may pick it.
    await expect(page).not.toHaveURL(/bakery/i);

    await button(page, 'Start over').click();
    await expect(page).toHaveURL('/showcase');
    await expect(brand(page)).toBeHidden();
    await expect(nameField(page)).toBeHidden();
});

test('the name and the colour mood work by touch, on controls large enough for a finger', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await openShowcase(page, FINISHED);
    for (const radio of await moodGroup(page).getByRole('radio').all()) {
        // A radio is small; its label, which is what a finger lands on, is not.
        const box = await radio.locator('xpath=ancestor::label').boundingBox();
        expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(24);
    }
    const field = await nameField(page).boundingBox();
    expect(field!.height).toBeGreaterThanOrEqual(24);

    await moodGroup(page).getByText('Warm', { exact: true }).tap();
    await expect(page.locator('.idea-sketch')).toHaveAttribute('data-mood', 'warm');
    await nameField(page).tap();
    await page.keyboard.type(NAME);
    await expect(brand(page)).toHaveText(NAME);
    await context.close();
});

// Sections on or off, and the four extras.
const EXTRAS = [
    { id: 'account', piece: /^Customer accounts/, title: 'Your account', sample: 'Sample account', says: 'The sample account is added.' },
    { id: 'chart', piece: /^Progress tracking/, title: 'This month', sample: 'Sample numbers', says: 'The sample chart is added.' },
    { id: 'receipt', piece: /^Payments/, title: 'Receipt', sample: 'Sample receipt', says: 'The sample receipt is added.' },
    { id: 'helper', piece: /^AI help/, title: 'Ask the helper', sample: 'Scripted demo', says: 'The scripted AI helper is added.' },
] as const;
const WITH_EXTRAS = '&with=accounts,progress,payments,ai';
const ALL_EXTRAS = `${FINISHED}${WITH_EXTRAS}`;
/** The line in the panel that the switches are folded under. */
const fold = (page: Page) => page.locator('.idea-tune details');
/** Opens a finished idea, or any address, and unfolds the switches. */
const openSwitches = async (page: Page, address?: string) => {
    if (address) await openShowcase(page, address);
    await fold(page).locator('summary').click();
    await expect(fold(page)).toHaveAttribute('open', '');
};
const sectionGroup = (page: Page) => page.getByRole('group', { name: 'Sections', exact: true });
const extraGroup = (page: Page) => page.getByRole('group', { name: 'Extras', exact: true });
const extraPart = (page: Page, id: string) => page.locator(`.idea-sketch [data-extra='${id}']`);
const extrasDrawn = (page: Page) =>
    page.locator('.idea-sketch [data-extra]').evaluateAll((all) => all.map((part) => part.getAttribute('data-extra')));
/** Anything in the mockup's extras that could be typed into or chosen from, apart from a button. */
const fieldsIn = (page: Page) => page.locator('.idea-sketch [data-extra]').locator('input, textarea, select, [contenteditable]');

for (const width of [320, 390, 768, 1280]) {
    test(`a section switched off is gone from the mockup, and the status line says so (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        // Nothing to switch until the questions are done.
        await expect(sectionGroup(page)).toBeHidden();
        await expect(extraGroup(page)).toBeHidden();

        // Folded away until asked for. That the mockup is then in view when the questions end is the
        // "four answers finish the mockup" test's to say.
        await openShowcase(page, FINISHED);
        await expect(fold(page).locator('summary')).toHaveText('Sections and extras');
        await expect(sectionGroup(page)).toBeHidden();
        await openSwitches(page);
        const switches = sectionGroup(page).getByRole('checkbox');
        await expect(switches).toHaveCount(3);
        for (const box of await switches.all()) await expect(box).toBeChecked();
        await expect(sectionGroup(page)).toHaveAccessibleDescription('The time picker stays on. It is what a booking site is for.');

        await sectionGroup(page).getByRole('checkbox', { name: 'Card row' }).uncheck();
        expect(await parts(page)).toEqual(['first-screen', 'time-picker', 'prices']);
        await expect(page.getByRole('status')).toHaveText('The card row is switched off.');
        await expect(page).toHaveURL(`${FINISHED}&without=cards`);
        // Gone, not left as an empty place.
        await expect(page.locator('.idea-sketch .idea-blueprint')).toHaveCount(0);
        await expect(page.locator('.idea-summary')).toContainText('Card row');
        expect(await axeViolations(page)).toEqual([]);

        await sectionGroup(page).getByRole('checkbox', { name: 'Price list' }).uncheck();
        await expect(page.getByRole('status')).toHaveText('The price list is switched off.');
        await expect(page).toHaveURL(`${FINISHED}&without=cards,prices`);
        expect(await parts(page)).toEqual(['first-screen', 'time-picker']);

        await sectionGroup(page).getByRole('checkbox', { name: 'Card row' }).check();
        await expect(page.getByRole('status')).toHaveText('The card row is back on.');
        expect(await parts(page)).toEqual(['first-screen', 'cards', 'time-picker']);
        await expect(page).toHaveURL(`${FINISHED}&without=prices`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
}

for (const width of [390, 768, 1280]) {
    test(`each extra appears when switched on, is marked as a sample, and takes no typing (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await openSwitches(page, FINISHED);
        await expect(extraGroup(page).getByRole('checkbox')).toHaveCount(EXTRAS.length);
        await expect(extraGroup(page)).toHaveAccessibleDescription(/sample/i);
        expect(await extrasDrawn(page)).toEqual([]);

        for (const { id, piece, title, sample, says } of EXTRAS) {
            await expect(extraPart(page, id)).toHaveCount(0);
            await extraGroup(page).getByRole('checkbox', { name: piece }).check();
            await expect(extraPart(page, id)).toBeVisible();
            // Beside the panel, the page moves to show it. In one column the page stays under the finger.
            if (width >= 1280) await expect(extraPart(page, id)).toBeInViewport();
            await expect(extraPart(page, id).locator('.idea-live__title')).toContainText(title);
            await expect(extraPart(page, id).locator('.idea-sample')).toHaveText(sample);
            await expect(page.getByRole('status')).toContainText(says);
        }
        expect(await extrasDrawn(page)).toEqual(EXTRAS.map(({ id }) => id));
        await expect(fieldsIn(page)).toHaveCount(0);
        await expect(page.locator('.idea-sketch [data-extra]').getByRole('textbox')).toHaveCount(0);
        await expect(page).toHaveURL(ALL_EXTRAS);
        // The parts are as they were, and above the extras: nothing was taken away or pushed aside.
        expect(await parts(page)).toEqual(FINISHED_PARTS);
        await expect(taskGroup(page, BOOKING.task)).toBeVisible();

        expect(await axeViolations(page)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

        await extraGroup(page).getByRole('checkbox', { name: /^Payments/ }).uncheck();
        await expect(extraPart(page, 'receipt')).toHaveCount(0);
        await expect(page.getByRole('status')).toContainText('The sample receipt is taken out.');
    });
}

for (const kind of KINDS) {
    test(`with every extra on, the task of ${kind.kind} is still there and still works`, async ({ page }) => {
        await openShowcase(page, `${finishedAs(kind.kind)}${WITH_EXTRAS}`);
        expect(await extrasDrawn(page)).toEqual(EXTRAS.map(({ id }) => id));
        expect(await parts(page)).toEqual([...kind.parts]);
        // The task sits above every extra.
        const [task, first] = await Promise.all([taskGroup(page, kind.task).boundingBox(), extraPart(page, 'account').boundingBox()]);
        expect(task!.y + task!.height).toBeLessThanOrEqual(first!.y);

        await firstControl(page, kind).click();
        await expect(taskResult(page, kind.task)).toHaveText(kind.done);
        await firstControl(page, kind).click();
        await expect(taskResult(page, kind.task)).toHaveText(kind.idle);
    });
}

test('AI help answers three prepared questions, by pointer and keyboard, and nothing can be typed or sent', async ({ page }) => {
    await openShowcase(page, `${FINISHED}&with=ai`);
    await page.waitForLoadState('networkidle');
    const sent: string[] = [];
    page.on('request', (request) => sent.push(request.url()));

    const helper = extraPart(page, 'helper');
    await expect(helper.locator('.idea-sample')).toHaveText('Scripted demo');
    await expect(helper).toContainText('These answers were written ahead of time. Nothing can be typed.');
    const group = helper.getByRole('group', { name: 'Try it: pick a question' });
    const answer = group.locator('[aria-live="polite"]');
    const questions = group.getByRole('button');
    await expect(questions).toHaveText(['What do you offer?', 'What does it cost?', 'When are you open?']);
    await expect(answer).toHaveText('Pick a question to see a written answer.');

    await questions.nth(0).click();
    await expect(answer).toHaveText('Written answer: We offer First visit, Sports massage and Group class.');
    await expect(questions.nth(0)).toHaveAttribute('aria-pressed', 'true');

    // From the keyboard, with focus that can be seen.
    await questions.nth(1).focus();
    await page.keyboard.press('Enter');
    await expect(answer).toHaveText('Written answer: First visit is $40. That is a sample price.');
    await expect(questions.nth(1)).toBeFocused();
    await expect(group.getByRole('button', { pressed: true })).toHaveCount(1);
    expect(await axeViolations(page)).toEqual([]);
    await questions.nth(2).focus();
    await page.keyboard.press('Space');
    await expect(answer).toHaveText('Written answer: Sample hours: Mon to Fri, 9 to 5.');
    await page.keyboard.press('Space');
    await expect(answer).toHaveText('Pick a question to see a written answer.');

    // Typing does nothing: there is no field to take it.
    await page.keyboard.type('What is the meaning of life?');
    await expect(fieldsIn(page)).toHaveCount(0);
    await expect(helper).not.toContainText('meaning of life');
    await expect(page).toHaveURL(`${FINISHED}&with=ai`);
    expect(sent).toEqual([]);
});

test('the payment extra shows a sample receipt and asks for no card details', async ({ page }) => {
    await openShowcase(page, `${finishedAs('shop')}&with=payments`);
    const receipt = extraPart(page, 'receipt');
    await expect(receipt.locator('.idea-sample')).toHaveText('Sample receipt');
    await expect(receipt).toContainText('First visit');
    await expect(receipt).toContainText('$105');
    await expect(receipt).toContainText('No card details are asked for');
    await expect(receipt.locator('input, textarea, select, button, [contenteditable]')).toHaveCount(0);
    // The shop's own task is beside it, untouched.
    await expect(taskResult(page, SHOP.task)).toHaveText(SHOP.idle);
});

test('a link brings back the sections that are off and the extras that are on, and a change of kind keeps the task', async ({
    page,
    browser,
}) => {
    await openSwitches(page, finishedAs('website'));
    await sectionGroup(page).getByRole('checkbox', { name: 'Card row' }).uncheck();
    await extraGroup(page).getByRole('checkbox', { name: /^Progress tracking/ }).check();
    await expect(page).toHaveURL(`${finishedAs('website')}&with=progress&without=cards`);

    const friend = await (await browser.newContext()).newPage();
    await friend.goto(page.url());
    await expect(friend.locator('[inert] .idea')).toHaveCount(0);
    expect(await parts(friend)).toEqual(['first-screen', 'enquiry', 'prices']);
    expect(await extrasDrawn(friend)).toEqual(['chart']);
    await openSwitches(friend);
    await expect(sectionGroup(friend).getByRole('checkbox', { name: 'Card row' })).not.toBeChecked();
    await expect(extraGroup(friend).getByRole('checkbox', { name: /^Progress tracking/ })).toBeChecked();
    await friend.context().close();

    // Another kind after tuning: a shop has no card row, and its own task is there with the extra.
    await swatch(page, 1).click();
    await page.getByRole('radio', { name: SHOP.answer }).check();
    await swatch(page, 4).click();
    await button(page, 'See it now').click();
    expect(await parts(page)).toEqual([...SHOP.parts]);
    expect(await extrasDrawn(page)).toEqual(['chart']);
    await openSwitches(page);
    await expect(sectionGroup(page).getByRole('checkbox')).toHaveCount(2);
    await firstControl(page, SHOP).click();
    await expect(taskResult(page, SHOP.task)).toHaveText(SHOP.done);

    // And back: the card row is still off, as it was left.
    await swatch(page, 1).click();
    await page.getByRole('radio', { name: BOOKING.answer }).check();
    await swatch(page, 4).click();
    await button(page, 'See it now').click();
    expect(await parts(page)).toEqual(['first-screen', 'time-picker', 'prices']);
    await openSwitches(page);
    await expect(sectionGroup(page).getByRole('checkbox', { name: 'Card row' })).not.toBeChecked();
});

test('a link cannot switch off a main part, and unknown sections are ignored', async ({ page }) => {
    await openShowcase(page, `${FINISHED}&without=time-picker,nope,prices`);
    expect(await parts(page)).toEqual(['first-screen', 'cards', 'time-picker']);
    await expect(taskGroup(page, BOOKING.task)).toBeVisible();
    await openSwitches(page);
    await sectionGroup(page).getByRole('checkbox', { name: 'Card row' }).uncheck();
    await expect(page).toHaveURL(`${FINISHED}&without=cards,prices`);
});

test('the switches work from the keyboard, and focus stays on the switch', async ({ page, browserName }) => {
    await openShowcase(page, FINISHED);
    // The line that unfolds them is a control of its own, opened with the keyboard.
    await fold(page).locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(fold(page)).toHaveAttribute('open', '');
    await expect(fold(page).locator('summary')).toBeFocused();
    const first = sectionGroup(page).getByRole('checkbox', { name: 'First screen' });
    await first.focus();
    await page.keyboard.press('Space');
    await expect(first).not.toBeChecked();
    await expect(first).toBeFocused();
    expect(await parts(page)).toEqual(['cards', 'time-picker', 'prices']);
    await expect(page.getByRole('status')).toHaveText('The first screen is switched off.');
    // Focus can be seen on the switch.
    expect(await axeViolations(page)).toEqual([]);

    await page.keyboard.press(nextControl(browserName));
    await expect(sectionGroup(page).getByRole('checkbox', { name: 'Card row' })).toBeFocused();
    const helper = extraGroup(page).getByRole('checkbox', { name: /^AI help/ });
    await helper.focus();
    await page.keyboard.press('Space');
    await expect(helper).toBeChecked();
    await expect(helper).toBeFocused();
    await expect(extraPart(page, 'helper')).toBeVisible();
});

test('"Start over" forgets the switches, and a surprise starts with every section on', async ({ page }) => {
    await openSwitches(page, `${FINISHED}&without=cards`);
    await expect(sectionGroup(page).getByRole('checkbox', { name: 'Card row' })).not.toBeChecked();
    expect(await parts(page)).toEqual(['first-screen', 'time-picker', 'prices']);
    await button(page, 'Surprise me').click();
    await expect(page).not.toHaveURL(/without/);
    // Every kind has at least a first screen and the part question 3 adds, and each is on again.
    await expect(sectionGroup(page).getByRole('checkbox', { name: 'First screen' })).toBeChecked();
    await expect(sectionGroup(page).getByRole('checkbox', { checked: false })).toHaveCount(0);

    await button(page, 'Start over').click();
    await expect(page).toHaveURL('/showcase');
    await expect(sectionGroup(page)).toBeHidden();
    await expect(page.locator('.idea-sketch [data-extra]')).toHaveCount(0);
});

test('the switches and AI help work by touch, on controls large enough for a finger', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await openShowcase(page, FINISHED);
    const line = await fold(page).locator('summary').boundingBox();
    expect(Math.min(line!.width, line!.height)).toBeGreaterThanOrEqual(24);
    await fold(page).locator('summary').tap();
    for (const group of [sectionGroup(page), extraGroup(page)]) {
        for (const box of await group.getByRole('checkbox').all()) {
            // A tick box is small; its label, which is what a finger lands on, is not.
            const label = await box.locator('xpath=ancestor::label').boundingBox();
            expect(Math.min(label!.width, label!.height)).toBeGreaterThanOrEqual(24);
        }
    }
    await sectionGroup(page).getByText('Card row', { exact: true }).tap();
    expect(await parts(page)).toEqual(['first-screen', 'time-picker', 'prices']);
    await extraGroup(page).getByText('AI help', { exact: true }).tap();
    const questions = extraPart(page, 'helper').getByRole('button');
    for (const question of await questions.all()) {
        const box = await question.boundingBox();
        expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(24);
    }
    await questions.first().tap();
    await expect(extraPart(page, 'helper').locator('[aria-live="polite"]')).toContainText('Written answer:');
    await context.close();
});

test('on a phone, while a question is open, an extra is a piece in the small mockup and not a part to use', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openExtras(page);
    await page.getByRole('checkbox', { name: /^AI help/ }).check();
    await expect(page.locator('.idea-sketch__block')).toHaveText(['AI help']);
    await expect(page.locator('.idea-sketch [data-extra]').filter({ visible: true })).toHaveCount(0);
    await expect(page.locator('.idea-sketch').getByRole('button').filter({ visible: true })).toHaveCount(0);

    // Shown whole, the extra is there to try.
    await button(page, 'See it now').click();
    await expect(extraPart(page, 'helper')).toBeVisible();
    await expect(extraPart(page, 'helper').getByRole('button')).toHaveCount(3);
});

// Three parts answer a touch: the tabs switch pages, a card opens, and the review moves on.
const FEW_PAGES = `${FINISHED}&pages=few`;
const pageTabs = (page: Page) => page.getByRole('group', { name: 'Pages of the sketch', exact: true });
const pageTab = (page: Page, name: string) => pageTabs(page).getByRole('button', { name, exact: true });
/** The parts and extras that can be seen on the open page, from the top down. */
const onPage = (page: Page) =>
    page
        .locator('.idea-sketch__parts > [data-part], .idea-sketch__parts > [data-extra]')
        .evaluateAll((all) =>
            all
                .filter((place) => place.getClientRects().length > 0)
                .map((place) => place.getAttribute('data-part') ?? place.getAttribute('data-extra'))
        );
/** A card by its name. A website offers the same three as topics to ask about, so the row of cards is named. */
const card = (page: Page, name: string) => page.locator('.idea-sketch .idea-cards').getByRole('button', { name, exact: true });
const review = (page: Page) => page.locator('.idea-sketch .idea-review');
/** Everything the page asks the network for from now on. */
const requestsFrom = async (page: Page) => {
    // Once the page has finished loading, anything it asks for would be the mockup's doing.
    await page.waitForLoadState('networkidle');
    const sent: string[] = [];
    page.on('request', (request) => sent.push(request.url()));
    return sent;
};

// Found in a still, not by a test: with an arrow beside it, a card's name had too little room on a phone.
for (const width of [320, 344, 360, 375, 390, 412]) {
    test(`a card's name breaks between words, never inside one (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        // Food and drink has the longest word of the sample names.
        await openShowcase(page, FEW_PAGES.replace('subject=health', 'subject=food'));
        await expect(card(page, 'Sourdough loaf')).toBeVisible();
        const broken = await page.locator('.idea-sketch .idea-cards .idea-card__name').evaluateAll((names) =>
            names.flatMap((name) => {
                const texts = document.createTreeWalker(name, NodeFilter.SHOW_TEXT);
                const words: string[] = [];
                for (let text = texts.nextNode() as Text | null; text; text = texts.nextNode() as Text | null) {
                    for (const word of text.data.matchAll(/\S+/g)) {
                        const range = document.createRange();
                        range.setStart(text, word.index);
                        range.setEnd(text, word.index + word[0].length);
                        // A word on one line is one box. Broken in the middle, it is two.
                        if (range.getClientRects().length > 1) words.push(word[0]);
                    }
                }
                return words;
            })
        );
        expect(broken).toEqual([]);
    });
}

// Found in a still as well: the arrow follows the last word, and where the name just filled the line the
// arrow stood alone on the next one.
for (const width of [320, 390, 1280]) {
    test(`a card's arrow stays beside the last word of its name, inside the card (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        for (const subject of ['homes', 'health', 'food', 'creative', 'other']) {
            await openShowcase(page, FEW_PAGES.replace('subject=health', `subject=${subject}`));
            await expect(page.locator('.idea-sketch .idea-cards .idea-card__name').first()).toBeVisible();
            const wrong = await page.locator('.idea-sketch .idea-cards .idea-card__name').evaluateAll((names) =>
                names.flatMap((name) => {
                    const texts = document.createTreeWalker(name, NodeFilter.SHOW_TEXT);
                    let last: Text | null = null;
                    for (let text = texts.nextNode() as Text | null; text; text = texts.nextNode() as Text | null) {
                        if (text.data.trim()) last = text;
                    }
                    if (!last) return [`${name.textContent}: no name`];
                    const range = document.createRange();
                    range.setStart(last, last.data.search(/\S+\s*$/));
                    range.setEnd(last, last.data.length);
                    const word = range.getBoundingClientRect();
                    const mark = name.querySelector('.idea-card__mark')!.getBoundingClientRect();
                    const card = name.closest('.idea-card')!.getBoundingClientRect();
                    const middle = (mark.top + mark.bottom) / 2;
                    return [
                        ...(middle > word.top && middle < word.bottom ? [] : [`${name.textContent}: the arrow is on another line`]),
                        ...(mark.right <= card.right && word.right <= card.right ? [] : [`${name.textContent}: wider than its card`]),
                    ];
                })
            );
            expect(wrong, subject).toEqual([]);
        }
    });
}

for (const width of [320, 390, 1280]) {
    test(`a tab shows the parts of its page, and the task keeps its pick on the way back (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await openShowcase(page, FEW_PAGES);
        const sent = await requestsFrom(page);
        await expect(pageTabs(page).getByRole('button')).toHaveText(['Home', 'Book', 'More']);
        await expect(pageTab(page, 'Home')).toHaveAttribute('aria-current', 'page');
        expect(await onPage(page)).toEqual(['first-screen', 'cards']);
        // The tabs start at the frame's edge, and the page around the sketch has not taken a tab's look.
        const edge = await page.locator('.idea-sketch').boundingBox();
        const first = await pageTab(page, 'Home').boundingBox();
        expect(first!.x - edge!.x).toBeLessThan(24);
        expect(
            await page.locator('main').evaluate((main) => [getComputedStyle(main).borderTopWidth, getComputedStyle(main).cursor])
        ).toEqual(['0px', 'auto']);

        // With a pointer.
        await pageTab(page, 'Book').click();
        expect(await onPage(page)).toEqual(['time-picker']);
        await expect(page.getByRole('status')).toHaveText('Page 2 of 3: Book.');
        await firstControl(page, BOOKING).click();
        await expect(taskResult(page, BOOKING.task)).toHaveText(BOOKING.done);
        await pageTab(page, 'More').click();
        expect(await onPage(page)).toEqual(['prices']);
        await expect(taskGroup(page, BOOKING.task)).toBeHidden();

        // From the keyboard, with focus that stays on the tab.
        await pageTab(page, 'Home').focus();
        await page.keyboard.press('Enter');
        expect(await onPage(page)).toEqual(['first-screen', 'cards']);
        await expect(page.getByRole('status')).toHaveText('Page 1 of 3: Home.');
        await expect(pageTab(page, 'Home')).toBeFocused();
        await pageTab(page, 'Book').focus();
        await page.keyboard.press('Space');
        await expect(pageTab(page, 'Book')).toHaveAttribute('aria-current', 'page');
        await expect(pageTab(page, 'Book')).toBeFocused();

        // The pick is as it was left.
        await expect(taskResult(page, BOOKING.task)).toHaveText(BOOKING.done);
        await expect(firstControl(page, BOOKING)).toHaveAttribute('aria-pressed', 'true');
        expect(await axeViolations(page)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

        // Nothing left the page, and the idea's address is as it was.
        await expect(page).toHaveURL(FEW_PAGES);
        expect(sent).toEqual([]);
    });
}

test('with many pages each place has a page of its own, and a page with nothing on it says so', async ({ page }) => {
    await openShowcase(page, `${finishedAs('shop')}&pages=many${WITH_EXTRAS}`);
    await expect(pageTabs(page).getByRole('button')).toHaveText(['Home', 'Shop', 'Details', 'Extras', 'Page 5']);
    const shown = [['first-screen'], ['basket'], ['prices'], ['account', 'chart', 'receipt', 'helper'], []];
    for (const [at, name] of ['Home', 'Shop', 'Details', 'Extras', 'Page 5'].entries()) {
        await pageTab(page, name).click();
        expect(await onPage(page)).toEqual(shown[at]);
        await expect(page.getByRole('status')).toHaveText(`Page ${at + 1} of 5: ${name}.`);
    }
    await expect(page.locator('.idea-sketch').getByText('Nothing on this page yet.')).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
});

test('with one page, or none chosen, there is nothing to switch', async ({ page }) => {
    await openShowcase(page, FINISHED);
    await expect(pageTabs(page)).toHaveCount(0);
    await openShowcase(page, `${FINISHED}&pages=one`);
    await expect(pageTabs(page)).toHaveCount(0);
    expect(await onPage(page)).toEqual(FINISHED_PARTS);
});

test("the first screen's button leads to the task's page, and an extra that is switched on shows its page", async ({ page }) => {
    await openShowcase(page, FEW_PAGES);
    await page.locator(".idea-sketch [data-part='first-screen']").getByRole('button').click();
    await expect(pageTab(page, 'Book')).toHaveAttribute('aria-current', 'page');
    await expect(taskGroup(page, BOOKING.task)).toBeFocused();

    await pageTab(page, 'Home').click();
    await openSwitches(page);
    await extraGroup(page).getByRole('checkbox', { name: /^Payments/ }).check();
    await expect(pageTab(page, 'More')).toHaveAttribute('aria-current', 'page');
    await expect(extraPart(page, 'receipt')).toBeVisible();
    expect(await onPage(page)).toEqual(['prices', 'receipt']);
});

for (const kind of [WEBSITE, SHOP]) {
    test(`a card of ${kind.kind} opens to sample lines about it and closes again, by pointer and keyboard`, async ({ page }) => {
        await openShowcase(page, finishedAs(kind.kind));
        const sent = await requestsFrom(page);
        const about = page.locator('.idea-sketch .idea-card-about');
        await expect(card(page, 'First visit')).toHaveAttribute('aria-expanded', 'false');
        await expect(about).toBeHidden();

        // With a pointer.
        await card(page, 'First visit').click();
        await expect(card(page, 'First visit')).toHaveAttribute('aria-expanded', 'true');
        await expect(about).toBeVisible();
        await expect(about).toContainText('A calm first talk and a plan to start from.');
        await expect(about.locator('.idea-sample')).toHaveText('Sample details');
        await expect(page.getByRole('status')).toHaveText('First visit is open.');

        // From the keyboard: another card takes its place, and the same key closes it.
        await card(page, 'Sports massage').focus();
        await page.keyboard.press('Enter');
        await expect(card(page, 'First visit')).toHaveAttribute('aria-expanded', 'false');
        await expect(about).toContainText('An hour for tired legs and a stiff back.');
        await expect(card(page, 'Sports massage')).toBeFocused();
        expect(await axeViolations(page)).toEqual([]);
        await page.keyboard.press('Space');
        await expect(about).toBeHidden();
        await expect(page.getByRole('status')).toHaveText('Sports massage is closed.');

        // The task beside it is as it was, and still works.
        await expect(taskResult(page, kind.task)).toHaveText(kind.idle);
        await firstControl(page, kind).click();
        await expect(taskResult(page, kind.task)).toHaveText(kind.done);
        await expect(page).toHaveURL(finishedAs(kind.kind));
        expect(sent).toEqual([]);
    });
}

test('the review moves to the next sample review and round to the first, by pointer and keyboard', async ({ page }) => {
    const address = '/showcase?kind=website&subject=health&ask=example&mood=calm';
    await openShowcase(page, address);
    const sent = await requestsFrom(page);
    const next = page.locator('.idea-sketch').getByRole('button', { name: 'Next review', exact: true });
    await expect(review(page)).toContainText('Just what we needed.');

    await next.click();
    await expect(review(page)).toContainText('Quick, kind and clear.');
    await expect(review(page).locator('.idea-sample')).toHaveText('Sample review');
    await expect(page.getByRole('status')).toHaveText('Sample review 2 of 3.');

    await next.focus();
    await page.keyboard.press('Enter');
    await expect(review(page)).toContainText('We would come back any day.');
    await expect(page.getByRole('status')).toHaveText('Sample review 3 of 3.');
    await expect(next).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Space');
    await expect(review(page)).toContainText('Just what we needed.');
    await expect(page.getByRole('status')).toHaveText('Sample review 1 of 3.');

    await expect(page).toHaveURL(address);
    expect(sent).toEqual([]);
});

test('the tabs, a card and the review work by touch, on controls large enough for a finger', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await openShowcase(page, '/showcase?kind=website&subject=health&ask=example&mood=calm&pages=few');
    const large = async (control: ReturnType<typeof card>) => {
        const box = await control.boundingBox();
        expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(24);
    };
    for (const tab of await pageTabs(page).getByRole('button').all()) await large(tab);
    for (const name of ['First visit', 'Sports massage', 'Group class']) await large(card(page, name));

    await card(page, 'Group class').tap();
    await expect(page.locator('.idea-sketch .idea-card-about')).toContainText('Small classes, with all levels welcome.');
    await pageTab(page, 'More').tap();
    expect(await onPage(page)).toEqual(['examples']);
    const next = page.locator('.idea-sketch').getByRole('button', { name: 'Next review', exact: true });
    await large(next);
    await next.tap();
    await expect(review(page)).toContainText('Quick, kind and clear.');
    // Back home, the card is as it was left.
    await pageTab(page, 'Home').tap();
    await expect(card(page, 'Group class')).toHaveAttribute('aria-expanded', 'true');
    await context.close();
});

test('on a phone, while a question is open, the small mockup has no tab, card or review to press', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openShowcase(page, '/showcase?kind=website&subject=health&ask=example&mood=calm&pages=few');
    await pageTab(page, 'More').click();
    expect(await onPage(page)).toEqual(['examples']);

    await swatch(page, 2).click();
    const sketch = page.locator('.idea-sketch');
    // Small and pinned: the whole site as drawings, whichever page was open, and a drawn tab for each page.
    await expect(sketch.locator('.idea-drawing').filter({ visible: true })).toHaveCount(4);
    await expect(sketch.locator('.idea-sketch__tabs > *').filter({ visible: true })).toHaveCount(3);
    await expect(pageTabs(page)).toBeHidden();
    await expect(sketch.locator('button, a[href], input, [tabindex]').filter({ visible: true })).toHaveCount(0);
    await expect(sketch.locator('.idea-live').filter({ visible: true })).toHaveCount(0);
    expect(await axeViolations(page)).toEqual([]);

    // Shown whole again, it is on the page it was left on.
    await button(page, 'See it now').click();
    await expect(pageTab(page, 'More')).toHaveAttribute('aria-current', 'page');
    expect(await onPage(page)).toEqual(['examples']);
});
