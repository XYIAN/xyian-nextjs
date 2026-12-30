import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IDEA_PARTS } from '@/constants/ideaParts';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { buildMockup } from '@/lib/ideas';
import Mockup from './Mockup';

const FOUR = { kind: 'booking', subject: 'health', ask: 'cost', mood: 'calm' };
const drawn = (container: HTMLElement) =>
    [...container.querySelectorAll('.idea-sketch__parts > *')].map(
        (drawing) => drawing.getAttribute('data-part') ?? `blueprint ${drawing.getAttribute('data-slot')}`
    );

describe('Mockup', () => {
    it('is a blueprint until an answer inks a part, and inks only that part', () => {
        const { container, rerender } = render(<Mockup mockup={buildMockup({})} />);
        const frame = container.querySelector('.idea-sketch');
        expect(frame).toHaveAttribute('data-stage', 'blueprint');
        expect(drawn(container)).toEqual(['blueprint first', 'blueprint main', 'blueprint detail']);

        rerender(<Mockup mockup={buildMockup({ kind: 'shop' })} />);
        expect(frame).toHaveAttribute('data-stage', 'inked');
        expect(drawn(container)).toEqual(['blueprint first', 'basket', 'blueprint detail']);
    });

    it('is finished when four answers have inked every place and set the mood', () => {
        const { container } = render(<Mockup mockup={buildMockup(FOUR)} />);
        const frame = container.querySelector('.idea-sketch');
        expect(frame).toHaveAttribute('data-stage', 'finished');
        expect(frame).toHaveAttribute('data-mood', 'calm');
        expect(drawn(container)).toEqual(['first-screen', 'time-picker', 'prices']);
        expect(container.querySelector('.idea-blueprint')).not.toBeInTheDocument();
    });

    it.each(IDEA_PARTS)('has a drawing of $name', ({ id, inkedBy }) => {
        const [choice] = IDEA_QUESTIONS.find((question) => question.id === inkedBy.question)!.choices;
        const { container } = render(
            <Mockup mockup={buildMockup({ [inkedBy.question]: inkedBy.choice ?? choice.id })} />
        );
        const part = container.querySelector(`svg[data-part='${id}']`);
        expect(part).toBeInTheDocument();
        // Something to ink: a part with no shapes would show nothing.
        expect(part!.children.length).toBeGreaterThan(2);
    });

    it('draws the first screen for the subject, a different one for each', () => {
        const subject = IDEA_QUESTIONS.find(({ id }) => id === 'subject')!;
        const drawings = subject.choices.map(({ id }) => {
            const { container } = render(<Mockup mockup={buildMockup({ subject: id })} />);
            expect(container.querySelector("[data-part='first-screen']")).toHaveAttribute('data-subject', id);
            return container.querySelector("[data-part='first-screen']")!.innerHTML;
        });
        expect(new Set(drawings).size).toBe(subject.choices.length);
    });

    it('draws a tab for each page the visitor asked for, and none before', () => {
        const { container, rerender } = render(<Mockup mockup={buildMockup(FOUR)} />);
        expect(container.querySelector('.idea-sketch__tabs')).not.toBeInTheDocument();
        rerender(<Mockup mockup={buildMockup({ ...FOUR, pages: 'few' })} />);
        expect(container.querySelectorAll('.idea-sketch__tabs > *')).toHaveLength(3);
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
