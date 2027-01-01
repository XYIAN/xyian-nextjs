import { describe, expect, it } from 'vitest';
import { tidyCode } from './portalCode';

describe('a code as typed', () => {
    it('is the same code however it is spaced, dashed or capitalized', () => {
        expect(tidyCode(' abcd-efgh 1234\n')).toBe('ABCDEFGH1234');
    });

    it('reads the letters that look like digits as the digits', () => {
        expect(tidyCode('oOiIlL')).toBe('001111');
    });
});
