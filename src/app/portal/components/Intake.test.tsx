import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createBrowserStore, PortalStoreError, type PortalStore } from '@/lib/portalStore';
import { TEST_INTAKE } from '@/test/portalStore.contract';
import Intake from './Intake';

/** A stand-in store over a plain object, with a made-up client's answers already in it. */
const storeWith = (answers: Record<string, string> = {}) => {
    const items: Record<string, string> = {};
    const store = createBrowserStore(TEST_INTAKE, {
        getItem: (key) => items[key] ?? null,
        setItem: (key, value) => {
            items[key] = value;
        },
        removeItem: (key) => {
            delete items[key];
        },
    });
    const ready = Object.entries(answers).reduce(
        (before, [question, value]) => before.then(() => store.save(question, value)),
        Promise.resolve() as Promise<unknown>
    );
    return { store, open: () => store, ready };
};

const button = (name: string) => screen.getByRole('button', { name });

describe('Intake', () => {
    it('opens at the first question and says how far along it is', async () => {
        const { open } = storeWith();
        render(<Intake intake={TEST_INTAKE} open={open} />);
        expect(await screen.findByRole('textbox', { name: 'What is it called?' })).toHaveValue('');
        expect(screen.getByText('Question 1 of 3')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    });

    it('opens at the first question without an answer', async () => {
        const { open, ready } = storeWith({ name: 'Example Bakery' });
        await ready;
        render(<Intake intake={TEST_INTAKE} open={open} />);
        expect(await screen.findByRole('group', { name: 'Which colour?' })).toBeInTheDocument();
        expect(screen.getByText('Question 2 of 3')).toBeInTheDocument();
    });

    it('keeps an answer, says so and moves on', async () => {
        const user = userEvent.setup();
        const { store, open } = storeWith();
        render(<Intake intake={TEST_INTAKE} open={open} />);
        await user.type(await screen.findByRole('textbox', { name: 'What is it called?' }), 'Example Bakery');
        await user.click(button('Save and continue'));

        expect(await screen.findByRole('group', { name: 'Which colour?' })).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Saved.');
        expect((await store.load()).answers.name.value).toBe('Example Bakery');
    });

    it('does not offer to save when there is nothing to keep', async () => {
        const { open } = storeWith();
        render(<Intake intake={TEST_INTAKE} open={open} />);
        await screen.findByRole('textbox', { name: 'What is it called?' });
        expect(button('Save and continue')).toBeDisabled();
    });

    it('passes a question by without keeping what was typed', async () => {
        const user = userEvent.setup();
        const { store, open } = storeWith();
        render(<Intake intake={TEST_INTAKE} open={open} />);
        await user.type(await screen.findByRole('textbox', { name: 'What is it called?' }), 'Example');
        await user.click(button('Skip for now'));

        expect(await screen.findByRole('group', { name: 'Which colour?' })).toBeInTheDocument();
        expect((await store.load()).answers).toEqual({});
    });

    it('goes back to the question before, with its answer filled in', async () => {
        const user = userEvent.setup();
        const { open, ready } = storeWith({ name: 'Example Bakery' });
        await ready;
        render(<Intake intake={TEST_INTAKE} open={open} />);
        await screen.findByRole('group', { name: 'Which colour?' });
        await user.click(button('Back'));
        expect(await screen.findByRole('textbox', { name: 'What is it called?' })).toHaveValue('Example Bakery');
    });

    it('moves to the next question itself, so a keyboard has not to look for it', async () => {
        const user = userEvent.setup();
        const { open, ready } = storeWith({ name: 'Example Bakery' });
        await ready;
        render(<Intake intake={TEST_INTAKE} open={open} />);
        await user.click(await screen.findByRole('radio', { name: /^Blue/ }));
        await user.click(button('Save and continue'));
        expect(await screen.findByRole('textbox', { name: 'Tell us more' })).toHaveFocus();
    });

    it('says that is all, and leads to the decisions, after the last question', async () => {
        const user = userEvent.setup();
        const { open, ready } = storeWith({ name: 'Example Bakery', colour: 'red' });
        await ready;
        render(<Intake intake={TEST_INTAKE} open={open} />);
        await user.type(await screen.findByRole('textbox', { name: 'Tell us more' }), 'Bread and cakes.');
        await user.click(button('Save and continue'));

        expect(await screen.findByRole('heading', { name: 'That is all the questions' })).toBeInTheDocument();
        expect(screen.getByText('3 of 3 answered.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'See your decisions' })).toHaveAttribute('href', '/portal/decisions');
    });

    it('has nothing left to ask a client who answered everything', async () => {
        const { open, ready } = storeWith({ name: 'Example Bakery', colour: 'red', story: 'Bread.' });
        await ready;
        render(<Intake intake={TEST_INTAKE} open={open} />);
        expect(await screen.findByRole('heading', { name: 'That is all the questions' })).toBeInTheDocument();
    });

    it('says why when the store will not keep an answer, and stays on the question', async () => {
        const user = userEvent.setup();
        const refusing: PortalStore = {
            load: async () => ({ intake: 'test', answers: {} }),
            save: async () => {
                throw new PortalStoreError('That is longer than 20 characters.');
            },
            clear: async () => ({ intake: 'test', answers: {} }),
        };
        render(<Intake intake={TEST_INTAKE} open={() => refusing} />);
        await user.type(await screen.findByRole('textbox', { name: 'What is it called?' }), 'Example');
        await user.click(button('Save and continue'));

        expect(await screen.findByText('That is longer than 20 characters.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'What is it called?' })).toHaveValue('Example');
    });
});
