import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SignIn from './page';

vi.mock('@/lib/portalAuth', async (real) => ({ ...(await real<typeof import('@/lib/portalAuth')>()), PORTAL_SIGN_IN: 'codes' }));
vi.mock('@/effects/warp', () => ({ startWarp: () => () => {} }));
vi.mock('next/navigation', () => ({
    useRouter: () => ({ replace: () => {} }),
    useSearchParams: () => new URLSearchParams(),
    redirect: () => {
        throw new Error('redirected');
    },
}));

describe('the sign-in address in a build with codes', () => {
    it('shows sign-in by code over the stars, and nothing of the demo', async () => {
        const { container } = render(<SignIn />);
        expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
        expect(container.querySelector('canvas')).toBeInTheDocument();
        expect(screen.queryByText(/invitation/)).not.toBeInTheDocument();
    });
});
