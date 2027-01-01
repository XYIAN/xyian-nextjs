import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import NotFound from './not-found';
import Home from './page';

vi.mock('@/components/Sky', () => ({ default: () => null }));

/** The drawing a page's logo loads. */
const drawing = () => {
    const src = screen.getByRole('img', { name: 'XYIAN Logo' }).getAttribute('src')!;
    return readFileSync(`public${decodeURI(src)}`, 'utf8');
};

describe('the logo', () => {
    it.each([
        ['the home page', Home],
        ['the not-found page', NotFound],
    ])('has no background behind it on %s', (_where, Page) => {
        render(<Page />);
        const svg = drawing();
        const width = Number(/viewBox="0 0 ([\d.]+) [\d.]+"/.exec(svg)![1]);
        // A rectangle as wide as the drawing is a background, whatever its color.
        const backgrounds = [...svg.matchAll(/<rect\b[^>]*>/g)].filter(([rect]) => Number(/\bwidth="([\d.]+)"/.exec(rect)?.[1]) >= width);
        expect(backgrounds.map(([rect]) => rect)).toEqual([]);
    });
});
