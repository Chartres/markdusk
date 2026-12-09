# Markdusk — Launch / Sharing plan

Per the flywheel launch standard (`~/my-git/flywheel`, `references/launch.md`).
Markdusk is at **soft-launch**; gate to advance is ~20–50 real users with
activation ≥30%, Wave 0 + Wave 1 done, feedback logged.

> **Hard rule:** Claude drafts, **Pavol posts.** Everything below is a draft for
> you to edit into your own voice and publish under your own account. Never
> automated, never a second account, never asked-for upvotes.

**Prerequisite before any post:** a notarized `Markdusk.dmg` on a public GitHub
release (so the download is tryable without signup — the official Show HN rule),
and the landing page live at markdusk.dravec.org.

---

## 1. Community-discovery checklist

Score each candidate **persona-fit × activity × promo-tolerance** (0–3 each, max
27). Verify the sidebar rules AND skim the last ~10 promo posts' reception
before posting — receptions change. Keep the top 5; friendliest = **Wave 0**.

| Candidate | Persona | Fit | Activity | Promo-tol | Score | Self-promo rule | Lang |
|---|---|---|---|---|---|---|---|
| **r/macapps** | Sam, Diego | 3 | 3 | 3 | **27** | Free/open-source welcomed *with disclosure*; "I made this" posts common | EN |
| **Show HN (Hacker News)** | Diego, Priya | 3 | 3 | 2 | **18** | Must be tryable without signup ✓; one Show HN, no marketing tone | EN |
| **r/markdown** | all four | 3 | 2 | 3 | **18** | Small but exactly on-topic; tool shares fine | EN |
| **CZ/SK Apple community** (e.g. Letem světem Applem / MacBlog discord, SK/CZ Apple FB groups) | Sam, Maya | 2 | 2 | 2 | **8–12** | Verify per group; native-language goodwill is high | SK/CZ |
| **r/macOS** | Sam | 2 | 3 | 2 | **12** | Self-promo tolerated occasionally with disclosure; don't repeat-post | EN |

Bench (Wave 2 / maybe): r/opensource, r/iaWriter, Lobsters (needs invite),
abclinuxu / root.cz (CZ, FOSS-friendly), directory batch (Uneed, Peerlist,
Microlaunch, SaaSHub), Product Hunt (no "AI" in tagline). **Avoid** the Obsidian
forum — competitor's house, low promo tolerance, off-mission.

**Wave 0 = r/macapps.** Friendliest, exactly the audience, free-app-tolerant.

Per chosen venue, record before posting: account-age/karma minimum, whether
links are allowed in-post or only on request, the exact self-promo wording the
sidebar wants, and any mod pre-clear ask.

---

## 2. Post drafts

Structure (proven): **personal trigger → what's in it (concrete, no adjectives)
→ honesty block → feedback ask.** One bespoke draft per community — identical
copy across venues is the #1 spam flag.

### 2a. Native (SK) — for the CZ/SK Apple community

> **Markdusk — markdown editor pre Mac, zadarmo a bez cloudu**
>
> Nasrdilo ma, že keď na Macu otvorím `.md` súbor, TextEdit mi ukáže surové
> hviezdičky, a všetko lepšie buď stojí peniaze (Bear, iA Writer, Typora), alebo
> ma núti presťahovať sa do celej metodológie (Obsidian). Tak som si napísal
> vlastný.
>
> Markdusk je natívny Mac editor: otvorí súbor pod sekundu, markdown značky sa
> schovajú na neaktívnych riadkoch a ostanú tam, kde máš kurzor. Má príkazovú
> paletu (⌘⇧P), fuzzy prepínač súborov, wikilinky `[[súbor]]`, tabuľkové
> nástroje, ~25 jazykov pre zvýrazňovanie kódu, export do HTML/PDF/DOCX a tri
> témy vrátane *Verdure* — bylinkovej Art Nouveau palety.
>
> Je zadarmo, open-source (MIT), neoficiálne, **žiadna telemetria, žiaden účet,
> žiaden cloud**. Nie je to Obsidian — žiadny graf, žiadne pluginy. Len otvorí
> súbor.
>
> Stiahnutie a zdroják: <odkaz>. Budem rád za akúkoľvek spätnú väzbu — hlavne
> ak ti niečo rozbije konkrétny súbor, pošli mi ho.

### 2b. EN — for r/macapps (Wave 0)

> **Markdusk — a free, native Mac markdown editor (no account, no cloud, no plugins)**
>
> I got tired of double-clicking a `.md` on my Mac and getting TextEdit showing
> raw asterisks. The good alternatives are paid (Bear, iA Writer, Typora) or ask
> you to adopt a whole methodology (Obsidian). So I built the in-between.
>
> What it does: opens from Finder in under a second (Rust core, Tauri shell — no
> Electron), markdown markers hide on inactive lines, command palette (⌘⇧P),
> fuzzy file switcher, wikilinks `[[file]]` with ⌘-click, multi-cursor,
> keyboard-first table tools, ~25 code languages, live KaTeX + Mermaid, Focus
> Mode, export to HTML/PDF/DOCX, and three themes including *Verdure*, a herbal
> Art Nouveau palette.
>
> Honesty: free, open-source (MIT), **no telemetry, no account, no cloud**, and
> it's unofficial/pre-1.0. It's not Obsidian — no graph, no plugin marketplace.
> It just opens the file. Signed + notarized, so no Gatekeeper dance.
>
> Download (no signup): markdusk.dravec.org · source: github.com/Chartres/markdusk
> Feedback very welcome — if a specific file breaks it, send me the file.

### 2c. EN — Show HN variant (only if Wave 0 + Wave 1 went clean)

> **Show HN: Markdusk – a fast, native Mac markdown editor (Rust/Tauri, no Electron)**
>
> [Lead with the *why* and one measured number: cold-open time. Link the repo
> and the download. Keep it plain — HN punishes marketing tone. Be in the thread
> for the first 2–3 hours.]

---

## 3. Timing

- **Wave 0 (r/macapps):** weekday, when you have 2–3h afterward to reply. Not
  Friday/Saturday.
- **CZ/SK community:** weekday evening ~19–21 CET (native communities are
  evening-active).
- **Show HN:** Tue–Thu, 09:00–12:00 ET; staff the thread for the first hours.
- **One community per day. Never two at once.** Space them so feedback from one
  can shape the next.

---

## 4. Feedback harvest

Within 24h of each post, capture every comment/DM/issue **verbatim** (quote,
handle, URL, date, persona guess) and classify:

| Class | Routes to |
|---|---|
| bug / confusion | GitHub issues — fix before the next wave |
| feature request | roadmap backlog, with source link |
| persona evidence | persona-file provenance / council calibration |
| channel evidence | the launch-log verdict for that channel |
| objection | positioning notes (README "what it isn't") |
| praise with specifics | testimonial candidates (ask permission first) |

Reply to every substantive comment in the community's language. When a
launch-sourced request ships, close the loop in the original thread.

---

## 5. Launch-log plan

Per channel, track: visits (referrer/UTM) → GitHub release downloads →
first-launch (activation proxy) → D7 return → feedback items.

Append one entry per channel to
`~/my-git/flywheel/data/launch-log/markdusk.jsonl`
(schema §E: `wave`, `language`, `reach`, `outcomes`, `verdict` =
`repeat|maybe|dead`). These channel verdicts feed the next product's discovery —
the log is the compounding asset.

**Activation note:** Markdusk has no telemetry by principle, so "activation" is
a soft proxy (download → a reply/issue showing they actually used it). Don't add
tracking to measure this — it would break the core promise. Count honestly from
qualitative signal instead.
