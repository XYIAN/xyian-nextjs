import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PortalAuth } from '@/lib/portalAuth';
import PortalSignIn from './PortalSignIn';

// The router stays the same between renders, as the real one does.
const { replace, router } = vi.hoisted(() => {
    const replace = vi.fn();
    return { replace, router: { replace } };
});
vi.mock('next/navigation', () => ({
    useRouter: () => router,
    useSearchParams: () => new URLSearchParams(window.location.search),
}));

/** A sign-in that says what a test tells it to. */
const authThat = (over: Partial<PortalAuth> = {}) => {
    const auth = {
        signIn: vi.fn<PortalAuth['signIn']>(async () => 'in'),
        accept: vi.fn<PortalAuth['accept']>(async () => 'in'),
        client: vi.fn<PortalAuth['client']>(async () => null),
        signOut: vi.fn<PortalAuth['signOut']>(async () => {}),
        ...over,
    };
    return { auth, open: () => auth };
};

const at = (query = '') => window.history.replaceState({}, '', `/portal/sign-in${query}`);
const address = () => screen.findByRole('textbox', { name: 'Email address' });
const password = (name = 'Password') => screen.getByLabelText(name, { selector: 'input' });
const said = () => screen.getByRole('status');

beforeEach(() => at());
afterEach(() => replace.mockClear());

describe('PortalSignIn: signing in', () => {
    it('asks for an address and a password', async () => {
        render(<PortalSignIn open={authThat().open} />);
        expect(await address()).toHaveAttribute('type', 'email');
        expect(await address()).toHaveAttribute('autocomplete', 'username');
        expect(password()).toHaveAttribute('type', 'password');
        expect(password()).toHaveAttribute('autocomplete', 'current-password');
        expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
        expect(said()).toBeEmptyDOMElement();
    });

    it('signs in and opens the portal', async () => {
        const { auth, open } = authThat();
        render(<PortalSignIn open={open} />);
        await userEvent.type(await address(), 'client@example.com');
        await userEvent.type(password(), 'bread-and-butter');
        await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(auth.signIn).toHaveBeenCalledWith('client@example.com', 'bread-and-butter');
        expect(replace).toHaveBeenCalledWith('/portal');
    });

    it.each([
        ['refused', 'That did not work. Check the address and the password.'],
        ['locked', 'Too many tries. Wait 10 minutes, then try again.'],
        ['unavailable', 'Sign-in is not available right now. Try again in a moment.'],
    ] as const)('says what happened when sign-in is %s, and stays on the page', async (answer, words) => {
        const { open } = authThat({ signIn: async () => answer });
        render(<PortalSignIn open={open} />);
        await userEvent.type(await address(), 'client@example.com');
        await userEvent.type(password(), 'not-the-password{Enter}');
        expect(said()).toHaveTextContent(words);
        expect(replace).not.toHaveBeenCalled();
        expect(await address()).toHaveValue('client@example.com');
    });

    it('asks nothing of sign-in while a field is empty', async () => {
        const { auth, open } = authThat();
        render(<PortalSignIn open={open} />);
        await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
        expect(auth.signIn).not.toHaveBeenCalled();
        expect(said()).toHaveTextContent('Type your email address and your password.');
    });

    it('shows the password on request', async () => {
        render(<PortalSignIn open={authThat().open} />);
        await address();
        await userEvent.click(screen.getByRole('checkbox', { name: 'Show password' }));
        expect(password()).toHaveAttribute('type', 'text');
    });

    it('opens the portal at once for somebody who is signed in already', async () => {
        const { open } = authThat({ client: async () => ({ id: 'example-bakery', name: 'Example Bakery' }) });
        render(<PortalSignIn open={open} />);
        await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/portal'));
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('shows no demo link unless it is given one', async () => {
        render(<PortalSignIn open={authThat().open} />);
        await address();
        expect(screen.queryByRole('link', { name: 'Open the invitation' })).not.toBeInTheDocument();
    });

    it('in the demo, shows the link an invitation would hold, and says no mail is sent', async () => {
        render(<PortalSignIn
                open={authThat().open}
                demo={{ invitation: 'example-invitation', email: 'client@example.com' }}
            />);
        await address();
        expect(screen.getByRole('link', { name: 'Open the invitation' })).toHaveAttribute(
            'href',
            '/portal/sign-in?invitation=example-invitation'
        );
        expect(screen.getByText(/No mail is sent in this demo/)).toBeInTheDocument();
        expect(screen.getByText(/the address to sign in with is client@example\.com/)).toBeInTheDocument();
    });
});

describe('PortalSignIn: from an invitation', () => {
    beforeEach(() => at('?invitation=abc123'));

    it('asks for a new password and nothing else', async () => {
        render(<PortalSignIn open={authThat().open} />);
        expect(await screen.findByRole('heading', { name: 'Choose a password' })).toBeInTheDocument();
        expect(password('Password')).toHaveAttribute('autocomplete', 'new-password');
        expect(password('Password')).toHaveAccessibleDescription('At least 8 characters.');
        expect(screen.queryByRole('textbox', { name: 'Email address' })).not.toBeInTheDocument();
    });

    it('keeps the password, signs the client in and opens the portal', async () => {
        const { auth, open } = authThat();
        render(<PortalSignIn open={open} />);
        await screen.findByRole('heading', { name: 'Choose a password' });
        await userEvent.type(password(), 'bread-and-butter');
        await userEvent.click(screen.getByRole('button', { name: 'Create my sign-in' }));
        expect(auth.accept).toHaveBeenCalledWith('abc123', 'bread-and-butter');
        expect(replace).toHaveBeenCalledWith('/portal');
    });

    it('says so when the password is too short, and asks nothing of sign-in', async () => {
        const { auth, open } = authThat();
        render(<PortalSignIn open={open} />);
        await screen.findByRole('heading', { name: 'Choose a password' });
        await userEvent.type(password(), 'short{Enter}');
        expect(said()).toHaveTextContent('Use at least 8 characters.');
        expect(password()).toHaveAttribute('aria-invalid', 'true');
        expect(auth.accept).not.toHaveBeenCalled();
    });

    it('says so when the invitation does not work, and leads to sign-in', async () => {
        const { open } = authThat({ accept: async () => 'refused' });
        render(<PortalSignIn open={open} />);
        await screen.findByRole('heading', { name: 'Choose a password' });
        await userEvent.type(password(), 'bread-and-butter{Enter}');
        expect(said()).toHaveTextContent('That invitation does not work. If you have chosen a password already, sign in.');
        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/portal/sign-in');
        expect(replace).not.toHaveBeenCalled();
    });
});

describe('PortalSignIn: the ways in and out', () => {
    const signInNow = async () => {
        await userEvent.type(await address(), 'client@example.com');
        await userEvent.type(password(), 'bread-and-butter{Enter}');
    };

    it('leads back to the page that was asked for', async () => {
        at('?next=%2Fportal%2Fdecisions');
        render(<PortalSignIn open={authThat().open} />);
        await signInNow();
        expect(replace).toHaveBeenCalledWith('/portal/decisions');
    });

    it('never leads away from the portal, whatever the address says', async () => {
        at('?next=https%3A%2F%2Fevil.example%2F');
        render(<PortalSignIn open={authThat().open} />);
        await signInNow();
        expect(replace).toHaveBeenCalledWith('/portal');
        expect(replace).toHaveBeenCalledTimes(1);
    });

    it('takes somebody who is signed in already to the page that was asked for', async () => {
        at('?next=%2Fportal%2Fdecisions');
        render(<PortalSignIn open={authThat({ client: async () => ({ id: 'x', name: 'Example Bakery' }) }).open} />);
        await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/portal/decisions'));
    });

    it('says that somebody has signed out, with the keyboard at the heading', async () => {
        at('?signed=out');
        render(<PortalSignIn open={authThat().open} />);
        // The page that waits has the same heading, so wait for the form before taking hold of it.
        await address();
        await vi.waitFor(() => expect(said()).toHaveTextContent('You are signed out.'));
        expect(screen.getByRole('heading', { level: 1, name: 'Sign in to your portal' })).toHaveFocus();
    });

    it('says nothing of signing out to somebody who just arrived', async () => {
        render(<PortalSignIn open={authThat().open} />);
        await address();
        expect(said()).toBeEmptyDOMElement();
        expect(document.body).toHaveFocus();
    });
});
