import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import type { TextQuestion } from '@/types';
import QuestionStep from './QuestionStep';

const [question] = IDEA_QUESTIONS;
const SHORT: TextQuestion = { id: 'name', kind: 'text', prompt: 'What is it called?', limit: 20 };
const LONG: TextQuestion = { id: 'story', kind: 'text', prompt: 'Tell us more', hint: 'A few lines will do.', limit: 200, long: true };

describe('QuestionStep, a choice', () => {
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

describe('QuestionStep, a typed answer', () => {
    it('asks with a field named by the question, one line high', () => {
        render(<QuestionStep question={SHORT} onAnswer={() => {}} />);
        const field = screen.getByRole('textbox', { name: 'What is it called?' });
        expect(field.tagName).toBe('INPUT');
        expect(field).toHaveValue('');
        expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    });

    it('gives a longer answer room for a few lines', () => {
        render(<QuestionStep question={LONG} onAnswer={() => {}} />);
        expect(screen.getByRole('textbox', { name: 'Tell us more' }).tagName).toBe('TEXTAREA');
    });

    it('stops at the limit and says how much is left, with the hint', () => {
        render(<QuestionStep question={LONG} answer='Twelve chars' onAnswer={() => {}} />);
        const field = screen.getByRole('textbox', { name: 'Tell us more' });
        expect(field).toHaveAttribute('maxlength', '200');
        expect(field).toHaveAccessibleDescription('A few lines will do. 188 characters left');
    });

    it('says "1 character left" for one', () => {
        render(<QuestionStep question={SHORT} answer={'x'.repeat(19)} onAnswer={() => {}} />);
        expect(screen.getByRole('textbox')).toHaveAccessibleDescription('1 character left');
    });

    it('shows the answer it is given, and reports what is typed', () => {
        const onAnswer = vi.fn();
        render(<QuestionStep question={SHORT} answer='Example' onAnswer={onAnswer} />);
        const field = screen.getByRole('textbox');
        expect(field).toHaveValue('Example');

        fireEvent.change(field, { target: { value: 'Example Bakery' } });
        expect(onAnswer).toHaveBeenCalledWith('Example Bakery');
    });
});
