# Interactive showcase: design note

For [#71](https://github.com/XYIAN/xyian-nextjs/issues/71). Three concepts, one recommendation and a
prototype. "Build your idea" was chosen ([#94](https://github.com/XYIAN/xyian-nextjs/issues/94)). Where it goes
next is planned in [project-generator.md](project-generator.md).

## The problem

The gallery is a list of cards. We want something visitors play with, that also shows what XYIAN can
build. One fact shapes the design: **most client work is private.** The gallery has eight projects, and
several are examples. A showcase that depends on many finished public projects would feel empty.

## Three concepts

### A. Collect the projects

Cards start face down. Opening one flips it into your collection, with progress and badges. Finding them
all reveals a way to get in touch. A "show all" button skips the game.

### B. Build your idea (recommended)

Visitors pick what their app should do: bookings, payments, a photo gallery. Each piece drops into a small
sketch of the app. Beside it are the projects that do the same, and a button that starts an email with the
idea already written. "Surprise me" picks three at random.

### C. Stack explorer

Technologies float as chips. Picking React or Stripe lights up the projects that use it and dims the rest.

| | A. Collect | B. Build your idea | C. Stack explorer |
|---|---|---|---|
| Shows off | The projects | What XYIAN can build, then the projects | The technologies |
| Speaks to | People who like to browse | People with an idea to build | Other developers |
| Works with few public projects | No, it needs many good ones | Yes | Partly |
| Feels like a game | Most | Medium | Least |
| Leads to an enquiry | At the end, if they finish | At every step | No |
| Effort | Medium: about 3 pull requests | Small to medium: 2 more after the prototype | Small: 1 pull request |
| Keyboard and screen reader | Each card is a button that says whether it is found | Each piece is a checkbox; a status line says what changed | Each chip is a toggle; the result count is announced |
| Less motion | Cards swap without flipping | Pieces appear without dropping | Dimming without fading |
| Saved in the browser | Progress | Nothing | Nothing |

## Why B

- It is about the visitor's project, not ours, so it works even while most of our work is private.
- Every step ends in something useful: a sketch, similar projects, and an email that is already written.
- It is the only concept that gets better for a visitor who already knows what they want.

A is the better game. If the gallery grows to a dozen or more real projects, it becomes a fair choice.

## How B fits the site

- **Colours** all come from existing theme roles. No new colour was needed.
- **Content** is one list, `src/constants/ideaPieces.ts`. A piece names the project features that show it,
  and a test fails if a feature doesn't exist.
- **Logic** is plain functions in `src/lib/ideas.ts`: match projects, write the email, pick a surprise.
- **Honesty:** each project shows its status, so "Coming Soon" is never passed off as finished work.
- **Sharing:** the page address holds the picked pieces, so a copied link opens the same idea.
- **Privacy:** nothing is stored, and the address holds only piece names. The email opens in the visitor's
  own mail app.

## The prototype

Off on xyian.com, where `/showcase` is a 404 and nothing links to it. To try it:

```bash
NEXT_PUBLIC_SHOWCASE=on npm run dev   # http://localhost:3003/showcase
```

**Keyboard in Safari:** by default, Tab in Safari skips checkboxes, buttons and links on every site, and
Option+Tab reaches them. The tests use that shortcut in WebKit.

**On phones** the sketch shrinks to icons and stays pinned to the bottom of the screen while you pick, so
every piece is seen to land. On very short screens, such as a phone on its side, it isn't pinned.

**Since the prototype** the page starts with a question, and the sketch is a blueprint until the answer
inks in its main part. That is the first slice of [project-generator.md](project-generator.md). It added
two colour roles, for the blueprint's lines and its squared paper.

The second slice asks four questions, one at a time, with four ink swatches to go back by. Each answer
inks its own place in the frame, and the last one picks the ink. The eight pieces are now the first of
two optional questions after the four, behind "Go a little deeper". It added four colour roles, one for
each colour mood.

The third slice gives each of the four kinds parts of its own and one small task that works: pick a
topic, pick a time, add to the basket, tick a task. An inked part now has sample words that follow the
subject, and every made-up price, ticket and review is marked as a sample. Where the mockup is small and
pinned, it stays a drawing. Outside the frame it says "Interactive sketch". It added one size, for the
smallest text in the mockup, and no colour role.

**Left for later:**

- The matching projects are today's gallery, examples included ([#95](https://github.com/XYIAN/xyian-nextjs/issues/95)).
- It isn't in the menu or the sitemap ([#97](https://github.com/XYIAN/xyian-nextjs/issues/97)).
