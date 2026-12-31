# Client portal: sign-in, and where the data lives

The plan for slice 2, [#144](https://github.com/XYIAN/xyian-nextjs/issues/144), and for the backend that
slices 3 to 5 build on. It adds to [client-portal.md](client-portal.md); read that one first.

**Status:** planned on 2026-12-30. Nothing here is built. Nothing was signed up for: no account, project,
database or key exists yet. Code that talks to a live service waits until the owner has made the account.

This repo is public. No client's address, name or answer is ever in it, and no value of a key: only the
names of settings.

## Decided, and what is still the owner's to confirm

| Question | Answer | Whose |
|---|---|---|
| Which backend | Neon for sign-in, the database and (slice 4) pictures. Resend carries the sign-in mail. Free tiers, estimated $0 a month | The owner, 2026-12-30 |
| Any paid step | Not approved. A paid step is a new question to the owner, with its cost | The owner |
| Who makes accounts, projects, databases and keys | The owner alone. No agent makes one or handles a value | Standing rule |
| How a client signs in | A six-digit code by email. **Proposed here** | The owner, to confirm |
| A Neon project of its own, or the database built into the host | A Neon project of its own. **Proposed here**, see [below](#the-hosts-built-in-database) | The owner, to confirm |

Why a code and not a link or a password: a code needs nothing from the client but their mail, it works
with both of Neon's mail senders, and there is no password to store, forget or reset. A link needs our own
mail sender from the first day and a redirect back to the site. A password adds a reset flow.

## What was read, and what was not

Read on 2026-12-30. "Thread" means the session that wrote this plan read the page itself. "Helper" means a
helper fetched the page and reported back with quotes; those figures were not read first-hand.

| Pages | Read by |
|---|---|
| Neon docs: Email OTP, Auth production checklist, Authentication flow, Next.js Server SDK reference, User management, `neon-auth` CLI reference, Send email with Resend, Scale to Zero, Neon plans, Use Neon with Netlify Functions, changelog of 2025-06-06 | Thread |
| Neon docs: Monitor billing and usage, Compute lifecycle, Tour the Neon Console | Thread, the search summaries only |
| Resend: pricing, domains, add a domain, send with SMTP, create API key, account quotas and limits | Helper |
| Netlify docs: Netlify Database, environment variables, Secrets Controller, Next.js on Netlify, Functions configuration; and Netlify's pricing page | Helper |

**Not read, or not stated on the pages read:**

- How long a sign-in code lasts. The Email OTP page says "time-limited" and gives no figure.
- The limit of Neon's shared mail sender. The docs say it is rate-limited and give no figure.
- How long a session lasts by default.
- Whether a free Resend account needs a card.
- Whether the Neon API's usage figures can be read on the free plan.
- Netlify's rate limiting, and how Netlify runs a Next.js 16 `proxy.ts`.
- Which vendor is behind Netlify's built-in database today.

## Sign-in, step by step

1. **`/login`.** The client types their mail address and presses "Send me a code". The page answers the
   same thing for every address: "If that address belongs to a client, a code is on its way."
2. **The code.** The client types the six digits and presses "Sign in". A right code starts a session and
   opens `/portal`. A wrong one says "That code did not work." After too many wrong tries it says "Ask
   for a new code."
3. **A portal page.** The portal's layout asks on the server who is signed in. Nobody: the visitor is sent
   to `/login`.
4. **Reading and saving.** Every route handler under `/api/portal/` asks who is signed in again. It never
   takes the client from the request.
5. **"Sign out"** ends the session on the server, then shows `/login`.

The browser talks to xyian.com and to nothing else. It never talks to the sign-in service or the database,
so the content security policy keeps `connect-src 'self'`, and no service address or key reaches a script.

The portal's pages hold nothing private. They are the same for every client; the answers come from the
route handlers. So the handlers are the lock, and the layout's redirect is a courtesy. That is why this
plan has no `proxy.ts`: it would be one more moving part on the host, guarding pages with nothing in them.

| Route handler | Does | Answers |
|---|---|---|
| `POST /api/portal/sign-in/code` | Asks for a code to be sent | Always the same, whatever the address |
| `POST /api/portal/sign-in` | Trades a code for a session | In, refused, or "ask for a new code" |
| `POST /api/portal/sign-out` | Ends the session on the server | Done, also when there was none |
| `GET`, `PUT /api/portal/record` (slice 3) | Loads and keeps the answers of the session's client | The record, or 401 |

Every handler: answers 404 when the portal is off; takes `POST` or `PUT` only with a JSON body from our
own origin; limits the size of the body; and sends `Cache-Control: no-store`.

## Two small interfaces, one setting

The pages already talk to `PortalStore` and to nothing behind it. Sign-in gets the same treatment.

```ts
/** A signed-in client: an id, and the name we show them. */
interface PortalClient {
    id: string;
    name: string;
}

/** Sign-in, as the route handlers and the portal's layout see it. It runs on the server only. */
interface PortalAuth {
    /** Sends a code if the address belongs to a client. Tells the caller nothing either way. */
    requestCode(email: string): Promise<void>;
    /** Trades a code for a session. `locked` means: too many tries, ask for a new code. */
    signIn(email: string, code: string): Promise<'in' | 'refused' | 'locked'>;
    /** Whose session this request carries, if any. */
    client(): Promise<PortalClient | null>;
    /** Ends the session on the server, not only in this browser. */
    signOut(): Promise<void>;
}
```

`PortalStore` does not change: `load()` and `save(question, value)`, and neither names a client.

One setting chooses what stands behind both. It is read on the server when a request comes in.

| `PORTAL_BACKEND` | Sign-in | Answers |
|---|---|---|
| Not set, or `standin` | The stand-in: one made-up client, a code shown on the page, sessions in the server's memory | The browser tab, as today |
| `neon` | Neon's sign-in | Until slice 3 the browser tab. From slice 3, Postgres at Neon, behind `/api/portal/record` |
| Anything else | The portal answers 503, and the log names the setting | |

- **The stand-in is the default.** A fresh clone, CI and every browser test run with no account, no key
  and no network. This is the rule the checkout server follows with its demo provider.
- **It is not a `NEXT_PUBLIC_` setting.** One build serves either backend. The layout reads the setting
  and tells the page which store to open.
- **No mixed modes.** Two values, and both interfaces switch together, so there are two states to test.
- **One door.** Only `src/lib/portalNeon*.ts` may import a vendor's package. *To be checked by ESLint, as
  rule 7 of [architecture.md](architecture.md) is.*
- **A missing value stops the portal, not the site.** With `neon` chosen and a setting missing, the portal
  answers 503 and the log names the missing setting. It never logs a value.

### The stand-in

| | The stand-in |
|---|---|
| Client | One, made up: "Example Bakery", `client@example.com` |
| The code | Six random digits for each request. No mail is sent. The page shows it: "Demo: no mail is sent. Your code is 123456." |
| A code works | Once, for 10 minutes, and 5 wrong tries end it. The clock can be set in a test |
| Session | A random token in an HTTP-only cookie, kept in the server's memory. "Sign out" removes it there |
| Any other address | The same answer, and no code |

The stand-in holds no client's data, so it cannot leak any. Even so, a release that lets clients in must
run with `neon`: with the stand-in, anybody could read the code off the page.

### The Neon version

The server-side package is `@neon/auth` (its `next/server` entry). Only the server loads it.

| Interface | Neon's call |
|---|---|
| `requestCode(email)` | `auth.emailOtp.sendVerificationOtp({ email, type: 'sign-in' })` |
| `signIn(email, code)` | `auth.signIn.emailOtp({ email, otp })`. Its `TOO_MANY_ATTEMPTS` becomes `locked` |
| `client()` | `auth.getSession()`. From slice 3 the user must also have a row in our own table of clients |
| `signOut()` | `auth.signOut()` |

Neon's own catch-all handler, `/api/auth/[...path]`, is **not** added. It would put every sign-in route
within a browser's reach, sign-up among them. The portal has three handlers of its own and nothing more.

What the plan relies on Neon for, as its docs describe it:

- Codes are time-limited, and tries are limited: too many give `TOO_MANY_ATTEMPTS` and a new code is needed.
- With sign-up switched off, asking for a code for an unknown address gives the same answer as for a known
  one, sends no mail, and any code for it then fails.
- Sessions and users live in the project's own database, in the `neon_auth` schema.
- The session cookie is HTTP-only. Session data is also kept in a signed cookie for 5 minutes, to save calls.

**To settle on a development branch before a client is let in.** These come from reading, not from trying:

1. **Sign-up really is off.** The Email OTP page and the CLI describe a switch that disables sign-up. The
   Authentication flow page still says restricted sign-up is "coming soon". The two disagree. If sign-up
   is open, signing in with a code creates an account for anybody. The check: ask for a code for an
   address that is no client, and see that no mail arrives and no user appears. Slice 3 adds a second
   lock in any case: a user without a row in our table of clients is treated as not signed in.
2. **Sign-out and the 5-minute cookie.** Whether a copy of the signed session cookie still passes after
   "Sign out", for up to 5 minutes. If it does, the time is set shorter (`cookies.sessionDataTtl`), at
   the price of more calls.
3. **Our own handlers set the cookies.** The docs show the server calls in server actions. That they work
   the same from route handlers, without the catch-all, is to be tried.
4. **Timing.** The answer to "Send me a code" is the same in words and status for every address. Whether
   it takes the same time is the vendor's doing and has not been measured.

Two packages are new to the site, both server-only: `@neon/auth` (slice 2) and `@neondatabase/serverless`
(slice 3). No other dependency changes.

## The mail: Neon sends the code, Resend carries it before launch

- **Neon's sign-in sends the codes itself.** By default they go out from a shared sender,
  `auth@mail.myneon.app`. Its docs call that sender suitable for development and testing, say it is
  rate-limited, and recommend your own mail provider for production. Codes work with either sender.
- **So Resend is not needed to build or to try sign-in.** It is needed before a client is let in: the mail
  then comes from an address at our own domain, with a limit we know.
- **With Resend, Neon still writes the mail.** Neon hands its own text to Resend over SMTP. The name in
  it is the "application name" set in Neon. Our own wording would need a handler on the site that sends
  through Resend's API, and the Resend key on the host. That is not planned.
- **The Resend key lives in Neon's mail settings.** The site never holds it, and neither does this repo.
- **Resend's free tier:** 3,000 mails a month and 100 a day. Past the limit a mail is refused, not queued,
  so a client would get no code until the next day. The portal expects about 200 a month.
- **The domain.** Resend needs DNS records on the sending domain, SPF and DKIM, then DMARC, and it advises
  a subdomain, for example `mail.xyian.com`. DNS is the owner's.
- **The key.** Resend has a "sending access" permission that can be limited to one domain. That is the
  key to make.

## Letting the database sleep

**The limit that can bite is compute.** On Neon's free plan a project has 100 CU-hours a month. The
smallest compute is 0.25 CU, so that is 400 hours awake. A month has about 730.

| | Hours awake | CU-hours | Result |
|---|---|---|---|
| Expected: 10 clients, 4 visits a month, 20 minutes each plus 5 until it sleeps | about 17 | about 4 | Far inside |
| Kept awake all month | 730 | about 182 | The allowance ends near day 17. The compute stops until the next month; nobody can sign in |

On the free plan the compute sleeps after 5 minutes without a query, and that cannot be changed. It wakes
on the next query within a few hundred milliseconds. So the database sleeps by itself, as long as nothing
of ours queries it while nobody uses the portal. **The worst case on the free plan is an outage until the
month ends, not a bill:** there is no card on it.

Rules for the code:

1. **Only the portal calls the backend.** The portal's layout and the handlers under `/api/portal/` do.
   No public page does, and opening `/login` does not either: only pressing a button there does.
2. **Nothing runs on a clock.** No scheduled function, no cron, no keep-warm request, no health check
   that queries.
3. **Nothing is held open.** The database is reached over HTTP, one request for each query. No pool, no
   listener, no replication, no realtime.
4. **A session check reuses its cookie** for up to 5 minutes instead of asking on every page.
5. **The compute is set to 0.25 CU, least and most.** The free plan may grow a compute to 2 CU under
   load, which would use the allowance up to eight times as fast.
6. **No monitor points at the portal.** An uptime check, if there ever is one, asks for `/`.

Checks that would show a keep-awake:

| Check | Needs a service | Fails or shows when |
|---|---|---|
| Import test: only portal files import the backend | No | A public page starts to call the backend |
| Quiet-pages test: the stand-in counts its calls; opening `/`, `/showcase`, `/login` and a missing page leaves the count at 0 | No | A page calls the backend on load |
| No-clock test: `netlify.toml` and the source hold no scheduled function | No | Somebody adds one |
| Sleeps when left alone: 15 minutes after the last use, Neon's console shows the compute suspended (its docs call the state idle) | Yes: the owner looks | Something still queries with nobody there |
| The month's figure: "Compute" in the project's Usage panel, counted since the billing period began. Expected under 10 CU-hours; above 25, look for the cause | Yes: the owner looks | The total climbs faster than use explains |

The first three run in CI with no service. The last two are a look at Neon's console, as part of the
launch check and then monthly. Neon says its usage figures can lag by about an hour.

**Open: a button anyone can press.** "Send me a code" is public. A script that presses it all day would
wake the database each time and, for a real client's address, send that client mail up to Resend's daily
limit. Neon limits tries itself; its docs give no figures. What to add on our side is not settled: the
host's rate limiting was not read. It is settled in the second half of the slice, before launch.

## The host's built-in database

Netlify offers a Postgres database built into its platform, turned on with `netlify database init` or in
its dashboard. Neon's changelog of 2025-06-06 says Neon powered it then, with a database that could be
claimed into a Neon account. Netlify's pages read for this plan do not name a vendor and say nothing
about claiming.

This plan proposes a Neon project of the owner's own instead, with its values pasted into the host's
settings:

- Sign-in and file storage are features of a Neon project and are set up in Neon's console.
- The free limits the owner approved are those of Neon's own free plan.
- Netlify's pricing page counts database compute in the site's credits, which also pay for every
  production build (15 credits each on that page).

Which of the two it is, is the owner's decision. Everything else in this plan holds for either, except the
steps below and the cost table.

## What only the owner does

Nothing below is done by an agent. No value is typed into a chat, a file in this repo, or a log.

**To try sign-in for the first time** (no client yet, Neon's shared mail sender):

1. In Neon, on the free plan, make a new project for the portal alone. Nothing else shares it.
2. Set its compute to 0.25 CU, least and most.
3. Turn on sign-in for the project ("Better Auth" in the sidebar).
4. In its settings: sign-in with email on; **sign-up off**; the application name "XYIAN"; the site's
   address, with `https://` and no slash at the end, as the trusted domain.
5. Add a child branch named `development`. Each branch has its own users and settings, so trying things
   never touches the branch that will be live. "Allow localhost" stays on there only.
6. Make a cookie secret in your own terminal: `openssl rand -base64 32`.
7. In Netlify, add the settings from the table below for the production context. Mark the secret ones
   "Contains secret values".

**Before a client is let in:**

8. In Resend, on the free plan, add the sending domain and the DNS records it shows. Wait until it reads
   verified.
9. Make a Resend key with sending access only, limited to that domain.
10. In Neon's sign-in settings choose "Custom SMTP provider": host `smtp.resend.com`, port 465, username
    `resend`, the key as the password, a sender at the verified domain. Send Neon's test mail to yourself.
11. On the live branch, switch "Allow localhost" off.
12. Make each client's user in Neon's console or with its CLI (`neon neon-auth user create`). There is no
    sign-up, so this is the only way in.

## Settings, by name

| Name | Holds | Secret | Set where | From slice |
|---|---|---|---|---|
| `NEXT_PUBLIC_PORTAL` | `on` shows the portal. Read when the site is built | No | The host | 1 |
| `PORTAL_BACKEND` | `neon`, or nothing for the stand-in | No | The host | 2 |
| `NEON_AUTH_BASE_URL` | The address of the project's sign-in service | No, but only the server reads it | The host | 2 |
| `NEON_AUTH_COOKIE_SECRET` | Signs the session cookie. 32 characters or more | **Yes** | The host | 2 |
| `PORTAL_DATABASE_URL` | The connection string of the portal's own database role | **Yes** | The host | 3 |

- **Not on the host at all:** the Resend key (it lives in Neon's mail settings), the Neon account's
  password, and a Neon API key (the site needs none).
- **Never with a `NEXT_PUBLIC_` name.** Such a setting is built into the scripts a browser loads. *To be
  checked by a unit test that looks for the secret names behind that prefix.*
- **Marked secret on the host.** Netlify then never shows the value again, and it scans each build for it
  and fails the build if it is found.
- **For a local try against the `development` branch:** an untracked `.env.local` that the owner fills in
  himself. `.env.example` lists the names with empty values.

## Tests

The stand-in is what CI tests. The same contract runs against Neon by hand, on the `development` branch.

| Test | Where it runs | Proves |
|---|---|---|
| `src/test/portalAuth.contract.ts`: an unknown address gets the same answer and no code; a code works once; an old code is refused; too many tries lock it; after "Sign out" the old cookie is refused | Unit, against the stand-in. Against Neon by hand, except "an old code", which needs the clock moved | The lines of #144 on codes and sign-out |
| Handler tests: a request with no session gets 401; a body that names another client still gets only the session's own; a request from another origin is refused; with the portal off, 404 | Unit | The client comes from the session, never from the request |
| Browser tests on the flagged build: sign in with the code on the page, sign out, a portal page with no session goes to `/login`, the keyboard and a screen reader's names, 320px to 1440px | `e2e/store/` | The pages, in five browsers |
| With `neon` chosen and no values: the portal answers 503, and the demo line is nowhere | Unit | The stand-in cannot pass for the real thing |
| Built scripts hold no secret: the test build sets made-up values, then looks for them and for the secret names under `.next/static` | After the flagged build | No secret in a script the browser loads |
| The three sleep tests above | Unit and browser | Nothing of ours keeps the database awake |

## The slice, in two halves

| Half | Adds | Needs |
|---|---|---|
| 2a | `PortalAuth`, the stand-in, the three handlers, the new `/login` form, the layout's check, every test above | Nothing. No account, no key |
| 2b | The Neon version behind the same interface, the four points settled on a `development` branch, the answer to the open button | The owner's Neon project, and his word to start |

With the portal off, `/login` stays exactly as it is today: the page with the token box. Production does
not change until launch.

| File | Holds |
|---|---|
| `src/lib/portalAuth.ts` | `PortalAuth`, `PortalClient`, the words sign-in says |
| `src/lib/portalStandinAuth.ts` | The stand-in |
| `src/lib/portalBackend.ts` | Reads `PORTAL_BACKEND` and gives the sign-in that goes with it |
| `src/lib/portalNeonAuth.ts` | 2b: the only file that imports `@neon/auth` |
| `src/test/portalAuth.contract.ts` | The tests every sign-in must pass |
| `src/app/api/portal/` | The three handlers |
| `src/app/login/` | The new form, shown when the portal is on |
| `src/app/portal/layout.tsx` | Asks who is signed in, and tells the page which store to open |
| `e2e/store/portal-sign-in.spec.ts` | The browser tests |

## Before a client is let in

A release is a merge of `development` into `production`, on the owner's word. Letting a client in is a
second decision, also his. In order:

1. **Slices 2 and 3 are in `development`,** all checks green, and the contract has passed against Neon on
   the `development` branch.
2. **The four points above are settled,** and so is the open button.
3. **Neon's live branch:** sign-up off and proven so, localhost off, the site is the only trusted domain,
   the application name is set, the compute is 0.25 CU, Resend is the sender and the test mail arrived.
4. **The host's settings** are in place and marked secret.
5. **The privacy page** says what the portal stores, for how long, and how to have it deleted.
6. **The portal's analytics question is answered** (open in [client-portal.md](client-portal.md)).
7. **The release.** With `NEXT_PUBLIC_PORTAL` not set, the portal's pages and handlers answer 404 and
   `/login` is today's page: the code is live and unreachable. Setting it to `on` takes a new production
   build, because it is read at build time.
8. **Proof it is live,** read from the live address, not from the host's word.
9. **The owner signs in** as a made-up client with a second address of his own, answers, changes an
   answer, signs out.
10. **Fifteen minutes later** the compute is suspended.
11. **The first client** gets a user, and is told.

After step 7 the sign-in page is public, and nobody has a user but the owner's test client. Clients are
"let in" one at a time, at step 11.

**Turning it off again:** remove `NEXT_PUBLIC_PORTAL` and build, or publish the earlier deploy on the
host. Pages and handlers answer 404 again. The data stays where it is.

## Costs

Figures from the vendors' pages on 2026-12-30; who read which is in the table above. Check a figure again
before paying. The workload assumed: 10 clients, about 50 MB of rows, about 2 GB of pictures, about 200
sign-in mails a month.

| | Free | The limit that matters | First paid step |
|---|---|---|---|
| Neon: compute | 100 CU-hours a project a month | Kept awake all month, about 182 | Launch plan, $0.106 a CU-hour, no minimum: about $19 a month if kept awake, a few dollars if it sleeps |
| Neon: database | 1 GB a project | 50 MB expected | $0.35 a GB-month |
| Neon: sign-in | 60,000 users a month | 10 expected | No charge per user up to 1,000,000 |
| Neon: files (slice 4) | 5 GB a project | 2 GB expected | $0.023 a GB-month |
| Neon: download | 5 GB a project a month, shared by all of the above | About 1 GB expected. Past it, the project stops until the next month | 500 GB included on Launch |
| Resend | 3,000 mails a month, 100 a day | 200 a month expected | $20 a month |
| The host: the portal's server code | Paid from the site's credits: 10 a GB-hour of functions, 2 for 10,000 requests, 20 a GB of bandwidth | An estimated 10 to 30 credits a month | By the host's plan |
| The host: a production build | 15 credits each | One for the release; one more if the switch is turned on later | By the host's plan |

**Estimate: $0 a month.** No paid step is approved. Each first paid step above is a question to the owner
before it is taken.

## Open

- **For the owner:** a code by email, or a link, or a password. And a Neon project of his own, or the
  host's built-in database.
- What stops a script from pressing "Send me a code" all day.
- How long a session lasts, and how long a code lasts: to be read from the live project's settings.
- The region of the Neon project: the one nearest to where the site's functions run, which has not been
  looked up.
- Who runs the contract against Neon's `development` branch, and from which machine.
