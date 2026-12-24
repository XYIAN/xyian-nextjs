import { describe, expect, it } from 'vitest';
import { skyKind } from './sky';

describe('skyKind', () => {
    it.each([
        ['2026-11-30', 'stars'],
        ['2026-12-01', 'snow'],
        ['2027-01-06', 'snow'],
        ['2027-01-07', 'stars'],
    ])('follows the season on %s: %s', (day, kind) => {
        expect(skyKind('season', new Date(`${day}T12:00`))).toBe(kind);
    });

    it('can be fixed to one kind', () => {
        expect(skyKind('snow', new Date('2026-07-01T12:00'))).toBe('snow');
        expect(skyKind('stars', new Date('2026-12-24T12:00'))).toBe('stars');
    });
});
