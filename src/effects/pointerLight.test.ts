import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pointerLight } from './pointerLight';

const move = (element: Element, clientX: number, pointerType = 'mouse') =>
    element.dispatchEvent(
        Object.assign(new MouseEvent('pointermove', { bubbles: true, clientX, clientY: 5 }), { pointerType })
    );
const lightX = (element: Element) => (element as HTMLElement).style.getPropertyValue('--fx-light-x');

describe('pointerLight', () => {
    let frames: FrameRequestCallback[];
    const nextFrame = () => frames.splice(0).forEach((draw) => draw(0));

    beforeEach(() => {
        delete document.documentElement.dataset.motion;
        document.body.innerHTML = '<div><a class="card"><b>One</b></a><a class="card">Two</a></div>';
        frames = [];
        vi.stubGlobal('requestAnimationFrame', (draw: FrameRequestCallback) => frames.push(draw));
        vi.stubGlobal('cancelAnimationFrame', () => (frames = []));
    });

    it('moves the light of the card under the pointer, once a frame, until stopped', () => {
        const container = document.querySelector('div')!;
        const [one, two] = document.querySelectorAll('.card');
        const stop = pointerLight(container, '.card');

        move(one.querySelector('b')!, 10);
        move(one, 30);
        expect(frames).toHaveLength(1);
        nextFrame();
        expect([lightX(one), lightX(two)]).toEqual(['30px', '']);

        move(two, 40);
        stop();
        nextFrame();
        move(two, 50);
        nextFrame();
        expect(lightX(two)).toBe('');
    });

    it('ignores touch, and does nothing with motion off', () => {
        const card = document.querySelector('.card')!;
        pointerLight(document.querySelector('div')!, '.card');
        move(card, 10, 'touch');
        document.documentElement.dataset.motion = 'still';
        move(card, 10);
        expect(frames).toHaveLength(0);
    });
});
