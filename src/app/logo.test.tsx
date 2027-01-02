import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ProjectPicture from '@/components/projects/ProjectPicture';
import { PRODUCTS } from '@/constants/products';
import { PROJECT_LIST } from '@/constants/projectList';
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

describe('the pictures of projects and products', () => {
    /** The colors of the rectangles as wide as a drawing: its background. */
    const behind = (src: string) => {
        const svg = readFileSync(`public${src}`, 'utf8');
        const width = Number(/viewBox="0 0 ([\d.]+) [\d.]+"/.exec(svg)![1]);
        return [...svg.matchAll(/<rect\b[^>]*>/g)]
            .filter(([rect]) => Number(/\bwidth="([\d.]+)"/.exec(rect)?.[1]) >= width)
            .map(([rect]) => /fill(?:="|:)(#[0-9a-f]{6})/i.exec(rect)![1].toLowerCase());
    };

    // A colored tile is a picture's own look: the black square is what shows as a box on the dark site.
    const onBlack = (src: string) => behind(src).at(-1) === '#000000';

    it('stand on no black square', () => {
        const used = [...PROJECT_LIST, ...PRODUCTS].map(({ imgSrc }) => imgSrc!);
        expect(used.filter(onBlack)).toEqual([]);
    });

    it('stands on none when a project names no picture', () => {
        const { container } = render(<ProjectPicture project={{ ...PROJECT_LIST[0], imgSrc: undefined }} size={80} />);
        const src = container.querySelector('img')!.getAttribute('src')!;
        expect(onBlack(src)).toBe(false);
        expect(behind(src)).toEqual([]);
    });
});
