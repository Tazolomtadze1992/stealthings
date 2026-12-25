# How Lorenzo Dossi makes things move

Notes from going through his posts (196 posts back to 2018, his 230-second 2026 reel, his
[component gallery](https://designengineer.lorenzodossi.com) and the ElevenLabs pages he worked on).
The header comment in each `Demo.tsx` explains that piece. This page is the thinking they share.

## The recurring moves

**1. Two edges, not one box.** The jelly highlight, the dictation strip and the progress line all have a
leading edge and a trailing edge that move separately. The front goes first, the back catches up. Most of
the "alive" feeling comes from the gap between them.

**2. Speed is an input.** How fast you move changes the shape: the jelly bends more, the hover picture and the
prize card tilt more, the carousel's perspective deepens. Stop moving and everything settles flat.

**3. Hide the cut where nobody can see it.** The thrown card changes depth when it is edge-on. The genre
covers swap while they are in the air. Whatever can't be animated happens at a moment with nothing to see.

**4. Solve for the landing.** A thrown carousel doesn't stop and then correct itself. The release speed is
worked out so that it stops exactly on a card.

**5. Leave by the shortest way.** Under half-way, the progress line runs back. Over half-way, it finishes.
An exit depends on where things are, not only on which state comes next.

**6. No transition is a choice.** In the hover list the picture swaps instantly, because you pass five rows in
half a second. Only the frame moves. Quick things cut, slow things glide.

**7. Counter-move the inside.** The frame grows, so the photo shrinks by the same amount and stays put. The
frame moves down, so the photo drifts up. The window moves, the picture doesn't.

**8. Spam-safe or not finished.** His phrase. State changes the moment you click, animation only catches up.
Every moving part heads for "where I belong now", so ten fast clicks end up in the same place as one.

**9. Phones get their own answer.** No sticky hover. The row nearest the middle of the screen is the active one.

**10. One joke, never in the way.** The chevron flies off only if you bully it, and the select still works.

**11. Let small pushes add up.** In the endless stack the cards stand still and one camera gets a soft push per
card. A new push never cancels the last one, so the camera can't jerk however fast the cards come.

**12. Put the big moment on one frame.** In the money burst the stamp lands, the sentence shakes and the notes
leave on the same frame. Then time drops to a third, so you get to look at it.

**13. One clock for a sequence.** The folded invitation is a list of plain functions of time: height, tilt, fold,
shade. Nothing waits for anything else to finish, so nothing can drift, and you can scrub it with one slider.

**14. The outline may not push the layout.** In the photo picker the selected ring lands exactly on the thumbnail's
edge and the photo crops itself by 3.4px to make room. Selected and not selected take the same space.

## How he works

- He builds a debug panel for every piece and tunes springs by hand, live.
- He explains things with a slowed-down version next to the naive one. Worth copying as a habit.
- He uses `motion` springs for interaction, plain CSS where it is enough, and WebGL only for the one hero visual.

## Website sections

Twelve pieces in the gallery's first section are straight copies of live ElevenLabs and ElevenReader page sections,
measured on the pages (sizes, colours, timings). Only photos, words and the font are ours. Lorenzo works on those sites,
but nothing on them says who made which section. Copy first, restyle later in the project that needs it: each piece
keeps its colours, corners and font as a few variables at the top of its CSS.

What these sections share, compared with his playful posts: text swaps at once or fades, only windows and gaps move,
and the photo itself is never stretched.

Seen on those pages and not built: story cards at three heights (elevenlabs.io), compare-plans table that sticks
(pricing), bars that race (v4), reviews column and download row (elevenreader.io). His client sites, worth a look for
page transitions: luisaruzzenenti.com, nildo.it, wowtapes.com, magazzino.gallery.

## Pieces from bookmarks and likes

The other website pieces and all "Product interactions" come from posts the owner bookmarked or liked on X. The maker is
named on each page (`author` in `src/shell/registry.ts`). They were rebuilt from video, so timings are read from frames:
good to about 50ms, not exact. Each `Demo.tsx` says at the top what differs and what was guessed.

How the frames were read: open the post in a signed-in browser, draw the video onto a canvas at set times, stamp the
seconds on each frame, screenshot the sheet. One sheet for the whole clip, then a close-up of the moment that matters.

Seen and not built yet (add the id after x.com/i/status/): slider at twelve frames a second 2130970294743445794, spinning
coin checkout 2130318854920568875, sticky that follows softly 2103045145394389067, picture size slider 2132927822977204729,
particle line chart 2121910827506889110, icon and colour picker 2019094428984713227, coloured tab bar 2124070323834216785,
onboarding steps 2120143287809949882. Saved but not looked at closely: menu safe triangle 2023214633298039149, kanban
2099902335715848548, life of a button 2101679582734872751, sidebar 2048788140849062241, small buttons by Eduard Bodak
(2063903771306938710, 2066445667178873273, 2077316428093337696).

## AccessGrid

28 pieces from accessgrid.com, the site James McDonald made. Its scripts are served readable and commented, so sizes and
timings come from there, not from video. The code here is written anew; logo, customer names, photos, words and prices are
ours (the made-up company is "Tessera"), and Inter Tight replaces their font. The line drawings follow his designs closely:
draw new ones before anything ships.

Good to know when taking one out: every scene of the dark section is its own `Scene.tsx` (ag-cards, ag-ident, ag-keys,
ag-face, ag-doors, ag-chat, ag-watch, ag-building, ag-hotel) and `ag-dark` only puts them together. `ag-changelog` and
`mega-menu` import from `ag-hero`. The eight drawings of `ag-principles` and the four cards of `ag-tools` are separate files.

Guessed: how the cubes of `ag-statement` sit (switched off on the live page, rebuilt from its script), where the squares of
`ag-prices` lie, all prices, and the second dropdown of `mega-menu` (gone from the live site).

Seen and not built: integration cards whose outline draws on hover (/integrations), readers list with filters (/readers),
looping icons in the case study facts, investors panel with circles (/about), meteor on the sign-up page.

## Clerk

33 pieces from clerk.com (home, multi-tenancy, pricing, billing, enterprise and sign-in pages). Sizes, colours and timings come
from the live pages and their scripts, and each piece was put next to the live one. The code is written anew. Logos, names, quotes,
faces, prices and most words are ours (the made-up company is "Tessera" again), and Inter / Inter Tight replace their font. Boards
and icons are redrawn but follow Clerk's drawings closely: draw new ones before anything ships.

Taking one out: every card of the two bentos is its own `Card.tsx`, `ck-bento` and `ck-team` only put them together. ck-otp,
ck-session, ck-code, ck-fraud and ck-social need `Shell.tsx`, `shell.css`, `Trail.tsx` and `Panel.tsx` from `ck-bento`.
`ck-providers` needs the pill and board of `ck-circuit`, `ck-sync` the board and signals of `ck-circuit` and the marks of
`ck-providers`, `ck-tabs` the marks of `ck-providers` and `ck-rope`. All three use the Tessera mark of `ag-hero`. `ck-wall` needs
the pill of `ck-start`, `ck-invite` the `Meteor.tsx` of `ck-join`. Faces come from `src/shared/photos`.

Not the same as live: `ck-methods` types, presses and moves on by itself (in their code, but switched off on the page), `ck-tabs`
leaves out the plan pages of the account story and invites one person instead of three, the button in `ck-checkout` works (theirs is a picture), the slanted edge of `ck-team` is out.

Their step tables say how long to wait BEFORE a step, not how long it lasts.

Seen and not built: compare table with a sticky head (/pricing), slider of protection checks, name picker with a quote, lock with
radio rings, data lines with a face, quote cards for startups, hero of the MCP page, terminal of the CLI page, leaderboard of the
agents page, company hero, setup steps for organizations.

## Catalogue

Built so far is in `src/shell/registry.ts`. These are the pieces I found that are not built yet.

| Piece | Where | Source |
| --- | --- | --- |
| Dot grid that builds up and "explodes" into the finished image | [post](https://x.com/lorenzodossi/status/2118013357093700093) | video |
| Walking figure made of scattered letters | [post](https://x.com/lorenzodossi/status/2110342997615481151) | video |
| Bird that sits on the text and follows the cursor | [post](https://x.com/lorenzodossi/status/2109690077760848078) | video |
| Two model orbs fading in beside giant type | [post](https://x.com/lorenzodossi/status/2113553605823242687) | live: elevenlabs.io/realtime |
| Post-download page: animated drag-to-install steps | [post](https://x.com/lorenzodossi/status/2125566989863424456) | video |
| Sidebar you drive without clicking | [post](https://x.com/lorenzodossi/status/1973008823788175668) | video, no longer in his gallery |
| Dockable panels with sound | [post](https://x.com/lorenzodossi/status/2069418680736206869) | live: his gallery |
| Head that turns to the pointer (three.js) | [post](https://x.com/lorenzodossi/status/2133982509931069656) | video, needs a 3D model |
| "Same button, three morphs" play and pause | reel 3:40 | video |
| Gooey drop leaving a bar | reel 3:33 | video |
| Pressed, squashy square | reel 3:38 | video |
| Glass shapes that morph | reel 3:45 | video |
| Photo row that fans into tilted prints | reel 3:14 | video |
| Infinite wall of clips you drag | reel 1:03 | video |
| 3D coverflow of posters | reel 2:07 | video |
| Pricing card with a light running round its rim | reel 3:20 | video |
| Text bent into a tunnel | reel 3:49 | video |
