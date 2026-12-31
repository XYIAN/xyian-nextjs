import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IDEA_EXTRA_WORDS, IDEA_EXTRAS, IDEA_HELPER_QUESTIONS } from '@/constants/ideaExtras';
import { IDEA_KINDS, IDEA_PARTS, type IdeaPart } from '@/constants/ideaParts';
import { IDEA_PIECES } from '@/constants/ideaPieces';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';
import { IDEA_TASKS } from '@/constants/ideaTasks';
import { IDEA_WORDS } from '@/constants/ideaWords';
import { helperAnswer } from '@/lib/ideaExtras';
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

    it('leaves out a section that is switched off, and keeps the rest in place', () => {
        const { container } = render(<Mockup mockup={buildMockup(FOUR, { off: ['cards'] })} />);
        expect(drawn(container)).toEqual(['first-screen', 'time-picker', 'prices']);
        expect(container.querySelector('.idea-sketch')).toHaveAttribute('data-stage', 'finished');
        expect(screen.getByRole('group', { name: taskOf('booking').label })).toBeInTheDocument();
    });
});

const EXTRA_PIECES = IDEA_PIECES.filter(({ id }) => IDEA_EXTRAS.some(({ piece }) => piece === id));
const extra = (container: HTMLElement, id: string) => container.querySelector<HTMLElement>(`[data-extra='${id}']`)!;
/** Anything a visitor could type into or choose from, apart from a button. */
const FIELDS = 'input, textarea, select, [contenteditable]';

describe('Mockup: the four extras', () => {
    it('draws none until a piece switches one on', () => {
        const { container } = render(<Mockup mockup={buildMockup(FOUR)} />);
        expect(container.querySelector('[data-extra]')).toBeNull();
    });

    it.each(IDEA_KINDS)('adds all four under the parts of $name, and its task is still there to use', ({ id: kind }) => {
        const answers = { ...FOUR, kind };
        const plain = render(<Mockup mockup={buildMockup(answers)} />);
        const before = drawn(plain.container);
        plain.unmount();

        const { container } = render(<Mockup mockup={buildMockup(answers, { pieces: EXTRA_PIECES })} />);
        const places = [...container.querySelectorAll('.idea-sketch__parts > *')];
        expect(places.slice(0, before.length).map((place) => place.getAttribute('data-part'))).toEqual(before);
        expect(places.slice(before.length).map((place) => place.getAttribute('data-extra'))).toEqual([
            'account',
            'chart',
            'receipt',
            'helper',
        ]);

        const task = screen.getByRole('group', { name: taskOf(kind).label });
        const control = within(task).getAllByRole(kind === 'dashboard' ? 'checkbox' : 'button')[0];
        fireEvent.click(control);
        expect(task.querySelector('[aria-live]')).not.toHaveTextContent(taskOf(kind).idle);
    });

    it.each(IDEA_EXTRAS)('marks $id as made up, and gives it nothing to type into', ({ id }) => {
        const { container } = render(<Mockup mockup={buildMockup(FOUR, { pieces: EXTRA_PIECES })} />);
        const part = extra(container, id);
        expect(within(part).getByText(IDEA_EXTRA_WORDS[id].title)).toBeInTheDocument();
        expect(part.querySelector('.idea-sample')).toHaveTextContent(IDEA_EXTRA_WORDS[id].sample);
        expect(part.querySelector(FIELDS)).toBeNull();
        expect(within(part).queryByRole('textbox')).toBeNull();
        for (const drawing of part.querySelectorAll('svg')) expect(drawing).toHaveAttribute('aria-hidden', 'true');
    });

    it('answers three prepared questions with written answers, and one more press takes the answer away', () => {
        const { container } = render(<Mockup mockup={buildMockup(FOUR, { pieces: EXTRA_PIECES })} />);
        const helper = within(extra(container, 'helper'));
        const group = helper.getByRole('group', { name: IDEA_EXTRA_WORDS.helper.label });
        const answer = group.querySelector('[aria-live="polite"]')!;
        expect(answer).toHaveTextContent(IDEA_EXTRA_WORDS.helper.idle);
        expect(helper.getByText(IDEA_EXTRA_WORDS.helper.note)).toBeInTheDocument();

        const questions = within(group).getAllByRole('button');
        expect(questions.map((question) => question.textContent)).toEqual(IDEA_HELPER_QUESTIONS);
        questions.forEach((question, at) => {
            fireEvent.click(question);
            expect(question).toHaveAttribute('aria-pressed', 'true');
            expect(answer).toHaveTextContent(`Written answer: ${helperAnswer(at, IDEA_WORDS.health)}`);
            expect(within(group).getAllByRole('button', { pressed: true })).toHaveLength(1);
        });
        fireEvent.click(questions[2]);
        expect(answer).toHaveTextContent(IDEA_EXTRA_WORDS.helper.idle);
    });

    it('shows a receipt with a sample total, and says that no card details are asked for', () => {
        const { container } = render(<Mockup mockup={buildMockup(FOUR, { pieces: EXTRA_PIECES })} />);
        const receipt = extra(container, 'receipt');
        const [first, second] = IDEA_WORDS.health.things;
        expect(receipt).toHaveTextContent(first.name);
        expect(receipt).toHaveTextContent(`${IDEA_EXTRA_WORDS.receipt.total}$${first.price + second.price}`);
        expect(receipt).toHaveTextContent(IDEA_EXTRA_WORDS.receipt.note);
        expect(within(receipt).queryByRole('button')).toBeNull();
    });

    it('shows a chart whose numbers can be read as text', () => {
        const { container } = render(<Mockup mockup={buildMockup(FOUR, { pieces: EXTRA_PIECES })} />);
        expect(extra(container, 'chart')).toHaveTextContent(/Week 1\s*12/);
        expect(extra(container, 'chart').querySelector('svg rect')).toBeInTheDocument();
    });

    it("has each extra as a blueprint in the owner's blueprint view", () => {
        const mockup = buildMockup(FOUR, { pieces: EXTRA_PIECES });
        const { container } = render(<Mockup mockup={stageMockup(mockup, 'blueprint')} />);
        expect(container.querySelector('[data-extra]')).toBeNull();
        expect([...container.querySelectorAll('.idea-blueprint[data-slot="extra"]')].map((place) => place.getAttribute('data-plan'))).toEqual([
            'account',
            'chart',
            'receipt',
            'helper',
        ]);
        expect(container.querySelector('button, input')).toBeNull();
    });
});
