import { describe, expect, it } from 'vitest';
import { afterSignIn, PORTAL_PAGES, SIGNED_OUT, signInFor } from './portalPaths';

describe('the way into the portal', () => {
    it('leads back to each page of the portal', () => {
        for (const { href } of PORTAL_PAGES) expect(afterSignIn(href)).toBe(href);
    });

    it.each([
        null,
        '',
        'https://evil.example/portal',
        '//evil.example',
        '/\\evil.example',
        'javascript:alert(1)',
        '/login',
        '/portal/../login',
        '/portal/decisions/',
        '/portal/decisions?then=//evil.example',
        '/PORTAL/decisions',
        'portal/decisions',
    ])('leads to the first page, and nowhere else, for %j', (next) => {
        expect(afterSignIn(next)).toBe('/portal');
    });

    it('names the page that was asked for in the address of sign-in', () => {
        expect(signInFor('/portal/decisions')).toBe('/portal/sign-in?next=%2Fportal%2Fdecisions');
    });

    it('names nothing for the first page, or for anything that is not a page', () => {
        expect(signInFor('/portal')).toBe('/portal/sign-in');
        expect(signInFor('/portal/nowhere')).toBe('/portal/sign-in');
    });

    it('has an address that says somebody has signed out', () => {
        expect(SIGNED_OUT).toBe('/portal/sign-in?signed=out');
    });
});
