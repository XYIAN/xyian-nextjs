'use client';

import { useId, useState } from 'react';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { IDEA_NAME_LIMIT, IDEA_TUNE_WORDS } from '@/constants/ideaTune';
import { revealOnKeyboardFocus } from '@/components/questions/reveal';

// The moods are the answers to "How should it feel?": one list, asked there and offered again here.
const MOODS = IDEA_QUESTIONS.find(({ id }) => id === 'mood')?.choices ?? [];

interface TunePanelProps {
    /** The name as typed. The page keeps it, in memory only. */
    name: string;
    onName: (name: string) => void;
    /** The id of the chosen mood, if there is one. */
    mood?: string;
    onMood: (mood: string) => void;
}

/**
 * What a visitor changes by hand once the questions are done: a business name and the colour mood.
 * It keeps neither. The name goes to the mockup and nowhere else; the mood is the answer to question 4,
 * so choosing one here changes that answer.
 */
const TunePanel = ({ name, onName, mood, onMood }: TunePanelProps) => {
    const id = useId();
    // Safari forgets that focus came from the keyboard once an arrow key moves it to the next radio
    // button, so `:focus-visible` alone would leave the mood in use without an outline there.
    const [byKeyboard, setByKeyboard] = useState(false);

    return (
        <section className='idea-tune' aria-labelledby={`${id}-title`}>
            <h3 id={`${id}-title`}>{IDEA_TUNE_WORDS.title}</h3>

            <div className='idea-tune__field'>
                <label htmlFor={`${id}-name`}>{IDEA_TUNE_WORDS.name}</label>
                <input
                    id={`${id}-name`}
                    type='text'
                    value={name}
                    maxLength={IDEA_NAME_LIMIT}
                    autoComplete='organization'
                    aria-describedby={`${id}-hint`}
                    onChange={({ target }) => onName(target.value.slice(0, IDEA_NAME_LIMIT))}
                />
                <p id={`${id}-hint`}>{IDEA_TUNE_WORDS.nameHint}</p>
            </div>

            <div
                className='idea-moods'
                role='radiogroup'
                aria-labelledby={`${id}-mood`}
                data-keyboard={byKeyboard || undefined}
                onKeyDown={() => setByKeyboard(true)}
                onPointerDown={() => setByKeyboard(false)}
            >
                <p className='idea-moods__label' id={`${id}-mood`}>
                    {IDEA_TUNE_WORDS.mood}
                </p>
                <div className='idea-moods__row'>
                    {MOODS.map(({ id: choice, label }) => (
                        // Each chip wears its mood's own two colours, which the theme gives by this name.
                        <label key={choice} className='idea-mood' data-mood={choice}>
                            <input
                                type='radio'
                                name={`${id}-mood`}
                                value={choice}
                                checked={choice === mood}
                                onChange={() => onMood(choice)}
                                onFocus={revealOnKeyboardFocus}
                            />
                            <span className='idea-mood__swatch' aria-hidden='true' />
                            {label}
                        </label>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default TunePanel;
