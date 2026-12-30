import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import StepSwatches from './StepSwatches';

const [first, second] = IDEA_QUESTIONS;

describe('StepSwatches', () => {
    it('shows one swatch for each question, and says which are answered', () => {
        render(
            <StepSwatches
                questions={IDEA_QUESTIONS}
                answers={{ [first.id]: first.choices[1].id }}
                current={second.id}
                onChoose={() => {}}
            />
        );
        const swatches = screen.getAllByRole('button');
        expect(swatches).toHaveLength(IDEA_QUESTIONS.length);
        expect(swatches[0]).toHaveAccessibleName(`Question 1: ${first.choices[1].label}`);
        expect(swatches[0]).toHaveAttribute('data-answered');
        expect(swatches[1]).toHaveAccessibleName('Question 2: not answered yet');
        expect(swatches[1]).not.toHaveAttribute('data-answered');
        // Where the visitor is.
        expect(swatches.map((swatch) => swatch.getAttribute('aria-current'))).toEqual([null, 'step', null, null]);
        expect(screen.getByRole('list', { name: 'Your answers' })).toBeInTheDocument();
    });

    it('reports the question a visitor goes back to', () => {
        const onChoose = vi.fn();
        render(<StepSwatches questions={IDEA_QUESTIONS} answers={{}} onChoose={onChoose} />);
        fireEvent.click(screen.getByRole('button', { name: /^Question 3/ }));
        expect(onChoose).toHaveBeenCalledWith(IDEA_QUESTIONS[2].id);
    });
});
