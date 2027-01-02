import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PortalAuth } from '@/lib/portalAuth';
import { SessionMayRemain } from '@/lib/portalCodeAuth';
import PortalFrame from './PortalFrame';
import PortalGate from './PortalGate';
import PortalPages from './PortalPages';

// The router stays the same between renders, as the real one does.
const { replace, router } = vi.hoisted(() => {
    const replace = vi.fn();
    return { replace, router: { replace } };
});
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/portal' }));

const { codes } = vi.hoisted(() => ({ codes: { client: vi.fn(), signOut: vi.fn(async () => {}) } }));
vi.mock('@/lib/portalCodeAuth', async (real) => ({ ...(await real<typeof import('@/lib/portalCodeAuth')>()), openCodeAuth: () => codes }));

const BAKERY = { id: 'example-bakery', name: 'Example Bakery' };
const authWith = (client: PortalAuth['client']) => {
    const auth = {
        signIn: vi.fn<PortalAuth['signIn']>(async () => 'in'),
        accept: vi.fn<PortalAuth['accept']>(async () => 'in'),
        client: vi.fn<PortalAuth['client']>(client),
        signOut: vi.fn<PortalAuth['signOut']>(async () => {}),
    };
    return { auth, open: () => auth };
};
const PAGE = <p>The questions.</p>;

afterEach(() => {
    replace.mockClear();
    window.sessionStorage.clear();
});

describe('PortalGate', () => {
    it('shows the page to a client who is signed in, and says who that is', async () => {
        render(<PortalGate open={authWith(async () => BAKERY).open}>{PAGE}</PortalGate>);
        expect(await screen.findByText('The questions.')).toBeInTheDocument();
        expect(screen.getByText('Signed in as Example Bakery.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
        expect(replace).not.toHaveBeenCalled();
    });

    it('shows nothing of the page while it asks who is signed in', () => {
        render(<PortalGate open={authWith(() => new Promise(() => {})).open}>{PAGE}</PortalGate>);
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Checking who is signed in.');
    });

    it('sends everybody else to sign-in, and shows nothing of the page', async () => {
        render(<PortalGate open={authWith(async () => null).open}>{PAGE}</PortalGate>);
        await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/portal/sign-in'));
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
    });

    it('treats a sign-in that cannot be asked as nobody signed in', async () => {
        render(<PortalGate open={authWith(() => Promise.reject(new Error('down'))).open}>{PAGE}</PortalGate>);
        await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/portal/sign-in'));
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
    });

    it('signs out, takes the page away and shows sign-in', async () => {
        const { auth, open } = authWith(async () => BAKERY);
        render(<PortalGate open={open}>{PAGE}</PortalGate>);
        await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
        expect(auth.signOut).toHaveBeenCalledOnce();
        expect(replace).toHaveBeenCalledWith('/portal/sign-in?signed=out');
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
    });

    it('remembers which page was asked for', async () => {
        window.history.replaceState({}, '', '/portal/decisions');
        render(<PortalGate open={authWith(async () => null).open}>{PAGE}</PortalGate>);
        await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/portal/sign-in?next=%2Fportal%2Fdecisions'));
        window.history.replaceState({}, '', '/');
    });

    it('says who is signed in, with the way out, above the page', async () => {
        render(<PortalGate open={authWith(async () => BAKERY).open}>{PAGE}</PortalGate>);
        const page = await screen.findByText('The questions.');
        const out = screen.getByRole('button', { name: 'Sign out' });
        expect(out.compareDocumentPosition(page) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
});

describe('PortalGate, when signing out gets no answer', () => {
    it('stays, says so, and signs out on the next try', async () => {
        const { auth, open } = authWith(async () => BAKERY);
        auth.signOut.mockRejectedValueOnce(new Error('no reply'));
        render(<PortalGate open={open}>{PAGE}</PortalGate>);
        const out = await screen.findByRole('button', { name: 'Sign out' });
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();

        await userEvent.click(out);
        expect(screen.getByRole('alert')).toHaveTextContent('Signing out did not work. Try again.');
        expect(screen.getByText('The questions.')).toBeInTheDocument();
        expect(replace).not.toHaveBeenCalled();

        await userEvent.click(out);
        expect(replace).toHaveBeenCalledWith('/portal/sign-in?signed=out');
    });
});

describe('PortalPages', () => {
    it('with sign-in off, opens the pages as it always did', () => {
        render(<PortalPages signIn='off'>{PAGE}</PortalPages>);
        expect(screen.getByText('The questions.')).toBeInTheDocument();
        expect(screen.getByRole('navigation', { name: 'Client portal' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
        expect(replace).not.toHaveBeenCalled();
    });

    it.each(['standin', 'closed'] as const)('with sign-in "%s", keeps the pages behind sign-in', async (signIn) => {
        render(<PortalPages signIn={signIn}>{PAGE}</PortalPages>);
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Client portal' })).not.toBeInTheDocument();
        await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/portal/sign-in'));
    });
});

describe('PortalFrame', () => {
    it('with sign-in off, says where the answers are kept and nothing about sign-in', () => {
        const { container } = render(<PortalFrame signIn='off'>{PAGE}</PortalFrame>);
        expect(screen.getByText('The questions.')).toBeInTheDocument();
        expect(
            screen.getByText('Your answers are kept in this browser, on this device, until you remove them. The site sends them nowhere.')
        ).toBeInTheDocument();
        expect(screen.queryByText(/keeps nobody out/)).not.toBeInTheDocument();
        expect(container.querySelector('main')).toHaveAttribute('data-sign-in', 'off');
    });

    it('with the stand-in, says that its sign-in is a demo', () => {
        const { container } = render(<PortalFrame signIn='standin'>{PAGE}</PortalFrame>);
        expect(screen.getByText('The questions.')).toBeInTheDocument();
        expect(screen.getByText('Demo: no mail is sent, and this sign-in keeps nobody out.')).toBeInTheDocument();
        expect(container.querySelector('main')).toHaveAttribute('data-sign-in', 'standin');
    });

    it('with a setting it does not know, shows no page and no way in', () => {
        const { container } = render(<PortalFrame signIn='closed'>{PAGE}</PortalFrame>);
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
        expect(screen.getByText('The portal is not available right now.')).toBeInTheDocument();
        expect(screen.queryByText(/Your answers are kept/)).not.toBeInTheDocument();
        expect(container.querySelector('main')).toHaveAttribute('data-sign-in', 'closed');
    });
});

describe('the portal in a build with codes', () => {
    it('says who is signed in and lets them out, and shows no page yet: the answers are not kept on the server', async () => {
        codes.client.mockResolvedValue({ name: 'Maya', company: 'Example Bakery', admin: false });
        render(<PortalPages signIn='codes'>{PAGE}</PortalPages>);
        expect(await screen.findByText('Signed in as Maya.')).toBeInTheDocument();
        expect(screen.getByText('The portal is not available right now.')).toBeInTheDocument();
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
        expect(codes.signOut).toHaveBeenCalledOnce();
        expect(replace).toHaveBeenCalledWith('/portal/sign-in?signed=out');
    });

    it('sends somebody who is not signed in to sign-in', async () => {
        codes.client.mockResolvedValue(null);
        render(<PortalPages signIn='codes'>{PAGE}</PortalPages>);
        await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/portal/sign-in'));
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
    });

    it('frames sign-in with no word about answers kept in the browser', () => {
        const { container } = render(<PortalFrame signIn='codes'>{PAGE}</PortalFrame>);
        expect(screen.getByText('The questions.')).toBeInTheDocument();
        expect(screen.queryByText(/Your answers are kept|keeps nobody out/)).not.toBeInTheDocument();
        expect(container.querySelector('main')).toHaveAttribute('data-sign-in', 'codes');
    });
});

describe('PortalGate: a sign-out the server could not confirm', () => {
    it('leads to sign-in, which says that only this device is signed out', async () => {
        const { auth, open } = authWith(async () => BAKERY);
        auth.signOut.mockRejectedValueOnce(new SessionMayRemain());
        render(<PortalGate open={open}>{PAGE}</PortalGate>);
        await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
        expect(replace).toHaveBeenCalledWith('/portal/sign-in?signed=here');
        expect(screen.queryByText('The questions.')).not.toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
