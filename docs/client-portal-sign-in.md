# Client portal: sign-in, and where the data lives

The plan for slice 2, [#144](https://github.com/XYIAN/xyian-nextjs/issues/144), and for the backend that
slices 3 to 5 build on. It adds to [client-portal.md](client-portal.md); read that one first.

**Status:** reworked on 2026-12-30, after the owner's second answer on the backend. Nothing here is built.
Nothing was signed up for or switched on: no account, project, database, key or setting was made or
changed. Code that talks to a live service waits for the owner's yes.

This repo is public. No client's address, name or answer is ever in it, no value of a key, and no figure
from the owner's accounts: only public prices, and the names of settings.

## The short answer, cost first

1. **Netlify has no setting that holds spending at $5 a month.** Its billing FAQ answers the question
   with other measures and no cap. The nearest things are $0 that cannot be exceeded (the free credit
   plan) and $9 that cannot be exceeded (the Personal plan with auto recharge left off).
2. **Netlify's database is only for credit-based plans.** An account opened before 4 September 2025 on
   one of the older plans has to switch first, and Netlify's page says that switch cannot be undone.
3. **On a credit plan, builds and the database pay from one purse.** A production build is 15 credits.
   The database is 10 credits for each hour it is awake. The free plan has 300 a month, and when they are
   gone **every project on the account is paused** until the next billing cycle.
4. **There is a route with no database, no new vendor and no key:** Netlify's own sign-in (Identity) and
   Netlify's own file store (Blobs). Neither is on Netlify's price list. It adds an estimated $0 on any
   plan and needs no plan switch. This document proposes it.
5. **What that route cannot do:** mail a six-digit code. Netlify sends only its own sign-in mails. A
   client gets an invitation by mail from Netlify and chooses a password.

## Decided, and what is still the owner's

| Question | Answer | Whose |
|---|---|---|
| First answer, 2026-12-30 | Neon and Resend, free tiers | The owner. Replaced by the next row |
| Second answer, 2026-12-30 | Netlify's built-in database, on conditions: a hard cap of $5 a month, a graceful way to handle the limit, fewer builds, and the use watched. He would upgrade the Netlify plan if needed. A Neon project of his own only if agents can do all of it | The owner |
| A Neon project of his own | Out. An agent would have to make credentials and carry a database password into the host's settings, and no agent does that | Standing rule |
| Any paid step, any plan switch, any feature switched on | Not approved. Each is a new question to the owner, with its cost | The owner |
| Which route, now that the prices are read | The route with no database. **Proposed here** | The owner, to confirm |
| How a client signs in | An invitation by mail, and a password the client chooses. **Proposed here**, because a code needs a mail vendor and a key | The owner, to confirm |

## What was read, and what was not

All of Netlify's pages below were read on 2026-12-30 by helpers that fetched each page and reported back
with its address and date. The session that wrote this plan did not read them first-hand. Check a figure
again before paying.

| Netlify page | Last updated, as the page says | Used for |
|---|---|---|
| [Pricing](https://www.netlify.com/pricing/) | No date | Plans, credits |
| [How credits work](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/) | 2026-12-10 | The price of each thing in credits |
| [Credit-based pricing plans](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) | 2026-12-22 | Plans and their limits |
| [Billing FAQ for credit-based plans](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/) | 2026-12-10 | The pause at the limit; no spending cap |
| [Configure auto recharge](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/configure-auto-recharge/), [Buy credit packs](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/buy-credit-packs/) | 2026-12-10 | What a paid plan does at the limit |
| [Monitor usage](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/monitor-usage-for-credit-based-plans/) | 2026-12-10 | Where use is shown, and the alerts |
| [Change your pricing plan](https://docs.netlify.com/manage/billing/change-your-pricing-plan/), [Legacy pricing plans](https://docs.netlify.com/manage/billing/billing-for-legacy-plans/legacy-pricing-plans/), [Billing FAQ for legacy plans](https://docs.netlify.com/manage/billing/billing-for-legacy-plans/billing-faq-for-legacy-plans/) | 2026-12-10 | The older plans, and the one-way switch |
| Netlify Database: [overview](https://docs.netlify.com/build/data-and-storage/netlify-database/), [billing and usage](https://docs.netlify.com/build/data-and-storage/netlify-database/billing-and-usage/), getting started, CLI, tooling, troubleshooting, sleep on inactivity, auto-scale, backup and recovery, switch to Netlify Database | 2026-04-28 to 2026-12-22 | Sections 1 and 6 |
| [Changelog, database](https://www.netlify.com/changelog/tag/database/) | Entries of April 2026 | When the database left beta |
| Netlify Identity: [overview](https://docs.netlify.com/manage/security/secure-access-to-sites/identity/overview/), get started, registration and login, Identity-generated emails, use Identity in functions, plans and pricing | 2026-08-14 to 2026-12-10 | Section 5 |
| [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) | 2026-12-22 | Section 5. The page was too long for one fetch: its second half was read as a summary, not word for word |
| [Email Integration](https://docs.netlify.com/extend/install-and-use/setup-guides/email-integration/) | 2026-09-11 | Section 5 |
| [Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) | 2026-02-04 | Route handlers run as a Netlify Function |

The count of production builds was read by this session with Netlify's CLI, with read-only calls. The
figure is the owner's and is not in this file.

**Not found on the pages read, or not agreed between them.** Each of these is unverified:

- **A price or a storage limit for Blobs.** It is not on the credit price list. The plans page lists it
  as included and marks it "Beta". No page says in so many words that it is free.
- **Whether an older plan can use Blobs.** No page restricts it, and none says.
- **Identity on an older plan.** Netlify says only that it depends on the account's "Identity service
  level". On credit plans it is included at no extra cost, with no limit on users.
- **The database's unit.** One page prices compute by the GB-hour, another by the "compute unit". A unit
  is a quarter of a processor and 1 GB of memory, so this plan reads both as 10 credits an hour at the
  smallest size.
- **Whether database storage is charged yet.** The billing page says it is "currently free" and promises
  notice. An entry of April 2026 said free until 1 July 2026.
- **Whether data is kept** while an account is paused or a database is disabled, and for how long.
- **A command or an API that gives the credits used.** Only pages in the dashboard are described.
- **The alert levels.** One page says mail at 50, 75 and 100 percent, another adds 90. No page says they
  can be changed.
- **Blobs and Identity called from a Next.js route handler.** The examples are Netlify Functions.
  Netlify runs a route handler as one, so it should work. It has to be tried on a deploy.
- **Identity:** how long a session lasts, the rules for a password, how many invitations can be mailed,
  how to switch it off again, and any API or command for it.
- **Who runs the database's Postgres,** and how to stop a deploy preview getting a database branch.

## 1. What Netlify's database costs

**Prices in credits** (How credits work):

| Thing | Credits |
|---|---|
| A production build that succeeds | 15 each. A failed one, a deploy preview and a branch deploy cost nothing |
| Database, awake | 10 an hour at the smallest size |
| Database, data sent out | 20 a GB |
| Database, storage | Nothing for now |
| Functions, which run the portal's server code | 10 a GB-hour |
| Requests | 2 for 10,000 |
| Bandwidth | 20 a GB |

**Plans** (Pricing):

| Plan | A month | Credits a month | More credits |
|---|---|---|---|
| Free | $0 | 300, a hard limit | None can be bought |
| Personal | $9 | 1,000 | 500 for $5 |
| Pro | $20 | 3,000 | 1,500 for $10 |

A credit is about one cent.

**The database sleeps** after 5 minutes without a query, and wakes on the next one in under a second. On
the Free and Personal plans the 5 minutes cannot be changed. So what it costs is the time between each
first query and 5 minutes after the last one. The free plan also stops a database at 48 compute units
in a billing period, read here as 48 hours awake at the smallest size. That is more than its 300 credits
would pay for.

**The assumed load:** 10 clients and a few hundred short requests a day. The cost depends on how those
requests bunch:

| How the requests fall | Hours awake | Credits a month |
|---|---|---|
| Light: each client visits four times a month for 20 minutes | About 17 a month | About 170 |
| Bunched: ten visits a day of 10 minutes each | About 2.5 a day | About 750 |
| Spread: a request every few minutes through a 12-hour day, so it never sleeps | 12 a day | About 3,600 |

Data sent out adds less than 1 credit: the rows are about 50 MB in all. The portal's own server code adds
an estimated 10 to 30 credits.

**Next to the builds.** Builds and the database draw on the same credits, for every project on the account:

| Production builds a month, all projects | Credits | Left of the free plan's 300 |
|---|---|---|
| 10 | 150 | 150: not enough for the light case |
| 20 | 300 | Nothing |
| 60 | 900 | Three times over. Inside Personal's 1,000, with too little left for a database |

The account's real count for the last 30 days is with the owner. The rule it has to meet on the free plan:
builds times 15, plus the database, plus the traffic of every site, stays under 300.

**At the limit** (Billing FAQ, Configure auto recharge):

- **On the free plan, every project on the account is paused,** not only the one that used the credits.
  A visitor sees "Site not available". No production build can be started. It lasts until the next
  billing cycle begins, or until the account moves to a paid plan.
- **On a paid plan with auto recharge off,** which is how it starts: the same pause.
- **On a paid plan with auto recharge on:** Netlify buys the next pack each time the credits run out.
  No page gives a ceiling on how often.
- **The database** is disabled when the credits are gone, and is switched on again when credits are added.

## 2. Can $5 a month be held?

**No. Netlify has no spending limit to set.** Asked whether a hard spending limit can be set, its FAQ
lists other measures: leave auto recharge off, disable a project, move to the free plan. Its "AI credit
usage limit" stops only agent runs.

| Way | A month | Can it go higher | What happens at the limit |
|---|---|---|---|
| Free credit plan | $0 | No. No pack and no recharge can be bought on it | Every project pauses |
| Personal, auto recharge off | $9 | No | Every project pauses |
| Personal, auto recharge on | $9, and $5 for each 500 credits | Yes | It keeps running, and keeps charging |
| Pro, auto recharge off | $20 | No | Every project pauses |
| An older plan | As today | Yes: on a paid older plan, extra build minutes are billed by themselves, and the FAQ gives no setting to stop that | The database cannot be used at all |

- **The cheapest paid step is $9 a month,** which is already above $5.
- **The free plan holds $0,** and only if the builds come down far enough to leave room.
- **A pack of $5 cannot be bought on the free plan.** Packs are for Personal and Pro.
- **The switch from an older plan is one way.** "You cannot revert to a Legacy plan from a Credit-based
  plan." Netlify shows no estimate of what past use would have cost in credits before the switch.

So the nearest things to "at most $5" are: $0, with a pause as the price of going over; $9 fixed; or the
route in section 5, which adds nothing to whatever the account pays today.

## 3. The graceful way

Two different things can go wrong, and only one of them is ours to soften.

**The whole account is paused.** Netlify then answers for every project with its own "Site not
available" page. None of our code runs, so nothing in this repo can make that graceful. It can only be
prevented, by staying under the limit: sections 2 and 4.

**The site is up and the backend is not:** the database is disabled or slow to wake, the file store
answers with an error, or sign-in is down. This is what the portal handles:

| Where | What the client sees | What is true underneath |
|---|---|---|
| `/login` | "Sign-in is not working right now. Please try again later." | The handler answers 503 with a short JSON body. Never a stack trace |
| A portal page, loading | The questions, with the answers this tab still holds, and a line: "Your answers cannot be saved right now. They are kept in this tab. You can download them below." | The page keeps a copy in the browser tab, as the stand-in store does today |
| Saving an answer | The answer stays in its box, marked "Not saved yet", with a "Try again" button | "Saved" is shown only after the server said so |
| The download | Works as always, Markdown and JSON | It is built in the browser from what the tab holds |
| Afterwards | "Try again" saves what was waiting | Nothing retries by itself: a loop would spend credits and keep a database awake |

- **Nothing that was saved is lost.** A save writes one whole record, and only if the record is still the
  one that was read. A save that fails leaves the last good record as it was.
- **No error wall.** Every handler turns a failure of the backend into the same small 503 answer.

**The tests that prove it:**

| Test | How the backend is switched off | Proves |
|---|---|---|
| Contract test, for every backend | A backend that fails on every call | `load` and `save` report "unavailable" and never throw past the handler |
| Handler tests | The same failing backend | 503 and the short body, for every route. Never 500 |
| Browser test, five browsers | The test answers 503 for `/api/portal/` in the browser, in the middle of a visit | The line appears, the typed answer is still there, the download holds it, and "Try again" saves it once the route answers again |
| Once, by hand, before launch | The setting points at a store that does not exist | The same, against the real thing |

No switch is added to the site for this. A switch that turns the backend off would be one more thing to
leave on by mistake.

## 4. Watching the use

- **Where it shows** (Monitor usage): in the dashboard under "Usage & billing": the credit balance, the
  breakdown by feature, and a chart by day.
- **Netlify mails the account** at 50, 75 and 100 percent, and one page adds 90.
- **No command for credits was found.** Netlify's API does give the build minutes included and used on an
  older plan, with a read-only call. Whether it gives credits on a credit plan was not seen.

**Fewer builds.** The site already builds only `production`, and previews are off. On top of that:

1. **A release is one build.** Work gathers in `development`; a release carries all of it.
2. **No release for words alone.** A change to a document waits for the next release.
3. **A flag is flipped with a release,** not by a build of its own.

**A line at which builds are held back.** Before each release, whoever is about to merge looks at the
figure:

| Used this billing cycle | Then |
|---|---|
| Under half | Release |
| Over half before the middle of the cycle, or over three quarters at any time | Only a fix for something broken is released. Everything else waits for the next cycle |

**Who looks, and when:** the orchestrating session, at each release, by opening the page. The owner gets
Netlify's mails. Nothing checks on a schedule: that would be a new standing job, and it needs the owner's
yes first.

## 5. Sign-in and files with no new vendor and no key

| Need | With Netlify alone | Vendor or key | Cost |
|---|---|---|---|
| Sign-in | **Identity**, set to "Invite only". Nobody can register by themselves | None | Not on the price list. "No additional cost" on credit plans, with no limit on users |
| The sign-in mail | Identity sends its own four mails: invitation, confirmation, password recovery, change of address. From `no-reply@netlify.com` | None | Nothing |
| A six-digit code by mail | **Not possible.** Netlify sends no mail of ours. Its Email Integration needs a key from Mailgun, Postmark or SendGrid, and is closed to new teams | A vendor and a key | |
| Who is signed in | Identity keeps the session in two cookies. The server asks `getUser()` from `@netlify/identity` | None. No secret to copy was found | Function time |
| The answers | **Blobs**: one small JSON record for each client, in a store that lasts across deploys | None. Inside a function it needs no setting | Not on the price list |
| The pictures, slice 4 | **Blobs**, up to 5 GB each, handed out only by a handler that has checked who asks | None | Not on the price list. Bandwidth when they are viewed |

**What it costs to run,** in credits, on a credit plan: about 9,000 requests a month is 2; their function
time is about 5; a gigabyte of pictures viewed is 20. An estimated **10 to 30 credits a month, and no
hour of database**. On an older plan the same use falls inside what the plan includes.

**What a client does:** opens the invitation, which leads to the site; chooses a password; from then on
signs in with the address and the password. A forgotten password is Identity's recovery mail, at most
one every 15 minutes.

**What this route gives up:**

- **No code by mail,** and no link that signs in by itself.
- **The mail is Netlify's:** its sender and its wording. A sender and wording of our own need the Pro
  plan and a mail provider.
- **Production and deploy previews share one store.** Previews are off for this site, and stay off.
- **Records, not tables.** Ten clients with a handful of answers each fit. If the portal ever needs to
  search across clients, that is the day for a database.
- **Blobs is marked "Beta"** on the plans page.

**To be tried on a deploy before anything relies on it:**

1. Blobs and `getUser()` work from a Next.js route handler.
2. Read after write: a record that was just saved is what the next load returns (`consistency: 'strong'`).
3. Two saves at once: the second one fails cleanly instead of overwriting (`onlyIfMatch`).
4. With "Invite only" on, an address that was never invited cannot get in, by any route.
5. Wrong passwords are slowed down, by Identity or by us.
6. After "Sign out", the old cookies are refused.

### What needs the owner

| Step | Who | Why |
|---|---|---|
| Saying yes to a route | The owner | It is his decision |
| Looking whether Identity is offered on the account's plan | The orchestrating session, read-only, or the owner | The docs do not say for older plans |
| Switching Identity on, and setting "Invite only" | The owner, or the orchestrating session on his yes. Not this thread | A setting of his account. No secret is involved |
| Inviting each client | The owner | The addresses are his clients', and each invitation sends a mail in his name |
| A test client | The owner, with a second address of his own | Somebody has to open the invitation mail |
| Any change of plan | The owner, with his own hands | It is a purchase, and from an older plan it cannot be undone |

Everything else is code, tests and documents, and is agents' work: the handlers, the store, the pages,
the stand-in and the checks.

## 6. How the database would be switched on, if it is chosen

1. **The account must be on a credit plan first.** "Netlify Database is available on Credit-based plans
   only."
2. **Three things switch it on,** and the third needs nobody's click:
   - in the dashboard: "Data & Storage", "Database", "Create a database manually";
   - from a signed-in CLI in the linked project: `netlify database init`;
   - **by itself:** once the package `@netlify/database` is in `package.json`, Netlify makes the database
     on the next deploy. No page describes a question first.
3. **So the package stays out of this repo until the owner has said yes.** A merge and a production
   build would otherwise switch the database on. *To be checked by a unit test that fails when the
   package is listed.*
4. **Netlify puts the connection value into the site's environment itself,** as `NETLIFY_DB_URL`, for
   builds and functions. Nobody copies it, and no agent sees it. Showing the production value takes the
   account's owner role; no agent asks for it.
5. **Who:** the owner, or the orchestrating session on his yes. Never this thread.
6. **Each deploy preview would get a database branch of its own.** Previews are off, and stay off.
7. **Removing it** is the owner's alone: at the foot of the database's page. It deletes every branch and
   backup for good. Export first.

## Sign-in, step by step

As proposed: an invitation and a password.

1. **The invitation.** The owner invites an address. Netlify mails a link to the site.
2. **`/login`, from the link.** The client chooses a password and presses "Create my sign-in".
3. **`/login`, any later day.** Address, password, "Sign in". A wrong pair says "That did not work." and
   nothing about which half was wrong.
4. **A portal page.** The portal's layout asks on the server who is signed in. Nobody: the visitor is sent
   to `/login`.
5. **Reading and saving.** Every route handler under `/api/portal/` asks who is signed in again. It never
   takes the client from the request.
6. **"Sign out"** ends the session on the server, then shows `/login`.

The browser talks to xyian.com and to nothing else. Identity answers at the site's own address, so the
content security policy keeps `connect-src 'self'`.

The portal's pages hold nothing private. They are the same for every client; the answers come from the
route handlers. So the handlers are the lock, and the layout's redirect is a courtesy. That is why this
plan has no `proxy.ts`.

| Route handler | Does | Answers |
|---|---|---|
| `POST /api/portal/sign-in` | Trades an address and a password for a session | In, refused, "try again later", or 503 |
| `POST /api/portal/sign-in/accept` | Sets the password of an invited client | In, or refused |
| `POST /api/portal/sign-out` | Ends the session on the server | Done, also when there was none |
| `GET`, `PUT /api/portal/record` (slice 3) | Loads and keeps the answers of the session's client | The record, 401, or 503 |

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
    /** Trades an address and a password for a session. `locked` means: too many tries, wait. */
    signIn(email: string, password: string): Promise<'in' | 'refused' | 'locked' | 'unavailable'>;
    /** Sets the password of a client who was invited, and signs them in. */
    accept(invitation: string, password: string): Promise<'in' | 'refused' | 'unavailable'>;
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
| Not set, or `standin` | The stand-in: one made-up client, sessions in the server's memory | The browser tab, as today |
| `netlify` | Identity | Until slice 3 the browser tab. From slice 3, Blobs, behind `/api/portal/record` |
| Anything else | The portal answers 503, and the log names the setting | |

- **The stand-in is the default.** A fresh clone, CI and every browser test run with no account, no key
  and no network. This is the rule the checkout server follows with its demo provider.
- **It is not a `NEXT_PUBLIC_` setting.** One build serves either backend.
- **No mixed modes.** Both interfaces switch together, so there are two states to test.
- **One door.** Only `src/lib/portalNetlify*.ts` may import the host's packages. *To be checked by
  ESLint, as rule 7 of [architecture.md](architecture.md) is.*
- **If the database is chosen instead,** it is a third value behind the same two interfaces, and nothing
  above them changes.

### The stand-in

| | The stand-in |
|---|---|
| Client | One, made up: "Example Bakery", `client@example.com` |
| The invitation | No mail is sent. The page says so and shows the link: "Demo: no mail is sent. This is the link the mail would hold." |
| A password | Chosen in the demo, kept in the server's memory, gone when the server restarts |
| Wrong tries | Five lock the address for 10 minutes. The clock can be set in a test |
| Session | A random token in an HTTP-only cookie, kept in the server's memory. "Sign out" removes it there |
| Any other address | "That did not work.", like a wrong password |

The stand-in holds no client's data, so it cannot leak any. Even so, a release that lets clients in must
not run with it: anybody could follow the link on the page.

**Slice 2a was planned around a code shown on the page.** A code fits no route that meets the owner's
conditions, since it needs a mail vendor. So 2a should imitate the invitation and the password, and it
waits for the owner's answer on how a client signs in. Built earlier, it would be built on a guess.

## Settings, by name

| Name | Holds | Secret | Set where | From slice |
|---|---|---|---|---|
| `NEXT_PUBLIC_PORTAL` | `on` shows the portal. Read when the site is built | No | The host | 1 |
| `PORTAL_BACKEND` | `netlify`, or nothing for the stand-in | No | The host | 2 |

That is all. Identity and Blobs get what they need from the host inside a function, so **this route adds
no secret at all**. If the database is chosen, the host adds `NETLIFY_DB_URL` by itself.

- **Never with a `NEXT_PUBLIC_` name** for anything but the flag. *To be checked by a unit test.*
- **For a local run:** the stand-in. Nothing to fill in.

## Tests

The stand-in is what CI tests. The same contract runs against the host once, by hand, on a deploy.

| Test | Where it runs | Proves |
|---|---|---|
| `src/test/portalAuth.contract.ts`: an unknown address and a wrong password get the same answer; an invitation works once; too many tries lock it; after "Sign out" the old cookie is refused; a backend that fails gives "unavailable" | Unit, against the stand-in. Against the host by hand | The lines of #144 |
| Handler tests: no session gets 401; a body that names another client still gets only the session's own; another origin is refused; portal off, 404; backend down, 503 | Unit | The client comes from the session, never from the request |
| Browser tests on the flagged build: accept the invitation, sign in, sign out, a portal page with no session goes to `/login`, the backend down in the middle of a visit, the keyboard and a screen reader's names, 320px to 1440px | `e2e/store/` | The pages, in five browsers |
| With `netlify` chosen outside the host: the portal answers 503, and the demo line is nowhere | Unit | The stand-in cannot pass for the real thing |
| Quiet pages: the stand-in counts its calls; opening `/`, `/showcase`, `/login` and a missing page leaves the count at 0 | Unit and browser | No public page calls the backend |
| No clock: `netlify.toml` and the source hold no scheduled function | Unit | Nothing runs when nobody is there |
| No database package in `package.json` | Unit | A deploy cannot switch a database on |

## The slice, in two halves

| Half | Adds | Needs |
|---|---|---|
| 2a | `PortalAuth`, the stand-in, the handlers, the new `/login` form, the layout's check, every test above | The owner's answer on how a client signs in. No account, no key |
| 2b | The host's version behind the same interface, and the six points tried on a deploy | The owner's yes to the route, Identity switched on, and his word to start |

With the portal off, `/login` stays exactly as it is today: the page with the token box. Production does
not change until launch.

| File | Holds |
|---|---|
| `src/lib/portalAuth.ts` | `PortalAuth`, `PortalClient`, the words sign-in says |
| `src/lib/portalStandinAuth.ts` | The stand-in |
| `src/lib/portalBackend.ts` | Reads `PORTAL_BACKEND` and gives the sign-in that goes with it |
| `src/lib/portalNetlifyAuth.ts` | 2b: the only file that imports `@netlify/identity` |
| `src/test/portalAuth.contract.ts` | The tests every sign-in must pass |
| `src/app/api/portal/` | The handlers |
| `src/app/login/` | The new form, shown when the portal is on |
| `src/app/portal/layout.tsx` | Asks who is signed in, and tells the page which store to open |
| `e2e/store/portal-sign-in.spec.ts` | The browser tests |

Two packages would be new to the site, both server-only and both the host's own: `@netlify/identity`
(2b) and `@netlify/blobs` (slice 3). Neither is added before the owner's yes.

## Before a client is let in

A release is a merge of `development` into `production`, on the owner's word. Letting a client in is a
second decision, also his. In order:

1. **Slices 2 and 3 are in `development`,** all checks green.
2. **The six points of section 5 are tried on a deploy** and hold.
3. **Identity is on,** set to "Invite only", and proven so: an address that was never invited cannot get in.
4. **The privacy page** says what the portal stores, for how long, and how to have it deleted.
5. **The portal's analytics question is answered** (open in [client-portal.md](client-portal.md)).
6. **The release.** With `NEXT_PUBLIC_PORTAL` not set, the portal's pages and handlers answer 404 and
   `/login` is today's page: the code is live and unreachable. Setting it to `on` takes a new production
   build, because it is read at build time.
7. **Proof it is live,** read from the live address, not from the host's word.
8. **The owner signs in** as a test client with a second address of his own, answers, changes an answer,
   signs out.
9. **The backend is switched off once, by hand,** and the portal says so plainly and loses nothing.
10. **The first client** is invited, and is told.

After step 6 the sign-in page is public, and nobody can sign in but the owner's test client. Clients are
"let in" one at a time, at step 10.

**Turning it off again:** remove `NEXT_PUBLIC_PORTAL` and build, or publish the earlier deploy on the
host. Pages and handlers answer 404 again. The data stays where it is.

## Costs, side by side

Figures from Netlify's pages on 2026-12-30. The load assumed: 10 clients, a few hundred short requests a
day, about 50 MB of answers, about 2 GB of pictures.

| Route | A month | Can it go higher | Needs first |
|---|---|---|---|
| **No database: Identity and Blobs.** Proposed | $0 added to today's plan | No | A look that Identity is offered on the account's plan. No plan switch |
| Database, on the free credit plan | $0 | No. Every project pauses instead | A one-way plan switch. All builds, the database and all traffic under 300 credits |
| Database, on Personal, auto recharge off | $9 | No. Every project pauses instead | The same switch. Builds and database under 1,000 credits |
| Database, on Personal, auto recharge on | $9, and $5 for each 500 credits | Yes | The same switch |
| Database, on Pro, auto recharge off | $20 | No | The same switch |

No paid step, no plan switch and no feature is approved. Each is a question to the owner before it is taken.

## Open

- **For the owner:** which route; an invitation and a password, or a mail key of his own for codes; and
  who switches Identity on.
- Whether Identity is offered on the account's present plan.
- The six points of section 5, on a deploy.
- What slows down a script that tries passwords all day: Identity, or a counter of ours in Blobs.
- How long a session lasts.
