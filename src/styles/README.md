# Styles

Where to make a change:

| To change | Edit |
|---|---|
| A size, font or spacing | `base/_tokens.scss` |
| A colour | `themes/_palette.scss` |
| What a colour is used for | `themes/_index.scss` |
| How one part is laid out | its file in `components/` or `layouts/` |

Components use `var(--color-…)` roles and never a raw colour. `theme.test.ts` fails on a colour outside
the palette, an undefined or unused variable, a static inline style, or unreadable text.

## Add a colour

1. Add it to `themes/_palette.scss`, named for what it looks like (`$mint`).
2. Give it a role in `themes/_index.scss`, named for what it does (`--color-accent`).
3. If text sits on it, or it is text, add the pair to the contrast list in `theme.test.ts`.

## Add a theme

There is one theme today. For a second, add a `:root[data-theme='name']` block to `themes/_index.scss`
that gives the same roles different values, then set `data-theme` on `<html>`. Before a light theme would
work, two things need attention: a few PrimeFlex colour classes in components (`text-white`, `bg-white`,
`bg-black-alpha-90`, `text-blue-400`), and PrimeReact's own dark theme, imported in `layout.tsx`. The
contrast test reads the default theme only, so run its pairs for the new one too.

## PrimeReact

Its theme sits in a cascade layer (`@layer primereact`), so any rule written here wins without
`!important`. Overrides for every button, card or skeleton go in `components/_primereact.scss`. PrimeFlex
utility classes do use `!important`, so they beat these files.
