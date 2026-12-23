# Architecture

> Status: proposal, 2026-12-23. Reviewed at commit `cad1a3d`. The first half describes the code as it
> is and the rules it should follow. The second half is the plan to close the gap.

## The shape

```
src/app/          Routes. Fetch nothing, decide nothing: pick content, pass it to components.
src/components/   UI shared by more than one route.
src/constants/    Content: projects, team, copy, policies, products.
src/lib/          Logic with no JSX: filtering, cart maths, metadata, the checkout client.
src/styles/       Look: base (size), themes (colour), components (layout).
server/           Separate package: the checkout API. Runs and deploys on its own.
```

Dependencies point one way: `app` → `components` → `lib` → `constants` → `types`. UI used by a single
route lives beside that route.

## Rules

1. **One reason to change.** Content, logic, layout and colour live in different files.
2. **Logic is pure where it can be.** `filterProjects` and the cart functions take data and return data,
   so they are tested without a browser.
3. **Depend on a small interface at the edges.** The checkout API talks to `PaymentsPort`, not to Stripe,
   which is why a demo provider and the tests need no Stripe account.
4. **An abstraction must earn its place.** It removes duplication or coupling that exists today. No
   wrappers for one caller, and no options nobody passes.
5. **Base owns size, the theme owns colour, components own layout.** A raw colour appears in one place:
   the theme file.

## What already holds

- Pages are static server components; only interactive leaves run in the browser.
- Project and cart logic is pure and unit-tested, and the gallery derives its state.
- The checkout server is ports and adapters: config, app, payment adapter and catalog are separate, with
  52 tests.
- CI covers lint, types, unit, end-to-end, accessibility and the store.

## Where the code falls short

| # | Finding | Evidence |
|---|---|---|
| 1 | Dead styling | 17 of the 18 mixins are never used. `page.module.css` (204 lines) is never imported. 28 other CSS classes and 12 of 49 design tokens are unused. The `themes` and `utilities` folders are empty stubs |
| 2 | Colour is hard-coded | 57 distinct colour literals outside the token file. The gallery styles alone contain 52 colour values. The card gradient and border are written separately from the similar ones in the store |
| 3 | Static styling in components | 14 files set styles inline, led by `AboutUsDynamic` (10 places) and `PersonDisplay` (4). `layout.tsx` styles PrimeReact buttons, cards and skeletons through a provider object |
| 4 | `AboutUsDynamic` mixes content and layout | It picks one of five layouts by array position, so reordering the copy changes the design. The `type` field on each entry is never read, and five of the nine titles never appear |
| 5 | The site reaches into the server in four places | `products.ts`, `cart.ts`, `useCart.ts` and `Storefront.tsx` each import `server/src/catalog` by relative path. Response types are written twice |
| 6 | Needless indirection | `components/index.ts` re-exports everything and nothing imports it. `ABOUT_US` is used only for its type. `XYButton` supports five looks and has one caller |
| 7 | Repeated facts | `support@xyian.com` is written out in five source files |

## Plan

Small steps in this order. Each keeps every test green. Steps 1 to 6 are checked against the current
site by comparing screenshots and computed styles on every route, at desktop and phone width.

1. **Remove dead code.** Findings 1 and 6. Deletions only.
2. **Add the theme base.** `styles/base/_tokens.scss` for sizes, `styles/themes/_palette.scss` as the
   only file with raw colours, and `styles/themes/_index.scss` to turn a palette into CSS variables on
   `:root`. One theme, no switcher. A second theme later is one more palette entry.
3. **Move colours to tokens,** one stylesheet per commit, then add a test that fails on a colour literal
   outside the palette and on text below 4.5:1 contrast.
4. **Move static inline styles to classes,** including the PrimeReact overrides in `layout.tsx`. Values
   computed at run time, such as the gallery's stagger delay, stay inline.
5. **Name the About layouts.** Each entry states its layout; the component maps the name to a section.
   Same page, but reordering copy becomes safe.
6. **One door to the checkout server.** `lib/catalog.ts` is the only site file that imports from
   `server/`, and an ESLint rule keeps it that way. Request and response types are shared.
7. **Finish the docs.** This file becomes the description of the result, plus `src/styles/README.md` on
   how to add a token or a theme.

## Not doing, on purpose

- **A theme switcher or a second theme.** Nothing needs it yet; step 2 leaves room for it.
- **Feature folders, a state library, dependency injection or a component library.** The site has a
  handful of routes and one stateful feature.
- **Merging the site and the checkout server.** They deploy and fail separately.
- **Deleting unused logo files in `public/`.** They are brand assets and may be linked from elsewhere.
