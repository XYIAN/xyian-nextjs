/**
 * What a visitor changes by hand once the questions are done: a business name, the colour mood, the
 * sections of the mockup and the four extras. Words and limits only. The moods are the choices of
 * question 4, in ideaQuestions.ts; the sections are the parts in ideaParts.ts; the extras are in ideaExtras.ts.
 */

/** The longest name the mockup shows. Long enough for a real one, short enough to stay on a phone's line or two. */
export const IDEA_NAME_LIMIT = 40;

export const IDEA_TUNE_WORDS = {
    title: 'Make it yours',
    name: 'Business name',
    nameHint: 'Shown in the mockup only. It is not in the link and is not saved.',
    mood: 'Colour mood',
    /** The line that opens the two groups of switches. They are folded away until asked for. */
    more: 'Sections and extras',
    sections: 'Sections',
    /** In the summary of the idea, before the sections that are switched off. */
    off: 'Sections switched off',
    extras: 'Extras',
    extrasHint: 'Each one adds a sample to the mockup. Nothing in them is real.',
};
