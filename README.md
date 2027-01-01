<p align="center">
  <img src="https://github.com/XYIANSoftware/images/blob/main/logos_XYIAN/2AB0307C-9BC8-4823-947A-30AA6BA79E09.png?raw=true" alt="XYIAN Software logo" width="160" />
</p>

# xyian.com

[![CI](https://github.com/XYIAN/xyian-nextjs/actions/workflows/ci.yml/badge.svg)](https://github.com/XYIAN/xyian-nextjs/actions/workflows/ci.yml)

Source for **[xyian.com](https://xyian.com)**, the website of XYIAN Software: home, team, about, a filterable project gallery with a page per project, a client-portal placeholder, and privacy/terms.

It is a small site, built and maintained the way I'd run a production front end: statically rendered, typed end to end, tested at the unit and browser level, gated by CI, with a strict security-header baseline and an honest dependency policy.

## Stack

| Area | Choice |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack), React 19, TypeScript 6 (`strict`) |
| UI | [PrimeReact 10](https://primereact.org) components, PrimeFlex utilities, SCSS (`src/styles`), Font Awesome / PrimeIcons |
| Tests | Vitest + Testing Library (unit), Playwright + axe-core (end-to-end, accessibility) |
| CI | GitHub Actions: audit → lint → typecheck → unit + coverage → build → Playwright; checkout server typecheck + tests |
| Hosting | Netlify (Next.js runtime). Work merges into `development`, the default branch; the live site is built from `production` only |
| Runtime | Node.js 26 LTS (`.nvmrc`); supports ≥ 24.11 |

## Architecture

```
src/
├── app/                      # Routes (App Router). Pages are Server Components.
│   ├── layout.tsx            # Root layout: site metadata, PrimeReact provider, analytics
│   ├── page.tsx              # /
│   ├── about/  team/  privacy/  store/  login/
│   ├── projectGallery/
│   │   ├── page.tsx          # /projectGallery: server page around a client <ProjectGrid>
│   │   └── [slug]/page.tsx   # /projectGallery/:slug, statically generated per project
│   ├── sitemap.ts  robots.ts # Generated from the same data as the pages
│   └── not-found.tsx
├── components/               # Shared UI. 'use client' only where there is state.
├── constants/                # Content: projects, team, about copy, policies, site config
├── lib/                      # Logic without JSX: projects, cart, checkout client; unit-tested
├── styles/                   # SCSS: base (sizes), themes (colour), components, layouts
└── types/
e2e/                          # Playwright smoke + accessibility tests
server/                       # Separate package: Stripe Checkout API (Express 5, TypeScript)
```

The rules behind this layout are in [docs/architecture.md](docs/architecture.md), and the theme is explained in [src/styles/README.md](src/styles/README.md). The last PrimeReact 10 version is [saved as a tag](docs/primereact-10-archive.md).

- **Static by default.** Every route is prerendered at build time, including one page per project via `generateStaticParams` (`dynamicParams = false`, so unknown slugs 404). There is no runtime data fetching, and content lives in typed constants.
- **Server/Client split.** Pages are Server Components. Interactivity is pushed to small client leaves: the slide-out menu, gallery filters, team cards (image loading state) and the portal form.
- **Derived, not synchronised, state.** Gallery filtering is a pure function (`filterProjects`) memoised in render. No effects mirror props into state.
- **Metadata.** Title template, per-page descriptions, canonical URLs, Open Graph/Twitter cards, and a generated sitemap that includes every project page.
- **Security headers** are defined once, in `next.config.js`, so they behave the same on any host: Content-Security-Policy, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`. The CSP allows inline scripts because a fully static site can't use per-request nonces, and `'unsafe-eval'` only in development.
- **Accessibility.** Navigation uses real links, icon-only controls have accessible names, decoration is `aria-hidden`, motion respects `prefers-reduced-motion`, and CI fails on serious/critical axe (WCAG 2 A/AA) violations.

## Getting started

```bash
nvm use            # Node 26 (see .nvmrc)
npm ci
npm run dev        # http://localhost:3003
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3003 |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` / `npm run test:coverage` | Vitest unit tests (with coverage) |
| `npm run test:e2e:store` | Builds with the store, the showcase prototype and the client portal switched on, the portal behind its stand-in sign-in, then runs their Playwright tests in all three engines against the checkout server |
| `npm run test:e2e:portal-open` | Builds with the client portal on and its sign-in off, then runs the portal's Playwright tests in all three engines |
| `npm run test:e2e` | Playwright in Chromium, desktop and mobile, against the production build (run `npm run build` first) |
| `npm run test:e2e:browsers` | The same tests in Firefox and WebKit, Safari's engine (needs `npx playwright install firefox webkit`) |

## Quality gates

Every pull request, and every push to `development` or `production`, runs [`ci.yml`](.github/workflows/ci.yml): `npm audit` (production deps, high and above), lint, typecheck, unit tests with coverage, a production build, then Playwright against that build in Chromium (desktop and mobile), Firefox and WebKit. The Playwright run checks status codes, titles, console and CSP errors, axe accessibility, navigation, 404s, security headers and the sitemap. Actions are pinned to commit SHAs and the workflow token is read-only. Netlify builds the `production` branch only: deploy previews and branch deploys are off, and `netlify.toml` cancels any build outside the production context. So changes are checked against a local production build. CodeQL scans run on GitHub's default setup.

## How work moves

Issues describe a result, each one gets a branch and a pull request, and the pull request shows the proof. [`CONTRIBUTING.md`](CONTRIBUTING.md) has the details.

## Dependency policy

Dependabot opens grouped weekly updates. A few majors are held on purpose:

| Package | Held at | Why |
| --- | --- | --- |
| `primereact` | 10.9.x | v11+ ships under the commercial PrimeUI licence; 10.x is the last MIT line. |
| `primeicons` | 7.x | v8+ is no longer MIT either. |
| `primeflex` | 3.x | v4's colour classes need variables that no PrimeReact 10 theme defines. |
| `sass` | 1.x | Next.js 16 accepts Sass 1 only. |
| `typescript` | 6.0.x | `typescript-eslint` (via `eslint-config-next`) supports `< 6.1`. |
| `eslint` | 9.x | `eslint-plugin-react`, `jsx-a11y` and `import` (via `eslint-config-next`) don't support ESLint 10 yet. |

## Repository notes

- [`server/`](server) is a standalone Express 5 + TypeScript Stripe Checkout API (server-side prices, validated input, verified webhooks), tested in CI but not deployed yet. [`server/LEARNING.md`](server/LEARNING.md) explains the design.
- Secrets are never committed: local env files are git-ignored and `server/.env.example` documents the variables.
- Changes are recorded in [`CHANGELOG.md`](CHANGELOG.md) (Keep a Changelog, SemVer).

## Test store

`/store` is off unless the build sets `NEXT_PUBLIC_CHECKOUT_API_URL`, so production keeps its placeholder page. To run it locally:

```bash
PAYMENTS_PROVIDER=fake npm run dev --prefix server              # or a Stripe test key in server/.env
NEXT_PUBLIC_CHECKOUT_API_URL=http://localhost:3001 npm run dev  # http://localhost:3003/store
```

What it still needs before it can sell anything is in [`docs/store-launch.md`](docs/store-launch.md), with a [hosting comparison](docs/checkout-hosting.md) for the checkout server.

## License

No license is granted: © Xyian Engineering, all rights reserved. The source is public to read. The code, brand, logos and copy may not be reused without permission.
