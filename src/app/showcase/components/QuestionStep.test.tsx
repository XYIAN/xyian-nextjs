import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import QuestionStep from './QuestionStep';

const [question] = IDEA_QUESTIONS;

describe('QuestionStep', () => {
    it('asks one question as a named group of radio buttons', () => {
        render(<QuestionStep question={question} onAnswer={() => {}} />);
        expect(screen.getByRole('group', { name: question.prompt })).toBeInTheDocument();
        expect(screen.getAllByRole('radio')).toHaveLength(question.choices.length);
        expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
    });

    it('shows the answer it is given, and reports a new one by its id', () => {
        const onAnswer = vi.fn();
        const [first, second] = question.choices;
        render(<QuestionStep question={question} answer={first.id} onAnswer={onAnswer} />);
        expect(screen.getByRole('radio', { name: new RegExp(`^${first.label}`) })).toBeChecked();

        fireEvent.click(screen.getByRole('radio', { name: new RegExp(`^${second.label}`) }));
        expect(onAnswer).toHaveBeenCalledWith(second.id);
    });
});
