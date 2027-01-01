# Effects

Small visual effects that know nothing about this site, so they can move to a shared library later.

- No imports from the rest of `src/`, and no colors. Each site sets the `--fx-…` properties an effect reads.
- Scripts take an element and return a function that cleans up. React is not needed.
- Every effect has a finished, still state, and shows it whenever motion is off.

**Motion on or off** is the `data-motion` attribute on `<html>`: `full` or `still`. `motion.ts` sets it before
the first paint, from the visitor's choice or else the system's reduced-motion setting. In Sass, put what
changes when motion is off inside `@include still`. Without JavaScript, the system setting decides.

| Effect | Files | You set |
|---|---|---|
| Pictures that rise and settle | `_settle.scss` | `--fx-x`, `--fx-y`, `--fx-size`, `--fx-turn`, `--fx-delay`, `--fx-time` |
| Shapes that ink in, one after another | `_ink.scss` | `--fx-ink-delay` |
| Press feedback | `_press.scss` | The transitions the element already has |
| Pointer light | `_pointer-light.scss`, `pointerLight.ts` | `--fx-light` |
| Picture that travels between pages | `_view-transition.scss` | React's `<ViewTransition share='fx-travel'>` |
| Slow sky | `sky.ts` | The canvas's `color`, and what to keep clear of |
| Jump through the stars | `warp.ts` | The canvas's `color`, `--fx-glow` and `--fx-glow-2` |

The jump is behind sign-in by code: 2.6 seconds, then still. The sky is on the home page only: snow from 1 December to 6 January, stars the rest of the year (`lib/sky.ts`).
