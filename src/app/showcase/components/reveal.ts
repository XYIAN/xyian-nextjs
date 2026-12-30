import type { FocusEvent } from 'react';

/**
 * Firefox leaves a focused tile half hidden behind the pinned sketch. Keyboard focus only: moving
 * the page during a click could make the click miss.
 */
export const revealOnKeyboardFocus = ({ currentTarget }: FocusEvent<HTMLInputElement>) => {
    if (currentTarget.matches(':focus-visible')) currentTarget.scrollIntoView({ block: 'nearest' });
};
