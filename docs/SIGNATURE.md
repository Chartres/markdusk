# Signature of Markdusk

The part of Markdusk that could only have come from Pavol. Standard: flywheel
`docs/standards/signature.md`. Drafted 8 Dec 2026 from the code on `main`, the README,
`docs/gap-analysis.md`, `docs/roadmap.md`, the design spec in `docs/superpowers/specs/`, the
landing page in `site/` and the product record. Pavol has not reviewed this file yet.

Markdusk has been parked in maintain since 25 Oct 2026 (0 users, the first post not made). Its
moves were built in May and June 2026, before the signature standard, so they are listed as
`live` and pending his review. Two new moves are proposed below; they are not built.

One gap in the sources: the landing page and the v0.1.0 release notes list a third theme,
Verdure, plus wikilinks and table tools. Their source is in the working tree on the Mac mini,
which is not a git checkout, and not in this repository. This file describes Verdure from that
tree.

## Lineage

| Source | Year | changes: |
|---|---|---|
| John Gruber, *Markdown: Syntax* ([link](https://daringfireball.net/projects/markdown/syntax)) | 2004 | A Markdown document should be "publishable as-is, as plain text". The editor hides `#`, `*` and `>` on lines the cursor is not on and shows them on the line it is on; the file on disk stays plain Markdown that any editor opens. |
| Robert Bringhurst, *The Elements of Typographic Style* ([link](https://en.wikipedia.org/wiki/The_Elements_of_Typographic_Style)) | 1992 | A line of 45 to 75 characters is comfortable to read, and quotes and dashes are set as a typesetter would. The prose sits in one serif column capped at 720 px with bundled Source Serif 4 and Crimson Pro; smart punctuation sets curly quotes and dashes when switched on. |
| Anthony Trollope, *An Autobiography*, chapters VII and XV ([link](https://www.gutenberg.org/ebooks/5978)) | 1883 | He wrote "with my watch before me", 250 words a quarter of an hour, and kept a diary of pages written each day. Proposal 1. |
| Eugène Grasset, *La Plante et ses applications ornementales* ([link](https://en.wikipedia.org/wiki/Eug%C3%A8ne_Grasset)) | 1896 | The Art Nouveau source book that drew ornament from real plants. Verdure's palette is a pressed-herbarium page (chamomile cream, nettle ink, absinthe olive), with one fleuron and a vine on the front-matter pill. Proposal 2. |

## Refused

- Plugins: the owner's principle in `docs/gap-analysis.md` §5; a plugin ecosystem brings its
  own upkeep and security surface.
- Cloud sync, login and accounts. The workspace is a folder; users sync it however they like.
- A knowledge-management method: no graph view, no canvas, no daily-notes ritual.
- Rewriting the user's file. Live preview is decoration only; the bytes stay as typed.
- AI ghost-text completions.
- Telemetry (landing page footer: "No telemetry, no account, no lock-in").
- Windows, Linux and mobile ports: Mac-only on purpose.

## Signature moves

| Move | What the writer sees | From | Metric | Status |
|---|---|---|---|---|
| Soft WYSIWYG | Markers hidden on inactive lines and shown on the cursor's line (`src/lib/editor/live-preview.ts`) | Gruber | none (`activation_event: null`) | live, pending review |
| One serif column | Prose in a column capped at 720 px, Source Serif 4 in Smoke and Crimson Pro in Amber, bundled (spec, 1 May 2026) | Bringhurst | none | live, pending review |
| Focus mode | Paragraph dim and typewriter scroll (2f25c54, 4bb4be5) | iA Writer, named in `gap-analysis.md` | none | live, pending review |
| It opens the file | No account, no cloud, no plugins; a double-click in Finder opens the `.md` (README) | Gruber | none | live, pending review |
| Verdure | A third theme, the herbal Art Nouveau palette (`src/lib/theme/verdure.css`, in git since #12, 9 Dec 2026) | Grasset | none | live in v0.1.0, pending review |
| Today's words | "+412 today" in the status bar and a 30-day Words per Day panel (`src/lib/stores/words.ts`); option C | Trollope | none | built 9 Dec 2026 |
| Pick a theme on first launch | Smoke, Amber and Verdure side by side, asked once, remembered (`src/lib/components/ThemePicker.svelte`); option C | Grasset | none | built 9 Dec 2026 |

### Proposal 1: Today's words

The status bar shows the document's word count, character count and reading time. A writer
cannot see how much they wrote today.

- **Option A:** leave it. Cost: none.
- **Option B:** the status bar adds today's words in this file ("+412 today") beside the total,
  counted from the first open of the day and gone at midnight. It is not stored. Cost: one
  value in the tab store and a test.
- **Option C:** B, plus a small ledger window with words per day for the last 30 days, kept in
  app settings and not in the file. Cost: a settings table and a window.
- **Recommendation:** B. Trollope's count kept him at the desk; his diary also stared at him, "demanding of me
  increased labour", which C would bring back as a streak. B shows the count and keeps no record.

### Proposal 2: Verdure as the default, with its source in this repo

Smoke is the default theme (design spec). Verdure is the one theme drawn from Pavol's own taste,
and the landing page sells it ("A theme with a face"), but a new user meets it only by finding
View → Theme.

- **Option A:** Smoke stays the default. Cost: none beyond committing Verdure's source.
- **Option B:** Verdure becomes the default; Smoke and Amber stay one menu away. Cost: one
  setting, the screenshots and the landing hero.
- **Option C:** the first launch shows the three themes side by side and asks once. Cost: a
  first-run sheet.
- **Recommendation:** B. It puts the herbal palette in front of the first user without a setup
  step; the Sam persona in the roadmap is judged on the first five minutes, and a choice sheet
  is a setup step.

Pavol's own words of 10 Jun point here: he asked for a "poetic and herbal Art Nouveau" twist,
and Verdure is the theme built from them.

Committing the working tree's source to this repository is hygiene, not a signature question;
it is listed here because both proposals depend on it.

### Considered and dropped, one line each

- Words cut as well as added ("+412 −130 today", after Pascal's apology for a long letter,
  *Lettres provinciales* XVI, 1656): it honours editing, but two numbers in a status bar start a
  dashboard; B can grow into it if a writer asks.
- A theme that turns at dusk: macOS Auto appearance does this already, and Markdusk follows the
  system.
- A colophon at the end of every export: it puts the product's name into the writer's document.
- A commonplace-book index of headwords (Locke, 1706): a knowledge-management method, which the
  Refused list rules out.
- A herbarium label for front matter: a second ornament where the pill already carries the vine.

## Visual signature

Typography-first, from the design spec (1 May 2026): Smoke is linen paper with graphite text and
a sage-teal accent; Amber is warm cream with an ember accent; both use bundled serifs. Verdure
(10 Jun 2026) is a pressed-herbarium page by day and "the same garden after dusk" by night, with
ornament kept to the fleuron, the front-matter pill and the link underline. The DMG background,
landing hero and app icon were generated as Art Nouveau images on 28 Jun.

## Founder lens

Constitution articles that bind it: VI, VIII.

- VI: Markdusk has not reached anyone; the first post in `docs/SHARING.md` was not made. What
  remains when anyone can generate an editor is the native, offline surface and a look that is
  his (product record, `remains`).
- VIII: The landing page promises open source and lists features whose source is not public
  yet. Pushing that source closes the gap; until then the page claims more than the repo shows. The README's "autosave per file" is a
  second promise: `FOUNDER-CASES.md` rows 11 and 12 (a tab closed within 800 ms, a file changed
  on disk) lose words today. Keeping the writer's words is a correctness fix, not a signature
  question.

## Decision log

| Date | Options shown | Pavol chose | Note |
|---|---|---|---|
| 2026-05-01 | (his own principles) | No plugins, no cloud, no login, Mac-only | `docs/gap-analysis.md` §5, design spec |
| 2026-06-10 | (his own ask) | Parity with the fast editors, plus his "poetic and herbal Art Nouveau" twist: the Verdure theme | vault memory `markdusk/pavol-signature-aesthetic.md` |
| 2026-10-25 | soft-launch gate | Kill to maintain (parked, not archived) | product record |
| 2026-12-08 | the drafted file | "founder cases and signatures look ok"; refine through divergence, taste, precedents and the constitution, then merge | Proposals stay proposed; the dropped list and the autosave gap added in that pass |
| 2026-12-09 | proposal 1 (card 16) | "That, plus a 30-day words ledger": option C | Per-day numbers only, no streak |
| 2026-12-09 | proposal 2 (card 17) | "First launch shows all three, asks once": option C | Verdure's source was already in git (#12) |
| open | review of the live moves | not yet reviewed | this draft |
