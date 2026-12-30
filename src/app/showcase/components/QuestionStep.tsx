'use client';

import { useState } from 'react';
import type { IdeaQuestion } from '@/constants/ideaQuestions';
import { revealOnKeyboardFocus } from './reveal';

interface QuestionStepProps {
    question: IdeaQuestion;
    /** The id of the chosen answer, if there is one. */
    answer?: string;
    onAnswer: (choice: string) => void;
}

/**
 * One question, as a named group of radio buttons: a tap, a click, the arrow keys and a screen reader
 * all work without extra code. It does not keep the answer: that comes in, and a new one goes out.
 */
const QuestionStep = ({ question, answer, onAnswer }: QuestionStepProps) => {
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

export default QuestionStep;
