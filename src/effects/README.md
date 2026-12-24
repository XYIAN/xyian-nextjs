# Effects

Small visual effects that know nothing about this site, so they can move to a shared library later.

- No imports from the rest of `src/`, and no colours. Each site sets the `--fx-…` properties an effect reads.
- Scripts take an element and return a function that cleans up. React is not needed.
- Every effect has a finished, still state, and shows it whenever motion is off.

**Motion on or off** is the `data-motion` attribute on `<html>`: `full` or `still`. `motion.ts` sets it before
the first paint, from the visitor's choice or else the system's reduced-motion setting. In Sass, put what
changes when motion is off inside `@include still`. Without JavaScript, the system setting decides.

| Effect | Files | You set |
|---|---|---|
| Pictures that rise and settle | `_settle.scss` | `--fx-x`, `--fx-y`, `--fx-size`, `--fx-turn`, `--fx-delay`, `--fx-time` |
| Press feedback | `_press.scss` | The transitions the element already has |
| Pointer light | `_pointer-light.scss`, `pointerLight.ts` | `--fx-light` |
| Picture that travels between pages | `_view-transition.scss` | React's `<ViewTransition share='fx-travel'>` |
| Slow sky (prototype) | `sky.ts` | The canvas's `color`, and what to keep clear of |

To see the sky, on the home page only: `NEXT_PUBLIC_SKY=stars npm run dev`, or `snow`, or `season`.
To drop it, delete `sky.ts`, `components/Sky.tsx`, `lib/sky.ts`, their tests, `.sky` in `_pages.scss`, and the line in `app/page.tsx`.
