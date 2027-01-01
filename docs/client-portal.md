# Client portal: design note

For the "Client portal" milestone: [#143](https://github.com/XYIAN/xyian-nextjs/issues/143) to
[#147](https://github.com/XYIAN/xyian-nextjs/issues/147). Today a new client answers our questions in a
shared document. The portal moves that onto xyian.com: a client signs in, answers the questions one at a
time, sees every decision on one page, changes any of them later, and adds pictures.

**Status:** planned on 2026-12-30. Slice 1 is built: the questions, "your decisions" and the download, on
a stand-in store. **For now the portal is built with no backend** (the owner, 2026-12-30): what is kept,
what is parked and what slice 2 adds is in [client-portal-sign-in.md](client-portal-sign-in.md). Slice 2c
follows his answers of 2026-12-31: the answers stay on the client's device until removed, and
"Your decisions" can forget them or send them by email. **A server is planned from 2026-12-31:** the owner
asked for a dashboard where he sends clients messages and forms, tracks their projects and reads and
changes their answers, and chose a database at Neon on its free plan with one-time codes, sign-in by
company with an admin for each, and phone-first screens. That plan is
[client-portal-server.md](client-portal-server.md); nothing of it is built or switched on. Every slice
stays off for visitors until the owner says launch.

This repo is public. No client's name, answer or picture is ever committed here. Every client in an
example or a test is made up.

## What it is for

1. **Save the client effort.** One question at a time, in plain words, on a phone or a desk.
2. **Keep decisions in one place.** A client can read what they decided and change it, without asking us.
3. **Hand the answers on.** Whoever builds the client's site gets the answers as one file.

## Decided already

| Question | Decision |
|---|---|
| How to start | A small slice first, more talk as it grows, and GitHub issues to track it (the owner, 2026-12-30) |
| Where it lives | On xyian.com, in this repo, beside "Build your idea" |
| The first slice | Questions, a "your decisions" page and a download, with a stand-in store and no account |
| Who sees it | Nobody yet: the pages exist only in builds with `NEXT_PUBLIC_PORTAL=on` |
| Where sign-in, answers and pictures live | Nowhere on a server for now: the portal is built with no backend, and nothing is set up at the host (the owner, 2026-12-30). His earlier answers, Neon with Resend and then the host's built-in database, are replaced. The answers stay in the client's browser and reach us as the file the client downloads and sends. A backend is parked behind two seams |
| How the answers reach us with no server | The download, and a "Send by email" button that opens the client's own mail app. The site sends nothing. The owner, 2026-12-31: "A + calendly maybe?", where A was the download plus that button. The Calendly part is [proposed, not built](#book-a-call-proposed-not-built) |
| Whether answers outlast the browser tab | Yes. The owner, 2026-12-31, chose "Keep them on the device until removed": a client can come back another day on the same device, and a "Forget my answers" button removes them |
| Pictures, the server store, the builders' file | Parked, not dropped. The owner, 2026-12-31: "option A for now we can document and have it as potential future additions". They are [written down below](#possible-future-additions) and their issues stay open |
| How the owner and a client share data | Later on 2026-12-31 the owner asked for a dashboard and chose "Neon free tier, invite codes (Recommended)": a database at Neon on its free plan, a one-time code for each client, no mail service. This brings the server store and sign-in back. The browser-only portal stays, as the way it runs with no server |
| How a client learns of a message or a new form | "A for now we will add B later if easy and cheap" (the owner, 2026-12-31). A: it waits in their portal and he tells them himself. B: also a mail |
| Who signs in | A person of a company: "login by company (required)", with a code of their own. The company's first person is its admin and invites and removes teammates; the owner sets each company's seats (the owner, 2026-12-31) |
| Which screen comes first | The phone's: "make sure its mobile first designed as most will likely be using mobile" (the owner, 2026-12-31). Rule 8 in [architecture.md](architecture.md) |

The server plugs in behind the store interface below and a second one for sign-in. Its plan, and what it
costs, is in [client-portal-server.md](client-portal-server.md).

## Screens

| Address | What it shows | Slice |
|---|---|---|
| `/portal` | The intake. One question at a time, how far along the client is, "Back", "Skip for now" and "Save and continue". It opens at the first question without an answer, and says so when none is left | 1 |
| `/portal/decisions` | "Your decisions": every question with its answer, or "No answer yet". "Change" opens that question in place. Two buttons download the answers. From slice 2c: "Send by email" and "Forget my answers" | 1, 2c |
| `/portal/sign-in` | Sign-in, when the portal asks for it. `/login`, today a token box that accepts nothing, then leads here | 2 |
| A question that asks for pictures | The pictures added so far, with add, replace and remove | 4 |

On every portal page:

- A line says where the answers are kept. From slice 2c it reads "Your answers are kept in this browser,
  on this device, until you remove them. The site sends them nowhere." In slice 1 they ended with the tab.
- What a change did is said in words in one status line: "Saved.", "Left for later." or what went wrong.
- The page title names the page, never the client or an answer.
- The portal's links are not fetched ahead of a click, so that a page asks the network for nothing while
  a client answers.

### The questions

A question is one of these kinds:

| Kind | What the client does | Slice |
|---|---|---|
| Choice | Picks one tile, as in "Build your idea" | 1 |
| Typed answer | Types a short line or a few lines, up to a limit that is shown | 1 |
| Pictures | Adds one or more pictures | 4 |

The portal and "Build your idea" share one question flow. `lib/questionFlow.ts` takes any list of
questions and says where to start and what comes next; `lib/ideaFlow.ts` uses it for its own four. They
share one component for a question too.

Slice 1 asks five generic questions, the same for everyone. Their wording is a draft until the owner has
chosen it:

| # | Question | Kind |
|---|---|---|
| 1 | What is your business called? | Typed, one line |
| 2 | What is the site mainly for? | Choice: be found, take bookings, sell online, show my work |
| 3 | Who are your customers? | Typed, a few lines |
| 4 | How should it sound? | Choice: friendly, professional, playful, calm |
| 5 | Anything else we should know? | Typed, a few lines |

From slice 3 on, a client's own set of questions lives in storage, not in this repo, because the
questions we ask one client can say something about them.

### Question sets, and the vision interview

The owner, 2026-12-31, asked for "a 10 to 15 question interview" of what a client wants the site to be,
how it should look and feel, and how customers should use it: "that could give us a baseline to go from.
And we won't show ... any of the existing stuff, so that way it has a unbiased and uncluttered answer,
and it's pure."

- **A question set is general or it is not in this repo.** A set that fits any client, with nothing about
  one of them in a prompt, a hint or a choice, may live here. The generic five and the vision interview
  are such sets. A set written for one client lives in storage.
- **A build asks one set.** `NEXT_PUBLIC_PORTAL_INTAKE` names it when the site is built: not set, the
  generic five (`website`); `vision`, the interview. A name that is no set fails the build, so that a
  typing mistake never puts the wrong questions in front of somebody. Once answers are kept on the
  server, a company's questions come from its form there, and this setting only matters without one.
- **Each set keeps its own answers** in the browser, under the set's name. Changing the set of a build
  neither shows nor removes what was answered under another.
- **Nothing is shown first.** While a client answers the interview, the portal shows the questions and
  nothing else of theirs: no picture of a site, no link to one, no draft, and none of our plan's words.
  The [look at a company's site](client-portal-server.md#a-look-at-the-companys-site) stays off until
  the interview is answered.

The vision interview has 15 questions, 12 typed and 3 with choices. The owner read them on 2026-12-31
and chose them as they are: "Use these 15".

| # | Question | Kind |
|---|---|---|
| 1 | Picture your business three years from now. What does a really good day look like? | Typed |
| 2 | What do you want people to know you for? | Typed |
| 3 | Who do you most want to reach? | Typed |
| 4 | If your website could do only one job for you, what would it be? | Typed |
| 5 | How should somebody feel in the first few seconds on your site? | Typed |
| 6 | How do you picture it? Describe the look in your own words. | Typed |
| 7 | What do you love the look of, and why? | Typed |
| 8 | What should your site never look or feel like? | Typed |
| 9 | How much should be happening on the page? | Choice: very little, a little, a lot, not sure yet, something else |
| 10 | What do you most want a visitor to do? | Choice: book a time, call or text, send a request, look at your work, find you, buy something, something else |
| 11 | A new customer has just found your site. What should happen next, step by step? | Typed |
| 12 | What do people ask or worry about before their first visit? | Typed |
| 13 | How would you like changes to your site to happen? | Choice: I change it myself, I ask an AI assistant, I send someone a message, it hardly ever changes, something else |
| 14 | What would you want to change or add most often, once it is there? | Typed |
| 15 | What have we not asked that we should know? | Typed |

What the questions cannot do yet, and how the interview is written around it:

- **"Something else" has no room to type.** The choice says to put it into the last question, and the
  last question asks for it.
- **A choice takes one answer.** Question 10 asks for the one thing wanted most.
- **There are no headings between groups of questions.** The order carries the groups: the business, the
  site, the customers, looking after it.
- **The interview's answers never depend on the mail link.** A mail link holds about 1,900 characters,
  prompts included, and an interview's answers are longer. With sign-in by code, each answer is kept on
  the server when the person saves it, and nothing has to be sent: that is how a client answers the
  interview from their own phone. "Send by email" stays on the page as an extra, and where the answers
  do not fit it, it says so. In a build without sign-in, the download holds everything and the page asks
  for it to be attached.
- **Test that fails first, with the pages that sign in by code:** a person whose saved answers are longer
  than a mail link holds sees every one of them as kept on "Your decisions", after a reload and on
  another device, without having pressed "Send by email" or the download.

## Data model

| Thing | Holds | From slice |
|---|---|---|
| Client | An id and the name we show them. Made by the owner; there is no sign-up | 2 |
| Intake | A set of questions with an id and a title | 1 (one fixed set), 3 (one per client) |
| Question | An id, the words, the kind, and what the kind needs: choices, or a length limit | 1 |
| Answer | The question's id, a value and when it last changed. The value is a choice's id or the typed text | 1 |
| Picture | An id, the question it answers, its type and size, and where the file is kept | 4 |

What the pages work with is one record: the answers of one client to one intake.

```ts
interface PortalRecord {
    /** The set of questions these answers belong to. */
    intake: string;
    /** By question id. A question with no answer is absent. */
    answers: Record<string, { value: string; changed: string }>;
}
```

There is no client in the record. Whose record it is, is the store's business.

## The store interface

The pages talk to a store and to nothing behind it. This is the pattern `PaymentsPort` set for the
checkout server (see [architecture.md](architecture.md), rule 3).

```ts
interface PortalStore {
    /** The answers of whoever is signed in. */
    load(): Promise<PortalRecord>;
    /** Keeps one answer and gives back the record as it now stands. An empty value removes the answer. */
    save(question: string, value: string): Promise<PortalRecord>;
    /** Removes every answer and gives back the record, now empty. From slice 2c. */
    clear(): Promise<PortalRecord>;
}
```

- **No call names a client.** A page cannot ask for someone else's answers, because there is no way to
  say whose it wants. The store in the browser has one browser's answers. The store on a server reads
  the client from the session.
- **Every call is a promise,** so a store that waits on a network fits without changing a page.
- **The store checks what it is given:** a known question, a known choice, a typed answer within its
  limit. The pages check too, for the client's sake, but the store does not rely on them.
- **One set of tests for every store.** The tests that the stand-in passes are written once and run
  against each store that follows.

| Store | Where the answers are | Slice |
|---|---|---|
| Stand-in | The browser's local storage: they stay on the device, in that browser, until the client removes them. In slice 1 it was the session storage, and they ended with the tab | 1, 2c |
| Server | A database, behind route handlers that read the session | Planned: [client-portal-server.md](client-portal-server.md), slice 2 |

## The download

"Your decisions" downloads the answers as two files, `intake.json` and `intake.md`. They are made in
the page; nothing is sent. Both hold the same answers.

```json
{
    "format": "xyian-intake",
    "version": 1,
    "intake": { "id": "website", "title": "Website intake" },
    "exported": "2026-12-30T18:00:00.000Z",
    "answers": [
        {
            "id": "name",
            "question": "What is your business called?",
            "kind": "text",
            "answer": "Example Bakery",
            "changed": "2026-12-30T17:58:00.000Z"
        },
        {
            "id": "purpose",
            "question": "What is the site mainly for?",
            "kind": "choice",
            "answer": "Take bookings",
            "choice": "bookings",
            "changed": "2026-12-30T17:59:00.000Z"
        },
        { "id": "customers", "question": "Who are your customers?", "kind": "text", "answer": null, "changed": null }
    ]
}
```

The Markdown file is for reading: a heading for each question, the answer under it, and typed answers
as quoted lines so that nothing a client types can pass for a heading. `version` goes up when the shape
changes. Slice 5 serves the same two files to the people who build the site.

## Sending the answers, and forgetting them

Slice 2c, [#160](https://github.com/XYIAN/xyian-nextjs/issues/160). Both are on "Your decisions", under
the list, and neither asks anything of a server.

### Send by email

A link that looks like a button. It opens the client's own mail app with a new message to the site's
address, the answers in it as plain text. **The site sends nothing:** the message leaves from the
client's mail, when the client presses send there. The page says so before the button.

```text
Website intake
2 of 3 answered.

What is your business called?
Example Bakery

What is the site mainly for?
Take bookings

Who are your customers?
No answer yet.
```

- **Nothing typed can add a recipient or a header.** The subject and the text are encoded as one piece
  each, so an answer that reads `&cc=someone@example.com` stays text.
- **A mail link has a length limit** that differs between mail apps. Past 1,900 characters the link
  carries no answers: the message asks for the downloaded file instead, and the page says "Your answers
  are too long for a mail link. Download the Markdown file and attach it to the message."
- **With nothing answered** there is no button, and the page says there is nothing to send yet.
- The link is the client's own doing, like every `mailto:` link on the site. No answer is in a page
  address, and no request leaves the page.

### Forget my answers

The answers stay in the browser on that device, so a client on a shared computer needs a way to take
them away. "Forget my answers" asks once, in place: "Remove all 4 answers from this device? This cannot
be undone.", with "Yes, remove them" and "Keep them". No dialog opens over the page.

- It goes through the store: `clear()`. A store on a server would remove the client's answers there.
- Afterwards the list shows "No answer yet" for every question and the status line says "Your answers
  are removed from this device."
- **Keyboard:** the confirming step takes the keyboard when it opens. "Keep them" gives it back to
  "Forget my answers"; after removing, the heading "On this device" has it.
- Signing out, where sign-in is on, does not remove the answers. The page says that closing the browser
  does not remove them either.
- Answers typed before this slice lived in the tab and are not carried over. Nobody has been let in yet.

### Book a call (decided, not built)

The owner's first answer was "A + calendly maybe?". On 2026-12-31 he took the recommended way: a plain
"Book a call" link.

- **What it is:** a "Book a call" link beside "Send by email" that opens the owner's Calendly page in a
  new tab. Nothing is embedded, so no script from another company loads on a portal page, and the page
  asks Calendly for nothing before the tap.
- **The address:** `https://calendly.com/xyian`. He did not type one. It is the address his own public
  site, kyledilbeck.com, gives its "Book a call" button, read from that site's home page on 2026-12-31.
  It is confirmed with him before a release.
- **One address in one place.** The site has no booking link in its code today. "Build your idea" plans
  the same button for its last slice ([project-generator.md](project-generator.md)); both read the one
  address from the site's constants.
- **A small pull request of its own, tests first:** the link opens that address in a new tab and cannot
  reach back into the portal's page; it is at least 44px in both directions; no request goes to another
  host while the page is open; and it is there in every way of running the portal.

## Possible future additions

Written down as parked on the morning of 2026-12-31. Later that day the owner chose a server, so three of
the four are planned again, in [client-portal-server.md](client-portal-server.md). None is built or set up.

| Addition | Issue | Plugs into | State |
|---|---|---|---|
| Answers kept on a server, one client apart from another | [#145](https://github.com/XYIAN/xyian-nextjs/issues/145) | `PortalStore`: the same three calls, behind route handlers that read the session | **Planned again:** slice 2 of the server plan |
| Real sign-in | [#144](https://github.com/XYIAN/xyian-nextjs/issues/144) | `PortalAuth` | **Planned again,** with a one-time code and not at the host: slice 2 of the server plan |
| A file the builders fetch | [#147](https://github.com/XYIAN/xyian-nextjs/issues/147) | The same two files the client downloads | **Half planned again:** the owner downloads it from his dashboard, slice 3. A key that lets an agent fetch it stays parked |
| Pictures | [#146](https://github.com/XYIAN/xyian-nextjs/issues/146) | A question kind of its own, and a private place for the files | **Still parked.** The storage would be free; the work is not small |

What a backend at the host itself would cost is in the record at the foot of
[client-portal-sign-in.md](client-portal-sign-in.md). It was not chosen.

## What is private, and how it is kept

| Rule | How | Checked by |
|---|---|---|
| The client comes from the session, never from the request | No store call takes a client. On the server, the route handler reads the session and passes nothing else on | Slice 1: the interface. Slice 3: a test where a request names another client and still gets its own |
| No answer in a page address | Answers live in the store and in the page's memory. Addresses hold at most which page | A browser test: the address is the same before and after answering |
| No answer in analytics | The pages send no event that carries an answer, and titles and addresses, which analytics reads, hold none | A browser test: no request leaves the page while answering |
| Pages are not indexed | Every portal page says `noindex, nofollow`, and none is in the sitemap | Unit tests on the page metadata and the sitemap |
| Off means absent | Without `NEXT_PUBLIC_PORTAL=on` the pages answer 404 | A browser test on an ordinary build |
| Typed text is text | It is shown as text and stored as text, never as markup | A test with an answer that looks like markup |
| Pictures are private | A bucket with no public address; links that expire within minutes; a link is made only for the client in the session | Slice 4 tests |
| Pictures carry no hidden data | Location and other metadata are removed before a picture is stored | Slice 4: a test picture with a location |
| No secret in the repo or the browser | Keys live in environment variables that only the server reads | Slice 2: a search of the built scripts |
| No real client in the repo | Made-up clients in tests, examples and stills. A client's questions live in storage | Review, and this note |
| Answers do not stay on a shared device against the client's will | "Forget my answers" removes them, and the page says where they are kept | Slice 2c: a browser test that reads the browser's storage afterwards |
| Nothing typed can change who a mail goes to | The mail link encodes the subject and the text, each as one piece | Slice 2c: a test with an answer that looks like a mail header |

Before a client is invited, the privacy page gets a paragraph on what the portal stores, for how long,
and how to have it deleted.

## Phone, keyboard, screen reader, motion off

- **Phone:** one question fills the screen. Everything a finger presses is at least 44px in both
  directions: buttons, links, choices, fields. Nothing needs a hover.
- **Keyboard:** a choice is a group of radio buttons, a typed answer a labelled field. "Save and
  continue" is a button; an answer does not move on by itself. "Enter" in a one-line answer or on a
  choice saves it. After a move, the new question has the keyboard; after "Save" or "Cancel" on "Your
  decisions", the "Change" button has it again.
- **Screen reader:** each question is a named group, how much of a typed answer is left is said, and
  every change is said in one status line.
- **Motion off:** nothing moves.

## Out of scope

- Quotes, invoices, payments and signatures.
- Roles within a company beyond its admin and its teammates.
- Files that are not pictures.
- Chat that updates by itself. Messages wait until the page is opened.
- AI help, at run time or to read the answers.
- Sending anything to a client. Nobody is invited until the owner asks for it.

## Slices

| # | Issue | What it adds | Needs first |
|---|---|---|---|
| 1 | [#143](https://github.com/XYIAN/xyian-nextjs/issues/143) | Questions, "your decisions", the download, the stand-in store | Nothing |
| 2 | [#144](https://github.com/XYIAN/xyian-nextjs/issues/144) | Sign-in at `/portal/sign-in`, behind one setting: off, or an invitation and a password on a stand-in | Nothing. Real sign-in at the host is parked |
| 2c | [#160](https://github.com/XYIAN/xyian-nextjs/issues/160) | Answers stay on the device until removed, "Forget my answers", "Send by email" | Nothing |
| 3 | [#145](https://github.com/XYIAN/xyian-nextjs/issues/145) | A store on a server, one client apart from another | Planned again on 2026-12-31, with sign-in by a one-time code |
| 4 | [#146](https://github.com/XYIAN/xyian-nextjs/issues/146) | Pictures | Parked |
| 5 | [#147](https://github.com/XYIAN/xyian-nextjs/issues/147) | The intake file for the people who build the site | The owner's download is planned again; a key for agents is parked |

Each slice is one pull request, with tests written first. The slices of the server, the owner's dashboard,
and messages and forms are numbered afresh in [client-portal-server.md](client-portal-server.md#slices).

### Files, slice 1

| File | Holds |
|---|---|
| `src/types/questionTypes.ts` | What a question is: a choice or a typed answer |
| `src/lib/questionFlow.ts` | Where to start and what comes next, for any list of questions |
| `src/components/questions/QuestionStep.tsx` | One question on screen. Moved from the showcase, with the typed kind added |
| `src/constants/portalIntake.ts` | The five generic questions and the pages' words |
| `src/lib/portal.ts` | The switch, the checks on an answer, the two downloads |
| `src/lib/portalStore.ts` | The store interface and the stand-in store |
| `src/test/portalStore.contract.ts` | The tests every store must pass, and a made-up set of questions |
| `src/app/portal/` | The layout, the two pages and their components |
| `src/styles/components/_portal.scss`, `_questions.scss` | The pages' layout, and the typed answer |
| `e2e/store/portal.spec.ts` | The browser tests, in the build that has the flagged pages on |

To see it: `NEXT_PUBLIC_PORTAL=on npm run dev`, then open `/portal`.

### Files, slice 2c

| File | Holds |
|---|---|
| `src/lib/portalStore.ts` | `clear()` in the store interface; the store in the browser removes its own key and no other |
| `src/test/portalStore.contract.ts` | The tests every store must pass, now with removing everything |
| `src/lib/portal.ts` | `intakeEmail`: the mail link, its limit, and what it says past the limit |
| `src/constants/portalIntake.ts` | The words for sending and forgetting, and the line that says where the answers are kept |
| `src/app/portal/components/usePortal.ts` | Opens the store on the browser's local storage; `clear` beside `save` |
| `src/app/portal/components/Decisions.tsx` | "Send your answers", "Keep a copy", "On this device" under the list |
| `e2e/store/portal.spec.ts`, `portal-sign-in.spec.ts` | Another tab has the answers, another browser has none; forgetting; the mail link; signing out leaves them |

### Sign-in, off or on

Sign-in is chosen by one setting, read when the site is built, so that the owner can decide later
whether the portal asks for it.

| `NEXT_PUBLIC_PORTAL_SIGN_IN` | The portal | `/portal/sign-in` | `/login`, with the portal on |
|---|---|---|---|
| Not set, or `off` | Opens without sign-in | Leads to the portal | The page it always was |
| `standin` | Asks who is signed in, and sends everyone else to sign-in | An invitation and a password, with a line that says it is a demo | Leads to `/portal/sign-in` |
| Anything else | "The portal is not available right now." It never opens without sign-in by mistake | The same line | Leads to `/portal/sign-in` |

The stand-in has one made-up client, sends no mail and **keeps nobody out**: it runs in the browser, so
whoever has the browser has the portal. It shows the steps a client would take: follow the invitation,
choose a password of 8 characters or more, sign in with the address and that password, sign out. Five
wrong tries lock sign-in for 10 minutes, and a wrong address reads the same as a wrong password. A real
sign-in takes its place behind `PortalAuth` later, and the pages do not change.

The form is a page of the portal, so that a build without the portal carries none of it. With the portal
off, as in production today, nothing changes: `/login` is the page it was, script for script, and
`/portal/sign-in` answers 404 like every portal page.

To see it: `NEXT_PUBLIC_PORTAL=on NEXT_PUBLIC_PORTAL_SIGN_IN=standin npm run dev`, then open `/portal/sign-in`.

To see the vision interview with no sign-in: `NEXT_PUBLIC_PORTAL=on NEXT_PUBLIC_PORTAL_INTAKE=vision npm run dev`,
then open `/portal`. The answers stay in that browser.

| File | Holds |
|---|---|
| `src/lib/portalAuth.ts` | The sign-in interface, the setting and the stand-in |
| `src/constants/portalSignIn.ts` | What sign-in says, and the made-up client |
| `src/test/portalAuth.contract.ts` | The tests every sign-in must pass |
| `src/app/portal/sign-in/page.tsx`, `components/PortalSignIn.tsx` | The sign-in page and its form |
| `src/app/portal/(pages)/` | The pages a client works in, behind `components/PortalGate.tsx`, which asks who is signed in |
| `src/app/portal/components/PortalFrame.tsx`, `PortalPages.tsx` | What is around the whole portal, and around its pages |
| `src/app/login/page.tsx` | Leads to the portal's sign-in when the portal asks for one |
| `e2e/store/portal-sign-in.spec.ts`, `e2e/store/portal.ts` | The browser tests, and what they share with the portal's own |

The browser tests follow the build: `npm run test:e2e:store` builds with the stand-in and takes every
portal test through sign-in, and `npm run test:e2e:portal-open` builds with sign-in off.

## What only the owner can do

- Make the database and paste the two settings, when the code is ready for them:
  [client-portal-setup.md](client-portal-setup.md). No agent makes an account, handles a key or changes a
  plan, and he says yes to each setting that is switched on at the host.
- Make each company and hand its first person their code. The portal sends nothing.
- Decide when a client moves from their shared document to the portal.

## Open

- The wording of the five questions, and whether five is the right number to start with.
- Whether the browser-only portal ships at all before the server, and then with sign-in off or on. It is
  built both ways: off, or an invitation and a password on a stand-in.
- How long answers and pictures are kept after a project ends.
- Whether a client should see when we have read their answers.

Decided on 2026-12-31, and no longer open: the portal's pages load no analytics and no outside script.
They get a layout of their own with the pages that sign in
([client-portal-server.md](client-portal-server.md#who-may-see-and-change-what)). Until that layout is
merged, a portal page still loads what every page of the site loads.
