import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PORTAL_INTAKE } from '@/constants/portalIntake';
import { VISION_INTERVIEW } from '@/constants/portalVision';
import { createBrowserStore } from '@/lib/portalStore';
import Decisions from './Decisions';
import { download } from './download';
import Intake from './Intake';

// jsdom cannot save a file, so the test looks at what would have been saved.
vi.mock('./download', () => ({ download: vi.fn() }));

/** A stand-in store over a plain object, for a made-up client. */
const stored = () => {
    const items: Record<string, string> = {};
    const store = createBrowserStore(VISION_INTERVIEW, {
        getItem: (key) => items[key] ?? null,
        setItem: (key, value) => {
            items[key] = value;
        },
        removeItem: (key) => {
            delete items[key];
        },
    });
    return { store, open: () => store };
};

const { questions } = VISION_INTERVIEW;

describe('the vision interview on the portal pages', () => {
    it('is asked one question at a time, from the first to the last, and every answer is kept', async () => {
        const user = userEvent.setup();
        const { store, open } = stored();
        render(<Intake intake={VISION_INTERVIEW} open={open} />);

        for (const [index, question] of questions.entries()) {
            const control =
                question.kind === 'text'
                    ? await screen.findByRole('textbox', { name: question.prompt })
                    : await screen.findByRole('group', { name: question.prompt });
            expect(control).toBeInTheDocument();
            expect(screen.getByText(`Question ${index + 1} of ${questions.length}`)).toBeInTheDocument();
            if (question.kind === 'text') {
                if (question.hint) expect(screen.getByText(question.hint)).toBeInTheDocument();
                await user.type(control, `Made-up answer ${index + 1}`);
            } else {
                // The last choice: "Something else", wherever there is one.
                await user.click(screen.getByRole('radio', { name: new RegExp(`^${question.choices.at(-1)!.label}`) }));
            }
            await user.click(screen.getByRole('button', { name: 'Save and continue' }));
        }

        expect(await screen.findByRole('heading', { name: 'That is all the questions' })).toBeInTheDocument();
        expect(screen.getByText(`${questions.length} of ${questions.length} answered.`)).toBeInTheDocument();
        const { answers } = await store.load();
        expect(Object.keys(answers)).toEqual(questions.map(({ id }) => id));
        expect(answers[questions[0].id].value).toBe('Made-up answer 1');
    }, 30_000);

    it('shows every question on "Your decisions", and the download holds them all', async () => {
        const user = userEvent.setup();
        const { store, open } = stored();
        await store.save(questions[0].id, 'A full shop on a Saturday.');
        render(<Decisions intake={VISION_INTERVIEW} open={open} />);

        for (const question of questions) expect(await screen.findByRole('heading', { name: question.prompt })).toBeInTheDocument();
        expect(screen.getByText('A full shop on a Saturday.')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Markdown/ }));
        const [name, , text] = vi.mocked(download).mock.calls[0];
        expect(name).toBe('intake-vision.md');
        expect(text).toContain(`# ${VISION_INTERVIEW.title}`);
        for (const question of questions) expect(text).toContain(question.prompt);
        expect(text).toContain('A full shop on a Saturday.');
    });

    it('names its files after the set, and the generic five keep the names their files always had', async () => {
        const user = userEvent.setup();
        vi.mocked(download).mockClear();
        const { open } = stored();
        const { unmount } = render(<Decisions intake={VISION_INTERVIEW} open={open} />);
        await user.click(await screen.findByRole('button', { name: /Markdown/ }));
        await user.click(screen.getByRole('button', { name: /JSON/ }));
        unmount();

        const generic = createBrowserStore(PORTAL_INTAKE, { getItem: () => null, setItem: () => {}, removeItem: () => {} });
        render(<Decisions intake={PORTAL_INTAKE} open={() => generic} />);
        await user.click(await screen.findByRole('button', { name: /Markdown/ }));
        await user.click(screen.getByRole('button', { name: /JSON/ }));
        expect(vi.mocked(download).mock.calls.map(([name]) => name)).toEqual(['intake-vision.md', 'intake-vision.json', 'intake.md', 'intake.json']);
    });
});
