# Client portal: the server, companies and teams, the owner's dashboard, messages and forms

The plan for the portal's next slices. It adds to [client-portal.md](client-portal.md) and replaces
"no backend for now" in [client-portal-sign-in.md](client-portal-sign-in.md) wherever the two differ.

**Status:** planned on 2026-12-31. **Nothing in this document is built, and nothing is switched on:** no
account, project, database, key or setting was made or changed, by anyone. The owner makes the database
and pastes the settings himself, when the code is ready for them:
[client-portal-setup.md](client-portal-setup.md).

This repo is public. No client's name, address or answer is ever in it, no value of a key, and no figure
from the owner's accounts: only public prices, and the names of settings. Every company and person in a
test, an example or a picture is made up.

## The owner's words, 2026-12-31

He asked for a client dashboard "where we can send htem messages and forms and so on and a general HUD to
track their projects and see their paste answers and edit them if needed", and "in the cheapest minimal
way possible", for two testers to start.

| Asked | Answered | Read here as |
|---|---|---|
| The portal keeps everything in each person's own browser, so the owner and a client cannot see each other's data. Which way should it share data, for testing with two people | "Neon free tier, invite codes (Recommended)" | A database at Neon on its free plan. No mail service: each person gets a one-time code. The owner makes a new Neon project himself |
| When the owner sends a client a message or a new form, how do they find out | "A for now we will add B later if easy and cheap". A: it waits in their portal, and the owner tells them himself. B: also a mail from xyian.com | No mail now. The code keeps one place where a mail sender can plug in later |
| Sign-in | "we will want to have login by company (required) so that you can have multiple teammates if needed for the same company" | Every person belongs to one company. Projects, answers, messages and forms belong to the company, never to a person alone |
| How a teammate gets access. A: the owner issues each person's code | "Option A but i dont want to be the only one that manages company the main person that joins or makes it will be the admin and they can invite or remove people and i can oversee it like give them a max seat count and so on and then the admin can have edit buttons for their team while others jsut see the normal team list when toggled in menu" | Each person has a code of their own. A company's first person is its admin, who invites and removes teammates. The owner oversees every company and sets its seats. The portal's menu opens a team list: the admin sees edit buttons there, the others the plain list |
| Everything on xyian.com | "make sure its mobile first designed as most will likely be using mobile" | [Phone first](#phone-first), for every page here, the owner's included |

Six more choices were put to him later that day as one question that named the recommended way of each.
His answer: "All six as recommended".

| Asked | The recommended way, which he took | Where it is in this plan |
|---|---|---|
| What the owner sets at the host: one value or two | Two: the database's address, and a key of his own | [Sign-in](#sign-in), and the [setup steps](client-portal-setup.md) |
| What an AI connector that is signed in to the database account may reach | Nothing of the portal's: it is signed in again for one named project that is not the portal's. The owner does that himself; no agent changes a connector's sign-in | [Before a real person is let in](#before-a-real-person-is-let-in), and step 2 of the setup |
| Whether a portal page loads the site's analytics | No. No analytics and no outside script on a portal page | [Who may see and change what](#who-may-see-and-change-what) |
| "Book a call" | A plain link to his booking page, beside "Send by email". Nothing is embedded | [client-portal.md](client-portal.md#book-a-call-decided-not-built) |
| How the dashboard shows a company's site | A picture first, the live site on a tap | [A look at the company's site](#a-look-at-the-companys-site) |
| When pictures come | Right after forms, before messages | [Slices](#slices) |

Two more, on 2027-01-01, once the order of work was the sign-in and the dashboard first:

| Asked | His answer | Read here as |
|---|---|---|
| Which dashboard gets built first once sign-in works: his small part, where he makes a company, a person and their code, or the company's home | "Yours first (Recommended)" | The owner's sign-in and the making of a company, a person and a code come before the company's home |
| What happens to the demo password sign-in once sign-in by code works | "A remove or rework it to use the existing one and give it major ui ux overhaul or comepltely different" | The demo password sign-in is removed. If the portal is to be shown, it is shown through the one real sign-in, never a second way in. The sign-in screens are designed again. See [The sign-in screens](#the-sign-in-screens) |

His answers of 2026-12-30 ("no backend for now") are replaced by these for the portal. What they built
stays: the pages, the two seams, and the browser-only way of running the portal.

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
| Going back in time | 6 hours of history, and one snapshot made by hand | Up to 7 days |

- **Can the free plan bill at all without an upgrade?** No. It needs no card, and at a limit it stops; it
  does not charge. The one way to spend on it is to add a card and buy credits for Neon's AI gateway,
  which the portal does not use.
- **One trap.** Plans belong to a Neon *organization*, not to a project. A new project made inside an
  organization that is on a paid plan is billed by use from its first hour. The setup steps start with a
  look at which plan the organization is on.
- **Estimate for a handful of people,** my arithmetic: every time the database wakes it stays awake at
  least 5 minutes, which at the smallest size is 0.02 CU-hours. Twenty wakes a day is about 12 CU-hours a
  month, of 100. Rows: a few megabytes, of 1 GB. Data sent out: well under 100 MB, of 5 GB.
- **If it were ever moved to "Launch":** about 12 CU-hours at $0.106, so about $1.30 a month.
- **A database kept awake all month would run out:** 730 hours at the smallest size is 182 CU-hours, more
  than the 100. The portal is then "not available" until the next month; nothing is billed. So no request
  from somebody who is not signed in may reach the database:
  [how that is held](#no-query-for-a-stranger).

**At Netlify** the portal's server code runs as one function of the site. From Netlify's public pages,
read on 2026-12-31 by a helper that fetched them: on the older plans 125,000 function calls a site a
month are included; on the credit plans a function costs 10 credits a GB-hour and requests 2 credits for
10,000. A handful of people make a few thousand calls a month.

- **Not known, and to be read before launch:** what the owner's own plan does when the included calls are
  used up. Which plan that is, is not in this file. "Nothing is billed" above is about Neon only.
- **No extra production build.** A message, a form, a company, a person, a code and a project's state are
  rows in the database. None of them needs a deploy.
- **One build is needed once:** Netlify gives a new setting to the site at the next build. That build is
  the release that switches the portal on, which is a build anyway.

## The shape

```
 browser                         Netlify                              Neon
 portal pages (static)  ──────▶  /api/portal/*  (one function)  ───▶  Postgres
                        fetch,   checks the cookie's tag,      SQL    one project,
                        same     works out who is asking,      over   free plan
                        origin   runs SQL for that person only HTTPS
```

- **The pages stay static.** They ask `/api/portal/*` for data, on the site's own origin.
- **The handlers are the lock.** Every one works out who is asking from the session cookie, and from
  nothing else. What a page shows or hides is a courtesy.
- **One setting chooses how the portal runs,** read when the site is built:

| `NEXT_PUBLIC_PORTAL_SIGN_IN` | Sign-in | Answers |
|---|---|---|
| Not set, or `off` | None | In the browser, as in slice 2c |
| `standin` | The demo sign-in that keeps nobody out | In the browser |
| `codes` | A one-time code, checked on the server | On the server |
| Anything else | "The portal is not available right now." | |

- **The server has two settings of its own.** Neither has `NEXT_PUBLIC_` in its name, and neither is ever
  in a script a browser loads.

| Setting | Is | Used for |
|---|---|---|
| `PORTAL_DATABASE_URL` | The database's address, with the random password Neon made in it | Every query. The key that every code and cookie is tagged with is derived from it |
| `PORTAL_OWNER_KEY` | A passphrase of at least 32 characters, made by the owner's password manager | The owner's sign-in. It is only ever compared; nothing is derived from it, so nothing a client holds helps to guess it |

- **The portal's two switches go into `netlify.toml`,** under the production context, when the owner says
  launch. Switching the portal on is then a release.
- **Off means absent, on the server too.** A handler answers 404 and opens no connection unless the build
  has `NEXT_PUBLIC_PORTAL=on` and `NEXT_PUBLIC_PORTAL_SIGN_IN=codes`. With either server setting missing
  or the owner key too short, it answers "not available" and opens none.
- **Only the live address is served.** A handler refuses a request whose host is not the site's own.
  Netlify keeps every older deploy reachable at an address of its own, with the settings it was built
  with; such a copy must not be a second door to the database.
- **When the server cannot be reached,** a page says so in plain words, and what was typed stays in the
  field. The download and "Send by email" of slice 2c stay on "Your decisions" in every way of running,
  so a person can always send what they see. With `off` or `standin` the portal runs with no server at
  all, as today.

### New packages

Three, all in slice 2. None is in a script a browser loads.

| Package | For | Where it runs |
|---|---|---|
| `@neondatabase/serverless` | Sends SQL to Neon over HTTPS. Made by Neon for functions that start cold | The function |
| `@electric-sql/pglite` | Postgres inside the test process: the same SQL runs in unit tests and behind the browser tests, with no database server, no account and no network | Tests only |
| `postgres` | Opens two connections to the real Postgres that the CI job starts for itself, for the tests of two requests at once. It has no packages of its own under it | Tests only |

The third was not named when this plan was first written. The plan already said those tests run on a real
Postgres in CI; Node has no way to talk to one without a package.

- The SQL sits behind one small function type, `(text, values) => rows`, so that all three fit.
- **One call is one statement.** Neon's driver over HTTPS has no conversation to hold a transaction open
  in, so every rule that has to hold as a whole is written as a single statement. Postgres runs a
  statement as a whole or not at all.
- **Every value goes in as text and is cast in the statement,** and every moment comes back as text made
  in the statement. Drivers differ in how they send and hand back a time or a number; this way they
  cannot differ.
- **The test database is chosen when a test build is made, never while the site runs.** The release build
  holds no switch for it. A check in CI fails if the release build's files contain the test database or
  its name.
- Slice 2 has to prove by trying that the layout file and every statement run the same on both.

## Companies, people and the owner

| Who | Is | Signs in with |
|---|---|---|
| The owner | XYIAN's side. One, and in no company | The owner key |
| A company | A client. It has a name, a number of seats, and its projects | |
| A person | Somebody at a company. Each belongs to exactly one | A one-time code of their own |
| A company's admin | A person who may also invite and remove teammates. The first person of a company is its admin | The same |

- **Only the owner makes a company,** with its first person, who is its admin. There is no page where a
  stranger makes one: such a page would let anybody write to the database and use up what is free.
  *Proposed; his words "joins or makes it" could also mean a client making their own.*
- **An invitation is a code.** Whoever invites types the teammate's name and gets a one-time code, shown
  once, with a link that carries it. They hand it over themselves. Nothing is mailed.
- **Seats.** The owner sets how many people a company may have. People who were invited and have not yet
  signed in count. No invitation goes past the number, also when two arrive at the same moment: the
  count and the new person are one transaction that locks the company's row. *Proposed: 3 seats to start.*
- **Removing a person** ends their sessions at once and voids their unused codes. What they answered and
  wrote stays with the company, under their name.
- **A company always keeps an admin.** An admin can make a teammate an admin as well, and the last admin
  can neither be removed nor step down. The owner can change who is admin. *Proposed.*
- **The owner oversees every company:** sets its seats, sees who was invited, who joined and when each was
  last there, invites and removes anybody, and can switch a company off. Off ends every session of that
  company and refuses its codes; its data stays. *"Switch off" and "last there" are proposed; his words
  were "a max seat count and so on".*

## Sign-in

No mail, no password for clients, no sign-up page.

**A person, with a code:**

1. Somebody who may invite them does so and gets the code: 28 letters and digits. 20 are random (100
   bits, from the function's cryptographic source), 2 say the day it runs out, and 6 are a tag over the
   rest, made with the key. The server keeps only the code's SHA-256 hash.
2. The code reaches the person by hand: a text, a call. The link that carries it holds it after a `#`,
   which a browser sends to no server. The page takes it out of the address at once and puts it in the
   field; the person presses "Sign in" themselves.
3. The person opens `/portal/sign-in` and gives the code. It works once and runs out after 7 days. **A
   new code for a person voids that person's older unused ones.**
4. The server starts a session: a random value of 32 bytes, the day it runs out and a tag, in a cookie
   that scripts cannot read (`__Host-` name, `HttpOnly`, `Secure`, `SameSite=Lax`). The database keeps
   only its hash, and which code it came from.
5. The page then says which company the person is in and under what name, on every page of the portal.
6. A session lasts up to 60 days on that browser. Its cookie is good for 7 days and is renewed as it is
   used. "Sign out" ends it on the server; "Sign out everywhere" ends all of that person's. A person has
   at most five sessions. For another device, or after 60 days, an admin or the owner makes that person
   a new code.

**The owner, with the owner key:**

1. The owner opens `/portal/sign-in` and gives the passphrase he pasted at Netlify. The function compares
   it with its setting, in constant time, without asking the database.
2. His session is a cookie of the same kind, for 14 days, that says "owner" inside its tagged value, and
   a row in the database. "Sign out everywhere" ends all of his.
3. **Before the tables exist** there can be no row. The tagged cookie alone opens one address,
   `owner/database`, which sets the tables up. Every other address needs the row as well.
4. **The heavy acts ask for the key again:** the export of everything, deleting a company's data, and
   updating the database. A phone left unlocked does not give those.
5. **The big lever is a new database password.** Resetting it at Neon and pasting the new address at
   Netlify voids every cookie and every unused code, for everybody, after the next build: their tags no
   longer match. It also shuts out every older copy of the site, which still holds the old address.
   Changing the owner key alone is not enough, for that reason.

### No query for a stranger

Every code and every cookie carries a tag that only the server can make: a keyed hash, with a key derived
from the random password in `PORTAL_DATABASE_URL`. The function checks the tag and the day inside it
first. A made-up or run-out code or cookie fails there and never reaches the database, so nobody who was
never let in can keep the database awake. The owner's sign-in asks the database nothing either.

Two things this does not cover, both small. A code's tag is 30 bits, so about one made-up code in a
billion passes the check and costs one statement, which finds nothing. And a real code that is already
used or void still has a good tag: typing it again costs a statement each time, until its week is over.

Somebody who *was* let in and is then removed still holds a cookie with a good tag. It is refused, but
each try costs a query, until its 7 days are over. That is at most 42 CU-hours of the month's 100. The
new database password ends it at once.

| Rule | How |
|---|---|
| A code works once | One statement marks it used and gives back whose it was. A second use finds nothing |
| A wrong code, a used one and a run-out one read the same | "That code did not work." Nothing says whether it ever existed |
| Nobody signs themselves up | Only the owner or a company's admin makes a code. There is no page for it |
| A code or a session is never written down by the server | Not in a log, an address, an error, or a reply after the first |
| Signing in gives a fresh session | Whatever cookie came with the request is ignored and replaced |
| A removed person, or a company switched off, is out at once | Every request reads the session together with its person and company. One of them gone: "not signed in" |
| A removed or demoted admin leaves nothing behind | Every unused code that person made is voided with them. The owner sees who invited whom, and which sessions came from whose codes, with "End" beside each |
| Who wrote something is shown from the role, not the name | A message or a change by the owner carries the owner's mark from the server. A person named "XYIAN" by an admin does not get it |

A password was the owner's choice of 2026-12-30 for a portal with no server. His answer of 2026-12-31 is a
code, so the server keeps no client's password and has none to lose.

## Who may see and change what

| | A teammate | The company's admin | The owner |
|---|---|---|---|
| Their company's projects, with the state | Sees | Sees | Sees all; makes them, sets the state and a note |
| Forms sent to their company | Answers | Answers | Sees all; writes and sends them |
| Their company's answers | Sees, gives, changes | The same | Sees and changes all. A change by the owner is marked as his |
| Their company's messages | Sees, replies | The same | Sees all; writes to any company |
| Their company's team list | Sees names and who is admin | Also invites, makes a new code, removes, makes an admin | The same for every company; sets seats; switches a company off |
| Another company | Nothing. It reads as "not found" | Nothing | |
| Codes | Types their own | Makes them for their company; sees one once | Makes them for anybody; sees one once |

- **Who is asking comes from the session, never from the request.** A request may name a form, a project
  or a person. The server looks it up *together with* the session's company: one statement, both
  conditions.
- **Somebody else's thing and a thing that does not exist read the same:** "not found".
- **All SQL lives in one module.** Every function in it takes who is asking as its first value. A handler
  cannot run SQL any other way, and a review reads one file.
- **Changing requests are checked twice more:** they must come from the site's own origin, and they must
  be JSON.
- **Nothing is cached:** every reply says `no-store`.
- **Typed text is text.** It is stored as text and shown as text. No portal page puts markup it was given
  into the page; a lint rule and a test hold that. The server checks every answer as the browser store
  does: a known question, a known choice, within the length limit.
- **No analytics and no outside script on a portal page** in this way of running. Today the site's layout
  loads Google's tag on every page; a script from elsewhere on the owner's dashboard could do whatever he
  can. The portal's pages get a layout of their own, and a content policy that names no outside host.
  The owner's answer of 2026-12-31.
- **The export is a download,** sent as an attachment and as plain text, never shown as a page.
- **Logs hold no name, answer, code or session:** an event's word and its outcome. Of a database error,
  only its code, because its text can quote what was typed.
- **Every change to a team locks the company's row:** inviting, removing, making or unmaking an admin. Two
  admins cannot unmake each other at the same moment and leave none.
- **A failed statement says its code and nothing else.** A database's own error can quote the values it
  was given or the row it refused, and an error nobody catches may be logged whole.
- **Two limits are loose when requests arrive at the same moment,** and that is accepted: a person can
  briefly hold six sessions in place of five, and a company can pass its day's share by as many requests
  as were in flight. One code still works once, and one answer still gets one new version.
- **Row-level security in Postgres is not used.** At this size, tests with two companies over every
  function of the SQL module do that work. The function connects as the project's one role.

## Data model

One Postgres database. Every table's name starts with `portal_`.

| Table | Holds | Notes |
|---|---|---|
| `portal_meta` | The version of this layout | The dashboard says so when the database is a step behind the code, and the owner updates it there |
| `portal_company` | An id, a name, the seats, when made, when switched off | From slice 3 also its profile: [main info and links](#a-companys-main-info-and-links), one value |
| `portal_person` | An id, their company, the name shown, whether an admin, when invited, when joined, when last there, when removed | No address and no phone number. The portal mails nobody, so it keeps none |
| `portal_code` | The hash of a code, whose it is, when made, by whom, when it runs out, when used | Never the code. Always a person's: the owner has none |
| `portal_session` | The hash of a session, a role (`owner` or `person`), whose it is, the code it came from, when made, when it runs out | Signing out deletes the row |
| `portal_project` | An id, its company, a name, a state, a note, when changed | The "HUD": one row a project |
| `portal_form` | An id, its project, a title, the questions, when sent | The questions are the `Intake` shape of slice 1: typed answers and choices. A draft until sent |
| `portal_answer` | A form, a question, a version number, the value, when given, by whom and in which role | **Rows are added, never changed.** The newest version of a question is its answer, and the older ones stay as its history. Two rows cannot have the same version |
| `portal_message` | An id, its project, from whom and in which role, the text, when sent, when seen | |

- **A session's role and its person agree by a rule in the table:** an owner's session names no person, a
  person's session names one. A row that breaks the rule cannot be stored, so a missing person can never
  read as the owner.
- **Deleting goes downward only:** a company takes its people, projects, forms, answers, messages, codes
  and sessions with it. Nothing is ever set to empty in place of a deleted row.
- **A change does not overwrite silently.** Saving an answer says which version it was looking at. If
  somebody else changed it meanwhile, the server refuses, and the page shows the newer answer.
- **A project's state** is one of: `intake`, `design`, `build`, `review`, `live`, `paused`. The words are
  a proposal; they are one list in one file.
- **The first form of a project** is a copy of the website intake of slice 1. Forms the owner writes for
  one company live only in the database, never in this repo.
- **Ids are random** (`uuid`), so one cannot be guessed from another.
- **The layout is one file of SQL in the repo.** The owner's dashboard runs it: "Set up the database" on
  the first day, "Update the database" if a later slice adds to it. It can be run twice without harm.
- **"Forget my answers" is not on a page in this way of running.** Answers belong to the company. Deleting
  a company's data is the owner's act, on their request, and the dashboard makes him download the backup
  first.
- **One person's data can be taken out without deleting the company:** the owner can blank a person's
  name, and blank the value of an answer in every version.
- **The backup is everything but codes and sessions,** as one JSON file, and it can be put back: a test
  restores it into an empty database and compares. Neon's free plan itself goes back only 6 hours. The
  dashboard asks for a fresh backup before it updates the database.
- **A company can add only so much a day:** a number of answers and messages, held in the function. One
  person cannot fill the 1 GB that all companies share.

## The handlers

All under `/api/portal/`.

| Address | Who | Does |
|---|---|---|
| `session` | Anybody | `POST` trades a code, or the owner key, for a session. `GET` says who is signed in. `DELETE` signs out |
| `mine` | A person | Their company's projects, forms, answers and messages |
| `answers` | A person, the owner | Adds one answer to one form |
| `messages` | A person, the owner | Writes a message; marks messages seen |
| `team` | A person | `GET`: the team list. The rest, for an admin only: invite, new code, remove, make an admin |
| `owner/companies` | The owner | Lists and makes companies; sets seats; switches one off; everything `team` does, for any company |
| `owner/projects` | The owner | Makes a project; sets its state and note |
| `owner/forms` | The owner | Writes a form and sends it |
| `owner/export` | The owner | One company's answers as the Markdown and JSON files of slice 1. With the key given again: the backup of everything, and putting one back |
| `owner/database` | The owner | Says whether the layout matches; sets it up. With the key given again: updates it |

The pages keep talking to `PortalStore` and `PortalAuth`. A third store calls these addresses and passes
the tests that the stand-in stores pass. Sign-in by code is `CodeAuth`: a code in place of an address and
a password, with the same `client` and `signOut` as `PortalAuth`.

### What every address checks first

In this order, and the same for all of them. Nothing before the last step opens a connection.

1. **Is the portal built in?** Without both switches in the build the address answers 404, as if it were
   not there. The switches are read when the site is built; a setting at run time cannot turn them on.
2. **Is this the live address?** The request's host must be the site's own, `xyian.com`. Any other
   host, an older deploy's own address among them, gets the same 404.
3. **Are both server settings there?** If not: 503, "unavailable".
4. **For anything that changes something** (`POST`, `DELETE`): the request must come from the site's own
   pages (its `Origin` is the site's, and a browser that says where a request came from says "same
   origin"), or it gets 403. A body must be JSON, no longer than 40,000 bytes, and an object.
5. **Who is asking?** By the cookie and nothing else. Its tag and its day are checked before the
   database is asked anything. Two cookies of the portal's name are no cookie, and a name padded with
   anything but a plain space or tab is another name: a browser holds such a name to none of the rules
   that keep a subdomain from setting the portal's cookie.

- **Every reply says `Cache-Control: no-store`** and is JSON.
- **A reply never says why something failed inside.** A statement the database refused is logged by its
  five-character code and answered with 503; anything else unexpected is logged by its kind and answered
  with 500.
- **One time for a whole request.** All the statements of one request share 8 seconds, so that the
  function can still answer. See "A reply that never came" below.
- **A cookie that no longer counts is taken away,** by whichever address finds it so. Two exceptions.
  While the database has no tables, no cookie is taken away: the owner's first cookie is from before
  them, and it is what opens their setup. And signing out takes the cookie away even when the database
  cannot be reached; the reply is still 503, because the session's row is then still there until it
  runs out.
- **Next answers two things itself, before any of this:** `OPTIONS` (204 and the list of methods) and a
  method an address does not have (405). None of the portal's code runs for them, on any host and in any
  build.
- **In a build, no browser script can reach this code.** Every file of it begins with `server-only`,
  which makes Next refuse the build. The lint rule says the same earlier and in plainer words, and the
  real-build check looks through the browser's scripts for the server's words.
- **For runs on the developer's own machine and in the tests,** one more setting, `PORTAL_HOST`, names the
  host to serve in place of `xyian.com`. It is accepted only when it names this machine (`localhost` or
  `127.0.0.1`, with a port), so it can never open an older deploy's address. On such a host the cookie
  has a plain name and no `Secure`, because not every browser keeps a `Secure` cookie on `http://localhost`.

### What the first three addresses answer

| Request | Answers |
|---|---|
| `GET session` | 200 with who is signed in: a person's name, their company's name and whether they are its admin, or nobody. No ids. A cookie that no longer counts is taken away |
| `POST session` with `{ "code": … }` | 200 and the cookie, or 401 "refused". The reply is the same whatever was wrong with the code |
| `DELETE session` | 200, and `ended`: whether the cookie named a session. Its row is then removed. The cookie is taken away |
| `GET mine` | 200 with the company's projects, forms and newest answers. 401 for nobody, 403 for the owner |
| `POST answers` with `{ "form", "question", "seen", "value" }` | 200 with the new version. 401 for nobody. 404: no such form for this person. 409: somebody changed the answer since `seen`. 422 with the reason in words: the answer does not fit the question. 429: the company's day is full |

#### A reply that never came

Stopping a statement at the request's time ends the wait, not always the statement. Two things follow,
and the pages in the next pull request are written for both:

- **A code can be spent without its session arriving.** The first try answers 503 and the second 401.
  The sign-in page then says to ask for a new code, not only that this one failed.
- **An answer can be kept without its reply arriving.** The next try answers 409, "somebody changed
  it", and the page shows what is kept.

A page also waits for its own earlier requests to end before it signs somebody in: a late reply that
takes a dead cookie away would otherwise take the new one.

#### The browser's side

One small module sends the requests and one signs in with them. No page shows it yet.

- **A request waits 15 seconds,** longer than the server's 8, and is then dropped. A dropped request can
  no longer set or take a cookie.
- **Signing in and signing out go alone:** each waits for every earlier request to end, and later ones
  wait for it. A late reply cannot then set or take the cookie behind their back.
- **Offline sends nothing:** the code is not spent, and the page can say why.

| What came back to a code | Signing in says |
|---|---|
| 200 and `ok` | `in` |
| 401, and every earlier try of this code had a reply | `refused` |
| 401, after a try of the same code that got no reply, a 500 or a 503 | `new-code`: it may be spent, so ask for another |
| No reply, a 500, a 503, or anything not understood, where the browser had nobody just before and now names somebody: the cookie had arrived | `in` |
| The same in any other case: somebody was already signed in, or it could not be asked | `unavailable` |
| The browser says it is offline | `offline` |

A code typed with other spaces, dashes or capitals is the same code: the browser and the server tidy it
with one function. After `unavailable`, the page with codes (slice 3) asks who is signed in again and names whoever
is, so that it never suggests that nobody is.

| Asking or ending | Resolves | Rejects |
|---|---|---|
| Who is signed in | A person's name, company and whether they are its admin; or nobody | Anything else, no reply included: `null` is only ever an answer |
| Sign out | 200, `ok` and `ended` | Anything else. The server may have dropped the cookie and still not ended the session |

**A sign-out that ended nothing rejects with `SessionMayRemain`**: a second try after a failed one, from
this tab or any other, finds the cookie gone and cannot end the session. It never reports success. Two
presses at once are one sign-out. The page with codes (slice 3) then says that this device is signed out
and that the server could not confirm the end of the session.

The owner's session reads as nobody here. His pages come with their own slice.

#### The page with codes

In a build with `codes`, `/portal/sign-in` shows it. The portal's other pages ask who is signed in, and
show that person's name, "Sign out" and "The portal is not available right now." until the answers are
kept on the server. Its words are the ones drawn for the owner.

Those pages are hidden in the browser, and the built files still carry their own words, which are public in this repo.
So nothing that belongs to a client is ever drawn into a page on the server or at build time: a page
asks for it after sign-in, and the server checks who asks.

| When | The page |
|---|---|
| Nobody is signed in, or it cannot be asked | One field, "Your code", and one button |
| A link carried a code, as `/portal/sign-in#code=…` | Has it in the field. The person presses "Sign in" |
| Somebody is signed in already | Opens the portal |
| The button, with nothing typed | Asks for the code and sends nothing |
| A try is under way | Says so. The button does nothing more, and the field cannot be changed |
| `refused`, `new-code` | Says so under the field, marks the field, and puts the keyboard there. Names whoever is signed in, if somebody is |
| `unavailable` | Says so. Names whoever is signed in, if somebody is, with a way to the portal |
| `offline` | Says that nothing was sent |
| Signed out | Says so in place of the form, with "Sign in again". The keyboard is at its heading |
| Signed out, but the server could not confirm it | The same, and says that |

**A code in a link is taken out of the address by a script in the `<head>`,** before any other script
of the page runs: the site's analytics reads addresses. It holds the code in memory for the page, which
takes it once. A reply that arrives after the person has left the sign-in page moves them nowhere.

What was typed stays in the field after every try that fails. "Signed out" is said only when sign-in
answered that nobody is here. One set of requests serves every page, so that a late sign-out cannot take
away the session of a sign-in that follows it.

#### Accepted, and why

- **A used code and a made-up one can be told apart by time,** and with the database down by 503 against
  401. Both tell something only to somebody who already holds a real code.
- **A link on another site that opens `session` in a tab** carries the cookie, as any link to this site
  does. It can renew the cookie and note that the person was seen. It cannot go past the session's
  end, sign anybody in or out, or read the reply.

The owner's key is not taken at `session` yet. It comes with the owner's pages in slice 3, so that no
address accepts it before there is a page that needs it.

## Limits, and what they protect

| Limit | Where | Protects |
|---|---|---|
| The tag on every code and cookie | In the function, before any query | The database's free hours: a stranger never wakes it |
| Requests to `/api/portal/*` from one address | At Netlify's edge, by a rule in `netlify.toml`, before the function runs. Netlify's page: every plan has rules in code, two a project on the free and older plans | The site's function calls |
| The length of an answer, a message, a name; the seats of a company; what a company adds in a day | In the function and in the table | The 1 GB |
| The day inside every code and cookie | In the function, before any query | The free hours, against somebody who was let in and then removed |
| The database's size fixed at the smallest | A setting of the Neon project, in the setup steps | The free hours, if somebody who *is* signed in works it hard |

- **There is no counter of wrong tries.** A code has 100 random bits and a tag, so guessing one is out of
  reach, and a counter would write to the database for every stranger and lock out people who share an
  address.
- **To be tried in slice 2:** that Netlify's rule applies to a Next.js route handler's address.

## The seam for mail

When the owner sends a message or a form, the server calls one function, `tell(company, what)`. Today it
does nothing: the message waits in the portal and the owner tells the people himself. A mail sender would
plug in there, and would add an address to `portal_person`. That is "B", for later, and it needs a mail
vendor, DNS records and the owner's yes to its cost.

## The pages

| Address | For | Shows |
|---|---|---|
| `/portal/sign-in` | Anybody | One field: a code, or the owner key. A link that carries a code fills it in |
| `/portal` | A person | What is waiting: messages not yet seen, forms not yet answered. Then the projects with their state |
| `/portal/forms/…` | A person | One form, a question at a time: the page of slice 1 |
| `/portal/decisions` | A person | Every form with its answers and who gave each; "Change"; the download and "Send by email" |
| `/portal/messages` | A person | The messages of their company's projects, and a field to reply |
| The portal's menu, "Team" | A person | Opens the team list: names, who is admin, seats used. An admin also sees "Invite a teammate" and, on each teammate, "New code", "Remove" and "Make admin" |
| `/portal/owner` | The owner | Every company and project, with a state each, what is unanswered and what is unseen |
| `/portal/owner/companies/…` | The owner | One company: seats, team, projects, answers with "Change", messages, "Send a form", the export |

Somebody who is not the owner gets "not found" at every owner's address, signed in or not.

### The sign-in screens

The owner picked the look on 2027-01-01 from five stills: **the starfield.** A dark glass card in the
middle of the screen, with stars rushing out from behind it. Whatever the state, the page is that card:

- **The card holds,** from the top: the XYIAN mark with no background behind it, the heading, one line,
  the field with its label, the button across the card in the accent color, and one small line. It is at
  most 28rem wide.
- **The stars are the owner's own star warp,** from his site: they rush for 2.6 seconds and then hold
  still, with short streaks. Nothing moves next to the words after that. With motion switched off the
  still picture is there from the start. They are decoration: a screen reader does not meet them.
- **The words stay readable over any star:** the card is nearly solid, so text has the AA contrast of the
  accessibility rules even with a bright streak behind it.
- **The stars are drawn by the site's own code** ([effects](../src/effects/README.md)), with no package
  and no picture file.
- **Three states are designed, not one:** signing in, a code that did not work, and signed out.
- **One field and one button.** The code is pasted or typed. Nothing else is asked.
- **A code that did not work is said beside the field,** and the field is marked as wrong. The words are
  the same whatever was wrong with the code.
- **Signed out says so,** with one way back in, and the keyboard is at its heading.
- **Phone first,** at the [four sizes](#phone-first). Every control is at least 44px, and nothing needs a
  hover.
- **Tests that fail first:** no sideways scroll at 375, 768, 1280 and 2560; the field and the button in
  view on a phone with no scrolling; every control at least 44px; the accessibility check on all three
  states; the wrong field marked for a screen reader.

The demo password sign-in goes when sign-in by code works: its page, its stand-in and its build value.
The browser tests then sign in by code against the test database.

### Phone first

The owner, 2026-12-31: "make sure its mobile first designed as most will likely be using mobile". His own
dashboard is used on a phone too.

- **Each screen is designed and built at 390px wide first,** then checked at 375 and 412, then widened.
- **Four sizes, from the phone up,** each designed for and each checked. The owner repeated it the same
  day.

  | Size | Checked at | What changes there |
  |---|---|---|
  | Phone | 390, with 375 and 412 | One column. Cards and lists, no tables. The main action within a thumb's reach |
  | Tablet | 768 | Two columns where two things belong side by side. Still touch: 44px controls, no hover |
  | Desktop | 1280 | The dashboard's parts side by side, in the same order. A table may be a table here |
  | Ultrawide | 2560 | The page keeps a greatest width and stays in the middle. No line of text runs the width of the screen, and nothing is stretched to fill it |
- **A control is at least 44px in both directions,** and nothing needs a hover.
- **A form works with the on-screen keyboard open:** the field being typed in and its button stay in view.
- **The owner's dashboard and the team list are cards or a list on a phone,** never a wide table squeezed.
  What is used most sits where a thumb reaches it.
- **Tests that can fail:** no sideways scroll at 375; every control at least 44px; the team list and the
  dashboard's main actions reachable at 375 without scrolling sideways. At each of the four sizes: no
  sideways scroll, nothing cut off or laid over something else, and the accessibility check. At 2560: the
  page's content is no wider than its greatest width, and a paragraph's line stays within a readable
  length.
- **In pictures of the work, the phone comes first.**

The pages built so far were tested for controls of at least 24px, and for no sideways scroll from 320px
up. Measuring them against 44px, and mending what falls short, is its own small pull request.

## Starter parts

The owner, 2026-12-31, asked for "starter components and tempalte dashabord stuff", shaped by what his
first two clients still owe. Their real lists are private notes outside this repo. What is here is
generic: kinds of question, and made-up sample content. A company's real questions are data. The owner
types them into his dashboard, and they live in the database, never in a commit, a test or a picture.

Three such lists were read on 2026-12-31. One is of a company that starts with nothing answered at all.
Between them they hold about 100 open questions. All eight kinds below are used, and all three ask for
the same things around a question, which are set out under [Around a question](#around-a-question). All
three also put the parts in the same order of use: forms first, then files, then the tracker, and
messages last.

### The kinds of question

| Kind | The person sees | Kept as | Checked | State |
|---|---|---|---|---|
| Short text | One line | The text | Its length | Built, slice 1 |
| Long text | Several lines, with how much is left | The text | Its length | Built, slice 1 |
| One of several | Radio buttons | The choice's id | A known choice | Built, slice 1 |
| Several of several | Checkboxes | The chosen ids, in the question's order | Known choices, each once; at least and at most so many, if the question says | Planned |
| Yes or no | Two radio buttons | `yes` or `no` | One of the two | Planned |
| Link | One line, with the phone's keyboard for addresses | The address | Starts with `https://` or `http://`, has a host, within the length. Nothing else is taken, so no address can run a script | Planned |
| Date | The browser's own date field | `2027-01-31` | A real day, within the earliest and latest the question gives | Planned |
| Picture | Add, replace, remove | | | After forms, before messages: [#146](https://github.com/XYIAN/xyian-nextjs/issues/146) |

- **A kind is one small set of things, and adding one touches no page:** what a question of that kind
  holds, its field, its check, and how its answer reads on "Your decisions", in the two downloads and in
  the mail.
- **One check, used twice.** The same function checks an answer in the browser, for the person's sake, and
  on the server, which does not rely on the browser.
- **An answer is always text in the store.** The kind says how to read it. A kind the code does not know
  is shown as "This question cannot be shown here." and never guessed at.
- **A link is shown as a link only where it is safe:** with its address in full as the words, opening in a
  new tab, and telling the other site nothing about where the click came from.
- **Each kind works by touch, keyboard and screen reader:** a named group, controls of at least 44px, the
  field in view with the on-screen keyboard open, and its mistakes said in words beside it.
- **Tests that fail first, a kind:** it keeps what it was given and gives it back; it refuses what its
  check refuses, in the browser and on the server alike; it reads the same in the page, the downloads and
  the mail; and the browser tests answer it by keyboard and by touch at 375px.

### Around a question

What the kinds alone do not cover. Every line here came up in at least two of the three lists.

| What | How it works | Kept as |
|---|---|---|
| "Not sure yet" and "Leave this out" | Two answers of their own, beside the question's field, on every question. "Leave this out" is also how a person says "I don't have one" | A state on the answer: `given`, `unsure`, `left out`. Nothing kept means not answered yet, and is never read as a no |
| A note beside an answer | A few words under any answer, also under a choice or a yes | Text, with the same version |
| A question asked only after a certain answer | A question may name another question and the answer that brings it up. Until then it is not shown and not counted as open | Two fields on the question |
| A question asked once for each choice | "For each one you picked: its price." The question names a several-of-several question, and is asked again for each choice picked | One answer for each choice |
| A list that grows | A question may be a small set of fields, answered as many times as the person likes: "Add another". On a phone each entry is a card, never a table row. In the list of a company that starts with nothing, this is most of the work: one thing offered, with its price and its length, in one entry | One answer for each entry, in order |
| A form that stays open | A form may be answered again whenever something changes, and is never finished. Each change is a new version and a task for the owner | A field on the form |
| Something to look at beside a choice | A choice may carry a link, shown as a link under the same rules as a link answer | A field on the choice |
| "Only for the owner" | A mark the person sets on one answer: use it, but do not put it on my site | A flag on the answer, shown wherever the answer is |
| Short sets | A form holds five to seven questions, the most important first. Each answer is saved by itself, so a person can answer one on a phone and stop | The order of the questions |
| Who answered, and when | Shown beside each answer to the company and to the owner | Already in every version of an answer |
| A comment on one question | A message may point at one question, and is then shown beside it as well as under Messages | A field on the message |
| What became of an answer | The owner marks an answer as used. A new or changed answer changes no site by itself: it is a task for the owner | A mark on the answer, by the owner |

- **These come with the forms slice,** and none is in the three kinds built so far. The data model holds
  them as fields of a question and of an answer, with no new table.
- **Taking back a yes cannot wait.** When a person changes a yes to a no, the change goes to the top of
  what is waiting for the owner, above everything else.
- **Pictures come right after forms and before messages** (the owner, 2026-12-31). All three lists name
  them as the part that would help second most. A picture carries more than a file: where it should go, who can be recognized in it, whether
  each of them agreed, and who took it. That is kept with the picture, and no answer counts as no. Whose
  yes it was is kept too, because being allowed to answer is not being allowed to agree for someone else.
  The file as it was sent is never public.
- **Tests that fail first, around a question:** "not sure yet" is not counted as answered and not as a no;
  a question that waits for another one is not shown, not counted and not in the downloads until its
  answer comes; a question asked for each choice loses the answers of a choice that is taken back, in the
  page and the downloads, and keeps them in the history; an entry of a growing list can be added, changed
  and removed by keyboard and by touch at 375px; an answer marked "only for the owner" carries its mark
  into both downloads and the mail.

### The dashboard a new company starts with

On a phone, from the top. Wider screens put the same parts side by side, in the same order.

| # | Part | Shows | When there is nothing |
|---|---|---|---|
| 1 | What is owed | The forms not yet finished, each with how many questions are open, and the newest message not yet seen | "Nothing is waiting for you." |
| 2 | Messages | The latest few, newest first, and a way to all of them | "No messages yet." |
| 3 | Projects | Each project with its state in words, the owner's note, a link to the site when it has one, three short lists (waiting for you, being made, ready to look at), and how many questions are still open: an honest number for how far along it is | "No project yet." |
| 4 | Past answers | The forms already answered, each leading to "Your decisions" | "Nothing answered yet." |

- **What somebody has to do comes first.** The rest is for looking things up.
- **The order is fixed, and it is one list in one file.** The owner, 2026-12-31, asked whether people
  should be able to rearrange the parts: "Fixed order for now (Recommended)". Because the order is one
  list, moving parts with up and down buttons can be added later without rework. Dragging is not planned.
- **What a company still owes is its first real use.** The owner enters the open questions of a project
  as that company's first forms, in his dashboard. From then on they are answered in the portal, and an
  answer becomes a task for him. Nothing of it is typed into this repo.
- **A new company starts with the website intake of slice 1** as its first form, unless the owner picks
  otherwise. The starter forms in this repo are generic and made up.
- **The owner's own dashboard** follows the same order across all companies: what is waiting for *him*
  first (replies not yet seen, forms come back), then the companies with their projects. Each company
  shows how many answers are new since he last looked: "3 new answers". Both lists name that count as the
  most useful single thing.
- **A company that starts with nothing** is the third test: every part shows its empty state, the first
  form is the only thing owed, and nothing on the page looks broken or unfinished.

## A look at the company's site

The owner, 2026-12-31: "if the client has a wbsite we can have a iframe preview or simialr potentially".
A later slice of its own. It changes nothing before it.

**What it shows: the live site only.** A version still being worked on has no address today, because
the hosts make no preview builds. Showing one would mean switching those on, which is the owner's choice
and is not planned here. Until then "ready to look at" in the tracker is words and a link.

**The owner's answer, 2026-12-31: the third way below.** The picture first, and the live site on a tap
where that site allows it. Nothing of a company's site is shown before that company has answered its
first interview.

| Way | What the person gets | What it needs | On a phone |
|---|---|---|---|
| A picture that links out | The site's own share picture, the one a link shows in a text message, with the address and "Open the site" | Nothing in the company's site. The picture is a designed card, not the page as it is today | Light: one picture, loaded late |
| A live frame | The real site, scrolling inside the dashboard | A change of headers in each company's site, naming this site alone as allowed to frame it. Without it the browser shows an empty box | Heavy: a whole second site loads and runs, and one scrolling page sits inside another |
| The picture first, the frame on a tap | The picture, and "Look at it here" where the site allows it | The same header line, site by site. A site without it keeps the picture and the link | Light until the person asks |

Whichever is chosen:

- **Not before the interview is answered.** The owner, 2026-12-31: "we won't show ... any of the
  existing stuff, so that way it has a unbiased and uncluttered answer". A form can be marked as a
  company's interview. While one is open (a question of it has no answer, and the owner has not closed
  it), the server gives that company's pages no site address at all, in whichever way the look is
  built. A page cannot then show one by mistake. The owner still sees the address on his own dashboard.
- **The address is the owner's, never a person's.** He types it for a project; it must be `https://` with
  a host. A company cannot make the owner's dashboard load an address of its choosing.
- **The frame is shut in:** it may run its own scripts and nothing else. It cannot move the page around
  it, open windows, send forms or ask for the camera, the microphone or the place. It has a title for
  screen readers, loads only when in view or asked for, and always has the plain link beside it.
- **This site's own rule changes on portal pages only:** today no page here may show a frame or a picture
  from another site. The portal's pages would allow pictures and frames over `https://`, and every other
  page stays as it is. No company's address is written into this repo.
- **The header change in a company's site** is that site's own change, made in its own repo. The sites
  made from the owner's template refuse every frame today, with two headers. One of them can only say
  "nobody" or "this site itself", so it goes; the other then names this site alone, never "any site".
  Checked on one such site on 2026-12-31: both headers are there.
- **Tests that fail first:** a company with an open interview gets no site address from the server, and
  gets it once every question is answered or the owner closes the interview; an address that is not
  `https://` is refused on the server; a person cannot set or change it; the frame's permissions are exactly the ones above; with the frame refused by the
  other site, the picture and the link still show; and no sideways scroll at 375px with the frame open.

## A company's main info and links

The owner, 2026-12-31: "each client could have a single json object that stores the main info and links".
Issue [#172](https://github.com/XYIAN/xyian-nextjs/issues/172).

Each company has **one object**, its profile. It has two parts and a version:

```json
{
    "version": 1,
    "info": {
        "name": "Example Bakery",
        "line": "Fresh bread every morning",
        "site": "https://bakery.example",
        "place": "12 Example Street"
    },
    "links": [
        { "id": "book", "label": "Book a table", "url": "https://bakery.example/book", "kind": "booking", "confirmed": true },
        { "id": "photos", "label": "Photos", "url": "https://photos.example/bakery", "kind": "social", "confirmed": false }
    ]
}
```

| Part | Is | Rules |
|---|---|---|
| `info` | The main info: the few facts about the business that are the same wherever they appear | `name` (1 to 80 characters), and optionally `line` (a short line under the name, up to 160), `site` (an `https://` address) and `place` (up to 200). Only what the business already shows in public. No person's address, phone or mail: the portal keeps none |
| `links` | The links, in the order they are shown | Up to 40. Each has an `id` (as a question's id), a `label` (1 to 80), a `url`, a `kind` and whether it is confirmed |

- **The list is called `links`.** Each entry is more than an address: it has a label, a kind and a mark.
  `urls` would promise bare addresses, and `saved_urls` says where they are kept, not what they are.
- **A `url` is `https://`, `mailto:` or `tel:`, and nothing else.** No `javascript:`, no `data:`, no name
  and password inside it, at most 2,000 characters. It is read as an address by the server, not matched
  by eye. A page shows it as a link's target and never as markup.
- **A `kind` picks the icon:** `site`, `booking`, `shop`, `social`, `review`, `contact` or `other`. The
  words are a proposal; they are one list in one file.
- **The order is the list's own.** There is no drag yet. Keeping the order as one list means it can be
  rearranged later without changing the shape, as the owner chose for the dashboard.
- **It is stored whole,** as one value on the company's row. A change says which version it was looking
  at, as an answer does, and is refused if somebody else changed it meanwhile.
- **Typed text is text,** here as everywhere in the portal.

### A link is the owner's guess until the company says it is theirs

The owner often knows a company's links before the company has signed in: from its site, or from a
search. Some of those will be wrong, or somebody else's with the same name.

- **Only the server sets `confirmed`.** What a request says about it is ignored.
- **A link the owner adds starts not confirmed.** A link that a person of the company adds is confirmed
  at once: they typed it themselves.
- **In the company's portal, a link that is not confirmed asks:** "Is this yours?", with "Yes, it is
  ours" and "Not ours". "Not ours" removes it. Who answered, and when, is kept.
- **Changing a link's address makes it not confirmed again,** unless a person of the company changed it.
- **Nothing that is not confirmed leaves the portal.** Whatever reads the profile from outside gets
  `info` and the confirmed links, and cannot tell that there were others.

### How a company's own site could read it

A company's site may want to show the same links, for example on a links page. Three ways, cheapest
first. None is built in the slice that adds the profile; the owner picks when a site first wants it.

| Way | How | Cost |
|---|---|---|
| **A file, handed over** | The owner's dashboard downloads the confirmed part as a JSON file; whoever builds the site puts it in the site | Nothing runs. A change reaches the site at its next build |
| **Read when the site is built** | The site's build asks one address here for the confirmed part, with a read-only key of its own | One statement a build. A change reaches the site at its next build |
| **Read when the page is opened** | The page asks this site each time somebody opens it | The database would be woken by every visitor of somebody else's site, which the free hours do not cover. Ruled out unless the reply is kept at Netlify's edge for hours, and then a change takes hours to show |

A site that reads at build time needs its own content policy to allow nothing new: the file is part of
the site by the time a browser sees it.

### Who may see and change it

| | A teammate | The company's admin | The owner |
|---|---|---|---|
| The profile of their company | Sees it; says "ours" or "not ours" to a link | Also changes `info` and the links | Sees and changes every company's. What the owner adds starts not confirmed |
| Another company's | Nothing | Nothing | |

### Tests that fail first

- A person of one company never sees or changes another's profile.
- `confirmed` in a request is ignored: a link the owner adds is not confirmed, whatever was sent.
- A link's address that is not `https://`, `mailto:` or `tel:` is refused, and so is one with a name and
  password in it. The test tries `javascript:`, `data:`, a mixed-case scheme and leading spaces.
- What is given outside the portal holds no link that is not confirmed, and no trace of one.
- Two changes at once: the second is refused and nothing is lost.
- A profile with markup in a label shows it as text.

## Slices

Each is one pull request into `development`, behind the portal's flag, documents first and failing tests
before code.

| # | Issue | What | Shown by |
|---|---|---|---|
| 1 | [#162](https://github.com/XYIAN/xyian-nextjs/issues/162) | This plan, the data model, the setup steps | The documents |
| 2 | [#144](https://github.com/XYIAN/xyian-nextjs/issues/144), [#145](https://github.com/XYIAN/xyian-nextjs/issues/145) | A person signs in with a code, the owner with his key, and a company's answers are kept on the server: the layout file, the SQL module, `session`, `mine`, `answers`, the third store and sign-in, the portal's own layout without outside scripts, [the dashboard a company starts with](#the-dashboard-a-new-company-starts-with) | Two made-up companies in a test: each sees only its own |
| 3 | [#163](https://github.com/XYIAN/xyian-nextjs/issues/163) | The owner's dashboard: companies with seats, people, projects with a state each, a company's answers, changing them, codes, the export ([#147](https://github.com/XYIAN/xyian-nextjs/issues/147), the owner's half), setting up the database | Stills with made-up companies, phone first |
| 4 | [#165](https://github.com/XYIAN/xyian-nextjs/issues/165) | A company's team: the list in the menu, and the admin's invite, new code, remove and make admin | The same |
| 5 | [#164](https://github.com/XYIAN/xyian-nextjs/issues/164), [#146](https://github.com/XYIAN/xyian-nextjs/issues/146) | The owner sends a form or a message; it waits in the company's portal; a person answers. In three parts, in the order the owner chose: forms, with the [kinds of question](#the-kinds-of-question) beyond the three built and what goes [around a question](#around-a-question); then pictures; then messages | The same |
| 6 | | What is left: the privacy page's paragraph, deleting a company's data on request, the launch checks | |
| 7 | [#167](https://github.com/XYIAN/xyian-nextjs/issues/167) | [A look at the company's site](#a-look-at-the-companys-site): the picture first, the live site on a tap | Stills with a made-up site, phone first |
| 8 | [#172](https://github.com/XYIAN/xyian-nextjs/issues/172) | [A company's main info and links](#a-companys-main-info-and-links) as one object: the owner's side with the dashboard of slice 3, the company's "Is this yours?" with the team list of slice 4, and reading it from a company's site when a site first wants it | Stills with a made-up company, phone first |

Beside these, as small pull requests of their own: the pages built so far against the 44px rule.

**Slice 2 comes in three pull requests,** so that each can be read whole:

1. **Under the addresses:** the server's two settings, codes and cookies with their tags, the layout
   file, the SQL module, and signing in as functions. Nothing in it can be reached from a browser yet.
   The owner's two acts that the tests need are in it: making a company with its first person, and a
   project with its first form. Messages get their table in slice 5.
2. **The addresses:** `session`, `mine` and `answers` as above, and Neon's driver. A build with
   `codes` then answers at `/api/portal/`, while the pages still say "not available".
3. **The pages:** the third store and sign-in, the portal's own layout without outside scripts, the
   test database behind the browser tests, and the check that the release build holds none.

The second became two while it was being built, for the same reason as the first split. **The rule at
Netlify's edge** is not in either: it would switch a Netlify feature on, which is the owner's choice,
and it is asked separately.

**Pictures are no longer parked** ([#146](https://github.com/XYIAN/xyian-nextjs/issues/146)). The owner,
2026-12-31: right after forms, before messages. So slice 5 comes in this order, each part a pull request
of its own: the owner sends a form, with the kinds of question and what goes around one; then pictures;
then messages. Neon's free plan has 5 GB of file storage a project, so the storage costs nothing at this
size; what it would cost beyond that is put to the owner before the part is built. The work is not
small: checking a file by its content, removing location data, and links that run out.

**Still parked:**

- **A key for builders** (the other half of #147): a read-only key that lets an agent fetch a company's
  file. Until then the owner downloads the file from his dashboard.
- **Mail** ("B").

## Tests that fail first

Each of these is written before the code it holds, against the SQL module and the handlers, with made-up
companies:

- A teammate of one company never reads or changes anything of another: every function of the SQL module,
  and every handler.
- A plain teammate cannot invite, remove, make a code or make an admin.
- The seat limit holds when two invitations arrive at once.
- A removed person's session is refused on their next request; so is every session of a company switched
  off.
- A code works once; a used, a run-out and a made-up code read the same.
- A made-up or run-out code or cookie causes no query. The test counts the queries.
- Every `owner/*` handler refuses a request with no session, and one with a person's session.
- With no tables yet, the owner's cookie opens `owner/database` and nothing else.
- A new database address voids every cookie and unused code. A request to another host is refused.
- Removing or unmaking an admin voids the unused codes they made. A new code voids the person's older ones.
- Two admins unmaking each other at once leave one admin.
- An answer changed by two people at once is refused for the second, and nothing is lost.
- The backup, put back into an empty database, gives the same rows.
- The release build holds neither the test database nor a switch for it.

**Two engines for the tests.** The test database inside the process has one connection, so it cannot
prove anything about two requests at once. The tests marked "at once" run in CI against a real Postgres
that the CI job starts for itself, with no account and at no cost. Everything else runs on both.

## An independent read before each pull request

Slices 2 to 5 touch sign-in, the handlers or the rules above. Before each of their pull requests, a second
agent that did not write the code reads the change with one question: can anybody see or change what is
not theirs, or sign in without a code? Its findings, and what was done about each, go into the pull
request. This plan had the same read, twice; what each found, and what was changed, is in the plan's pull
request. The changes made after the second read have not been read again.

## Before a real person is let in

Letting the first people in is the owner's decision, after the release.

1. The owner has done the [setup](client-portal-setup.md), and the dashboard says the database matches.
2. No AI connector, agent or tool that is signed in to the owner's Neon or Netlify account can reach the
   portal's project or the site's secret settings. The owner's answer of 2026-12-31: any connector to
   the database account is signed in again for one named project that is not the portal's. He does that
   himself, and the setup steps say how to look.
3. What the owner's Netlify plan does when its included function calls are used up has been read.
4. The privacy page says what the portal keeps, where, for how long, and how to have it deleted.
5. The release, with the two switches in `netlify.toml`.
6. Proof from the live address: every `owner/*` handler refuses a request with no session and one with a
   person's session; a made-up code is refused. And from an older deploy's own address: every handler
   refuses.

## Open

- The names of a project's states.
- How long a company's data is kept after a project ends.
- Whether a second person is ever wanted on the owner's side. Today there is one owner key.
