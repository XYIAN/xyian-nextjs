import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IDEA_KINDS } from '@/constants/ideaParts';
import { buildMockup } from '@/lib/ideas';
import Mockup from './Mockup';

describe('Mockup', () => {
    it('is a blueprint until an answer inks a part', () => {
        const { container, rerender } = render(<Mockup mockup={buildMockup({})} />);
        const frame = container.querySelector('.idea-sketch');
        expect(frame).toHaveAttribute('data-stage', 'blueprint');
        expect(container.querySelector('.idea-blueprint')).toBeInTheDocument();
        expect(container.querySelector('[data-part]')).not.toBeInTheDocument();

        rerender(<Mockup mockup={buildMockup({ kind: 'shop' })} />);
        expect(frame).toHaveAttribute('data-stage', 'inked');
        expect(container.querySelector('[data-part]')).toHaveAttribute('data-part', 'basket');
        expect(container.querySelector('.idea-blueprint')).not.toBeInTheDocument();
    });

    it.each(IDEA_KINDS)('draws the main part of $name', ({ id, main }) => {
        const { container } = render(<Mockup mockup={buildMockup({ kind: id })} />);
        const part = container.querySelector(`svg[data-part='${main}']`);
        expect(part).toBeInTheDocument();
        // Something to ink: a part with no shapes would show nothing.
        expect(part!.children.length).toBeGreaterThan(2);
    });

    it('is a drawing, so screen readers skip it and hear the status line instead', () => {
        const { container } = render(
            <Mockup mockup={buildMockup({ kind: 'booking' })}>
                <span>Bookings</span>
            </Mockup>
        );
        expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
        // The pieces a visitor adds are drawn inside the same frame.
        expect(container.querySelector('.idea-sketch__blocks')).toHaveTextContent('Bookings');
    });
});
