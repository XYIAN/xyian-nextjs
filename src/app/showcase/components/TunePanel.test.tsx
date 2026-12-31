import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { IDEA_NAME_LIMIT, IDEA_TUNE_WORDS } from '@/constants/ideaTune';
import TunePanel from './TunePanel';

const MOODS = IDEA_QUESTIONS.find(({ id }) => id === 'mood')!.choices;

/** The panel with a name and a mood that follow what is done to it, as the page keeps them. */
const Held = ({ onMood = () => {} }: { onMood?: (mood: string) => void }) => {
    const [name, setName] = useState('');
    const [mood, setMood] = useState<string>();
    return (
        <TunePanel
            name={name}
            onName={setName}
            mood={mood}
            onMood={(id) => {
                setMood(id);
                onMood(id);
            }}
        />
    );
};

describe('TunePanel', () => {
    it('has a name field with a label, a limit and a line that says where the name goes', () => {
        render(<Held />);
        const field = screen.getByRole('textbox', { name: IDEA_TUNE_WORDS.name });
        expect(field).toHaveAttribute('maxlength', String(IDEA_NAME_LIMIT));
        expect(field).toHaveAccessibleDescription(IDEA_TUNE_WORDS.nameHint);
        expect(IDEA_TUNE_WORDS.nameHint).toMatch(/not in the link/i);
        expect(IDEA_TUNE_WORDS.nameHint).toMatch(/not saved/i);
    });

    it('hands on what is typed, and never more than the limit', async () => {
        const onName = vi.fn();
        const { rerender } = render(<TunePanel name='' onName={onName} onMood={() => {}} />);
        await userEvent.type(screen.getByRole('textbox'), 'E');
        expect(onName).toHaveBeenLastCalledWith('E');

        rerender(<Held />);
        await userEvent.type(screen.getByRole('textbox'), 'Example Bakery');
        expect(screen.getByRole('textbox')).toHaveValue('Example Bakery');
        await userEvent.clear(screen.getByRole('textbox'));
        await userEvent.type(screen.getByRole('textbox'), 'x'.repeat(IDEA_NAME_LIMIT + 5));
        expect(screen.getByRole('textbox')).toHaveValue('x'.repeat(IDEA_NAME_LIMIT));
    });

    it('offers the four colour moods of question 4 as one group, with the chosen one marked', async () => {
        const onMood = vi.fn();
        render(<Held onMood={onMood} />);
        const group = screen.getByRole('radiogroup', { name: IDEA_TUNE_WORDS.mood });
        expect(within(group).getAllByRole('radio').map((radio) => radio.closest('label')?.textContent?.trim())).toEqual(
            MOODS.map(({ label }) => label)
        );
        expect(within(group).queryByRole('radio', { checked: true })).toBeNull();

        await userEvent.click(within(group).getByRole('radio', { name: 'Warm' }));
        expect(onMood).toHaveBeenLastCalledWith('warm');
        expect(within(group).getByRole('radio', { name: 'Warm' })).toBeChecked();
        expect(within(group).getAllByRole('radio', { checked: true })).toHaveLength(1);
    });

    it('moves between the moods with the arrow keys, as one stop for Tab', async () => {
        const onMood = vi.fn();
        render(<Held onMood={onMood} />);
        await userEvent.click(screen.getByRole('radio', { name: 'Calm' }));
        await userEvent.keyboard('{ArrowRight}');
        expect(onMood).toHaveBeenLastCalledWith('fresh');
        // One name for the four, so the browser treats them as one group.
        const names = new Set(screen.getAllByRole('radio').map((radio) => radio.getAttribute('name')));
        expect(names.size).toBe(1);
    });

    it('marks each mood with its own colours, which the theme gives', () => {
        render(<Held />);
        expect(screen.getAllByRole('radio').map((radio) => radio.closest('[data-mood]')?.getAttribute('data-mood'))).toEqual(
            MOODS.map(({ id }) => id)
        );
    });
});
