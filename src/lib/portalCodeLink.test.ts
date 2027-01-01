import { beforeEach, describe, expect, it } from 'vitest';
import { CODE_LINK_SCRIPT, takeCarriedCode } from './portalCodeLink';

/** Runs the script as the browser does, from the page's head. */
const run = () => new Function(CODE_LINK_SCRIPT)();
const at = (address: string) => window.history.replaceState({ kept: 1 }, '', address);
const here = () => window.location.pathname + window.location.search + window.location.hash;

beforeEach(() => {
    takeCarriedCode();
    at('/');
});

describe('the code a link carries', () => {
    it('leaves the address at once and is held for the page, which takes it once', () => {
        at('/portal/sign-in?next=%2Fportal#code=ABCD-EFGH');
        run();
        expect(here()).toBe('/portal/sign-in?next=%2Fportal');
        expect(window.history.state).toEqual({ kept: 1 });
        expect(takeCarriedCode()).toBe('ABCD-EFGH');
        expect(takeCarriedCode()).toBeNull();
    });

    it('is taken from a second link opened on the same page, before anything else hears of it', () => {
        at('/portal/sign-in');
        run();
        let seen = '';
        window.addEventListener('popstate', () => (seen = window.location.hash), { once: true });
        at('/portal/sign-in#code=WXYZ');
        window.dispatchEvent(new PopStateEvent('popstate'));
        expect(seen).toBe('');
        expect(takeCarriedCode()).toBe('WXYZ');
    });

    it('is taken as it stands when it cannot be decoded', () => {
        at('/portal/sign-in#code=%E0%A4%A');
        run();
        expect(window.location.hash).toBe('');
        expect(takeCarriedCode()).toBe('%E0%A4%A');
    });

    it.each(['/portal/sign-in#help', '/portal/sign-in?code=ABCD', '/blog#code=ABCD'])('leaves %s alone', (address) => {
        at(address);
        run();
        expect(here()).toBe(address);
        expect(takeCarriedCode()).toBeNull();
    });
});
