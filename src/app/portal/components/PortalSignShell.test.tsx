import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PortalSignShell from './PortalSignShell';

const { start, stop } = vi.hoisted(() => {
    const stop = vi.fn();
    return { stop, start: vi.fn(() => stop) };
});
vi.mock('@/effects/warp', () => ({ startWarp: start }));

describe('PortalSignShell', () => {
    it('starts the stars once behind whatever the card says, as decoration only', () => {
        const view = render(
            <PortalSignShell>
                <p>Checking.</p>
            </PortalSignShell>
        );
        const canvas = view.container.querySelector('canvas')!;
        expect(canvas).toHaveAttribute('aria-hidden', 'true');
        view.rerender(
            <PortalSignShell>
                <p>The form.</p>
            </PortalSignShell>
        );
        expect(start).toHaveBeenCalledTimes(1);
        expect(start).toHaveBeenCalledWith(canvas);
        view.unmount();
        expect(stop).toHaveBeenCalledTimes(1);
    });
});
