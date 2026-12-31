import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrowserStore } from '@/lib/portalStore';
import { TEST_INTAKE } from '@/test/portalStore.contract';
import Decisions from './Decisions';
import { download } from './download';

// jsdom cannot save a file, so the tests look at what would have been saved.
vi.mock('./download', () => ({ download: vi.fn() }));

/** A stand-in store over a plain object, with a made-up client's answers already in it. */
const storeWith = async (answers: Record<string, string> = {}) => {
    const items: Record<string, string> = {};
    const store = createBrowserStore(TEST_INTAKE, {
        getItem: (key) => items[key] ?? null,
        setItem: (key, value) => {
            items[key] = value;
        },
    });
    for (const [question, value] of Object.entries(answers)) await store.save(question, value);
    return { store, open: () => store };
};

const row = async (question: string) => {
    const heading = await screen.findByRole('heading', { name: question });
    return within(heading.closest('li') as HTMLElement);
};

beforeEach(() => vi.mocked(download).mockClear());

describe('Decisions', () => {
    it('lists every question with its answer in words, or says there is none yet', async () => {
        const { open } = await storeWith({ name: 'Example Bakery', colour: 'blue' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);

        expect((await row('What is it called?')).getByText('Example Bakery')).toBeInTheDocument();
        expect((await row('Which colour?')).getByText('Blue')).toBeInTheDocument();
        expect((await row('Tell us more')).getByText('No answer yet')).toBeInTheDocument();
    });

    it('says how much is answered, and leads to the rest', async () => {
        const { open } = await storeWith({ name: 'Example Bakery' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        expect(await screen.findByText('1 of 3 answered.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Answer the rest' })).toHaveAttribute('href', '/portal');
    });

    it('offers no "rest" when everything is answered', async () => {
        const { open } = await storeWith({ name: 'Example Bakery', colour: 'red', story: 'Bread.' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        expect(await screen.findByText('3 of 3 answered.')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Answer the rest' })).not.toBeInTheDocument();
    });

    it('changes an answer in place, and shows the new one at once', async () => {
        const user = userEvent.setup();
        const { store, open } = await storeWith({ colour: 'blue' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        await user.click(await screen.findByRole('button', { name: 'Change: Which colour?' }));

        expect(screen.getByRole('radio', { name: /^Blue/ })).toBeChecked();
        await user.click(screen.getByRole('radio', { name: /^Red/ }));
        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect((await row('Which colour?')).getByText('Red')).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Saved.');
        expect((await store.load()).answers.colour.value).toBe('red');
        expect(screen.getByRole('button', { name: 'Change: Which colour?' })).toHaveFocus();
    });

    it('gives a first answer to a question that had none', async () => {
        const user = userEvent.setup();
        const { open } = await storeWith();
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        await user.click(await screen.findByRole('button', { name: 'Change: What is it called?' }));
        await user.type(screen.getByRole('textbox', { name: 'What is it called?' }), 'Example Bakery');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect((await row('What is it called?')).getByText('Example Bakery')).toBeInTheDocument();
    });

    it('takes an answer away when the field is emptied', async () => {
        const user = userEvent.setup();
        const { open } = await storeWith({ name: 'Example Bakery' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        await user.click(await screen.findByRole('button', { name: 'Change: What is it called?' }));
        await user.clear(screen.getByRole('textbox', { name: 'What is it called?' }));
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect((await row('What is it called?')).getByText('No answer yet')).toBeInTheDocument();
    });

    it('leaves an answer as it was after "Cancel"', async () => {
        const user = userEvent.setup();
        const { store, open } = await storeWith({ name: 'Example Bakery' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        await user.click(await screen.findByRole('button', { name: 'Change: What is it called?' }));
        await user.type(screen.getByRole('textbox', { name: 'What is it called?' }), ' and Cafe');
        await user.click(screen.getByRole('button', { name: 'Cancel' }));

        expect((await row('What is it called?')).getByText('Example Bakery')).toBeInTheDocument();
        expect((await store.load()).answers.name.value).toBe('Example Bakery');
    });

    it('shows what was typed as text, whatever it looks like', async () => {
        const { open } = await storeWith({ story: '<b>Bold</b> bread' });
        const { container } = render(<Decisions intake={TEST_INTAKE} open={open} />);
        expect((await row('Tell us more')).getByText('<b>Bold</b> bread')).toBeInTheDocument();
        expect(container.querySelector('b')).toBeNull();
    });

    it('downloads the answers as JSON and as Markdown, the same in both', async () => {
        const user = userEvent.setup();
        const { open } = await storeWith({ name: 'Example Bakery', colour: 'blue' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);

        await user.click(await screen.findByRole('button', { name: 'Download as JSON' }));
        const [jsonName, jsonType, json] = vi.mocked(download).mock.calls[0];
        expect([jsonName, jsonType]).toEqual(['intake.json', 'application/json']);
        const exported = JSON.parse(json);
        expect(exported.answers.map(({ answer }: { answer: string | null }) => answer)).toEqual(['Example Bakery', 'Blue', null]);

        await user.click(screen.getByRole('button', { name: 'Download as Markdown' }));
        const [markdownName, markdownType, markdown] = vi.mocked(download).mock.calls[1];
        expect([markdownName, markdownType]).toEqual(['intake.md', 'text/markdown']);
        expect(markdown).toContain('> Example Bakery');
        expect(markdown).toContain('Blue');
        expect(markdown).toContain('_No answer yet._');
    });
});
