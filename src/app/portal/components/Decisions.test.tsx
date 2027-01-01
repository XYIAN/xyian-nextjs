import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Intake } from '@/constants/portalIntake';
import { SITE } from '@/constants/site';
import { createBrowserStore, type PortalStore } from '@/lib/portalStore';
import { TEST_INTAKE } from '@/test/portalStore.contract';
import Decisions from './Decisions';
import { download } from './download';

// jsdom cannot save a file, so the tests look at what would have been saved.
vi.mock('./download', () => ({ download: vi.fn() }));

/** A stand-in store over a plain object, with a made-up client's answers already in it. */
const storeWith = async (answers: Record<string, string> = {}, intake: Intake = TEST_INTAKE) => {
    const items: Record<string, string> = {};
    const store = createBrowserStore(intake, {
        getItem: (key) => items[key] ?? null,
        setItem: (key, value) => {
            items[key] = value;
        },
        removeItem: (key) => {
            delete items[key];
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
        expect([jsonName, jsonType]).toEqual(['intake-test.json', 'application/json']);
        const exported = JSON.parse(json);
        expect(exported.answers.map(({ answer }: { answer: string | null }) => answer)).toEqual(['Example Bakery', 'Blue', null]);

        await user.click(screen.getByRole('button', { name: 'Download as Markdown' }));
        const [markdownName, markdownType, markdown] = vi.mocked(download).mock.calls[1];
        expect([markdownName, markdownType]).toEqual(['intake-test.md', 'text/markdown']);
        expect(markdown).toContain('> Example Bakery');
        expect(markdown).toContain('Blue');
        expect(markdown).toContain('_No answer yet._');
    });
});

describe('Decisions: send by email', () => {
    /** What a mail app would read from the link. */
    const mail = (link: HTMLElement) => {
        const href = new URL(link.getAttribute('href') as string);
        return { to: href.pathname, body: href.searchParams.get('body') as string };
    };

    it("offers a link that opens the client's own mail, to the site's address, with the answers in it", async () => {
        const { open } = await storeWith({ name: 'Example Bakery', colour: 'blue' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);

        const link = await screen.findByRole('link', { name: 'Send by email' });
        expect(link.getAttribute('href')).toMatch(/^mailto:/);
        expect(mail(link).to).toBe(SITE.email);
        expect(mail(link).body).toContain('What is it called?\r\nExample Bakery');
        expect(mail(link).body).toContain('Which colour?\r\nBlue');
        // The page says who sends it before the client presses anything.
        expect(screen.getByText(/This opens your own mail app/)).toHaveTextContent('Nothing is sent until you press send there.');
    });

    it('follows a changed answer', async () => {
        const user = userEvent.setup();
        const { open } = await storeWith({ name: 'Example Bakery' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);

        await user.click(await screen.findByRole('button', { name: 'Change: What is it called?' }));
        const field = screen.getByRole('textbox', { name: 'What is it called?' });
        await user.clear(field);
        await user.type(field, 'Example Cafe');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        await screen.findByText('Example Cafe');
        expect(mail(screen.getByRole('link', { name: 'Send by email' })).body).toContain('Example Cafe');
    });

    it('offers nothing to send while nothing is answered, and says so', async () => {
        const { open } = await storeWith();
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        expect(await screen.findByText('There is nothing to send yet.')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Send by email' })).not.toBeInTheDocument();
    });

    it('asks for the file when the answers are too long for a mail link', async () => {
        const long: Intake = { id: 'long', title: 'Long intake', questions: [{ id: 'story', kind: 'text', prompt: 'Tell us more', limit: 3000, long: true }] };
        const { open } = await storeWith({ story: 'bread '.repeat(400) }, long);
        render(<Decisions intake={long} open={open} />);

        expect(
            await screen.findByText('Your answers are too long for a mail link. Download the Markdown file and attach it to the message.')
        ).toBeInTheDocument();
        const { body } = mail(screen.getByRole('link', { name: 'Send by email' }));
        expect(body).toContain('My answers are in the attached file.');
        expect(body).not.toContain('bread');
    });
});

describe('Decisions: forget my answers', () => {
    it('says where the answers are kept', async () => {
        const { open } = await storeWith({ name: 'Example Bakery' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        expect(await screen.findByRole('heading', { name: 'On this device' })).toBeInTheDocument();
        expect(screen.getByText(/Closing the browser does not remove them/)).toBeInTheDocument();
    });

    it('asks once, in place, and removes every answer on "Yes, remove them"', async () => {
        const user = userEvent.setup();
        const { store, open } = await storeWith({ name: 'Example Bakery', colour: 'blue' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);

        await user.click(await screen.findByRole('button', { name: 'Forget my answers' }));
        const ask = screen.getByRole('group', { name: 'Remove all 2 answers from this device? This cannot be undone.' });
        expect(ask).toHaveFocus();
        // Nothing is removed by asking.
        expect(Object.keys((await store.load()).answers)).toHaveLength(2);

        await user.click(within(ask).getByRole('button', { name: 'Yes, remove them' }));
        expect(await screen.findByText('Your answers are removed from this device.')).toBeInTheDocument();
        expect((await store.load()).answers).toEqual({});
        expect((await row('What is it called?')).getByText('No answer yet')).toBeInTheDocument();
        expect(screen.getByText('0 of 3 answered.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'On this device' })).toHaveFocus();
        // With nothing kept there is nothing to forget, and nothing to send.
        expect(screen.queryByRole('button', { name: 'Forget my answers' })).not.toBeInTheDocument();
        expect(screen.getByText('Nothing is kept yet.')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Send by email' })).not.toBeInTheDocument();
    });

    it('asks about one answer in the singular', async () => {
        const user = userEvent.setup();
        const { open } = await storeWith({ name: 'Example Bakery' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        await user.click(await screen.findByRole('button', { name: 'Forget my answers' }));
        expect(screen.getByRole('group', { name: 'Remove your answer from this device? This cannot be undone.' })).toBeInTheDocument();
    });

    it('leaves everything as it was on "Keep them", and gives the keyboard back', async () => {
        const user = userEvent.setup();
        const { store, open } = await storeWith({ name: 'Example Bakery', colour: 'blue' });
        render(<Decisions intake={TEST_INTAKE} open={open} />);

        await user.click(await screen.findByRole('button', { name: 'Forget my answers' }));
        await user.click(screen.getByRole('button', { name: 'Keep them' }));
        expect(screen.queryByRole('group', { name: /^Remove/ })).not.toBeInTheDocument();
        expect(Object.keys((await store.load()).answers)).toHaveLength(2);
        expect((await row('What is it called?')).getByText('Example Bakery')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Forget my answers' })).toHaveFocus();
    });

    it('offers nothing to forget when nothing is kept', async () => {
        const { open } = await storeWith();
        render(<Decisions intake={TEST_INTAKE} open={open} />);
        expect(await screen.findByText('Nothing is kept yet.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Forget my answers' })).not.toBeInTheDocument();
    });

    it('says so when the answers could not be removed, and keeps showing them', async () => {
        const user = userEvent.setup();
        const { store } = await storeWith({ name: 'Example Bakery' });
        const stuck: PortalStore = { ...store, clear: () => Promise.reject(new Error('storage is full')) };
        render(<Decisions intake={TEST_INTAKE} open={() => stuck} />);

        await user.click(await screen.findByRole('button', { name: 'Forget my answers' }));
        await user.click(screen.getByRole('button', { name: 'Yes, remove them' }));
        expect(await screen.findByText('Your answers could not be removed. Try again.')).toBeInTheDocument();
        expect((await row('What is it called?')).getByText('Example Bakery')).toBeInTheDocument();
    });
});
