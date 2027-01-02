import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CodeAuth, CodeSignIn } from '@/lib/portalCodeAuth';
import { CODE_LINK_SCRIPT, takeCarriedCode } from '@/lib/portalCodeLink';
import PortalCodeSignIn from './PortalCodeSignIn';

// The router stays the same between renders, as the real one does.
const { replace, router } = vi.hoisted(() => {
    const replace = vi.fn();
    return { replace, router: { replace } };
});
vi.mock('next/navigation', () => ({
    useRouter: () => router,
    useSearchParams: () => new URLSearchParams(window.location.search),
}));

const MAYA = { name: 'Maya', company: 'Example Bakery', admin: false };

/** A sign-in that says what a test tells it to. */
const authThat = (over: Partial<CodeAuth> = {}) => {
    const auth = {
        signInWithCode: vi.fn<CodeAuth['signInWithCode']>(async () => 'in'),
        client: vi.fn<CodeAuth['client']>(async () => null),
        signOut: vi.fn<CodeAuth['signOut']>(async () => {}),
        ...over,
    };
    return { auth, open: () => auth };
};

const at = (rest = '') => window.history.replaceState(null, '', `/portal/sign-in${rest}`);
const field = () => screen.findByRole('textbox', { name: 'Your code' });
const button = () => screen.getByRole('button', { name: 'Sign in' });
const said = () => screen.getByRole('status');
/** The field holding the code: it arrives a tick after the page. */
const holding = (code: string) => vi.waitFor(() => expect(screen.getByRole('textbox', { name: 'Your code' })).toHaveValue(code));
/** Opens an address as the browser does: the head's script runs before the page. */
const arrive = (rest: string) => {
    at(rest);
    new Function(CODE_LINK_SCRIPT)();
};

beforeEach(() => {
    takeCarriedCode();
    at();
});
afterEach(() => replace.mockClear());

describe('PortalCodeSignIn: the form', () => {
    it('is one field and one button, and says nothing yet', async () => {
        render(<PortalCodeSignIn open={authThat().open} />);
        expect(await field()).toHaveAttribute('autocomplete', 'off');
        expect(await field()).toHaveAttribute('autocapitalize', 'characters');
        expect(await field()).not.toHaveAttribute('aria-invalid');
        expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
        expect(screen.getByText('Paste the code you were sent.')).toBeInTheDocument();
        expect(screen.getByText('No code? Ask the person who invited you.')).toBeInTheDocument();
        expect(screen.getAllByRole('button')).toHaveLength(1);
        expect(screen.getAllByRole('textbox')).toHaveLength(1);
        expect(said()).toBeEmptyDOMElement();
    });

    it('signs in with the code as typed and opens the portal', async () => {
        const { auth, open } = authThat();
        render(<PortalCodeSignIn open={open} />);
        await userEvent.type(await field(), 'abcd-efgh{Enter}');
        expect(auth.signInWithCode).toHaveBeenCalledWith('abcd-efgh');
        expect(replace).toHaveBeenCalledWith('/portal');
    });

    it('leads back to the page that was asked for, and nowhere else', async () => {
        at('?next=%2Fportal%2Fdecisions');
        const first = render(<PortalCodeSignIn open={authThat().open} />);
        await userEvent.type(await field(), 'abcd{Enter}');
        expect(replace).toHaveBeenLastCalledWith('/portal/decisions');
        first.unmount();

        at('?next=https%3A%2F%2Fexample.org');
        render(<PortalCodeSignIn open={authThat().open} />);
        await userEvent.type(await field(), 'abcd{Enter}');
        expect(replace).toHaveBeenLastCalledWith('/portal');
    });

    it('takes somebody who is signed in already to the portal', async () => {
        render(<PortalCodeSignIn open={authThat({ client: async () => MAYA }).open} />);
        await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/portal'));
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('shows the form when sign-in cannot be asked, and claims nothing', async () => {
        at('?signed=out');
        render(<PortalCodeSignIn open={authThat({ client: () => Promise.reject(new Error('down')) }).open} />);
        expect(await field()).toBeInTheDocument();
        expect(screen.queryByText(/signed out/)).not.toBeInTheDocument();
    });

    it.each(['', '  - -  '])('sends nothing when %j is typed', async (typed) => {
        const { auth, open } = authThat();
        render(<PortalCodeSignIn open={open} />);
        if (typed) await userEvent.type(await field(), typed);
        await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
        expect(auth.signInWithCode).not.toHaveBeenCalled();
        expect(said()).toHaveTextContent('Paste your code first.');
        expect(await field()).toHaveAttribute('aria-invalid', 'true');
        expect(await field()).toHaveFocus();
    });

    it('says that it is trying, and tries once however often it is asked', async () => {
        let answer!: (value: CodeSignIn) => void;
        const { auth, open } = authThat({ signInWithCode: vi.fn(() => new Promise<CodeSignIn>((done) => (answer = done))) });
        render(<PortalCodeSignIn open={open} />);
        await userEvent.type(await field(), 'abcd{Enter}');
        expect(said()).toHaveTextContent('Signing in.');
        expect(button()).toBeDisabled();
        expect(await field()).toHaveAttribute('readonly');
        await userEvent.type(await field(), '{Enter}');
        // A disabled button holds back the keyboard. The form holds back anything else that sends it.
        fireEvent.submit(button().closest('form')!);
        expect(auth.signInWithCode).toHaveBeenCalledTimes(1);
        await act(async () => answer('refused'));
        expect(button()).toBeEnabled();
        expect(await field()).not.toHaveAttribute('readonly');
    });

    it('moves nobody who has left the page before the answer came', async () => {
        let answer!: (value: CodeSignIn) => void;
        const { open } = authThat({ signInWithCode: vi.fn(() => new Promise<CodeSignIn>((done) => (answer = done))) });
        const page = render(<PortalCodeSignIn open={open} />);
        await userEvent.type(await field(), 'abcd{Enter}');
        page.unmount();
        await act(async () => answer('in'));
        expect(replace).not.toHaveBeenCalled();
    });
});

describe('PortalCodeSignIn: a try that fails', () => {
    const tryWith = async (answer: CodeSignIn | 'throws') => {
        const { auth, open } = authThat({
            signInWithCode: async () => {
                if (answer === 'throws') throw new Error('anything');
                return answer;
            },
        });
        render(<PortalCodeSignIn open={open} />);
        await userEvent.type(await field(), 'abcd-efgh');
        await userEvent.click(button());
        return auth;
    };

    it.each([
        ['refused', 'That code did not work. Check it, or ask for a new one.'],
        ['new-code', 'That code did not work. Ask for a new one.'],
    ] as const)('says %s under the field, marks it and puts the keyboard there', async (answer, words) => {
        await tryWith(answer);
        expect(said()).toHaveTextContent(words);
        expect(await field()).toHaveAttribute('aria-invalid', 'true');
        expect(await field()).toHaveAccessibleDescription(words);
        expect(await field()).toHaveFocus();
        expect(await field()).toHaveValue('abcd-efgh');
        expect(replace).not.toHaveBeenCalled();
    });

    it.each([
        ['unavailable', 'Sign-in is not available right now. Try again in a moment.'],
        ['throws', 'Sign-in is not available right now. Try again in a moment.'],
        ['offline', 'You are offline. Nothing was sent. Connect, then try again.'],
    ] as const)('says what happened when it is %s, without blaming the code', async (answer, words) => {
        await tryWith(answer);
        expect(said()).toHaveTextContent(words);
        expect(await field()).not.toHaveAttribute('aria-invalid');
        expect(await field()).toHaveValue('abcd-efgh');
        expect(button()).toBeEnabled();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('takes the mark and the words away once the code is changed', async () => {
        await tryWith('refused');
        await userEvent.type(await field(), 'j');
        expect(await field()).not.toHaveAttribute('aria-invalid');
        expect(said()).toBeEmptyDOMElement();
    });

    it('names whoever is signed in after all, and offers the way to the portal', async () => {
        at('?next=%2Fportal%2Fdecisions');
        const client = vi.fn<CodeAuth['client']>().mockResolvedValueOnce(null).mockResolvedValue(MAYA);
        render(<PortalCodeSignIn open={authThat({ client, signInWithCode: async () => 'unavailable' }).open} />);
        await userEvent.type(await field(), 'abcd{Enter}');
        expect(said()).toHaveTextContent('This device is signed in as Maya.');
        expect(screen.getByRole('link', { name: 'Go to your portal' })).toHaveAttribute('href', '/portal/decisions');
        expect(replace).not.toHaveBeenCalled();
    });

    it.each([
        ['refused', 'That code did not work. Check it, or ask for a new one. This device is signed in as Maya.'],
        ['new-code', 'That code did not work. Ask for a new one. This device is signed in as Maya.'],
    ] as const)('names whoever is signed in when the code was %s', async (answer, words) => {
        const client = vi.fn<CodeAuth['client']>().mockRejectedValueOnce(new Error('down')).mockResolvedValue(MAYA);
        render(<PortalCodeSignIn open={authThat({ client, signInWithCode: async () => answer }).open} />);
        await userEvent.type(await field(), 'abcd{Enter}');
        expect(said()).toHaveTextContent(words);
        expect(await field()).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('link', { name: 'Go to your portal' })).toHaveAttribute('href', '/portal');
    });

    it.each(['unavailable', 'offline'] as const)('puts the keyboard back in the field after %s', async (answer) => {
        render(<PortalCodeSignIn open={authThat({ signInWithCode: async () => answer }).open} />);
        await userEvent.type(await field(), 'abcd');
        // The button goes out of use while it tries, which drops the keyboard in a browser.
        await userEvent.click(button());
        await vi.waitFor(() => expect(said()).not.toHaveTextContent('Signing in.'));
        expect(await field()).toHaveFocus();
    });

    it('asks nothing more of sign-in while offline', async () => {
        const auth = await tryWith('offline');
        expect(auth.client).toHaveBeenCalledTimes(1);
    });
});

describe('PortalCodeSignIn: a link that carries a code', () => {
    it('puts the code in the field and presses nothing', async () => {
        arrive('?next=%2Fportal%2Fdecisions#code=ABCD-EFGH');
        const { auth, open } = authThat();
        render(<PortalCodeSignIn open={open} />);
        await holding('ABCD-EFGH');
        expect(auth.signInWithCode).not.toHaveBeenCalled();
    });

    it('shows the form with the code even on a signed-out address', async () => {
        arrive('?signed=out#code=ABCD');
        render(<PortalCodeSignIn open={authThat().open} />);
        await holding('ABCD');
    });

    it('takes the code of a second link opened on the same page', async () => {
        arrive('');
        render(<PortalCodeSignIn open={authThat().open} />);
        await field();
        await act(async () => {
            at('#code=WXYZ');
            window.dispatchEvent(new HashChangeEvent('hashchange'));
        });
        await holding('WXYZ');
    });

    it('does not fill the code in again when the page is shown again', async () => {
        arrive('#code=ABCD');
        const first = render(<PortalCodeSignIn open={authThat().open} />);
        await holding('ABCD');
        first.unmount();
        render(<PortalCodeSignIn open={authThat().open} />);
        expect(await field()).toHaveValue('');
    });
});

describe('PortalCodeSignIn: the card', () => {
    /** The XYIAN mark, from a file with nothing behind it. */
    const mark = () => expect(screen.getByRole('img', { name: 'XYIAN' }).getAttribute('src')).toBe('/svg-logos/XYIAN_Primary_clear.svg');
    const card = (state: string) => expect(document.querySelector('.portal-sign__card')).toHaveAttribute('data-sign-in-form', state);

    it('is there while it asks, around the form, and after signing out', async () => {
        at('?signed=out');
        render(<PortalCodeSignIn open={authThat().open} />);
        mark();
        card('waiting');
        await screen.findByRole('button', { name: 'Sign in again' });
        mark();
        card('out');
        await userEvent.click(screen.getByRole('button', { name: 'Sign in again' }));
        await field();
        mark();
        card('code');
    });
});

describe('PortalCodeSignIn: signed out', () => {
    it.each([
        ['out', 'You are signed out', 'You can close this page now.'],
        ['here', 'You are signed out on this device', 'The server could not confirm that it ended your session.'],
    ])('says so for signed=%s, with one way back in and the keyboard at the heading', async (signed, heading, line) => {
        at(`?signed=${signed}`);
        render(<PortalCodeSignIn open={authThat().open} />);
        const title = await screen.findByRole('heading', { level: 1, name: heading });
        expect(title).toHaveFocus();
        expect(title).toHaveAccessibleDescription(line);
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
        expect(screen.getAllByRole('button')).toHaveLength(1);
    });

    it('brings the form back on "Sign in again", with the keyboard in the field', async () => {
        at('?signed=out&next=%2Fportal%2Fdecisions');
        render(<PortalCodeSignIn open={authThat().open} />);
        await userEvent.click(await screen.findByRole('button', { name: 'Sign in again' }));
        expect(await field()).toHaveFocus();
        // A reload then shows the form, not "signed out" again.
        expect(replace).toHaveBeenCalledWith('/portal/sign-in?next=%2Fportal%2Fdecisions');
    });

    it('takes no other word for signed out', async () => {
        at('?signed=in');
        render(<PortalCodeSignIn open={authThat().open} />);
        expect(await field()).toBeInTheDocument();
    });
});
