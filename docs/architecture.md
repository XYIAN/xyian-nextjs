# Architecture

How this repo is laid out, and the rules that keep it simple to change. Rules a machine
can check have a test or a lint rule, named beside them; the rest are for review.

## The shape

```
src/app/          Routes. They pick content and pass it to components.
src/components/   UI shared by more than one route.
src/effects/      Motion that knows nothing about this site. See its README.
src/lib/          Logic with no JSX: filtering, cart maths, metadata, the checkout client.
src/constants/    Content: projects, team, copy, policies, products.
src/styles/       Look: base (sizes), themes (colour), components (layout). See its README.
server/           Separate package: the checkout API. Runs and deploys on its own.
```

Dependencies point one way: `app` → `components` → `lib` and `constants` → `types`. UI used by a single
route lives beside that route.

## Rules

1. **One reason to change.** Content, logic, layout and colour live in different files.
2. **Logic is pure where it can be.** `filterProjects` and the cart functions take data and return data,
   so they are tested without a browser.
3. **Depend on a small interface at the edges.** The checkout API talks to `PaymentsPort`, not to Stripe,
   which is why a demo provider and the tests need no Stripe account. The client portal talks to
   `PortalStore` the same way; see [client-portal.md](client-portal.md).
4. **An abstraction must earn its place.** It removes duplication or coupling that exists today. No
   wrappers for one caller, and no options nobody passes.
5. **Base owns size, the theme owns colour, components own layout.** Raw colours appear only in
   `styles/themes/_palette.scss`, plus the browser's `themeColor` in `layout.tsx`, which can't read a
   CSS variable. *Checked by `styles/theme.test.ts`.*
6. **Styles live in stylesheets.** An inline style is only for a value known at runtime. *Same test.*
7. **One door between packages.** Only `lib/catalog.ts` imports from `server/`, so the site and the API
   share one price list and one set of response types. *Checked by ESLint.*
8. **Phone first.** Most visitors are on a phone (the owner, 2026-12-31). A screen is designed and built
   at 390px wide, checked at 375 and 412, and then widened through four sizes: phone, tablet (768),
   desktop (1280) and ultrawide (2560), where the page keeps a greatest width. A control is at least 44px in both
   directions, nothing needs a hover, a form works with the on-screen keyboard open, and a table becomes
   cards or a list on a phone. *Checked by browser tests on each new screen: no sideways scroll at 375,
   the size of every control, and nothing cut off or laid over at each of the four sizes. Screens built before this rule were tested against 24px; they are
   measured and mended in pull requests of their own.*

## Worked examples

- **Content chooses its layout by name.** Each entry in `constants/about.ts` says `layout: 'quote'` or
  similar, and the type lists the fields that layout needs. Reordering the copy can't change the design,
  and a missing title is a type error.
- **A feature that is off costs nothing.** The store exists only in builds that set
  `NEXT_PUBLIC_CHECKOUT_API_URL`. One constant, `STORE_ENABLED`, decides.
- **Prices can't disagree.** The shop reads the server's catalog, and the server prices every order again
  from product ids. The browser never sends an amount.

## Not here, on purpose

- **A theme switcher or a second theme.** Nothing needs one. The theme files leave room for it.
- **Feature folders, a state library, dependency injection or a component library.** The site has a
  handful of routes and one stateful feature.
- **The site and the checkout server as one app.** They deploy and fail separately.
