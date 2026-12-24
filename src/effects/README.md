# Effects

Small visual effects that know nothing about this site, so they can move to a shared library later.

- No imports from the rest of `src/`, and no colours. Each site sets the `--fx-…` properties an effect reads.
- Scripts take an element and return a function that cleans up. React is not needed.
- Every effect has a finished, still state, and shows it whenever motion is off.

**Motion on or off** is the `data-motion` attribute on `<html>`: `full` or `still`. `motion.ts` sets it before
the first paint, from the visitor's choice or else the system's reduced-motion setting. In Sass, put what
changes when motion is off inside `@include still`. Without JavaScript, the system setting decides.
