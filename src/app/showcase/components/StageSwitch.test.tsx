import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IDEA_STAGES } from '@/constants/ideaParts';
import StageSwitch from './StageSwitch';

describe('StageSwitch', () => {
    it('offers each stage and shows which one is on', () => {
        render(<StageSwitch stage='blueprint' onChange={() => {}} />);
        const buttons = screen.getAllByRole('button');
        expect(buttons.map((button) => button.textContent)).toEqual(IDEA_STAGES.map(({ label }) => label));
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
        // It says whose it is: a visitor never sees it.
        expect(screen.getByRole('group', { name: "Owner's view" })).toBeInTheDocument();
    });

    it('asks for the stage that was chosen', () => {
        const onChange = vi.fn();
        render(<StageSwitch stage='answered' onChange={onChange} />);
        fireEvent.click(screen.getByRole('button', { name: 'All inked' }));
        expect(onChange).toHaveBeenCalledWith('inked');
    });
});
