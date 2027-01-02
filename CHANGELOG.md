# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

-   Client portal, first slice (off in production; only in builds with `NEXT_PUBLIC_PORTAL=on`): `/portal` asks five generic intake questions one at a time, a choice or a typed answer, and `/portal/decisions` lists every answer, lets each be changed and downloads them as Markdown and JSON. Answers go through a small store interface; the stand-in keeps them in the browser tab and sends nothing anywhere. See `docs/client-portal.md`.
-   Client portal (still off in production): sign-in is built both ways and chosen by one build setting, `NEXT_PUBLIC_PORTAL_SIGN_IN`. Not set, the portal opens without sign-in, as before. With `standin`, a client follows an invitation, chooses a password and signs in at `/portal/sign-in`, where `/login` then leads, on a stand-in that runs in the browser, sends no mail and keeps nobody out. Any other value closes the portal. With the portal off, `/login` is unchanged.
-   Client portal (still off in production): a client's answers stay in the browser on their device until they remove them, so they can come back another day. "Your decisions" gains "Send by email", which opens the client's own mail app with the answers (the site sends nothing), and "Forget my answers", which asks once and removes them from the device. The parts that need a server are written down as possible future additions. See `docs/client-portal.md`.
-   Client portal (still off in production): three addresses under `/api/portal/`, for the sign-in by code that comes next. `session` trades a one-time code for a session, says who is signed in, and signs out; `mine` gives a person their company's projects, forms and answers; `answers` adds one answer. They exist only in a build with `NEXT_PUBLIC_PORTAL=on` and `NEXT_PUBLIC_PORTAL_SIGN_IN=codes`, answer only on the site's own address, and need the server's two settings. In every other build they answer 404, and the portal's pages are unchanged.
-   Client portal (still off in production): a build can ask another set of questions. `NEXT_PUBLIC_PORTAL_INTAKE=vision` asks the vision interview: 15 general questions about what a client wants a site to be, how it should look and feel, and how customers should use it, asked before anything is shown. Not set, a build asks the five generic questions as before. Each set keeps its own answers in the browser.
-   Client portal (still off in production): signing in leads back to the page that was asked for, and never anywhere outside the portal. Who is signed in and "Sign out" are at the top of each page, and after signing out the sign-in page says "You are signed out."
-   The logo on the home page and the not-found page no longer sits on a black square: the mark is the same, in the same place, with nothing behind it.
-   Client portal (still off in production): `DELETE /api/portal/session` now also says `ended`, whether it ended a session. The browser's side of sign-in by code is written and tested; no page shows it yet.
-   Client portal (still off in production): the sign-in page by code is built, and no address shows it yet. A code carried in a link's `#` part is taken out of the address before any other script on the page runs.
-   The pictures of three projects on the project gallery and their pages no longer sit on a black square. The four that stand on a colored or white tile are as before.
-   Client portal (still off in production): sign-in by code has its look, a dark card over a jump through the stars that holds still after 2.6 seconds, or from the start with reduced motion. In a build with `codes`, `/portal/sign-in` now shows it.

### Changed

-   Branches: work now merges into `development`, the default branch, and xyian.com is built from `production` only. A release is a pull request from `development` into `production`. CI runs on pushes to both, and `netlify.toml` cancels any Netlify build that is not for production.
-   Showcase prototype (still off in production): it now starts with a question, "What should someone be able to do first?". The sketch is a blueprint until the answer inks in the main part of a website, a booking site, a shop or a dashboard, and a link brings the same answer back.
-   Showcase prototype: four questions, one at a time, now build the whole mockup. Four swatches show which are answered and lead back to change one. After the fourth, a visitor sees the mockup or goes a little deeper, where the eight pieces and "How many pages?" are asked.
-   Showcase prototype: each kind of project now has parts of its own, with sample words that follow the subject, and one small task that works: pick a topic, pick a time, add to the basket or tick a task. A pick can be undone and never leaves the page. The frame is labeled "Interactive sketch" and made-up prices, tickets and reviews are marked as samples.
-   Showcase prototype: once the questions are done, a visitor can type a business name, which shows in the mockup and is kept nowhere, and choose one of four color moods. A mood is now two colors, an ink and a window color, and changes nothing else.
-   Showcase prototype: once the questions are done, a visitor can switch sections of the mockup off and on, and add four extras: a sample account, a sample chart, a sample receipt and AI help as a scripted demo with three prepared questions. A kind's main part cannot be switched off, every extra is marked as a sample, and none has anything to type into. Sections that are off travel in the link as `without=`.
-   Showcase prototype: three more parts of the mockup answer a touch. With more than one page chosen, the tabs switch pages and keep what was picked on the way back; a service or product card opens to a few sample lines; and the review moves to the next sample review. Each is said in the page's status line, and nothing leaves the page.
-   Showcase prototype (still off in production): the label over the four moods reads "Color mood", in American spelling like the rest of the site. It read "Colour mood".

### Fixed

-   Client portal: the Markdown file a client downloads names the day where the client is. It named the day in UTC, so a file made in the evening said tomorrow's date. The JSON file keeps the exact time in UTC.
-   Client portal (still off in production): on "Your decisions", the dividing line above "Keep a copy" and "On this device" no longer sits against the button or the line of text above it. Each part now keeps the same space above its line as under it, on a phone, a tablet, a desktop and an ultrawide screen.
-   Client portal (still off in production): every button is now at least 44px tall, so it is easier to hit with a finger. The buttons were 41px. The browser tests for touch now ask for 44px where they asked for 24px.
-   The menu button, the close button, the menu's links and the motion button at the foot of each page are now at least 44px, so each is easier to hit with a finger.
-   With motion off, changes of size and color now happen at once. Before, each landed a frame late, and in a browser that shows a scrollbar a page 768px wide could shake without end.

## [6.7.0] - 2026-12-23

### Added

-   "Stop all motion", a button at the foot of every page. The first visit follows the system setting, and a choice is remembered.
-   A project's picture grows from its gallery card into its page.
-   Buttons and project cards give under a press, and a soft light follows the pointer over a card.
-   Slow stars behind the home page, and snow from 1 December to 6 January. It keeps clear of the page's text, and stops with "Stop all motion".

### Changed

-   The menu's logos rise once and come to rest. They then cost nothing to draw.
-   A new page starts at its top at once, instead of scrolling there.

### Removed

-   Looks Delivered is no longer in the gallery.

### Fixed

-   The 404 page no longer scrolls sideways on 320px-wide phones.
-   Team photo placeholders stop shimmering behind photos that loaded early.

## [6.6.3] - 2026-12-23

### Changed

-   Showcase prototype (still off in production): the sketch stays in view on phones, and an idea can be shared as a link. Its tests, and the store's, now run in Firefox and WebKit too.
-   Project pages say when a project is older than XYIAN, which was founded in 2024.
-   Checkout server: the Stripe payment page offers cards, with Apple Pay first on devices that have it, not every method the Stripe dashboard has on.

### Fixed

-   Team photos fall back to an initial even when they fail before the page is ready.
-   The checkout server refuses a `SITE_URL` without https in production.

## [6.6.2] - 2026-12-23

### Fixed

-   Home and About no longer scroll sideways on 320px-wide phones.
-   Team photos and the wide About photo come through our own image service, not straight from github.com. About downloads about 1.3 MB less.
-   The checkout server refuses to start in production without a public `SITE_URL`.

### Added

-   End-to-end tests in Firefox and WebKit, with their own CI job.
-   Store launch checklist and a hosting comparison for the checkout server.

## [6.6.1] - 2026-12-23

### Fixed

-   The About page no longer jumps while its images load, and those images are sharper on larger screens.

### Changed

-   Next.js 16.5.3 (includes security fixes), Playwright 1.66.1, and Stripe SDK 23.4.0 in the checkout server. Sass stays at 1.x, the newest major that Next.js 16 accepts.

### Added

-   Contributing guide, issue and pull request templates, and a test for the menu on the project gallery.

## [6.6.0] - 2026-12-23

### Changed

-   **Smaller palette:** 32 colours became 16. Greys that differed by a shade now share one blue-grey scale, so cards and the About banners match the project gallery.

### Fixed

-   Text that was hard to read: the blue link hover on black, white text on the light end of the About banner, and the black star on dark About cards.

## [6.5.1] - 2026-12-23

### Changed

-   **One theme file.** Stylesheets take every colour from `src/styles/themes/_palette.scss` through named roles. Static inline styles became classes. No visual change.
-   About page entries name their own layout, so reordering the copy no longer changes the design.
-   Only `src/lib/catalog.ts` imports from `server/`, and the API's response types are shared.

### Removed

-   Dead code: unused SCSS mixins, partials, design tokens, index files, components and props.

### Fixed

-   Spacing between About sections was lost when arriving from another page on the site.

### Added

-   Tests for the theme rules and text contrast, an ESLint rule for imports from `server/`, `docs/architecture.md` and `src/styles/README.md`.

## [6.5.0] - 2026-12-23

### Changed

-   **Checkout API (`server/` 2.1.0)** uses Stripe's hosted payment page instead of embedded Checkout: `POST /api/checkout/sessions` returns `{ id, url }`. The site needs no third-party script, no publishable key and no wider Content-Security-Policy.

### Added

-   **Test store** at `/store`: product grid, cart saved in the browser, Stripe-hosted checkout and an order confirmation page. It exists only in builds that set `NEXT_PUBLIC_CHECKOUT_API_URL`; without it (production today) `/store` is unchanged and `/store/confirmation` is a 404.
-   Store end-to-end tests (`npm run test:e2e:store`) and a CI job, against the real checkout server with its in-memory provider.
-   `GET /api/checkout/sessions/:id` returns `{ status, paid }`, so a confirmation page can tell a paid order from an abandoned one.
-   `PAYMENTS_PROVIDER=fake`: an in-memory provider for demos and tests without a Stripe account. Refused in production and for any site that is not localhost.
-   Tests that run the real Stripe SDK against a local stub.

## [6.4.0] - 2026-12-23

### Added

-   About page: a "Who's behind XYS" section on the founder's path and current role, with a matching line on the team card.
-   Project gallery: a note that most client work is private.

### Fixed

-   Looks Delivered no longer links to `looksdelivered.com`, which has stopped resolving. `ProjectModel.url` is now optional.

## [6.3.0] - 2026-12-14

### Changed

-   **`server/` rebuilt** as a typed, tested Stripe Checkout API: Express 4 → **5**, JavaScript → **TypeScript** (run directly by Node's type stripping; `tsc` type-checks), Stripe SDK 17 → **23** (embedded Checkout, `ui_mode: 'embedded_page'`). See `server/README.md` and `server/LEARNING.md`.

### Security

-   **Prices come from a server-side catalog** (integer cents). The old endpoint passed client-supplied `line_items` straight to Stripe, so any caller could set their own price. Requests are validated with zod (`.strict()`, quantity/size caps, no duplicates).
-   **Webhook endpoint with signature verification** over the raw body; Checkout completion is handled there rather than trusted from the browser redirect.
-   CORS allowlist instead of `*`; per-IP rate limiting on checkout (and a generous one on the webhook); `helmet`; body-size limits. A client `Idempotency-Key` (UUID) is hashed with the caller's IP and cart before it reaches Stripe, so no visitor can replay another's session; idempotency conflicts return `409`.
-   Errors no longer echo `error.message` (Stripe/internal details) to clients: `400`/`502`/`500` with generic messages, with details in redacted structured logs (pino).
-   Startup config validation: rejects publishable keys, rejects live keys outside `NODE_ENV=production`, requires a webhook secret and an explicit `TRUST_PROXY_HOPS` in production, accepts only bare origins in `CORS_ORIGINS`, and treats empty `.env` values as unset.
-   `npm audit` for `server/`: 5 findings (critical `proxy-addr` via Express 4) → 0.

### Added

-   38 server tests (Vitest + Supertest, fake payments port, real Stripe webhook signing offline), plus a `server` job in CI (audit, typecheck, tests with coverage). Dependabot watches `/server`.

## [6.2.0] - 2026-12-14

### Changed

-   **Node.js 26 LTS** (`.nvmrc`, Netlify `NODE_VERSION`); `engines.node` is now `>=24.11.0` (Node 22 reaches end of life on 2027-04-30).
-   Minor/patch refresh: React / React DOM **19.3**, Sass **1.109**, Font Awesome **7.3**, `@fortawesome/react-fontawesome` **3.5**, `@types/node` **26**, `@types/react` **19.3**, ESLint **9.39.5**. Added `@fortawesome/fontawesome-svg-core` as a direct dependency so the icon packages share one `fontawesome-common-types` (the transitive 7.2 copy broke `IconProp` typing).
-   **README rewritten** for engineers: stack, architecture, scripts, quality gates, and the dependency policy.

### Held back on purpose

-   **PrimeReact 11 / PrimeIcons 8**: no longer MIT (commercial PrimeUI licence).
-   **TypeScript 7**: `typescript-eslint` (via `eslint-config-next` 16.5) supports `< 6.1`.
-   **ESLint 10**: `eslint-plugin-react`, `eslint-plugin-jsx-a11y` and `eslint-plugin-import` (via `eslint-config-next`) peer-depend on ESLint ≤ 9.

All four are pinned in `.github/dependabot.yml` so update PRs don't reopen them.

## [6.1.1] - 2026-12-14

### Added

-   **Unit tests** (Vitest + Testing Library, jsdom): project slugs/lookup/filtering, gallery filtering UI, project detail page (render, metadata, 404), team card image states, client-portal form, sitemap/robots. `npm test`, `npm run test:coverage`.
-   **End-to-end smoke tests** (Playwright, desktop + mobile): every page returns 200 with the right title, no console errors or CSP violations, and no serious/critical **axe** (WCAG 2 A/AA) violations; 404s; gallery card → detail page; menu navigation; security headers; sitemap. `npm run test:e2e` (after `npm run build`).
-   **GitHub Actions CI** (`.github/workflows/ci.yml`): `npm ci` → audit (prod, high+) → lint → typecheck → unit tests with coverage → build, then Playwright against the built app with the HTML report uploaded. Actions are pinned to commit SHAs; the workflow token is read-only.
-   **Dependabot** for npm (grouped minor/patch; PrimeReact held below 11 for licensing, TypeScript majors held for typescript-eslint) and GitHub Actions.

## [6.1.0] - 2026-12-14

### Added

-   **Project detail pages** at `/projectGallery/[slug]`, statically generated for every project with per-project metadata. Gallery cards have always linked there, but the route file sat in `public/` where Next never serves it, so every card 404'd in production.
-   **Per-page metadata** (title template, description, canonical URL, Open Graph/Twitter) and a generated **`sitemap.xml` / `robots.txt`** (`app/sitemap.ts`, `app/robots.ts`) that includes the project pages. Replaces the hand-written files dated 2024-12-01.
-   **Content-Security-Policy**, `Referrer-Policy` and `Permissions-Policy` headers (in `next.config.js`).

### Changed

-   **Pages are Server Components.** Every page was `'use client'`; now only the interactive pieces are (menu, gallery filters, team cards, client-portal form). The login page is a server page that renders a client form.
-   Gallery filtering is derived during render (`useMemo`) instead of mirrored into state by an effect; the entrance animation is CSS (`prefers-reduced-motion` aware) instead of a `setTimeout` flag.
-   Security and caching headers live in one place (`next.config.js`); `netlify.toml` keeps only the build settings. Removed its SPA rewrite to `/index.html` (meaningless for Next.js) and the year-long `immutable` cache on un-hashed `public/` files. Dropped the deprecated `X-XSS-Protection` header and `output: 'standalone'` (a self-hosting mode Netlify does not use).

### Fixed

-   Tailwind utility classes (`h-64`, `grid-cols-*`, `inset-0`, `items-center`, …) were used without Tailwind installed, so they did nothing. Replaced with PrimeFlex utilities and SCSS. The filter-panel styles never matched (`.filter-panel .p-panel` vs. a class on the same element) and now apply.
-   Team headshots: the image was only mounted after "loading" finished, so `onLoad` never fired and every card showed a skeleton for the 3 s fallback; portraits also overflowed their 200 px box onto the name. Now they load immediately as 200 px circles.
-   About page: alternating split sections never reversed on desktop (`flex-row-reverse` was overridden by `md:flex-row`).
-   Removed a hot-linked web font (`assets.codepen.io`) that returns 404.
-   `npm run lint`: 18 warnings → 0.

### Accessibility

-   Navigation uses real links (`next/link`) instead of buttons calling `router.push`: menu, "Login HERE", "Back To Home", 404 "Return to Home", project cards.
-   Labels for icon-only controls (menu button, social links, filter toggle, portal token field); decorative icons and backgrounds are `aria-hidden`; result count is a polite live region; the portal form submits with Enter.

### Removed

-   Dead code: unused store/cart context, hooks and cards, Shopify/API service stubs, four unused input components, unused backgrounds, `LoadMask`, six unused About-page variants, the toast context, and their styles.
-   Unused dependencies: `axios`, `react-hook-form`, `@fortawesome/free-regular-svg-icons`.

## [6.0.4] - 2026-12-14

### Security

-   **`npm audit`: 28 findings → 0.** `next` / `eslint-config-next` **16.2.4 → 16.5.1** (critical Next.js advisory), **`sharp` 0.34 → 0.35**, `npm audit fix` for transitive packages (`cross-spawn`, `axios`, `form-data`, `follow-redirects`, …), and the **`overrides.postcss`** pin raised **8.5.13 → 8.5.35**.
-   Removed **`@svgr/webpack`** (only used by the menu background, pulled in vulnerable `svgo` → `css-select` → `css-what`). `SVGBackground` now renders the logos as decorative `<img>` elements (`aria-hidden`, empty `alt`), using copies of the logos with the green outline baked in (`public/images/menu-bg-*.svg`), since an `<img>` can't inherit the CSS `stroke` the inline SVG used.
-   Removed unused **`nodemon`** devDependency and `nodemon.json` (vulnerable `minimatch`).

### Changed

-   **PrimeReact pinned to `~10.9.9`.** PrimeReact 11+ ships under the commercial PrimeUI licence; 10.x is the last MIT line.
-   **`tsconfig` target `es5` → `ES2022`.** Next.js 16.5 type-checks with TypeScript 6, where `es5` is a hard deprecation error; `tsc --noEmit` now passes on its own.
-   Dropped the custom `webpack()` hook (SVGR rule + `splitChunks`) from `next.config.js`. Next 16 builds with Turbopack, which never ran it, and 16.5 refuses to build with a webpack config and no turbopack config.

## [6.0.3] - 2026-05-02

### Fixed

-   **Images / `/_next/image` 502**: **`/Primary.png` was referenced but never existed under `public/`**, so the image optimizer failed in production (e.g. Netlify). Replaced with the in-repo asset **`/svg-logos/XYIAN_Primary.svg`** on the home page, 404 page, and the about constant entry. Set **`unoptimized`** on those `next/image` SVG logos so they are served as static files instead of going through the raster optimizer.

## [6.0.2] - 2026-05-02

### Fixed

-   **Netlify build**: Removed **`NODE_ENV = "production"`** from `[context.*.environment]` in `netlify.toml`. That variable was applied before `npm install`, so npm skipped **devDependencies** and **`@types/node`** / **TypeScript** were missing, causing `next build` to fail with “Please install @types/node”. Next.js still builds an optimized production bundle without forcing `NODE_ENV` in site config for the install phase.

### Security

-   **`npm audit` (0 findings)**: Next.js 16.2.4 still declares **postcss** `8.4.31`, which is below **8.5.10** (moderate [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93)). Added an **`overrides.postcss`** pin to **8.5.13** so the install tree matches the patched release without waiting on a Next semver bump. Revisit when `next` ships a dependency bump and `npm audit` stays clean without the override.

## [6.0.1] - 2026-05-02

### Fixed

-   Synced **`package-lock.json`** with the npm-resolved tree (no dependency range changes).

## [6.0.0] - 2026-05-02

### Major dependency upgrades

-   **Font Awesome** 6.x → **7.2.x** (`@fortawesome/fontawesome-free`, `free-brands-svg-icons`, `free-regular-svg-icons`); **`@fortawesome/react-fontawesome`** **0.2.x → 3.3.x** (supported with FA 6/7 per package peers).
-   **PrimeFlex** **3.x → 4.x** (utility CSS; existing `primeflex/primeflex.css` import remains valid).
-   **TypeScript** **5.x → 6.x**.
-   **`@types/node`** **24.x → 25.x**.

### Patch / minor bumps

-   **React** / **React DOM** **19.2.5**; **axios** **1.16.x**; **react-hook-form** **7.75.x**; **sass** **1.99.x**.

### Unchanged (already latest stable)

-   **Next.js** **16.2.4**, **eslint-config-next** **16.2.4**, **PrimeReact** **10.9.7**, **sharp** **0.34.5**, **@svgr/webpack** **8.1.0** — current npm `latest` tags match these lines.

### Tooling note

-   **ESLint** remains **9.39.x** (not ESLint 10): `eslint-config-next@16.2.4` still bundles `eslint-plugin-react` rules that crash on ESLint 10 (`getFilename`). Revisit when a newer `eslint-config-next` release supports ESLint 10.

## [5.0.2] - 2026-05-02

### Changed

-   **Node.js**: Local **nvm** default upgraded from v22.11.0 to **v22.22.2** (satisfies ESLint 9+ engine `^22.13.0`). Added **`.nvmrc`** with `22` so `nvm use` / `nvm install` tracks the Node 22 LTS line. Declared **`engines.node`** `>=22.13.0` in `package.json` for CI and tooling alignment.

## [5.0.1] - 2026-05-02

### Changed

-   **Git**: Fast-forward merged `facelift` into `main` so the default branch matches the modernized app stack.
-   **Dependencies**: Ran `npm update` to refresh the lockfile within existing semver ranges. Installed **Next.js 16.2.4** and **React 19.2.5** (was 16.1.6 / 19.2.4 in lockfile). Raised declared `next` and `eslint-config-next` ranges in `package.json` to `^16.2.4`.
-   **ESLint (Next.js 16)**: `next lint` was removed in Next.js 16; the `lint` script now runs `eslint .`. Migrated `eslint.config.mjs` to flat config using `eslint/config` plus `eslint-config-next/core-web-vitals` and `typescript` entrypoints (dropped `@eslint/eslintrc` / `FlatCompat`). Pinned **ESLint 9.x** for compatibility with `eslint-plugin-react` bundled by `eslint-config-next`. Ignored `public/**/*.tsx` (non-source assets) and disabled `@typescript-eslint/no-require-imports` for `server/**/*.js`. Several `react-hooks/*` compiler rules are set to **warn** until refactors land.
-   **Lint fixes**: Removed empty `Props` interfaces on About and Team pages; aligned `XYButton` `useMemo` dependency array with React Compiler expectations (`other.style`).

## [5.0.0] - 2026-02-28

### Major Upgrades

-   **React** 18 -> 19.2.x
    -   Migrated to React 19 with updated type definitions
    -   Fixed `React.FC` usage for components using `children` prop (CloudBackground)
    -   Updated all `@types/react` and `@types/react-dom` to v19
-   **Next.js** 15.1.2 -> 16.1.6
    -   Turbopack now default bundler with SVG loader configuration
    -   Updated `netlify.toml` Node version from 18 to 22
    -   Fixed PrimeFlex import path for Turbopack compatibility
    -   Removed problematic favicon.ico (icon.png used as favicon)
    -   Removed `optimizeCss` experimental flag (required removed `critters` dep)
-   **ESLint** 8 -> 10
    -   Migrated from `.eslintrc.json` to flat config (`eslint.config.mjs`)
    -   Added `@typescript-eslint/no-explicit-any` as error rule
    -   Added `@typescript-eslint/no-unused-vars` as warning rule
-   **PrimeReact** 10.8.5 -> 10.9.7 (latest stable; v11 still alpha)

### Added

-   **Routes**
    -   Added `/projectGallery` route with ProjectGrid component (filtering, search, responsive grid)
-   **Hooks**
    -   Created `useNavigation` shared hook replacing duplicated navigation patterns
-   **Barrel Exports**
    -   Added `projects` and `forms` barrel exports to `src/components/index.ts`
    -   Created `src/components/projects/index.ts` barrel file

### Changed

-   **Project Structure**
    -   Renamed `src/API` directory to `src/services`
-   **Export Consistency**
    -   Converted `LoginLink`, `BackToHome`, `LoadMask` from default to named exports
    -   Updated consumer imports to use named import syntax
-   **Dependencies Removed** (unused)
    -   `core-js`, `critters`, `font-awesome` (v4), `next-images`, `npm`, `primefaces`, `react-helmet`, `react-refresh`, `react-transition-group`, `express` (from frontend)
-   **Dependencies Updated**
    -   `sass`, `axios`, `react-hook-form`, `sharp`, `@svgr/webpack`, `nodemon` to latest stable

### Fixed

-   **Performance**
    -   Fixed `XYButton` calling `setState` during render (replaced with `useMemo`)
-   **SSR Compatibility**
    -   Replaced `window.location.pathname` with Next.js `usePathname()` in `HamburgerMenuList` and `CommonFunctions`
-   **Code Quality**
    -   Replaced `require()` with static import in home page
    -   Replaced `any` type with `PanelHeaderTemplateOptions` in `ProjectGrid`
-   **Security**
    -   Moved hardcoded Stripe API key to environment variable in `server/server.js`
    -   Zero npm vulnerabilities in production build

### Refactored

-   **Privacy Page**
    -   Extracted content into `src/constants/PRIVACY_POLICY.ts` as typed constant arrays
    -   Created reusable `PolicySectionList` component for data-driven rendering
    -   Reduced from 258 lines to ~95 lines
-   **Dead Code Cleanup**
    -   Removed fully commented-out `XyInputText.tsx`
    -   Removed empty `server/index.ts` and `server/store/storeServer.ts`
    -   Removed placeholder `NewClientForm.tsx`, starter `Header.tsx` and `Footer.tsx`
    -   Cleaned commented-out code from `MainLinks`, `HamburgerMenu`, `TEAM_LIST`, `store` constants, `about/page`
    -   Cleaned `ContactMe.tsx` of commented-out form JSX

## [4.3.1] - 2024-12-01

### Fixed

-   **Security Vulnerabilities**
    -   Fixed critical vulnerability in form-data package
    -   Resolved unsafe random function issue in form-data boundary selection

### Changed

-   **Dependency Updates**
    -   Updated @types/node, @types/react, @types/react-dom, sharp
    -   Verified build success with all updated dependencies

## [4.3.0] - 2024-12-01

### Added

-   **Codebase Indexing and Documentation**
    -   Comprehensive analysis and documentation of the entire XYIAN Software Next.js codebase
    -   Updated project name from "first-next-proj" to "xyian-nextjs"
-   **Public-Facing README**
    -   Complete redesign of README.md for public audience

### Changed

-   **Documentation Structure**
    -   Moved technical development details from README to internal documentation
    -   Focused README on business value and company information

---

## Version History

-   **5.0.0** - Major modernization: React 19, Next.js 16, ESLint 10, code review fixes, structural refactoring
-   **4.3.1** - Dependency updates and security fixes
-   **4.3.0** - Codebase indexing, documentation updates, and public README redesign

---

For detailed information about changes in each version, please refer to the git commit history and pull request discussions.
