# Contributing

How work moves through this repo. The code is public to read but not licensed for reuse (see the [README](README.md#license)), so please open an issue before writing a pull request.

## From idea to live

1. **Issue.** Every change starts as an issue that describes a result, not a list of tasks. The template asks for four things: the goal, how we know it's done, what proof is expected, and notes.
2. **Branch.** One branch per issue, cut from `development` (the default branch) and named for its kind: `feat/`, `fix/`, `refactor/`, `test/`, `docs/` or `chore/`.
3. **Pull request.** One per issue, and small enough to review in one sitting. It says `Closes #` and the issue number, shows the proof, and names anything that wasn't checked.
4. **Merge.** A pull request merges into `development`. Nothing there is live, and Netlify does not build it.
5. **Release.** `production` is what xyian.com runs. A release is one pull request from `development` into `production`, made when the owner says so. It carries everything merged since the last release, Netlify builds it once, and the live site is checked afterwards.

A change that needs more than one pull request gets a parent issue with smaller ones under it. A change with a real design choice gets a short note in `docs/` first.

## Before you open a pull request

The first time, install both packages and the test browser:

```bash
npm ci && npm ci --prefix server && npx playwright install chromium
```

Then run the checks:

```bash
npm run lint && npm run typecheck && npm test
npm run build && npm run test:e2e
npm run test:e2e:store    # if you touched the store or server/
```

- New behaviour comes with a test that fails without it.
- Phone first: design and build at 390px wide, check 375 and 412, then 768, 1280 and 2560 (four sizes: phone, tablet, desktop, ultrawide). Controls are at least 44px, and nothing needs a hover. See rule 8 in [`docs/architecture.md`](docs/architecture.md).
- In pictures of the work, the phone-width ones come first.
- Pages work by keyboard, respect reduced motion and pass the axe checks.
- A refactor changes neither the look nor the behaviour. If it does, call it a fix or a feature.
- Colours come from the theme; see [`src/styles/README.md`](src/styles/README.md). The code's layout is in [`docs/architecture.md`](docs/architecture.md).

## Commits and versions

Commit messages and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), for example `fix(about): reserve the right space for section images`. Anything a visitor or developer would notice gets a line in [`CHANGELOG.md`](CHANGELOG.md), and versions follow [Semantic Versioning](https://semver.org/).

## Security

Never commit a key, not even a test one: local env files are ignored by git. Found a vulnerability? [Report it privately](https://github.com/XYIAN/xyian-nextjs/security/advisories/new) instead of opening an issue.
