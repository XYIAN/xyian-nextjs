'use client';

import { useId, useState } from 'react';
import type { ChoiceQuestion, Question, TextQuestion } from '@/types';
import { revealOnKeyboardFocus } from './reveal';

interface StepProps<Asked> {
    question: Asked;
    /** The answer so far: the id of the chosen answer, or what is typed. */
    answer?: string;
    onAnswer: (answer: string) => void;
}

/**
 * A choice, as a named group of radio buttons: a tap, a click, the arrow keys and a screen reader all
 * work without extra code.
 */
const ChoiceStep = ({ question, answer, onAnswer }: StepProps<ChoiceQuestion>) => {
    // Safari forgets that focus came from the keyboard once an arrow key moves it to the next radio
    // button, so `:focus-visible` alone would leave the tile in use without an outline there.
    const [byKeyboard, setByKeyboard] = useState(false);

    return (
        <fieldset
            className='idea-question'
            data-question={question.id}
            data-keyboard={byKeyboard || undefined}
            onKeyDown={() => setByKeyboard(true)}
            onPointerDown={() => setByKeyboard(false)}
        >
            <legend>{question.prompt}</legend>
            <div className='idea-question__grid'>
                {question.choices.map(({ id, label, hint, icon }) => (
                    <label key={id} className='idea-choice' data-choice={id}>
                        <input
                            type='radio'
                            name={question.id}
                            value={id}
                            checked={id === answer}
                            onChange={() => onAnswer(id)}
                            onFocus={revealOnKeyboardFocus}
                        />
                        <i className={`pi ${icon}`} aria-hidden='true' />
                        <span className='idea-choice__label'>{label}</span>
                        <span className='idea-choice__hint'>{hint}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
};

/**
 * A typed answer, as a field named by the question. It stops at the question's limit, and the hint and
 * how much is left are read out with the field.
 */
const TextStep = ({ question, answer = '', onAnswer }: StepProps<TextQuestion>) => {
    const id = useId();
    const left = question.limit - answer.length;
    const field = {
        id,
        name: question.id,
        value: answer,
        maxLength: question.limit,
        // A client's answers are theirs: the browser is not asked to remember them for other forms.
        autoComplete: 'off',
        'aria-describedby': `${question.hint ? `${id}-hint ` : ''}${id}-left`,
        // Cut here as well: not every way of filling a field stops at `maxLength`.
        onChange: ({ target }: { target: { value: string } }) => onAnswer(target.value.slice(0, question.limit)),
    };

    return (
        <div className='question-text' data-question={question.id}>
            <label htmlFor={id}>{question.prompt}</label>
            {question.hint && (
                <p id={`${id}-hint`} className='question-text__hint'>
                    {question.hint}
                </p>
            )}
            {question.long ? <textarea rows={5} {...field} /> : <input type='text' {...field} />}
            <p id={`${id}-left`} className='question-text__left'>
                {left} {left === 1 ? 'character' : 'characters'} left
            </p>
        </div>
    );
};

/**
 * One question on screen, of either kind. It does not keep the answer: that comes in, and a new one
 * goes out. "Build your idea" and the client portal both ask with it.
 */
const QuestionStep = ({ question, answer, onAnswer }: StepProps<Question>) =>
    question.kind === 'text' ? (
        <TextStep question={question} answer={answer} onAnswer={onAnswer} />
    ) : (
        <ChoiceStep question={question} answer={answer} onAnswer={onAnswer} />
    );

export default QuestionStep;
