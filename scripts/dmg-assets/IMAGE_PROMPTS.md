# Image-gen prompts — Markdusk visual identity

Generate these in ChatGPT (GPT-4o image / DALL·E), save each at the exact
**path + size** below, and the build picks them up automatically. If a slot is
empty, the programmatic SVG/HTML fallback is used instead — nothing breaks.

**Two hard rules for every prompt:**
1. **No text, no letters, no words** in the image. Image models render garbled
   type; all real text (the "Markdusk" title, the landing copy) is overlaid
   crisply afterward by the SVG / HTML layer. Ask only for ornament + texture.
2. **Verdure palette** — paste this into each prompt so the art matches the
   in-app theme:
   - chamomile cream `#efecdb` / `#f2efe0` (paper)
   - absinthe olive `#6e7f2f` (primary accent, vines)
   - dried-herb gold `#8a6d3b` (secondary accent)
   - nettle ink `#35402c` (darkest)
   - sage-muted `#7c7a62`

Style north star: **Alphonse Mucha meets a pressed-herbarium page** — Art
Nouveau whiplash curves, botanical line-work (yarrow, nettle, chamomile,
fern), restrained, lots of negative space, flat/printmaking feel (not glossy
3D, not photographic).

---

## 1. DMG installer background  →  `scripts/dmg-assets/background@2x.png`

**Size:** 1320 × 840 px (landscape). Also save a half-size copy at
`scripts/dmg-assets/background.png` (660 × 420) — or just let me downscale it.

> A textless Art Nouveau decorative background for a macOS installer window,
> in the style of Alphonse Mucha botanical line-work crossed with a pressed
> herbarium page. Warm chamomile-cream paper (#efecdb to #f2efe0, subtle
> vertical gradient). A delicate whiplash vine border in absinthe olive
> (#6e7f2f) frames the edges, with small chamomile flowers and fern fronds at
> the four corners and dried-herb-gold (#8a6d3b) filigree accents. The entire
> central and lower-middle area is calm EMPTY cream paper with no ornament —
> generous negative space — because two app icons sit there. Flat printmaking
> look, fine ink lines, no photo realism, no 3D, no glossy shading, NO TEXT OR
> LETTERS anywhere. Soft, light, airy, elegant.

**Notes:** the empty lower-center is non-negotiable — the Markdusk icon and the
Applications-folder alias are composited on top by `create-dmg`, roughly at the
left-third and right-third, vertically centered. Keep all ornament to the top
edge and the border.

---

## 2. Landing-page hero backdrop  →  `site/hero.png`

**Size:** 2400 × 1350 px (16:9, landscape). It sits BEHIND headline text, so
keep it low-contrast and quiet.

> A textless, atmospheric Art Nouveau botanical illustration for a website
> hero background — "markdown editor at dusk, as a herbalist's page." Warm
> chamomile-cream base (#efecdb) deepening very gently toward a dusky
> nettle-green (#35402c) in the lower-right corner only. Tall, elegant
> Mucha-style whiplash stems of yarrow, fern, and nettle rising from the
> bottom edge, drawn in fine absinthe-olive (#6e7f2f) and dried-herb-gold
> (#8a6d3b) lines, fading to almost nothing across the upper-left two-thirds so
> headline text can overlay it cleanly. Flat printmaking / lithograph feel,
> soft, light, lots of breathing room, NO TEXT, NO LETTERS, no UI, no devices.

**Notes:** the left/upper area must stay near-empty pale cream for legible
overlaid copy. Think wallpaper, not poster.

---

## 3. Ornamental vine divider  →  `site/ornament.png`  (transparent)

**Size:** 1600 × 240 px, **transparent background (PNG with alpha)**.

> A single horizontal Art Nouveau botanical divider ornament — a symmetrical
> whiplash vine with chamomile blossoms and a central fern fleuron — drawn in
> fine absinthe-olive (#6e7f2f) and dried-herb-gold (#8a6d3b) line-work, in the
> style of Mucha / William Morris. Fully transparent background (alpha), no
> paper fill, no box. Flat, elegant, symmetrical, NO TEXT. Centered, with the
> vine tapering to fine tips at the left and right edges.

**Notes:** used as a section break on the landing page; transparency lets it
sit on the cream page.

---

## 4. (optional) App-icon refresh  →  `crates/markdusk-app/icons/icon-1024.png`

Only if you want to replace the current icon. **Size:** 1024 × 1024 px.

> A macOS app icon: a single elegant Art Nouveau "M" monogram entwined with a
> chamomile sprig and a fern frond, in absinthe-olive (#6e7f2f) and
> dried-herb-gold (#8a6d3b) on a warm chamomile-cream (#efecdb) rounded-square
> field with a soft dusk-green (#35402c) inner shadow. Mucha-style line-work,
> flat, refined, centered, generous padding, NO TEXT other than the single
> stylized M as a decorative monogram.

**Notes:** if you generate this, tell me and I'll regenerate the full `.icns`
set (`icon.icns` + the sized PNGs) from it with `iconutil`/`sips`.
