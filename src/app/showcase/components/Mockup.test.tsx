import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IDEA_KINDS, IDEA_PARTS, type IdeaPart } from '@/constants/ideaParts';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { IDEA_TASKS } from '@/constants/ideaTasks';
import { IDEA_WORDS } from '@/constants/ideaWords';
import { buildMockup, stageMockup } from '@/lib/ideas';
import Mockup from './Mockup';

const FOUR = { kind: 'booking', subject: 'health', ask: 'cost', mood: 'calm' };
/** The frame from the top down: an inked part by its name, a place still to ink by its slot and plan. */
const drawn = (container: HTMLElement) =>
    [...container.querySelectorAll('.idea-sketch__parts > *')].map(
        (place) =>
            place.getAttribute('data-part') ??
            ['blueprint', place.getAttribute('data-slot'), place.getAttribute('data-plan')].filter(Boolean).join(' ')
    );
/** A finished idea whose mockup has this part. */
const ideaWith = ({ id, inkedBy }: IdeaPart) => ({
    ...FOUR,
    kind: IDEA_KINDS.find(({ parts }) => parts.includes(id))?.id ?? FOUR.kind,
    ...(inkedBy.choice ? { [inkedBy.question]: inkedBy.choice } : {}),
});
const taskOf = (kind: string) =>
    IDEA_TASKS.find(({ part }) => IDEA_KINDS.find(({ id }) => id === kind)!.parts.includes(part))!;

describe('Mockup', () => {
    it('is a blueprint until an answer inks a part, and inks only that part', () => {
        const { container, rerender } = render(<Mockup mockup={buildMockup({})} />);
        const frame = container.querySelector('.idea-sketch');
        expect(frame).toHaveAttribute('data-stage', 'blueprint');
        expect(drawn(container)).toEqual(['blueprint first first-screen', 'blueprint main', 'blueprint detail']);

        rerender(<Mockup mockup={buildMockup({ kind: 'shop' })} />);
        expect(frame).toHaveAttribute('data-stage', 'inked');
        expect(drawn(container)).toEqual(['blueprint first first-screen', 'basket', 'blueprint detail']);

        // The kind lays out the frame: a booking site has a row of cards, still to ink.
        rerender(<Mockup mockup={buildMockup({ kind: 'booking' })} />);
        expect(drawn(container)).toEqual([
            'blueprint first first-screen',
            'blueprint cards cards',
            'time-picker',
            'blueprint detail',
        ]);
    });

    it('is finished when four answers have inked every place and set the mood', () => {
        const { container } = render(<Mockup mockup={buildMockup(FOUR)} />);
        const frame = container.querySelector('.idea-sketch');
        expect(frame).toHaveAttribute('data-stage', 'finished');
        expect(frame).toHaveAttribute('data-mood', 'calm');
        expect(drawn(container)).toEqual(['first-screen', 'cards', 'time-picker', 'prices']);
        expect(container.querySelector('.idea-blueprint')).not.toBeInTheDocument();
    });

    it.each(IDEA_PARTS)('has $name in both stages, blueprint and inked', (part) => {
        const mockup = buildMockup(ideaWith(part));
        const { container, rerender } = render(<Mockup mockup={stageMockup(mockup, 'inked')} />);
        const inked = container.querySelector(`[data-part='${part.id}']`);
        expect(inked).toBeInTheDocument();
        // Inked, it is a small drawing where there is no room, and a part with words where there is.
        expect(inked!.querySelector('svg.idea-drawing')!.children.length).toBeGreaterThan(2);
        expect(inked!.querySelector('.idea-live')!.textContent!.length).toBeGreaterThan(5);

        rerender(<Mockup mockup={stageMockup(mockup, 'blueprint')} />);
        expect(container.querySelector('[data-part]')).not.toBeInTheDocument();
        const blueprint = container.querySelector(`.idea-blueprint[data-plan='${part.id}'] svg`);
        // The same shapes, as lines. Nothing in a blueprint can be read or used.
        expect(blueprint!.children.length).toBeGreaterThan(2);
        expect(container.querySelector('.idea-live')).not.toBeInTheDocument();
        expect(container.querySelector('.idea-sketch')).toHaveAttribute('data-stage', 'blueprint');
    });

    it('writes the first screen in the words of the subject, a different one for each', () => {
        const subject = IDEA_QUESTIONS.find(({ id }) => id === 'subject')!;
        const screens = subject.choices.map(({ id }) => {
            const { container, unmount } = render(<Mockup mockup={buildMockup({ ...FOUR, subject: id })} />);
            const first = container.querySelector("[data-part='first-screen']")!;
            expect(first).toHaveTextContent(IDEA_WORDS[id].headline);
            const drawing = first.querySelector('svg.idea-drawing')!.innerHTML;
            unmount();
            return drawing;
        });
        expect(new Set(screens).size).toBe(subject.choices.length);
    });

    it.each(IDEA_KINDS)('lets a visitor try the task of $name, and undo it', ({ id }) => {
        const task = taskOf(id);
        render(<Mockup mockup={buildMockup({ ...FOUR, kind: id })} />);
        const group = screen.getByRole('group', { name: task.label });
        const result = group.querySelector('[aria-live="polite"]')!;
        expect(result).toHaveTextContent(task.idle);

        const [first] = within(group).getAllByRole(id === 'dashboard' ? 'checkbox' : 'button');
        fireEvent.click(first);
        expect(result).not.toHaveTextContent(task.idle);
        fireEvent.click(within(group).getAllByRole(id === 'dashboard' ? 'checkbox' : 'button')[0]);
        expect(result).toHaveTextContent(task.idle);
    });

    it('starts the task afresh when the kind changes, and keeps it when another answer does', () => {
        const { rerender } = render(<Mockup mockup={buildMockup(FOUR)} />);
        const result = () => screen.getByRole('group', { name: /^Try it/ }).querySelector('[aria-live="polite"]')!;
        fireEvent.click(within(screen.getByRole('group', { name: /^Try it/ })).getAllByRole('button')[1]);
        const picked = result().textContent;
        expect(picked).toContain('Sample ticket');

        rerender(<Mockup mockup={buildMockup({ ...FOUR, mood: 'warm', ask: 'where' })} />);
        expect(result()).toHaveTextContent(picked!);
        rerender(<Mockup mockup={buildMockup({ ...FOUR, kind: 'website' })} />);
        expect(result()).toHaveTextContent(taskOf('website').idle);
    });

    it('says outside the frame that it is a sketch to try, and marks made-up prices as samples', () => {
        const { container } = render(<Mockup mockup={buildMockup({ ...FOUR, kind: 'shop' })} />);
        const label = screen.getByText('Interactive sketch');
        expect(container.querySelector('.idea-sketch')).not.toContainElement(label);
        expect(container.querySelector("[data-part='prices']")).toHaveTextContent(/Sample prices/);
        expect(container.querySelector("[data-part='basket']")).toHaveTextContent(/Sample/);
    });

    it('marks a made-up review as a sample', () => {
        const { container } = render(<Mockup mockup={buildMockup({ ...FOUR, ask: 'example' })} />);
        expect(container.querySelector("[data-part='examples']")).toHaveTextContent(/Sample review/);
    });

    it('draws a tab for each page the visitor asked for, and none before', () => {
        const { container, rerender } = render(<Mockup mockup={buildMockup(FOUR)} />);
        expect(container.querySelector('.idea-sketch__tabs')).not.toBeInTheDocument();
        rerender(<Mockup mockup={buildMockup({ ...FOUR, pages: 'few' })} />);
        expect(container.querySelectorAll('.idea-sketch__tabs > *')).toHaveLength(3);
    });

    it('can be read and used by a screen reader, with its drawings left out and no headings of its own', () => {
        const { container } = render(
            <Mockup mockup={buildMockup(FOUR)}>
                <span>Bookings</span>
            </Mockup>
        );
        expect(container.querySelector('[aria-hidden="true"] button, [aria-hidden="true"] input')).toBeNull();
        for (const drawing of container.querySelectorAll('svg')) expect(drawing).toHaveAttribute('aria-hidden', 'true');
        // The page keeps its own outline: the mockup's titles are not headings.
        expect(screen.queryAllByRole('heading')).toEqual([]);
        // The pieces a visitor adds are drawn inside the same frame.
        expect(container.querySelector('.idea-sketch__blocks')).toHaveTextContent('Bookings');
    });

    it('shows the business name the visitor typed, as text, and nothing in its place before', () => {
        const { container, rerender } = render(<Mockup mockup={buildMockup(FOUR)} />);
        expect(container.querySelector('.idea-sketch__brand')).not.toBeInTheDocument();

        rerender(<Mockup mockup={buildMockup(FOUR)} name='Example Bakery' />);
        expect(container.querySelector('.idea-sketch__brand')).toHaveTextContent('Example Bakery');
        // Inside the window, so it reads as the site's own name.
        expect(container.querySelector('.idea-sketch .idea-sketch__brand')).toBeInTheDocument();

        rerender(<Mockup mockup={buildMockup(FOUR)} name='<img src=x onerror=alert(1)>' />);
        expect(container.querySelector('.idea-sketch__brand')).toHaveTextContent('<img src=x onerror=alert(1)>');
        expect(container.querySelector('.idea-sketch__brand img')).toBeNull();
    });

    it('draws the same parts in every colour mood', () => {
        const moods = IDEA_QUESTIONS.find(({ id }) => id === 'mood')!.choices.map(({ id }) => id);
        const { container, rerender } = render(<Mockup mockup={buildMockup(FOUR)} />);
        const calm = drawn(container);
        const words = container.querySelector('.idea-sketch__parts')!.textContent;
        for (const mood of moods) {
            rerender(<Mockup mockup={buildMockup({ ...FOUR, mood })} />);
            expect(container.querySelector('.idea-sketch')).toHaveAttribute('data-mood', mood);
            expect(drawn(container)).toEqual(calm);
            expect(container.querySelector('.idea-sketch__parts')!.textContent).toBe(words);
        }
    });
});
