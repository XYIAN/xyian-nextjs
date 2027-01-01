# Client portal: what is built now, what is parked, and why

The plan for slice 2, [#144](https://github.com/XYIAN/xyian-nextjs/issues/144), and the state of the
slices after it. It adds to [client-portal.md](client-portal.md); read that one first.

**Status:** reworked on 2026-12-30, after the owner's third answer. **The portal is built with no backend
for now.** Nothing was signed up for or switched on: no account, project, database, key or setting was
made or changed, by anyone.

This repo is public. No client's address, name or answer is ever in it, no value of a key, and no figure
from the owner's accounts: only public prices, and the names of settings.

## Replaced in part on 2026-12-31

The owner then asked for a dashboard and chose a server for it: a database at Neon on its free plan, and
a one-time code for each person of a client's company. The plan is [client-portal-server.md](client-portal-server.md). Where
the two documents differ, that one holds:

| This document says | From 2026-12-31 |
|---|---|
| The portal is built with no backend for now | A server is planned. The browser-only portal stays as the way it runs with no server, and as the demo |
| Answers kept on a server: parked | Planned, slice 2 of the server plan |
| Real sign-in at the host: parked | Sign-in is planned with a one-time code checked by the portal's own server, not at the host. It is by company, with an admin for each |
| Neon: scrapped | Chosen again, on its free plan, for the database only |
| Any mail sent by the portal: scrapped | Still not built. One place in the code is kept where a sender could plug in |
| Route handlers on the site: not now | Planned: `/api/portal/*` |
| Pictures: parked | Still parked |

Everything below is kept as it was written, as the record of the browser-only portal and of what a
backend at the host would cost.

## The owner's answers, 2026-12-30

| Asked | Answered | Read here as |
|---|---|---|
| Which route, now that the prices are read: no database, the host's database on a paid or a free credit plan, or hold | Build without setting any of that up now, with no backend, and scrap some of it | No backend and no setting at the host now. Which parts are scrapped he did not say: [below](#kept-scrapped-parked) is a proposal |
| Sign-in: an invitation and a password, a code by mail, or hold | The invitation and the password, and hold, on a toggle, so it can be decided later | Sign-in is built behind one setting: off, or on in the invitation-and-password shape |
| Who would switch the host's sign-in on | The orchestrating session, on his yes | Nothing is switched on now. This says who would, if that route is taken later |

His two earlier answers, Neon with Resend and then the host's built-in database under a cap of $5 a
month, are replaced by these. Why the backend is parked is in the [record](#record-what-a-backend-at-the-host-would-cost) at the foot.

## Kept, scrapped, parked

"Parked" means: not built, nothing set up, and a seam in the code where it would plug in later.

| Piece | State | Seam, or why |
|---|---|---|
| The questions, one at a time | **Kept.** Built in slice 1 | |
| "Your decisions": read and change every answer | **Kept.** Built in slice 1 | |
| The download, as Markdown and JSON | **Kept.** Built in slice 1. With no server it is also how the answers reach us: the client sends the file, or uses "Send by email" from slice 2c | |
| Answers kept in the browser | **Kept.** Built in slice 1, in the tab only. From slice 2c they stay on the device until the client removes them | `PortalStore` |
| Sign-in, off or on | **Kept, as a setting.** Slice 2a: off, or an invitation and a password on a stand-in that runs in the browser | `PortalAuth` |
| Real sign-in at the host | **Parked** | `PortalAuth`. Needs the host's sign-in switched on, on the owner's yes |
| Answers kept on a server, one client apart from another ([#145](https://github.com/XYIAN/xyian-nextjs/issues/145)) | **Parked** | `PortalStore`. Needs a backend |
| Pictures ([#146](https://github.com/XYIAN/xyian-nextjs/issues/146)) | **Parked** | A picture is too large to keep in a browser's storage or to send in a text file. Needs a server |
| A file the builders fetch from a server ([#147](https://github.com/XYIAN/xyian-nextjs/issues/147)) | **Parked** | Without a server the client's own download is that file |
| A six-digit code by mail, and any mail sent by the portal | **Scrapped** | Needs a mail vendor and a key somebody pastes. The owner chose the invitation and the password |
| Neon and Resend | **Scrapped** | The owner's second answer |
| The host's built-in database | **Parked** | Only for the host's credit plans, the switch to one cannot be undone, and no cap of $5 exists. See the record |
| Route handlers on the site | **Not now** | The site stays fully static. A real backend would add them, behind the two seams |

**The owner answered the three open lines on 2026-12-31:**

| Asked | Answered | Read here as |
|---|---|---|
| How the answers reach him with no server: the download plus a "Send by email" button (A), the download only, or nothing for now | "A + calendly maybe?" | The download and the mail button are built in slice 2c. A "Book a call" link is proposed in [client-portal.md](client-portal.md#book-a-call-proposed-not-built) and asked again: "maybe" is not a decision |
| Whether answers outlast the browser tab | "Keep them on the device until removed" | Built in slice 2c, with "Forget my answers" |
| Pictures, the server store and the builders' file: park all three (A) or drop them | "option A for now we can document and have it as potential future additions" | Parked. Written down in [client-portal.md](client-portal.md#possible-future-additions); the issues stay open |

## What remains, in slices

| Slice | What | Size | Needs |
|---|---|---|---|
| 2a | Sign-in behind `PortalAuth`, chosen by one setting: off, or the invitation and the password on a stand-in. A sign-in page in the portal, the portal's check, the tests | One pull request. Two small files of logic, one form, one check, and the tests | Nothing. **Built:** in `development` since pull request 157, behind the portal's flag |
| 2c | Answers that stay on the device until removed, a "Forget my answers" button, and a button that opens the client's own mail with the answers. [#160](https://github.com/XYIAN/xyian-nextjs/issues/160) | One small pull request | Nothing: the owner answered on 2026-12-31 |
| 2b | Real sign-in at the host | Parked | The owner's yes to a route |
| 3, 4, 5 | The server store, pictures, the builders' file | Parked | A backend |

## Sign-in: off or on, by one setting

| `NEXT_PUBLIC_PORTAL_SIGN_IN` | The portal | `/portal/sign-in` | `/login`, with the portal on |
|---|---|---|---|
| Not set, or `off` | Opens without sign-in, as it does today | Leads to the portal | Today's page, unchanged |
| `standin` | Asks who is signed in, and sends everyone else to sign-in | The form, with a line that says it is a demo | Leads to `/portal/sign-in` |
| Anything else | "The portal is not available right now." It never opens without sign-in by mistake | The same line | Leads to `/portal/sign-in` |

- **It is read when the site is built,** like the portal's own switch. The site has no server code, so
  there is nothing to read it later. Changing it takes a production build, which a release is anyway.
- **With the portal off, nothing changes:** `/login` is today's page with the token box, and the portal's
  pages answer 404, the sign-in page among them.
- **The form is a page of the portal, not of `/login`.** Built into `/login`, its script would be sent to
  every visitor of that page, also while the portal is off: measured, 3.2 kB. As a portal page it is in no
  build without the portal, and `/login` only leads to it.
- **Later values** name a real sign-in, for example `netlify`. Until one is built, such a value falls
  under "anything else".

### The interface

```ts
/** A signed-in client: an id, and the name we show them. */
interface PortalClient {
    id: string;
    name: string;
}

/** Sign-in, as the portal's pages see it. */
interface PortalAuth {
    /** Trades an address and a password for a session. `locked` means: too many tries, wait. */
    signIn(email: string, password: string): Promise<'in' | 'refused' | 'locked' | 'unavailable'>;
    /** Sets the password of a client who was invited, and signs them in. */
    accept(invitation: string, password: string): Promise<'in' | 'refused' | 'unavailable'>;
    /** Who is signed in, if anybody. Rejects when it cannot be asked: `null` means it answered "nobody". */
    client(): Promise<PortalClient | null>;
    /** Ends the session. Rejects when it cannot tell that the session ended. */
    signOut(): Promise<void>;
}
```

`PortalStore` does not change: `load()` and `save(question, value)`, and neither names a client.

### The stand-in

**To be removed once sign-in by code works** (the owner, 2027-01-01). Until then it keeps the pages and
their tests running. See [The sign-in screens](client-portal-server.md#the-sign-in-screens).

It runs in the browser, needs no account, key or network, and **keeps nobody out**. It shows the steps a
client would take, so the pages, the words and the tests are ready for a real sign-in.

| | The stand-in |
|---|---|
| Client | One, made up: "Example Bakery", `client@example.com` |
| The invitation | No mail is sent. The page says so and shows the link the mail would hold |
| A password | At least 8 characters. Only a scrambled form of it is kept, in the browser tab, and it is gone when the tab closes |
| Wrong tries | Five lock sign-in for 10 minutes. The clock can be set in a test |
| A wrong address or password | "That did not work.", with nothing about which half was wrong |
| Session | Kept in the browser tab. "Sign out" ends it |

The demo line is on the page whenever the stand-in is: "Demo: no mail is sent, and this sign-in keeps
nobody out." A release that lets real clients in behind a sign-in must not run with the stand-in.

### The steps

1. **The invitation.** With a real sign-in, the owner invites an address and the host mails a link. With
   the stand-in, the sign-in page shows that link.
2. **`/portal/sign-in`, from the link.** The client chooses a password and presses "Create my sign-in".
3. **`/portal/sign-in`, any later day.** Address, password, "Sign in".
4. **A portal page** asks who is signed in. Nobody: the visitor is sent to sign-in.
5. **"Sign out"** ends the session, then shows sign-in.

### The ways in and out

These hold for every sign-in, the stand-in and the ones after it.

- **Signing in leads back to the page that was asked for.** Somebody who asks for "Your decisions" while
  signed out signs in and lands there. The sign-in page's address says where: `?next=/portal/decisions`.
- **`next` can name a page of the portal and nothing else.** The two pages are compared letter for
  letter. Anything else, another site's address among them, leads to `/portal`, so a link to sign-in can
  never send anybody away from the portal.
- **"Who is signed in" and "Sign out" are at the top of every portal page,** not under all of it, where a
  long list of answers would bury them.
- **Signing out says so.** The sign-in page shows "You are signed out." as a status line, set once the
  page is up so that a screen reader reads it out, and the keyboard is at the page's heading. No real
  screen reader has been tried. The line is not shown when sign-in cannot be asked, since the session may
  still run.
- **No answer is never silence.** A sign-in that gets no answer says "Sign-in is not available right now."
  and can be tried again. A sign-out that gets none stays on the page and says "Signing out did not work."
- **The page asked for is kept** by the sign-in page's own links, the way back from a dead invitation
  among them. An invitation that arrives by itself names no page, and leads to `/portal`.

### Files and tests, slice 2a

| File | Holds |
|---|---|
| `src/lib/portalAuth.ts` | `PortalAuth`, `PortalClient`, the setting, the stand-in |
| `src/constants/portalSignIn.ts` | The words sign-in says, and the made-up client |
| `src/lib/portalPaths.ts` | The portal's pages, and where sign-in may lead |
| `src/test/portalAuth.contract.ts` | The tests every sign-in must pass |
| `src/app/portal/sign-in/page.tsx`, `components/PortalSignIn.tsx` | The sign-in page and its form |
| `src/app/portal/(pages)/`, `components/PortalGate.tsx` | The pages a client works in, behind the check on who is signed in |
| `src/app/login/page.tsx` | Leads to the portal's sign-in when the portal asks for one |
| `e2e/store/portal-sign-in.spec.ts`, `e2e/store/portal.ts` | The browser tests, and what they share with the portal's own |

| Test | Proves |
|---|---|
| The contract: a wrong address and a wrong password get the same answer; an invitation works once; too many tries lock it and the lock ends; after "Sign out" nobody is signed in; a short password is refused | The lines of #144 that need no server |
| The setting: not set is off, `standin` is the stand-in, anything else closes the portal | The portal never opens without sign-in by mistake |
| The form and the check, with the setting off and on | Off: the portal opens as today. On: nobody gets in without signing in |
| Browser tests in five browsers, with axe, by keyboard and touch, 320px to 1440px | The pages |
| With the portal off: `/login` is today's page, and names the same scripts | Production does not change |

The browser tests follow the build they run against. The flagged build in CI has the stand-in on, which
also takes every existing portal test through sign-in. A second CI job builds with the setting off and
runs the portal's tests again, so that both ways stay proven until the owner chooses one.

## The two seams

| Seam | Today | What plugs in later |
|---|---|---|
| `PortalStore` | The browser's storage | A store on a server, behind handlers on the site that read the client from the session |
| `PortalAuth` | Off, or the stand-in in the browser | The host's sign-in |

When a backend comes, the handlers are the lock: they ask who is signed in for every request and never
take the client from the request. The portal's own check in the browser is a courtesy, then as now. And
when the backend is down, the portal says so plainly and loses nothing: that part of the plan is in the
record below and holds for any backend.

## Before a client is let in

A release is a merge of `development` into `production`, on the owner's word. Letting a client in is a
second decision, also his.

1. **With no backend,** a client's answers live in that client's browser and reach us only as the file
   the client sends. The portal's pages say so in plain words.
2. **The privacy page** says what the portal keeps and where.
3. **The portal's analytics question is answered** (open in [client-portal.md](client-portal.md)).
4. **The release.** With `NEXT_PUBLIC_PORTAL` not set, the portal's pages answer 404 and `/login` is
   today's page: the code is live and unreachable. Setting it to `on` takes a new production build.
5. **Proof it is live,** read from the live address, not from the host's word.

## Record: what a backend at the host would cost

Kept as it was written on 2026-12-30, for the day a backend is wanted. It is why the backend is parked.

**The short answer.** Netlify has no setting that holds spending at $5 a month. Its database is only for
its credit-based plans, and the switch from an older plan cannot be undone. On a credit plan a production
build is 15 credits and a database hour is 10, from one purse, and when the free plan's 300 are gone
every project on the account is paused. A route with no database, Netlify's own sign-in and file store,
is on no price list and needs no plan switch. It cannot mail a six-digit code.

### What was read, and what was not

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
| Netlify Database: [overview](https://docs.netlify.com/build/data-and-storage/netlify-database/), [billing and usage](https://docs.netlify.com/build/data-and-storage/netlify-database/billing-and-usage/), getting started, CLI, tooling, troubleshooting, sleep on inactivity, auto-scale, backup and recovery, switch to Netlify Database | 2026-04-28 to 2026-12-22 | The database |
| [Changelog, database](https://www.netlify.com/changelog/tag/database/) | Entries of April 2026 | When the database left beta |
| Netlify Identity: [overview](https://docs.netlify.com/manage/security/secure-access-to-sites/identity/overview/), get started, registration and login, Identity-generated emails, use Identity in functions, plans and pricing | 2026-08-14 to 2026-12-10 | Sign-in and files |
| [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) | 2026-12-22 | Sign-in and files. The page was too long for one fetch: its second half was read as a summary, not word for word |
| [Email Integration](https://docs.netlify.com/extend/install-and-use/setup-guides/email-integration/) | 2026-09-11 | Sign-in and files |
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

### 1. What Netlify's database costs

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

### 2. Can $5 a month be held?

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
route in the part on sign-in and files, which adds nothing to whatever the account pays today.

### 3. The graceful way

Two different things can go wrong, and only one of them is ours to soften.

**The whole account is paused.** Netlify then answers for every project with its own "Site not
available" page. None of our code runs, so nothing in this repo can make that graceful. It can only be
prevented, by staying under the limit: the parts on the cap and on watching the use.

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

### 4. Watching the use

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

### 5. Sign-in and files with no new vendor and no key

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

#### What it would need from the owner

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

### 6. How the database would be switched on, if it is chosen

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

### Costs, side by side

Figures from Netlify's pages on 2026-12-30. The load assumed: 10 clients, a few hundred short requests a
day, about 50 MB of answers, about 2 GB of pictures.

| Route | A month | Can it go higher | Needs first |
|---|---|---|---|
| No database: the host's sign-in and file store | $0 added to today's plan | No | A look that sign-in is offered on the account's plan. No plan switch |
| Database, on the free credit plan | $0 | No. Every project pauses instead | A one-way plan switch. All builds, the database and all traffic under 300 credits |
| Database, on Personal, auto recharge off | $9 | No. Every project pauses instead | The same switch. Builds and database under 1,000 credits |
| Database, on Personal, auto recharge on | $9, and $5 for each 500 credits | Yes | The same switch |
| Database, on Pro, auto recharge off | $20 | No | The same switch |

No paid step, no plan switch and no feature is approved. Each is a question to the owner before it is taken.

## Open

- **For the owner:** whether a "Book a call" link joins "Send by email", and the address it opens.
- Whether sign-in ships off or on, when the portal is launched.
