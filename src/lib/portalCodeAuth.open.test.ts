import { describe, expect, it } from 'vitest';
import { openCodeAuth } from './portalCodeAuth';

describe('openCodeAuth', () => {
    it('gives every page the same one, so that their requests wait for each other', () => {
        expect(openCodeAuth()).toBe(openCodeAuth());
        expect(openCodeAuth().signInWithCode).toBeTypeOf('function');
    });
});
