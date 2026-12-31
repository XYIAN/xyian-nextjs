# Client portal: the server, the owner's dashboard, messages and forms

The plan for the portal's next slices. It adds to [client-portal.md](client-portal.md) and replaces
"no backend for now" in [client-portal-sign-in.md](client-portal-sign-in.md) wherever the two differ.

**Status:** planned on 2026-12-31. **Nothing in this document is built, and nothing is switched on:** no
account, project, database, key or setting was made or changed, by anyone. The owner makes the database
and pastes one setting himself, when the code is ready for it:
[client-portal-setup.md](client-portal-setup.md).

This repo is public. No client's name, address or answer is ever in it, no value of a key, and no figure
from the owner's accounts: only public prices, and the names of settings. Every client in a test, an
example or a picture is made up.

## The owner's words, 2026-12-31

He asked for a client dashboard "where we can send htem messages and forms and so on and a general HUD to
track their projects and see their paste answers and edit them if needed", and "in the cheapest minimal
way possible", for two testers to start.

| Asked | Answered | Read here as |
|---|---|---|
| The portal keeps everything in each person's own browser, so the owner and a client cannot see each other's data. Which way should it share data, for testing with two people | "Neon free tier, invite codes (Recommended)" | A database at Neon on its free plan. No mail service: each client gets a one-time code from the owner. The owner makes a new Neon project and pastes one setting into Netlify |
| When the owner sends a client a message or a new form, how do they find out | "A for now we will add B later if easy and cheap". A: it waits in their portal, and the owner tells them himself. B: also a mail from xyian.com | No mail now. The code keeps one place where a mail sender can plug in later |

His answers of 2026-12-30 ("no backend for now") and of earlier that day are replaced by these for the
portal. What they built stays: the pages, the two seams, and the browser-only way of running the portal.

## What it costs

**$0 a month, and Neon's free plan cannot send a bill.** Read on 2026-12-31 from Neon's own pages, by the
session that wrote this plan, through Neon's documentation connector:

| Neon page | Last updated, as the page says |
|---|---|
| [Pricing](https://neon.com/pricing) | 2026-12-23 |
| [Plans](https://neon.com/docs/introduction/plans) | 2026-12-23 |
| [Free plan limits and quotas](https://neon.com/faqs/free-plan-limits-and-quotas) | 2026-12-07 |

| | Free plan | First paid step: "Launch" |
|---|---|---|
| A month | $0. "The Free plan is permanent (not a trial); no credit card required" | No minimum; by use. Invoices under $0.50 are not collected |
| Database | 1 GB a project | $0.35 a GB-month |
| Compute | 100 CU-hours a project a month: 400 hours awake at the smallest size | $0.106 a CU-hour |
| Data sent out | 5 GB a project a month | 500 GB, then $0.09 a GB |
| When idle | Not paused. Compute sleeps after 5 minutes without a query and wakes on the next one | The same |
| At a limit | Compute is suspended until the next month, or writes fail. No data is deleted. "Neon does not bill overages on the Free plan" | Billed by use |

- **Can the free plan bill at all without an upgrade?** No. It needs no card, and at a limit it stops; it
  does not charge. The one way to spend on it is to add a card and buy credits for Neon's AI gateway,
  which the portal does not use.
- **One trap.** Plans belong to a Neon *organization*, not to a project. A new project made inside an
  organization that is on a paid plan is billed by use from its first hour. The setup steps start with a
  look at which plan the organization is on.
- **Estimate for three people** (the owner and two testers), my arithmetic: every time the database wakes
  it stays awake at least 5 minutes, which at the smallest size is 0.02 CU-hours. Twenty wakes a day is
  about 12 CU-hours a month, of 100. Rows: a few megabytes, of 1 GB. Data sent out: well under 100 MB, of
  5 GB.
- **If it were ever moved to "Launch":** about 12 CU-hours at $0.106, so about $1.30 a month.
- **What could use the free compute up:** somebody who calls the sign-in address over and over keeps the
  database awake. The cost of that is an outage until the next month, not a bill. See
  [limits](#limits-and-what-they-protect).

**At Netlify** the portal's server code runs as one function of the site. From Netlify's public pages,
read on 2026-12-31 by a helper that fetched them: on the older plans 125,000 function calls a site a
month are included; on the credit plans a function costs 10 credits a GB-hour and requests 2 credits for
10,000. Three people make a few thousand calls a month. Which plan the owner's account is on is not in
this file.

- **No extra production build.** A message, a form, a client, a code and a project's state are rows in
  the database. None of them needs a deploy.
- **One build is needed once:** Netlify gives a new setting to the site at the next build. That build is
  the release that switches the portal on, which is a build anyway.

## The shape

```
 browser                         Netlify                              Neon
 portal pages (static)  ──────▶  /api/portal/*  (one function)  ───▶  Postgres
                        fetch,   reads the session cookie,     SQL    one project,
                        same     works out who is asking,      over   free plan
                        origin   runs SQL for that person only HTTPS
```

- **The pages stay static.** They are the pages of slices 1 to 2c, plus the owner's. They ask
  `/api/portal/*` for data, on the site's own origin.
- **The handlers are the lock.** Every one works out who is asking from the session cookie, and from
  nothing else. The check in the browser is a courtesy, as before.
- **One setting chooses how the portal runs,** read when the site is built:

| `NEXT_PUBLIC_PORTAL_SIGN_IN` | Sign-in | Answers |
|---|---|---|
| Not set, or `off` | None | In the browser, as in slice 2c |
| `standin` | The demo sign-in that keeps nobody out | In the browser |
| `codes` | A one-time code from the owner, checked on the server | On the server |
| Anything else | "The portal is not available right now." | |

- **The server's own setting** is `PORTAL_DATABASE_URL`, the database's address with its password in it.
  Only the function reads it. It is never in a script a browser loads, and never has `NEXT_PUBLIC_` in
  its name.
- **The portal's two switches go into `netlify.toml`,** under the production context, when the owner says
  launch. Switching the portal on is then a release, and no setting at the host changes but the one he
  pastes.
- **Off means absent, on the server too.** Without `NEXT_PUBLIC_PORTAL=on` the handlers answer 404 and
  open no connection. Without `PORTAL_DATABASE_URL` they answer "not available" and open none.
- **When the server cannot be reached,** a page says so in plain words, and what was typed stays in the
  field. The download and "Send by email" of slice 2c stay on "Your decisions" in every way of running,
  so a client can always send what they see. With `off` or `standin` the portal runs with no server at
  all, as today.

### New packages

Two, both in slice 2. Neither is in a script a browser loads.

| Package | For | Where it runs |
|---|---|---|
| `@neondatabase/serverless` | Sends SQL to Neon over HTTPS. Made by Neon for functions that start cold | The function |
| `@electric-sql/pglite` | Postgres inside the test process: the same SQL runs in unit tests and behind the browser tests, with no database server, no account and no network | Tests only |

The SQL sits behind one small function type, `(text, values) => rows`, so that both fit and a third could.
Slice 2 has to prove two things by trying them: that the setup file and every statement run the same on
both, and that the test database is in no file of the production build.

## Sign-in with a code

No mail, no password, no sign-up page.

1. **The owner makes a client** in his dashboard and presses "New code". The server makes a code of 25
   letters and digits (125 random bits), shows it once, and keeps only its SHA-256 hash.
2. **The owner passes the code on himself,** by text or a call. The portal sends nothing.
3. **The client opens `/portal/sign-in`** and types the code. A code works once and runs out after 7 days.
4. **The server starts a session:** a random value of 32 bytes in a cookie that scripts cannot read
   (`__Host-` name, `HttpOnly`, `Secure`, `SameSite=Lax`). The database keeps only its hash.
5. **A session lasts 60 days,** on that browser. "Sign out" ends it on the server. For another device, or
   after 60 days, the owner makes a new code.

| Rule | How |
|---|---|
| A code works once | One statement marks it used and gives back whose it was. A second use finds nothing |
| A wrong code and a used code read the same | "That code did not work." Nothing says whether it ever existed |
| Tries are limited | Five wrong tries from one address in 10 minutes, then that address waits. See [limits](#limits-and-what-they-protect) |
| Nobody signs themselves up | Only the owner makes a client or a code. There is no page for it |
| A code or a session is never written down by the server | Not in a log, an address, an error or a reply after the first |
| The owner signs in the same way | With a code of his own. His first one comes from the setup step, in Neon's own console, where only he is signed in. Later ones come from his dashboard |

`PortalAuth` gains a third way of signing in beside the stand-in's two: `useCode(code)`. The stand-in keeps
its invitation and password, as the demo. A password was the owner's choice of 2026-12-30 for a portal
with no server; his answer of 2026-12-31 is a code, so the server keeps no password and has none to lose.

## Who may see what

| | A client | The owner |
|---|---|---|
| Clients | Their own name | All; makes and archives them |
| Projects | Their own, with the state | All; makes them, sets the state and a note |
| Forms | Those sent to them | All; writes and sends them |
| Answers | Their own; gives and changes them | All; reads and changes them. A change by the owner is marked, and the client sees who changed it and when |
| Messages | Those of their own projects; writes replies | All; writes to any client |
| Codes | None. They type one | Makes them. Sees one once |

- **The client is taken from the session, never from the request.** A client's request may name a form or
  a project. The server looks it up *together with* the session's client: one statement, both conditions.
- **Somebody else's thing and a thing that does not exist read the same:** "not found".
- **All SQL lives in one module.** Every function in it takes who is asking as its first value. A handler
  cannot run SQL any other way, and a review reads one file.
- **Changing requests are checked twice more:** they must come from the site's own origin, and they must
  be JSON. A form on another site can send neither with the cookie.
- **Nothing is cached:** every reply says `no-store`.
- **Typed text is text.** It is stored as text and shown as text. The server checks every answer as the
  browser store does: a known question, a known choice, within the length limit.
- **Logs hold no name, answer, code or session:** an event's word and its outcome, nothing more.

## Data model

One Postgres database. Every table's name starts with `portal_`.

| Table | Holds | Notes |
|---|---|---|
| `portal_meta` | The version of this layout | The dashboard says so when the database is a step behind the code |
| `portal_client` | An id, the name shown, when made, when archived | No address and no phone number. The portal mails nobody, so it keeps none |
| `portal_project` | An id, its client, a name, a state, a note, when changed | The "HUD": one row a project |
| `portal_code` | The hash of a code, whose it is (a client, or the owner), when made, when it runs out, when used | Never the code |
| `portal_session` | The hash of a session, whose it is, when made, when it runs out | Signing out deletes the row |
| `portal_form` | An id, its project, a title, the questions, when sent | The questions are the `Intake` shape of slice 1: typed answers and choices. A form is a draft until sent |
| `portal_answer` | A form, a question, the value, when changed, by whom (client or owner) | One row a question. The `PortalRecord` of slice 1 is read from these |
| `portal_message` | An id, its project, from whom (owner or client), the text, when sent, when seen | |
| `portal_try` | When a sign-in try failed, and a hash of where from | Rows older than a day are deleted |

- **A project's state** is one of: `intake`, `design`, `build`, `review`, `live`, `paused`. The words are
  a proposal; they are one list in one file.
- **The first form of a project** is a copy of the website intake of slice 1. Forms the owner writes for
  one client live only in the database, never in this repo.
- **Ids are random** (`uuid`), so one cannot be guessed from another.
- **Deleting a client** removes their projects, forms, answers, messages, codes and sessions with them.
- **The layout is one file of SQL in the repo.** The owner pastes it once into Neon's console. It can be
  run twice without harm. If a later slice has to change the layout, its pull request carries a second
  file and says so.

## The handlers

All under `/api/portal/`. Each answers 404 with the portal off.

| Address | Who | Does |
|---|---|---|
| `session` | Anybody | `POST` trades a code for a session. `GET` says who is signed in. `DELETE` signs out |
| `mine` | A client | Their projects, forms, answers and messages |
| `answers` | A client, the owner | Keeps one answer of one form |
| `messages` | A client, the owner | Writes a message; marks messages seen |
| `owner/clients` | The owner | Lists, makes and archives clients; makes a code |
| `owner/projects` | The owner | Makes a project; sets its state and note |
| `owner/forms` | The owner | Writes a form and sends it |
| `owner/export` | The owner | One client's answers as the Markdown and JSON files of slice 1 |

The pages keep talking to `PortalStore` and `PortalAuth`. A third store and a third sign-in call these
addresses, and pass the tests that the stand-ins pass.

## Limits, and what they protect

| Limit | Where | Protects |
|---|---|---|
| Requests to `/api/portal/*` from one address | At Netlify's edge, by a rule in `netlify.toml`, before the function runs. Netlify's page: every plan has rules in code, two a project on the free and older plans | The database's free hours and the site's function calls |
| Wrong sign-in tries from one address | In the database: five in 10 minutes | The sign-in |
| A code that is not 25 letters and digits | In the function, before any query | The database's free hours |
| The length of an answer, a message, a name | In the function and in the table | The 1 GB |

- **What the limits cannot stop:** a flood from many addresses can still keep the database awake until the
  month's free hours are gone. The portal then says "not available" until the next month. Nothing is
  billed and nothing is lost, and the browser-only way of running still works after a release.
- **To be tried in slice 2:** that Netlify's rule applies to a Next.js route handler's address.

## The seam for mail

When the owner sends a message or a form, the server calls one function, `tell(client, what)`. Today it
does nothing: the message waits in the portal and the owner tells the client himself. A mail sender would
plug in there, and would add an address to `portal_client`. That is "B", for later, and it needs a mail
vendor, DNS records and the owner's yes to its cost.

## The pages

| Address | For | Shows |
|---|---|---|
| `/portal/sign-in` | Anybody | One field for the code, when the setting is `codes` |
| `/portal` | A client | What is waiting: messages not yet seen, forms not yet answered. Then the projects with their state |
| `/portal/forms/…` | A client | One form, a question at a time: the page of slice 1 |
| `/portal/decisions` | A client | Every form with its answers; "Change"; the download and "Send by email" |
| `/portal/messages` | A client | The messages of their projects, and a field to reply |
| `/portal/owner` | The owner | Every client and project on one page, with a state each, what is unanswered and what is unseen |
| `/portal/owner/clients/…` | The owner | One client: projects, answers with "Change", messages, "New code", "Send a form", the export |

A client who opens an owner's address gets "not found", and so does everybody who is not signed in.

## Slices

Each is one pull request into `development`, behind the portal's flag, documents first and failing tests
before code.

| # | Issue | What | Shown by |
|---|---|---|---|
| 1 | [#162](https://github.com/XYIAN/xyian-nextjs/issues/162) | This plan, the data model, the setup steps | The documents |
| 2 | [#144](https://github.com/XYIAN/xyian-nextjs/issues/144), [#145](https://github.com/XYIAN/xyian-nextjs/issues/145) | A client signs in with a code, and their answers are kept on the server: the layout file, the SQL module, `session`, `mine`, `answers`, the third store and sign-in | Two made-up clients in a test: each sees only their own |
| 3 | [#163](https://github.com/XYIAN/xyian-nextjs/issues/163) | The owner's dashboard: clients and projects with a state each, a client's answers, changing them, "New code", the export ([#147](https://github.com/XYIAN/xyian-nextjs/issues/147), the owner's half) | Stills with made-up clients |
| 4 | [#164](https://github.com/XYIAN/xyian-nextjs/issues/164) | The owner sends a message or a form; it waits in the client's portal; the client answers | The same |
| 5 | | What is left: the privacy page's paragraph, deleting a client's data on request, and the launch checks | |

**Still parked:**

- **Pictures** ([#146](https://github.com/XYIAN/xyian-nextjs/issues/146)). Neon's free plan has 5 GB of
  file storage a project, so the storage would cost nothing. The work is not small: checking a file by its
  content, removing location data, and links that run out. It waits until the owner asks for it.
- **A key for builders** (the other half of #147): a read-only key that lets an agent fetch a client's
  file. Until then the owner downloads the file from his dashboard.
- **Mail** ("B").

## An independent read before each pull request

Slices 2, 3 and 4 touch sign-in, the handlers or the rules above. Before each of their pull requests, a
second agent that did not write the code reads the change with one question: can anybody see or change
what is not theirs, or sign in without a code? Its findings, and what was done about each, go into the
pull request. This plan had the same read before it was opened; see the pull request.

## Before a real person is let in

Letting the two testers in is the owner's decision, after the release.

1. The owner has done the [setup](client-portal-setup.md), and the dashboard says the database matches.
2. The privacy page says what the portal keeps, where, for how long, and how to have it deleted.
3. The portal's analytics question is answered (open in [client-portal.md](client-portal.md)).
4. The release, with the two switches in `netlify.toml`.
5. Proof from the live address: an owner's page without a session says "not found", and a wrong code is
   refused.

## Open

- The names of a project's states.
- How long a client's data is kept after a project ends.
- Whether the owner wants a second person on his side of the dashboard. Today there is one owner.
