/**
 * Moves the light of the one lit element inside `container` with the pointer, at most once a frame.
 * `selector` finds the elements that use the pointer-light styles. Returns a function that stops it.
 */
export const pointerLight = (container: HTMLElement, selector: string) => {
    let frame = 0;
    let last: { target: HTMLElement; x: number; y: number } | null = null;

    const draw = () => {
        frame = 0;
        if (!last) return;
        const { left, top } = last.target.getBoundingClientRect();
        last.target.style.setProperty('--fx-light-x', `${Math.round(last.x - left)}px`);
        last.target.style.setProperty('--fx-light-y', `${Math.round(last.y - top)}px`);
    };

    const onMove = ({ target, pointerType, clientX, clientY }: PointerEvent) => {
        if (pointerType === 'touch') return;
        const lit = (target as Element).closest<HTMLElement>(selector);
        if (document.documentElement.dataset.motion === 'still') {
            // Back to where it rests, in case it was following before.
            lit?.style.removeProperty('--fx-light-x');
            lit?.style.removeProperty('--fx-light-y');
            return;
        }
        last = lit && { target: lit, x: clientX, y: clientY };
        if (lit) frame ||= requestAnimationFrame(draw);
    };

    container.addEventListener('pointermove', onMove, { passive: true });
    return () => {
        container.removeEventListener('pointermove', onMove);
        cancelAnimationFrame(frame);
    };
};
