import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { IDEA_PIECES } from '@/constants/ideaPieces';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { IDEA_NAME_LIMIT, IDEA_TUNE_WORDS } from '@/constants/ideaTune';
import { extraSwitches, ideaSections, keptSaid, toggleOff } from '@/lib/ideas';
import TunePanel from './TunePanel';

const MOODS = IDEA_QUESTIONS.find(({ id }) => id === 'mood')!.choices;

/** The panel with a name and a mood that follow what is done to it, as the page keeps them. */
const FOUR = { kind: 'booking', subject: 'health', ask: 'cost', mood: 'calm' };
/** Nothing to switch: what the panel is given when only the name and the mood are looked at. */
const NO_SWITCHES = { sections: [], extras: [], onSection: () => {}, onExtra: () => {} };

const Held = ({ onMood = () => {} }: { onMood?: (mood: string) => void }) => {
    const [name, setName] = useState('');
    const [mood, setMood] = useState<string>();
    const [off, setOff] = useState<string[]>([]);
    const [picked, setPicked] = useState<string[]>([]);
    return (
        <TunePanel
            name={name}
            onName={setName}
            mood={mood}
            onMood={(id) => {
                setMood(id);
                onMood(id);
            }}
            sections={ideaSections(FOUR, off)}
            kept={keptSaid(FOUR)}
            onSection={(id) => setOff(toggleOff(off, id))}
            extras={extraSwitches(
                IDEA_PIECES,
                IDEA_PIECES.filter(({ id }) => picked.includes(id))
            )}
            onExtra={({ id }) => setPicked(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id])}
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
        const { rerender } = render(<TunePanel name='' onName={onName} onMood={() => {}} {...NO_SWITCHES} />);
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

    it('offers the sections of the mockup as switches, all on, and says which part stays', async () => {
        render(<Held />);
        const group = screen.getByRole('group', { name: IDEA_TUNE_WORDS.sections });
        const switches = within(group).getAllByRole('checkbox');
        expect(switches.map((box) => box.closest('label')?.textContent?.trim())).toEqual(['First screen', 'Card row', 'Price list']);
        for (const box of switches) expect(box).toBeChecked();
        // The main part is no switch: it is named in a line, and the group is described by it.
        expect(within(group).queryByRole('checkbox', { name: /time picker/i })).toBeNull();
        expect(group).toHaveAccessibleDescription('The time picker stays on. It is what a booking site is for.');

        await userEvent.click(within(group).getByRole('checkbox', { name: 'Card row' }));
        expect(within(group).getByRole('checkbox', { name: 'Card row' })).not.toBeChecked();
        expect(within(group).getByRole('checkbox', { name: 'First screen' })).toBeChecked();
        await userEvent.click(within(group).getByRole('checkbox', { name: 'Card row' }));
        expect(within(group).getByRole('checkbox', { name: 'Card row' })).toBeChecked();
    });

    it('hands on which section was switched', async () => {
        const onSection = vi.fn();
        render(<TunePanel name='' onName={() => {}} onMood={() => {}} {...NO_SWITCHES} sections={ideaSections(FOUR)} onSection={onSection} />);
        await userEvent.click(screen.getByRole('checkbox', { name: 'Price list' }));
        expect(onSection).toHaveBeenLastCalledWith('prices');
    });

    it('offers the four extras as switches, off, each named by its piece and by what it adds', async () => {
        render(<Held />);
        const group = screen.getByRole('group', { name: IDEA_TUNE_WORDS.extras });
        expect(group).toHaveAccessibleDescription(IDEA_TUNE_WORDS.extrasHint);
        expect(IDEA_TUNE_WORDS.extrasHint).toMatch(/sample/i);
        const switches = within(group).getAllByRole('checkbox');
        expect(switches).toHaveLength(4);
        for (const box of switches) expect(box).not.toBeChecked();
        expect(within(group).getByRole('checkbox', { name: /^Customer accounts.*sample account/i })).toBeInTheDocument();
        expect(within(group).getByRole('checkbox', { name: /^Progress tracking.*sample chart/i })).toBeInTheDocument();
        expect(within(group).getByRole('checkbox', { name: /^Payments.*sample receipt/i })).toBeInTheDocument();
        expect(within(group).getByRole('checkbox', { name: /^AI help.*scripted demo/i })).toBeInTheDocument();

        await userEvent.click(within(group).getByRole('checkbox', { name: /^Payments/ }));
        expect(within(group).getByRole('checkbox', { name: /^Payments/ })).toBeChecked();
        expect(within(group).getAllByRole('checkbox', { checked: true })).toHaveLength(1);
    });

    it('hands on the piece of the extra that was switched', async () => {
        const onExtra = vi.fn();
        render(<TunePanel name='' onName={() => {}} onMood={() => {}} {...NO_SWITCHES} extras={extraSwitches(IDEA_PIECES, [])} onExtra={onExtra} />);
        await userEvent.click(screen.getByRole('checkbox', { name: /^AI help/ }));
        expect(onExtra).toHaveBeenLastCalledWith(IDEA_PIECES.find(({ id }) => id === 'ai'));
    });

    it('shows no group of sections when there is none to switch', () => {
        render(<TunePanel name='' onName={() => {}} onMood={() => {}} {...NO_SWITCHES} />);
        expect(screen.queryByRole('group', { name: IDEA_TUNE_WORDS.sections })).toBeNull();
        expect(screen.queryByText(IDEA_TUNE_WORDS.more)).toBeNull();
    });

    it('keeps the switches folded away under one line until it is opened', () => {
        const { container } = render(<Held />);
        const fold = container.querySelector('details')!;
        expect(fold).not.toHaveAttribute('open');
        expect(fold.querySelector('summary')).toHaveTextContent(IDEA_TUNE_WORDS.more);
        // Both groups are inside it, and the name and the mood are not.
        expect(fold.querySelectorAll('fieldset')).toHaveLength(2);
        expect(fold.querySelector('input[type="text"], input[type="radio"]')).toBeNull();
    });
});
