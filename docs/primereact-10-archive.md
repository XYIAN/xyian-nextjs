# The PrimeReact 10 version

xyian.com 6.7.0 is saved as it was, so it can be brought back after a move to a newer PrimeReact.

| | |
|---|---|
| Branch | `archive/primereact-10-oss` |
| Tag | `v-primereact-10.9-oss` |
| Commit | `3d4363b987f87a65e9cbfdd4bccc16805693c304` |
| Saved | 2026-12-23, from the live site |

These versions are locked there. All three have the MIT licence.

| Package | `package.json` | Installed |
|---|---|---|
| `primereact` | `~10.9.9` | 10.9.9 |
| `primeicons` | `^7.0.0` | 7.0.0 |
| `primeflex` | `3.3.1` | 3.3.1 |

Don't commit to the branch or move the tag. Neither one deploys: Netlify builds only `main`.

## Run it

```bash
git switch --detach v-primereact-10.9-oss
npm ci
npm run dev
```

Use `npm ci`, not `npm install`, to get the locked versions.

## Bring it back

This makes the site exactly what it was, without rewriting history. It also undoes **everything** merged since, so check what that is first:

```bash
git log --oneline v-primereact-10.9-oss..main
```

Then open a pull request with the saved files:

```bash
git switch -c restore/primereact-10 main
git restore --source v-primereact-10.9-oss --staged --worktree .
npm ci
git commit -m "revert: go back to the PrimeReact 10 site"
```

Checked on 2026-12-23: a fresh clone of the tag installs, builds and passes its unit tests, and the restore gives the same files as the tag.
