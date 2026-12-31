import type { FocusEvent } from 'react';

/**
 * Firefox leaves a focused control half hidden behind anything pinned to the top of the page. Keyboard
 * focus only: moving the page during a click could make the click miss.
 */
export const revealOnKeyboardFocus = ({ currentTarget }: FocusEvent<HTMLInputElement>) => {
    if (currentTarget.matches(':focus-visible')) currentTarget.scrollIntoView({ block: 'nearest' });
};
