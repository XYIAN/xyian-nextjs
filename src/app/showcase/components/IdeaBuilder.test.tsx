import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
