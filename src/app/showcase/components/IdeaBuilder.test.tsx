import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDEA_EXTRA_WORDS } from '@/constants/ideaExtras';
import { IDEA_TUNE_WORDS } from '@/constants/ideaTune';
import IdeaBuilder from './IdeaBuilder';

let address = '';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(address) }));

const FINISHED = 'kind=booking&subject=health&ask=cost&mood=calm';
const NAME = 'Example Bakery';
const nameField = () => screen.getByRole('textbox', { name: IDEA_TUNE_WORDS.name });
const brand = () => document.querySelector('.idea-sketch__brand');
/** Everywhere an idea leaves the page: the address, the link to copy and the email. */
const leaves = async () => {
    const copied = vi.fn(async (_text: string) => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: copied }, configurable: true });
    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(copied).toHaveBeenCalledTimes(1);
    return [
        window.location.href,
        ...copied.mock.calls.map(([text]) => text),
        decodeURIComponent(screen.getByRole('link', { name: 'Email us this idea' }).getAttribute('href')!),
    ];
};

beforeEach(() => {
    address = FINISHED;
    window.history.replaceState(null, '', `/showcase?${FINISHED}`);
});
afterEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
});

describe('IdeaBuilder: name and colour mood', () => {
    it('offers the name and the colour mood once the questions are done, and not before', () => {
        address = 'kind=booking';
        const { unmount } = render(<IdeaBuilder />);
        expect(screen.queryByRole('textbox', { name: IDEA_TUNE_WORDS.name })).toBeNull();
        expect(screen.queryByRole('radiogroup', { name: IDEA_TUNE_WORDS.mood })).toBeNull();
        unmount();

        address = FINISHED;
        render(<IdeaBuilder />);
        expect(nameField()).toHaveValue('');
        expect(within(screen.getByRole('radiogroup', { name: IDEA_TUNE_WORDS.mood })).getByRole('radio', { name: 'Calm' })).toBeChecked();
    });

    it('shows the typed name in the mockup, and nowhere that leaves the page', async () => {
        render(<IdeaBuilder />);
        expect(brand()).toBeNull();
        await userEvent.type(nameField(), NAME);
        expect(brand()).toHaveTextContent(NAME);

        for (const out of await leaves()) expect(out).not.toMatch(/example|bakery/i);
        expect(window.location.search).toBe(`?${FINISHED}`);
        // The status line says what answers did. A name is not read out letter by letter.
        expect(screen.getByRole('status')).not.toHaveTextContent(/example|bakery/i);
    });

    it('keeps the name out of the address when an answer changes after it was typed', async () => {
        render(<IdeaBuilder />);
        await userEvent.type(nameField(), NAME);
        await userEvent.click(screen.getByRole('radio', { name: 'Warm' }));
        expect(window.location.search).toBe(`?${FINISHED.replace('calm', 'warm')}`);
        expect(document.querySelector('.idea-sketch')).toHaveAttribute('data-mood', 'warm');
        expect(screen.getByRole('status')).toHaveTextContent('Colour mood: Warm.');
        expect(brand()).toHaveTextContent(NAME);
        for (const out of await leaves()) expect(out).not.toMatch(/example|bakery/i);
    });

    it('saves nothing: the browser holds no name, and a page opened again starts without one', async () => {
        const { unmount } = render(<IdeaBuilder />);
        await userEvent.type(nameField(), NAME);
        expect(window.localStorage).toHaveLength(0);
        expect(window.sessionStorage).toHaveLength(0);
        expect(document.cookie).toBe('');
        unmount();

        render(<IdeaBuilder />);
        expect(nameField()).toHaveValue('');
        expect(brand()).toBeNull();
    });

    it('shows a tidied name: no spaces at the ends', async () => {
        render(<IdeaBuilder />);
        await userEvent.type(nameField(), '  Example   Bakery ');
        expect(brand()!.textContent).toBe(NAME);
        // What was typed stays as typed in the field, so a space can be followed by a word.
        expect(nameField()).toHaveValue('  Example   Bakery ');
    });

    it('forgets the name on "Start over"', async () => {
        render(<IdeaBuilder />);
        await userEvent.type(nameField(), NAME);
        await userEvent.click(screen.getByRole('button', { name: 'Start over' }));
        expect(brand()).toBeNull();
        expect(screen.queryByRole('textbox', { name: IDEA_TUNE_WORDS.name })).toBeNull();
    });

    it('keeps the name through "Surprise me", which changes the answers only', async () => {
        render(<IdeaBuilder />);
        await userEvent.type(nameField(), NAME);
        await userEvent.click(screen.getByRole('button', { name: 'Surprise me' }));
        expect(brand()).toHaveTextContent(NAME);
        expect(nameField()).toHaveValue(NAME);
        // "example" is also the name of an answer, and a surprise may pick it.
        expect(window.location.href).not.toMatch(/bakery/i);
    });

    it('puts focus on the heading when the questions end, not on the mood chosen in the panel', async () => {
        address = 'kind=booking&subject=health&ask=cost';
        render(<IdeaBuilder />);
        await userEvent.click(screen.getByRole('radio', { name: /^Calm/ }));
        await userEvent.click(screen.getByRole('button', { name: 'See it now' }));
        expect(screen.getByRole('heading', { name: 'Your mockup is ready' })).toHaveFocus();
        expect(within(screen.getByRole('radiogroup', { name: IDEA_TUNE_WORDS.mood })).getByRole('radio', { name: 'Calm' })).toBeChecked();
    });
});

const sections = () => within(screen.getByRole('group', { name: IDEA_TUNE_WORDS.sections }));
const extras = () => within(screen.getByRole('group', { name: IDEA_TUNE_WORDS.extras }));
const partsDrawn = () => [...document.querySelectorAll('.idea-sketch [data-part]')].map((part) => part.getAttribute('data-part'));
const extrasDrawn = () => [...document.querySelectorAll('.idea-sketch [data-extra]')].map((part) => part.getAttribute('data-extra'));
const status = () => screen.getByRole('status');

describe('IdeaBuilder: sections and extras', () => {
    it('offers the switches once the questions are done, and not before', () => {
        address = 'kind=booking';
        const { unmount } = render(<IdeaBuilder />);
        expect(screen.queryByRole('group', { name: IDEA_TUNE_WORDS.sections })).toBeNull();
        expect(screen.queryByRole('group', { name: IDEA_TUNE_WORDS.extras })).toBeNull();
        unmount();

        address = FINISHED;
        render(<IdeaBuilder />);
        expect(sections().getAllByRole('checkbox', { checked: true })).toHaveLength(3);
        expect(extras().getAllByRole('checkbox')).toHaveLength(4);
        expect(extras().queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    });

    it('takes a section out of the mockup, says so, and writes it into the address', async () => {
        render(<IdeaBuilder />);
        expect(partsDrawn()).toEqual(['first-screen', 'cards', 'time-picker', 'prices']);
        await userEvent.click(sections().getByRole('checkbox', { name: 'Card row' }));
        expect(partsDrawn()).toEqual(['first-screen', 'time-picker', 'prices']);
        expect(status()).toHaveTextContent('The card row is switched off.');
        expect(window.location.search).toBe(`?${FINISHED}&without=cards`);
        // The switch keeps the keyboard, so the next one is a Tab away.
        expect(sections().getByRole('checkbox', { name: 'Card row' })).toHaveFocus();
        expect(screen.getByText(IDEA_TUNE_WORDS.off).nextElementSibling).toHaveTextContent('Card row');

        await userEvent.click(sections().getByRole('checkbox', { name: 'Card row' }));
        expect(partsDrawn()).toEqual(['first-screen', 'cards', 'time-picker', 'prices']);
        expect(status()).toHaveTextContent('The card row is back on.');
        expect(window.location.search).toBe(`?${FINISHED}`);
        expect(screen.queryByText(IDEA_TUNE_WORDS.off)).toBeNull();
    });

    it('opens a link with a section off, and the link to copy carries it', async () => {
        address = `${FINISHED}&without=prices,time-picker`;
        window.history.replaceState(null, '', `/showcase?${address}`);
        render(<IdeaBuilder />);
        expect(partsDrawn()).toEqual(['first-screen', 'cards', 'time-picker']);
        expect(sections().getByRole('checkbox', { name: 'Price list' })).not.toBeChecked();
        const [, copied] = await leaves();
        expect(copied).toMatch(/&without=prices$/);
    });

    it('adds an extra to the mockup when its switch goes on, as the piece it is', async () => {
        render(<IdeaBuilder />);
        expect(extrasDrawn()).toEqual([]);
        await userEvent.click(extras().getByRole('checkbox', { name: /^Payments/ }));
        expect(extrasDrawn()).toEqual(['receipt']);
        expect(document.querySelector("[data-extra='receipt'] .idea-sample")).toHaveTextContent(IDEA_EXTRA_WORDS.receipt.sample);
        expect(status()).toHaveTextContent(/^The sample receipt is added\. Payments\./);
        expect(window.location.search).toBe(`?${FINISHED}&with=payments`);
        // The parts are as they were: an extra takes nothing away.
        expect(partsDrawn()).toEqual(['first-screen', 'cards', 'time-picker', 'prices']);

        await userEvent.click(extras().getByRole('checkbox', { name: /^Payments/ }));
        expect(extrasDrawn()).toEqual([]);
        expect(status()).toHaveTextContent(/^The sample receipt is taken out\./);
        expect(window.location.search).toBe(`?${FINISHED}`);
    });

    it('shows the extras of the pieces a link names, with their switches on', () => {
        address = `${FINISHED}&with=ai,blog,accounts`;
        render(<IdeaBuilder />);
        expect(extrasDrawn()).toEqual(['account', 'helper']);
        expect(extras().getAllByRole('checkbox', { checked: true })).toHaveLength(2);
        expect(extras().getByRole('checkbox', { name: /^AI help/ })).toBeChecked();
    });

    it('keeps the task of the kind in use with every extra on and every section off', async () => {
        address = `${FINISHED}&with=accounts,progress,payments,ai&without=first-screen,cards,prices`;
        render(<IdeaBuilder />);
        expect(partsDrawn()).toEqual(['time-picker']);
        expect(extrasDrawn()).toHaveLength(4);
        const task = screen.getByRole('group', { name: 'Try it: pick a time' });
        await userEvent.click(within(task).getByRole('button', { name: 'Mon 9:00' }));
        expect(task).toHaveTextContent('Sample ticket: Mon 9:00. Nothing is booked.');
        expect(document.querySelector(".idea-sketch [data-extra] input, .idea-sketch [data-extra] textarea")).toBeNull();
    });

    it('forgets the switches on "Start over", and a surprise starts with every section on', async () => {
        address = `${FINISHED}&without=cards`;
        window.history.replaceState(null, '', `/showcase?${address}`);
        render(<IdeaBuilder />);
        await userEvent.click(screen.getByRole('button', { name: 'Surprise me' }));
        expect(window.location.search).not.toMatch(/without/);
        expect(sections().queryAllByRole('checkbox', { checked: false })).toHaveLength(0);

        await userEvent.click(screen.getByRole('button', { name: 'Start over' }));
        expect(window.location.search).toBe('');
        expect(screen.queryByRole('group', { name: IDEA_TUNE_WORDS.sections })).toBeNull();
    });
});
