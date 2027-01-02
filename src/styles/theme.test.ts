// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { compile } from 'sass';
import { describe, expect, it, test } from 'vitest';
import { IDEA_QUESTIONS } from '@/constants/ideaQuestions';

const SRC = join(__dirname, '..');
const PALETTE = 'styles/themes/_palette.scss';

const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).sort();
const stylesheets = files
    .filter((file) => file.endsWith('.scss'))
    .map((file) => ({
        file: relative('.', file),
        // Comments may name a colour.
        source: readFileSync(join(SRC, file), 'utf8').replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, ''),
    }));
const css = compile(join(__dirname, 'main.scss')).css;
// The first definition is the default theme. A second theme needs its own contrast run.
const defined = new Map(
    [...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)]
        .reverse()
        .map(([, name, value]) => [name, value])
);

const NAMED_COLOURS =
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgr[ae]y darkgreen darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategr[ae]y darkturquoise darkviolet deeppink deepskyblue dimgr[ae]y dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gr[ae]y green greenyellow honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgr[ae]y lightgreen lightpink lightsalmon lightseagreen lightskyblue lightslategr[ae]y lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategr[ae]y snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen';
const COLOUR = new RegExp(
    [
        '#[0-9a-f]{3,8}\\b',
        // The theme may fade a palette colour: rgba(p.$black, 0.5).
        '\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\((?!p\\.\\$)',
        `:[^;{]*(?<![\\w-])(?:${NAMED_COLOURS.replaceAll(' ', '|')})(?![\\w-])`,
    ].join('|'),
    'gi'
);

type Rgb = [number, number, number];

const parse = (role: string): { rgb: Rgb; alpha: number } => {
    const value = defined.get(`--color-${role}`) ?? '';
    const hex = /^#([0-9a-f]{6})$/i.exec(value)?.[1];
    if (hex) {
        return {
            rgb: [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb,
            alpha: 1,
        };
    }
    const parts = /^rgba\((.+)\)$/.exec(value)?.[1].split(',').map(Number);
    if (parts?.length !== 4) throw new Error(`--color-${role} is not a colour: "${value}"`);
    return { rgb: parts.slice(0, 3) as Rgb, alpha: parts[3] };
};

const luminance = (rgb: Rgb) => {
    const [r, g, b] = rgb.map((channel) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast of a text role on a stack of backgrounds, listed from the page upwards. */
const contrast = (text: string, ...layers: string[]) => {
    const background = layers.reduce<Rgb>(
        (below, role) => {
            const { rgb, alpha } = parse(role);
            return rgb.map((c, i) => c * alpha + below[i] * (1 - alpha)) as Rgb;
        },
        parse('bg').rgb
    );
    const [light, dark] = [luminance(parse(text).rgb), luminance(background)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
};

describe('style rules', () => {
    it('keeps raw colours in the palette', () => {
        const found = stylesheets
            .filter(({ file }) => file !== PALETTE)
            .flatMap(({ file, source }) =>
                [...source.matchAll(COLOUR)].map(([match]) => `${file}: ${match}`)
            );
        expect(found).toEqual([]);
    });

    it('reads the palette only from the theme', () => {
        const readers = stylesheets
            .filter(({ source }) => /@(?:use|forward)[^;]*palette/.test(source))
            .map(({ file }) => file);
        expect(readers).toEqual(['styles/themes/_index.scss']);
    });

    it('uses inline styles only for values known at runtime', () => {
        const inline = files
            .filter((file) => file.endsWith('.tsx'))
            .flatMap((file) =>
                [...readFileSync(join(SRC, file), 'utf8').matchAll(/\b(?:\w*S|s)tyle(?:=\{|: \{)[^\n]*/g)].map(
                    ([match]) => match
                )
            );
        expect(inline).toEqual([expect.stringContaining('animationDelay: `${')]);
    });

    it('keeps raw colours out of components, except the browser theme colour', () => {
        const literals = files
            .filter((file) => file.endsWith('.tsx') && !file.includes('.test.'))
            .flatMap((file) =>
                [
                    ...readFileSync(join(SRC, file), 'utf8').matchAll(
                        /\w+(?:=|: ?)\{?['"`](?:#[0-9a-f]{3,8}|(?:rgb|hsl)a?\([^'"`]*)['"`]/gi
                    ),
                ].map(([match]) => match)
            );
        // A <meta> tag can't read a CSS variable.
        expect(literals).toEqual(["themeColor: '#000000'"]);
    });

    it('defines every custom property that is used, and uses every one it defines', () => {
        const code = files
            .filter((file) => /\.(?:scss|tsx?)$/.test(file) && !file.includes('.test.'))
            .map((file) => readFileSync(join(SRC, file), 'utf8'))
            .join('\n');
        // A stylesheet reads one with var(); an effect's script reads an --fx- one by its quoted name.
        const used = new Set([...code.matchAll(/var\((--[\w-]+)|['"](--fx-[\w-]+)['"]/g)].map(([, style, script]) => style ?? script));
        expect([...used].filter((name) => !defined.has(name))).toEqual([]);
        expect([...defined.keys()].filter((name) => !used.has(name))).toEqual([]);
    });
});

describe('text contrast (WCAG AA, 4.5:1)', () => {
    test.each<[string, string[]]>([
        ['text', ['bg']],
        ['text-soft', ['bg']],
        ['accent', ['bg']],
        ['on-accent', ['accent']],
        ['on-accent', ['mood-calm']],
        ['on-accent', ['mood-fresh']],
        ['on-accent', ['mood-warm']],
        ['on-accent', ['mood-soft']],
        ['text', ['surface']],
        // Inside the mockup on /showcase, whose window is a solid surface.
        ['text-soft', ['surface']],
        ['panel-muted', ['surface']],
        ['text', ['surface', 'field']],
        ['text-soft', ['surface', 'field']],
        ['tag-text', ['surface', 'tag']],
        ['accent', ['surface']],
        ['on-control', ['control']],
        ['on-control', ['control-soft']],
        ['panel-heading', ['panel']],
        ['panel-text', ['panel']],
        ['panel-muted', ['panel']],
        ['panel-muted', ['bg']],
        // A project card, where the pointer's light is brightest.
        ['panel-heading', ['panel', 'light']],
        ['panel-text', ['panel', 'light']],
        ['panel-muted', ['panel', 'light']],
        ['panel-text', ['panel', 'panel-body']],
        ['panel-heading', ['panel', 'panel-deep']],
        ['panel-heading', ['panel', 'panel-body', 'field']],
        ['panel-muted', ['panel', 'panel-body', 'field']],
        ['text', ['chip']],
        ['tag-text', ['panel', 'tag']],
        ['on-tag-info', ['panel', 'tag-info']],
        ['warning', ['bg']],
        ['danger-text', ['panel']],
        ['social', ['bg']],
        ['text', ['hero-from']],
        ['text', ['hero-to']],
        ['link-hover', ['bg']],
        ['text', ['quote-from']],
        ['text', ['bg', 'shadow']],
        ['on-avatar', ['avatar']],
    ])('%s on %j', (text, layers) => {
        expect(contrast(text, ...layers)).toBeGreaterThanOrEqual(4.5);
    });
});

// The mockup on /showcase is drawn in one of four colour moods. Each mood has an ink and a window colour
// of its own, and everything written in the window must be readable on it. The moods are read from the
// question that offers them, so a fifth cannot be added without its colours being judged here.
const MOODS = IDEA_QUESTIONS.find(({ id }) => id === 'mood')!.choices.map(({ id }) => id);

describe('the colour moods', () => {
    it('are the four the question offers', () => {
        expect(MOODS).toHaveLength(4);
    });

    describe.each(MOODS)('%s', (mood) => {
        const ink = `mood-${mood}`;
        const window = `mood-${mood}-surface`;

        test.each([
            ['text', [window]],
            ['text-soft', [window]],
            ['panel-muted', [window]],
            ['text', [window, 'field']],
            ['text-soft', [window, 'field']],
            ['tag-text', [window, 'tag']],
            ['on-accent', [ink]],
        ])('text: %s on %j (4.5:1)', (text, layers) => {
            expect(contrast(text, ...layers)).toBeGreaterThanOrEqual(4.5);
        });

        // Lines, borders and filled shapes drawn in the ink: WCAG 1.4.11 asks for 3:1 against what is beside them.
        test('ink: lines and shapes on the window (3:1)', () => {
            expect(contrast(ink, window)).toBeGreaterThanOrEqual(3);
        });

        test('has a window colour of its own', () => {
            const others = MOODS.filter((other) => other !== mood).map((other) => defined.get(`--color-mood-${other}-surface`));
            expect(defined.get(`--color-${window}`)).toBeDefined();
            expect(others).not.toContain(defined.get(`--color-${window}`));
            expect(defined.get(`--color-${window}`)).not.toBe(defined.get('--color-surface'));
        });
    });
});

