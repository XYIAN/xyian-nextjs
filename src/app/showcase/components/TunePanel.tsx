'use client';

import { useId, useState } from 'react';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import type { IdeaPartId } from '@/constants/ideaParts';
import type { IdeaPiece } from '@/constants/ideaPieces';
import { IDEA_NAME_LIMIT, IDEA_TUNE_WORDS } from '@/constants/ideaTune';
import type { ExtraSwitch, IdeaSection } from '@/lib/ideas';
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
    /** The sections of the mockup, each on or off. A kind's main part is not among them. */
    sections: readonly IdeaSection[];
    /** Which part has no switch, and why, in a line under the sections. */
    kept?: string;
    onSection: (part: IdeaPartId) => void;
    /** The four extras, each on when its piece is picked. */
    extras: readonly ExtraSwitch[];
    onExtra: (piece: IdeaPiece) => void;
}

/**
 * What a visitor changes by hand once the questions are done: a business name, the colour mood, the
 * sections of the mockup and the four extras. It keeps none of them. The name goes to the mockup and
 * nowhere else; the mood is the answer to question 4, so choosing one here changes that answer; an
 * extra is one of the pieces of "What else should it do?", so its switch picks that piece.
 */
const TunePanel = ({ name, onName, mood, onMood, sections, kept, onSection, extras, onExtra }: TunePanelProps) => {
    const id = useId();
    // Safari forgets that focus came from the keyboard once an arrow key moves it to the next radio
    // button, so `:focus-visible` alone would leave the mood in use without an outline there.
    const [byKeyboard, setByKeyboard] = useState(false);

    const switches = (
        <>
            {sections.length > 0 && (
                <fieldset className='idea-switches' aria-describedby={kept ? `${id}-kept` : undefined}>
                    <legend>{IDEA_TUNE_WORDS.sections}</legend>
                    <div className='idea-switches__row'>
                        {sections.map(({ part, on }) => (
                            <label key={part.id} className='idea-switch'>
                                <input
                                    type='checkbox'
                                    checked={on}
                                    onChange={() => onSection(part.id)}
                                    onFocus={revealOnKeyboardFocus}
                                />
                                <span>{part.label}</span>
                            </label>
                        ))}
                    </div>
                    {kept && <p id={`${id}-kept`}>{kept}</p>}
                </fieldset>
            )}

            {extras.length > 0 && (
                <fieldset className='idea-switches' aria-describedby={`${id}-extras`}>
                    <legend>{IDEA_TUNE_WORDS.extras}</legend>
                    <div className='idea-switches__row'>
                        {extras.map(({ extra, piece, on }) => (
                            <label key={extra.id} className='idea-switch'>
                                <input
                                    type='checkbox'
                                    checked={on}
                                    onChange={() => onExtra(piece)}
                                    onFocus={revealOnKeyboardFocus}
                                />
                                <span>{piece.label}</span> <span className='idea-switch__adds'>{extra.adds}</span>
                            </label>
                        ))}
                    </div>
                    <p id={`${id}-extras`}>{IDEA_TUNE_WORDS.extrasHint}</p>
                </fieldset>
            )}
        </>
    );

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

            {/* Folded away until asked for, so that on a phone the mockup is still in view under the panel. */}
            {sections.length + extras.length > 0 && (
                <details className='idea-more'>
                    <summary>{IDEA_TUNE_WORDS.more}</summary>
                    {switches}
                </details>
            )}
        </section>
    );
};

export default TunePanel;
