import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startWarp } from './warp';

type Line = { from: [number, number]; to: [number, number] };

/** What one frame put on the canvas: every segment of every path that was stroked. */
let frame: Line[] = [];
let frames = 0;

class Path {
    lines: Line[] = [];
    at: [number, number] = [0, 0];
    moveTo(x: number, y: number) {
        this.at = [x, y];
    }
    lineTo(x: number, y: number) {
        this.lines.push({ from: this.at, to: [x, y] });
    }
}

const pen = {
    setTransform: () => {},
    clearRect: () => {
        frame = [];
        frames++;
    },
    stroke: (path: Path) => frame.push(...path.lines),
};

/** Every sky a test starts is stopped after it, so that a failed test leaves none listening. */
let stops: (() => void)[] = [];
const begin = (sky: HTMLCanvasElement) => {
    const stop = startWarp(sky);
    stops.push(stop);
    return stop;
};

const canvas = () => {
    const element = document.createElement('canvas');
    Object.defineProperties(element, { clientWidth: { value: 390 }, clientHeight: { value: 844 } });
    element.getContext = (() => pen) as unknown as HTMLCanvasElement['getContext'];
    return element;
};

const length = ({ from, to }: Line) => Math.hypot(to[0] - from[0], to[1] - from[1]);
/** The tails are the long strokes: each star draws its tail and a shorter bright head. */
const longest = () => Math.max(...frame.map(length));
const picture = () => JSON.stringify(frame);

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    vi.stubGlobal('Path2D', Path);
    document.documentElement.dataset.motion = 'full';
    frames = 0;
    frame = [];
});
afterEach(() => {
    stops.forEach((stop) => stop());
    stops = [];
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.motion;
});

describe('startWarp', () => {
    it('rushes, then holds a still sky with short streaks within 2.6 seconds', () => {
        const stop = begin(canvas());
        vi.advanceTimersByTime(700);
        const before = picture();
        vi.advanceTimersByTime(100);
        expect(picture()).not.toBe(before);

        vi.advanceTimersByTime(1700);
        const late = frames;
        vi.advanceTimersByTime(50);
        expect(frames).toBeGreaterThan(late);
        vi.advanceTimersByTime(100);
        const drawn = frames;
        vi.advanceTimersByTime(5000);
        expect(frames).toBe(drawn);
        expect(longest()).toBeGreaterThan(4);
        stop();
    });

    it('draws the still picture once and nothing more while motion is off', () => {
        document.documentElement.dataset.motion = 'still';
        const stop = begin(canvas());
        expect(frames).toBe(1);
        expect(longest()).toBeGreaterThan(4);
        vi.advanceTimersByTime(3000);
        expect(frames).toBe(1);
        stop();
    });

    it('stops at once when motion is switched off, and does not start again', async () => {
        const stop = begin(canvas());
        vi.advanceTimersByTime(500);
        document.documentElement.dataset.motion = 'still';
        await Promise.resolve();
        const drawn = frames;
        vi.advanceTimersByTime(1000);
        document.documentElement.dataset.motion = 'full';
        await Promise.resolve();
        vi.advanceTimersByTime(1000);
        expect(frames).toBe(drawn);
        stop();
    });

    it('draws the same stars again at a new size, so they do not jump when a keyboard opens', () => {
        document.documentElement.dataset.motion = 'still';
        const stop = begin(canvas());
        const first = picture();
        window.dispatchEvent(new Event('resize'));
        expect(frames).toBe(2);
        expect(picture()).toBe(first);
        stop();
    });

    it('draws no more once it is stopped', () => {
        const stop = begin(canvas());
        stop();
        const drawn = frames;
        vi.advanceTimersByTime(1000);
        window.dispatchEvent(new Event('resize'));
        expect(frames).toBe(drawn);
    });

    it('leaves nothing watching the motion setting once it is stopped', () => {
        const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
        begin(canvas())();
        expect(disconnect).toHaveBeenCalledOnce();
        disconnect.mockRestore();
    });

    it('does nothing where a canvas cannot be drawn on', () => {
        const blank = document.createElement('canvas');
        blank.getContext = (() => null) as HTMLCanvasElement['getContext'];
        expect(() => startWarp(blank)()).not.toThrow();
    });
});
