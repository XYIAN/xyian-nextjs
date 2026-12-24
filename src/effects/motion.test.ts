import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_SCRIPT, followMotionSettings, getMotion, onMotionChange, setMotion } from './motion';

/** A system setting the test can change. */
const mockSystem = (reduced: boolean) => {
    const listeners = new Set<() => void>();
    const query = {
        matches: reduced,
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    };
    vi.stubGlobal('matchMedia', () => query);
    return (next: boolean) => {
        query.matches = next;
        listeners.forEach((listener) => listener());
    };
};
const firstPaint = () => new Function(MOTION_SCRIPT)();

beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.motion;
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('motion', () => {
    it.each([
        [true, 'still'],
        [false, 'full'],
    ])('follows the system on a first visit (reduced: %s)', (reduced, expected) => {
        mockSystem(reduced);
        firstPaint();
        expect(getMotion()).toBe(expected);
    });

    it('remembers a choice, in either direction, over the system setting', () => {
        mockSystem(true);
        setMotion('full');
        delete document.documentElement.dataset.motion;
        firstPaint();
        expect(getMotion()).toBe('full');
    });

    it('ignores a stored value it does not know', () => {
        mockSystem(true);
        localStorage.setItem('motion', 'sideways');
        firstPaint();
        expect(getMotion()).toBe('still');
    });

    it('still works when storage is blocked', () => {
        mockSystem(true);
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        firstPaint();
        expect(getMotion()).toBe('still');
        setMotion('full');
        expect(getMotion()).toBe('full');
    });

    it('keeps following the system until the visitor chooses', () => {
        const setSystem = mockSystem(false);
        firstPaint();
        const stop = followMotionSettings();
        setSystem(true);
        expect(getMotion()).toBe('still');

        setMotion('full');
        setSystem(false);
        setSystem(true);
        expect(getMotion()).toBe('full');
        stop();
    });

    it('takes over a choice made in another tab', () => {
        mockSystem(false);
        const stop = followMotionSettings();
        localStorage.setItem('motion', 'still');
        window.dispatchEvent(new StorageEvent('storage', { key: 'motion' }));
        expect(getMotion()).toBe('still');
        stop();
    });

    it('tells listeners, until they leave', async () => {
        const callback = vi.fn();
        const stop = onMotionChange(callback);
        setMotion('still');
        await vi.waitFor(() => expect(callback).toHaveBeenCalledTimes(1));
        stop();
        setMotion('full');
        await Promise.resolve();
        expect(callback).toHaveBeenCalledTimes(1);
    });
});
