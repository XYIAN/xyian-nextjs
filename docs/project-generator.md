# Project generator: concept note

For [#71](https://github.com/XYIAN/xyian-nextjs/issues/71). It follows
[showcase-design.md](showcase-design.md), where "Build your idea" was chosen and a prototype was built.
This note plans the next step: the prototype's checkboxes become a few questions, and its block sketch
becomes a small clickable mockup of the visitor's own project.

**Status:** concept A, the drafting table, was chosen by the owner on 2026-12-29. The work is split into
the slices below, one issue each. Slices 1 to 3 are built and, like the prototype, off for visitors.

## What it is for

1. **Win client work.** It ends with ways to send the idea to XYIAN.
2. **Show our craft.** It should feel like play and show what we can do with motion and interaction.

## Decided already

The owner settled these on 2026-12-29, before the concepts were compared. The concepts differ only in
what was still open.

| Question | Decision |
|---|---|
| What a visitor ends up with | A live mockup in the page, put together from parts we build ahead of time |
| Who it is for | A business owner who is not technical. One flow for everyone, in plain words |
| What can come out | Business website, booking site, online shop, web app or dashboard |
| App-style extras | Accounts, charts, payments and AI help are switches anyone can turn on |
| Length | 4 to 5 questions. Every answer changes the mockup at once |
| How the mockup looks | It starts as a blueprint line drawing. Each answer inks one part into a finished, coloured mini-site in our own drawn style |
| What a visitor can change by hand | A business name, a colour mood, sections on or off |
| The prototype | The generator grows from it: same page, same address, same tests where they still fit |
| Guide character | Not in the first version. Later, as a site setting the owner turns on |
| Sound | None |
| How an idea reaches us | Three buttons: email, book a call, copy link. No form |
| The typed business name | Stays in the browser and in the email text. Never in the link |
| What is measured | Steps reached, the ending used, the kind and colour mood picked. Nothing typed |
| On a phone | A small live mockup stays pinned above the question. A tap opens it full size |
| Extras in the first version | "Surprise me" and "Projects like it" |
| The first question | What should someone be able to do first? |
| Going deeper | Offered once, after question 4. It adds "What else should it do?", then "How many pages?" |
| "Book a call" | Opens our Calendly page, the one kyledilbeck.com already uses |

## Limits that shape it

- **Nothing runs on a server, and no AI or paid service is used while the page runs.** The site is built
  ahead of time, so the mockup is assembled in the browser from fixed lists. That makes it instant and
  free, and there is nothing to abuse.
- **Our look, and fast.** Drawn shapes, gradients and motion are ours. No photos in the mockup and no
  new dependency.
- **Everyone can use it:** touch, mouse and keyboard at 390, 768 and 1280px, a screen reader, and a calm
  version when motion is off.
- **PrimeReact stays on the version the repo has.** [#127](https://github.com/XYIAN/xyian-nextjs/issues/127)
  is a separate decision, and nothing here depends on it.
- **The store stays off.** The shop mockup is a drawing and never touches the real store.

## Three concepts

### A. The drafting table (chosen)

One question at a time. Beside it sits the mockup, drawn as a blueprint. The visitor answers, the next
question slides in, and one part of the blueprint is inked in. After the last question the mockup is
finished, and a small panel opens for the name, colour mood and sections.

### B. The workbench

Everything is on one board, as in today's prototype. The questions are trays of parts, and the visitor
puts parts into the blueprint in any order. There is no first step and no last one.

### C. Start from a finished example

Four finished mockups are shown, one per kind. The visitor picks the nearest and answers two or three
questions that reshape it.

| | A. Drafting table | B. Workbench | C. Finished example |
|---|---|---|---|
| What a visitor does | Answers 4 or 5 questions, then tunes | Explores a board and places parts | Picks one of four, then adjusts |
| First ten seconds | One clear question | A board to understand first | Four pictures to compare |
| Feels like | Watching your site being built | A toy box | Choosing from a menu |
| Suits a non-technical owner | Yes: one small decision at a time | Less: they must know what they need | Yes, but they choose by looks alone |
| Every answer changes the mockup | Yes | Yes | Only two or three times |
| Shows our motion | A reveal at every step, and a finish | Many small moves, no finish | One change of shape |
| What we learn about the visitor | An ordered brief | A list of parts | A kind and little else |
| What it takes to build | Medium: a flow, parts in two stages, a panel | Medium to large: placing parts needs a touch and a keyboard way | Smallest: four fixed mockups and a few switches |
| What can go wrong | It feels like a form if the steps are dull | People stall, or build nonsense | It looks like a template picker, which is the thing we must not look like |
| Combinations to test | Bounded by the question list | The most: any parts in any order | The fewest |

### Why A

- It is the only one that keeps all of the decisions above: a few questions, a change at every answer,
  and a mockup that is drawn in before the visitor's eyes.
- It gives us the best brief. The answers arrive in order and in the visitor's own terms.
- It has a beginning and an end, so there is a place for a finish worth watching.

Two things are borrowed. From B, free play: after the questions the tune panel lets a visitor switch
parts on and off as on a workbench. From C, the fast way in: "Surprise me" builds a whole idea in one tap.

B is the better toy and C is the cheapest. If people give up part-way through A, C's "start from an
example" is the fallback, and it can be reached without throwing work away.

## How A works

A second AI model was asked for ideas on question flows, playful touches and risks. Its answer was
weighed as ideas, not as decisions. What was taken from it is marked "(brainstorm)".

### The questions

The order is decided. The owner chose the wording of question 1's choices on 2026-12-29, and of the
other choices on 2026-12-30. The first question is the one that changes the most, so the first tap
already shows what this page does (brainstorm).

| # | Question | Choices | What it changes |
|---|---|---|---|
| 1 | What should someone be able to do first? | See what I do, pick a time, shop my products, check on their work | The kind: website, booking, shop or dashboard. The whole layout |
| 2 | What do you work with? | Homes and gardens, health and movement, food and drink, creative work, something else | The drawing on the first screen, its words, and the three things on offer: the same three are services, products, times to book or jobs, as the kind needs |
| 3 | What do customers ask you most? | What does it cost, when will it be ready, where do I go, can I see an example | One more part: prices, a timeline, a map or examples |
| 4 | How should it feel? | Calm, fresh, warm, soft | The colour mood: the ink the mockup is drawn in, and the colour of its window |

- **Progress** is four small ink swatches, one per answer. Each fills when answered and can be chosen
  again to change that answer without starting over (brainstorm). A swatch can also be chosen early, so
  the questions can be answered in any order. The mockup is the same either way.
- **An answer changes the mockup at once, and "Next" moves on.** The two are separate on purpose: arrow
  keys move through the answers of a question, so choosing one must not also change the question.
- After question 4 the visitor chooses **"See it now"** or **"Go a little deeper"**. Deeper adds two
  optional questions: "What else should it do?", which is the prototype's eight pieces, and "How many
  pages?", which adds tabs to the frame. With more than one page, the tabs switch pages. Either can be
  passed by.
- **"See it now"** ends the questions. On a phone the mockup stops being small and pinned and is shown
  whole. A link that holds all four answers opens this way.
- A changed answer keeps the others. Changing "buy something" to "pick a time" turns the same products
  into things to book (brainstorm).

### The mockup

A frame, shaped like a phone or a browser window, that holds parts. Every part has two stages:

- **Blueprint:** the part's own shapes as dashed lines. Nothing in it can be read or used.
- **Inked:** the part in colour, with sample words. The main part holds a task that works.

**The kind lays out the frame.** As soon as question 1 is answered, the frame shows every part that kind
has. The main part is inked. The others wait as blueprints, each in its own shape, for their answers.

| Kind | Its parts, from the top | Its task |
|---|---|---|
| Business website | First screen, cards, enquiry | Pick a topic, and a sample message appears. Nothing is sent |
| Booking site | First screen, cards, time picker | Pick a time, and a sample ticket appears |
| Online shop | First screen, basket. The product cards are in the basket part | Add to the basket, and the count and a sample total change |
| Web app or dashboard | First screen, work queue | Tick a task, and the count changes |

Question 3 adds one more part to any kind: prices, a timeline, a map or examples. A test fails if two
kinds build the same list of parts.

**Each kind has one small task that really works,** so the owner can play customer (brainstorm). Pressing
the same control again undoes it. What is picked stays in the page's memory: it is not in the address,
the email or any request, and a test checks that the page asks for nothing while the task is used. The
pick stays when another answer changes, and starts afresh when the kind does.

**Words follow the subject.** Each answer to question 2 has a headline, a line of text and three things
with a price. All of it is invented. No business name appears until the visitor types their own.

**Make it yours (slice 4).** Once the questions are done, a small panel under "Your mockup is ready"
offers two things to change by hand.

- **A business name.** It shows at the top of the mockup's window as it is typed, tidied: no spaces at
  the ends, and at most 40 characters. It is text and is shown as text. The page holds it in memory and
  nowhere else, so a reload forgets it, and so does "Start over". A line under the field says so. The
  functions that write the address and the email are never given the name, and a test fails if it turns
  up in the address, the copied link, the email, the page title, the browser's storage or a request.
  The email will carry it from slice 6, because the visitor writes and sends that email themselves.
- **The colour mood.** The same four as question 4, as one row of chips. Choosing one here changes that
  answer, so the address and the link follow it. A mood is two colours from the theme: an ink for lines
  and buttons, and a window colour. It changes those and nothing else: a browser test compares where
  every part sits and what it says in all four moods, and they must be the same.

Where the mockup is small and pinned, the name is left out with the other words.

**Sections and extras (slice 5).** Under the colour mood, the same panel has a line, "Sections and
extras", that opens two groups of tick boxes. They are folded away until asked for: on a phone the
mockup is under the panel, and with the switches open it would be out of view when the questions end.
An existing browser test caught exactly that.

- **Sections.** One switch for each part the mockup has, except the kind's main part: for a booking
  site the first screen, the card row and the part question 3 added. Off, a section is gone from the
  mockup, not left as an empty place, and the status line says "The card row is switched off." The
  main part has no switch. A line under the group says which part stays and why, and a test goes
  through every kind with every set of sections off and every set of extras on: the main part and its
  task are always there.
- **Extras.** Four switches, off to begin with: a sample account, a sample chart, a sample receipt and
  AI help. Each one is one of the eight pieces of "What else should it do?" (customer accounts,
  progress tracking, payments, AI help), so the switch and the piece are the same choice: ticking
  "Payments" in either place adds the receipt, and the link, the summary, the email and "Projects like
  it" follow as they do for any piece. An extra is drawn under the parts and takes none away.

| Extra | Its piece | What it shows | Marked |
|---|---|---|---|
| Account | Customer accounts | "Signed in as Sample Customer", what was bought last and what is saved. No sign-in is asked for | Sample account |
| Chart | Progress tracking | Four weeks as bars, with the same numbers written under them | Sample numbers |
| Receipt | Payments | Two of the subject's things and their total. No card field, and nothing to press | Sample receipt |
| AI help | AI help | Three prepared questions as buttons, each with an answer written ahead of time. No field, so nothing can be typed, and no model is asked anything | Scripted demo |

Sections that are off are in the address as `without=`, by the names of their parts, after the pieces:
`/showcase?kind=booking&…&with=payments&without=cards`. A link opens the same way. A name that is not
on our list, and a main part, are ignored there. A switch is kept through a change of kind, and a kind
without that section simply has nothing to leave out. "Surprise me" starts with every section on, and
"Start over" forgets the switches.

Which question AI help was asked lives in the page's memory, like a pick in a task.

Where the mockup is small and pinned, an extra is shown as its piece, like the other pieces, and its
part waits for the whole mockup. On a phone the page does not move when a switch is pressed, so the
next switch stays under the finger; where the mockup is beside the panel, a new extra is brought into view.

**Where the mockup is small,** an inked part is a small filled drawing with no words, and nothing in it
takes focus. That is a phone or a narrow window while a question is open, when the mockup is pinned.
The words and the task are there once the mockup is shown whole, after "See it now". Slice 8 adds the
full-size view on a phone.

| Part | Used by | When touched | State |
|---|---|---|---|
| Frame and tabs | All | Pages switch and keep what was picked | Built, with more than one page chosen |
| First screen | All | The main button opens the kind's task | Built |
| Service or product cards | Website, booking, shop | A card opens | Built. A card opens to a few sample lines, one card at a time. In the shop each card also adds to the basket |
| Enquiry | Website | A topic is picked and a sample message appears. Nothing is sent | Built |
| Time picker | Booking | A slot is picked and a sample ticket appears | Built |
| Basket | Shop | The count and a sample total change | Built |
| Work queue | Dashboard | A task is ticked and the count changes | Built |
| Reviews or examples | All, from question 3 | Moves to the next one | Built. Three examples, and three sample reviews shown one at a time |
| Map | All, from question 3 | Shows sample hours | Built |
| Detail strip | All, from question 3 | Prices, a timeline or what is included | Prices and the timeline are built |

Pages that switch, a card that opens and a review that moves on came after slice 5, in
[#150](https://github.com/XYIAN/xyian-nextjs/issues/150). Each says what changed in the page's status
line, works by pointer, keyboard and touch, and sends nothing anywhere.

**Pages.** With one page, or before pages are chosen, the frame shows everything at once.

| Pages chosen | Tabs | What each shows |
|---|---|---|
| A few | Home, the kind's own page, More | The first screen and the cards; the kind's main part; the detail and the extras |
| Many | Home, Services, the kind's own page, Details, Extras | One place each. A kind with no card row has no Services tab, and a page past the last place is called "Page 5" and says it is empty |

The kind's own page is called Contact, Book, Shop or Work.

- **A place on another page is hidden, not taken away.** A pick in the task, an open card and the review
  are as they were left on the way back.
- **What was just added is shown.** The first screen's button opens the task's page. A part or an extra
  that is newly inked opens its page.
- **Which page is open is in no link.** A link opens on the first page.
- **Small and pinned, the mockup stays a drawing of the whole site:** every part, a drawn tab for each
  page with the open one inked, and nothing to press.

Four extras, off until switched on: a sample **account**, a **chart**, a **payment** receipt and
**AI help**. AI help is three prepared questions with written answers, marked as a scripted demo.
Nothing can be typed into it. "Sections and extras" above says how they are built.

**Honest labels (brainstorm).** Outside the frame it says "Interactive sketch". Prices, reviews, tickets,
messages, hours and the timeline are marked as samples. Near the endings: features, timing and price
need a conversation.

**The owner's view.** Opened with `stage=` in the address (`stage=blueprint`, `stage=inked` or
`stage=answered`), a small switch shows the whole mockup as blueprints, or inked, or as the answers
built it. Inked, a half-answered mockup shows every part its kind has. The switch is not shown without
that word in the address, so a visitor is never offered it, and it is no part of the idea: the address
drops it at the next answer and a copied link never holds it.

### Planned files

Each line says what the file is for. Names may change in review. The split may not, because it follows
[architecture.md](architecture.md): content, logic, layout and colour live apart.

| File | What it is for |
|---|---|
| `src/constants/ideaQuestions.ts` | The questions and their choices. Content only |
| `src/constants/ideaParts.ts` | The parts, which kinds use them, and which gallery features they match. Takes over from `ideaPieces.ts` |
| `src/constants/ideaWords.ts` | Sample headlines, things on offer and prices for each subject, and each kind's own titles. All invented |
| `src/constants/ideaTasks.ts` | The four tasks: what each is called, what it says before anything is picked, and the times a booking offers |
| `src/lib/ideas.ts` (grows) | Pure functions: answers to mockup, answers to address and back, the status line, the summary, the email text, a random idea |
| `src/lib/ideaFlow.ts` | Pure functions: where a visitor starts, what comes after a step, and when nothing is left to ask |
| `src/lib/ideaTask.ts` | Pure functions: what a pick does to a task, and what the task then says |
| `src/lib/ideaEvents.ts` | The few events we count. It can name only choices from the lists above |
| `src/styles/themes/` (grows) | The colour moods, as theme roles: an ink and a window colour each. Raw colours stay in the palette, and `theme.test.ts` judges every mood's text and lines |
| `src/effects/_ink.scss` | Blueprint to inked. Knows nothing about this site, and rests in the inked state when motion is off |
| `IdeaBuilder` (exists) | Holds the answers and lays out question, mockup and result |
| `QuestionStep` | One question as a group of choices, usable by keyboard and screen reader |
| `StepSwatches` | Where you are, and the way back to an earlier answer |
| `Mockup` | The frame. Draws the parts a list names, each in its stage |
| `mockup/` parts | Two small components per part in the table above: its drawing, which is also its blueprint, and its inked part with words |
| `MockupDialog` | The full-size mockup on a phone. A native dialog, so focus and Escape work without extra code |
| `TunePanel` | Name and colour mood (slice 4), sections and extras on or off (slice 5) |
| `src/constants/ideaTune.ts` | The tune panel's words, and the longest name the mockup shows |
| `src/constants/ideaExtras.ts` | The four extras: which piece switches each, their words, AI help's three questions and the chart's numbers. All invented |
| `src/lib/ideaExtras.ts` | Pure functions: AI help's written answers, the receipt's lines and total, the account's lines, the height of each bar |
| `mockup/extras.tsx`, `mockup/ExtraDrawings.tsx` | Each extra with its words, and as a blueprint for the owner's view |
| `IdeaEndings` | The brief as a readable note, then email, book a call, copy link |
| `ProjectMatches` | "Projects like it". Today it is part of `IdeaBuilder` |
| `StageSwitch` | For the owner only, when the address asks for it: shows all blueprint or all inked, to judge each |

Later, and not planned in detail: `Guide`, a spark of light, behind a site setting.

## What is collected

| What | Where it goes | Kept |
|---|---|---|
| The choices made, the pieces picked and the sections switched off | The page address, so a link reopens the idea. Google Analytics, as counts | By Google Analytics, as for any page view |
| The typed business name | The page's memory, and the email the visitor writes | Nowhere by us. A reload forgets it |
| What is picked inside the mockup: in a task, or a question put to AI help | The page's memory | Nowhere. It is not in the link, the email or the counts |
| The email | The visitor's own mail app, then our inbox if they press send | Our inbox |
| A booking | Calendly's own page, which opens in a new tab. Nothing is embedded here | By Calendly |

The site stores nothing. No cookie and no saved data are added. A test must fail if the name reaches the
address or an event.

- **The link** holds a version number and choice names only, so an old link still opens after the lists
  change (brainstorm).
- **The email** is shown as a readable note before the mail app opens. If no mail app opens, our address
  and the note can be selected and copied. The page never says an email was sent, because it cannot
  know (brainstorm).

## Phone, keyboard, screen reader, motion off

- **Phone:** the small mockup is pinned above the question. It takes at most a quarter of the screen's
  height, and it is not pinned on a very short screen or while the name is being typed. The prototype
  pins its sketch to the bottom of the screen instead, and the mockup stays there until slice 8 moves it.
- **Keyboard:** each question is a set of radio buttons. The mockup's task is real buttons, or tick
  boxes in the work queue. Focus stays where it was when the mockup redraws.
- **Desk:** the inked mockup can be taller than the window. When an answer inks a part that is out of
  view, the page moves just far enough to show it.
- **Screen reader:** one short status line says what each answer changed, and a plain summary lists what
  the idea contains. The mockup itself can be read and used: its drawings are left out, its titles are
  not headings, and a task says what each pick did. When a step changes, focus moves to the answer already
  given there, or to the first one.
- **Motion off:** parts appear in place, already inked. Nothing flies, slides or draws itself.

## Speed

- No new dependency. The mockup is page elements and SVG, with no canvas and no pictures to download.
- One short move per answer. Motion uses only `transform` and `opacity`, and comes to rest within 5 seconds.
- **Limit, confirmed in slice 1:** the page adds at most 30 kB of script and 8 kB of styles, compressed,
  over the prototype.

| Build of `/showcase` | Script | Styles |
|---|---|---|
| The prototype, before slice 1 | 240.7 kB | 87.4 kB |
| After slice 1 | 242.4 kB | 88.1 kB |
| After slice 2 | 245.0 kB | 88.6 kB |
| After slice 3 | 247.9 kB | 89.4 kB |
| After slice 4 | 248.4 kB | 89.8 kB |
| After slice 5 | 250.6 kB | 90.1 kB |
| Slice 5 with the client portal's first slice merged in | 251.6 kB | 90.5 kB |
| After #150: pages, cards and reviews | 252.9 kB | 90.8 kB |
| Added so far, by the showcase | 11.2 kB | 2.9 kB |

Measured as every script and stylesheet the page's HTML names, each compressed with gzip: the first two
rows on 2026-12-29, slices 2 to 5 on 2026-12-30. Nearly all of it is the site's shared code: the privacy
page loads 237.1 kB of script. Five slices and #150 have used under two fifths of the limit for script
and under two fifths of the limit for styles, with four questions, the flow, ten parts in two stages,
four tasks, the name, four colour moods, the section switches, four extras, pages, opening cards and
moving reviews in place. The portal's first slice shares the
question step with this page and adds its styles to the site's one stylesheet: 1.0 kB of script and
0.4 kB of styles here, which are the portal's and not counted against this page's limit. The next
slice is measured against that row.
Each later slice adds a row.

## What can go wrong

| Risk | What we do about it |
|---|---|
| People leave before they see the point | The blueprint is there at once, and the first answer inks a working control |
| All four results look alike | Each kind has its own main shape and its own task. A test fails if two kinds build the same parts |
| It looks like a template | Our own drawings, and words that follow the subject. No filler text |
| Too many combinations to test | Logic is pure functions tested over every combination. Browsers test the four kinds, each extra on and off, and a change of kind after tuning |
| A colour mood is hard to read | Every mood's text and background pairs go into the contrast test |
| The mockup reads as a quote | The "Interactive sketch" label, and sample marks on prices |
| Motion tires | One move per answer. The sky does not run on this page |
| No past project matches | The row is hidden. Client work is never invented |

## Slices

Each slice is one issue and one pull request. It works end to end and stays off for visitors. Its tests
are written first and seen to fail. "Surprise me", "Projects like it", the share link, the email and the
pinned sketch on phones keep working through every slice.

| # | Issue | Slice | Tests named first |
|---|---|---|---|
| 1 | [#129](https://github.com/XYIAN/xyian-nextjs/issues/129) | **One answer inks the mockup.** Question 1 only. The frame appears as a blueprint, and the answer inks the main part of its kind | Unit: every kind builds a mockup with its main part. An address brings back the same answers and ignores unknown ones. Browser: an answer inks its part at 390, 768 and 1280px. It works from the keyboard. With motion off the part is simply there. The page passes axe |
| 2 | [#130](https://github.com/XYIAN/xyian-nextjs/issues/130) | **The whole flow.** Four questions, swatches to go back, "see it now" or "go deeper" | Unit: the same answers build the same mockup in any order. The flow knows what comes next and when it is done. Browser: four answers finish the mockup. A swatch returns to its question and keeps the other answers. The status line says each change |
| 3 | [#131](https://github.com/XYIAN/xyian-nextjs/issues/131) | **Four kinds that differ, each with a task that works.** The ten parts in both stages, and the owner's stage switch | Unit: no two kinds build the same list. Every part a kind names exists. Browser: each kind shows its parts. Pick a time, add to basket, tick a task and pick a topic work by touch and keyboard, and can be undone. Captures of each kind in each stage at three widths |
| 4 | [#132](https://github.com/XYIAN/xyian-nextjs/issues/132) | **Tune it: name and colour mood** | Unit: the name is never in the address. Every mood passes the contrast test. Browser: the name shows in the mockup and is missing from a copied link. A mood changes colour and nothing else |
| 5 | [#133](https://github.com/XYIAN/xyian-nextjs/issues/133) | **Sections and the four extras** | Unit: an extra never removes a kind's main task. Browser: switching a section off removes it and says so. Each extra appears, is marked as a sample, and takes no typing |
| 6 | [#134](https://github.com/XYIAN/xyian-nextjs/issues/134) | **Endings.** The brief as a note, the email, the booking link, the link to copy | Unit: the email carries the answers, the link and the name. The link carries a version and no name. Browser: each ending works, and the page never claims an email was sent |
| 7 | [#135](https://github.com/XYIAN/xyian-nextjs/issues/135) | **Counting.** The events, and a line on the privacy page | Unit: an event can carry only choices from the lists. Browser: start, step, finish and ending are counted once each, and nothing typed is in them |
| 8 | [#136](https://github.com/XYIAN/xyian-nextjs/issues/136) | **Step inside.** The full-size mockup on a phone | Browser: a tap opens the mockup full size, and closing returns focus to where it was. The pinned mockup takes at most a quarter of the height. Nothing overflows with text at 200% |
| 9 | [#137](https://github.com/XYIAN/xyian-nextjs/issues/137) | **The feel.** Ink motion, a finish, the speed numbers | Unit: the ink effect rests in its finished state when motion is off. Browser: parts move without layout work and come to rest within 5 seconds. Evidence: the page's size against the limit |

Launch stays as it is planned: real projects ([#95](https://github.com/XYIAN/xyian-nextjs/issues/95)),
then switching it on ([#97](https://github.com/XYIAN/xyian-nextjs/issues/97)).

## Left out of the first version

| Left out | Why |
|---|---|
| The guide character | Wanted later, as a setting. It needs its poses drawn first: [#138](https://github.com/XYIAN/xyian-nextjs/issues/138) |
| A form on the page | It would collect names and emails. That needs a privacy note, spam protection and a rule for how long entries are kept |
| A rough price or time | Public numbers that people would hold us to |
| Download as a picture | Fiddly to get right in every browser |
| A second set of questions for founders | App extras are switches for now |
| Sound | Decided: none |
| Dragging sections into a new order, fonts, more layouts | Many more combinations to test for little gain |
| More than four colour moods | Four are enough to tell results apart. More can follow once each is tested |
| The star burst at the finish | It lives in our shared effects library, which has no release yet. Slice 9 uses effects this repo already has |

## Pictures needed

None for the first version: every part is page elements and SVG drawings, including one small drawing per subject. For
launch, one social preview picture for the page. For the guide, a set of poses, drawn as SVG.

## Open

- The colour moods are named Calm, Fresh, Warm and Soft. Each is an everyday word used as a label for a
  set of colours, in a list of four, and names nothing we offer. "Calm" is also the name of a meditation
  app and "Fresh" of a cosmetics brand; that was known when the names were chosen. No search of a
  trademark register has been done, and whether one is wanted before launch is the owner's call. The
  names live in one list (`ideaQuestions.ts`), so a change is one line each.
