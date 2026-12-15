# DESIGN.md (draft)

Status: **approved by the maintainer on 2026-12-15.** Implemented on the `ui/tokens` branch. Changes from here on are recorded as decisions in the sections below. Roadmap step 4 in `docs/REFACTOR.md`. Records only what the maintainer has confirmed; everything else is under "Open". Design decisions are the maintainer's.

Current visual reference: **H3**, `mockups/h3-0-start.html` and the `h3-*.html` files (gitignored throwaway mockups; static HTML, open from disk).

## Audience and constraints

- **Phone** (360×621) and **Surface Pro in portrait** (~912 px wide) for the maintainer.
- **Desktop** for recruiters: this is a portfolio piece, so it has to look professional and deliberate.
- **No dark mode.**
- No backend. Everything stays static.
- Mockups are static HTML that opens from disk (`file://`) on Windows: no ES modules and no required local server.

## Look

- **Palette** (cream paper, ink, one red):

  | Token | Value | Use |
  |---|---|---|
  | paper | `#f6f0e1` | page background |
  | page | `#fbf7ec` | framed sheet, inputs |
  | ink | `#211e19` | text, rules, graphics |
  | soft | `#6e6555` | secondary text |
  | rule | `#ddd2ba` | dividers |
  | hi | `#efe6d1` | hover / preview row |
  | red | `#b8321f` | **attention**: match underlines, "saved to set list" |

- **Red is for attention:**
  - **the match underline**, the site's main feature, so it's exaggerated on purpose
  - set-list "saved" marks

  Not for filters, selection or the pinned row; those use ink.
- **Display font: Special Elite** (typewriter), for the wordmark, tune titles in the panel, and small labels.
- **Body font: Pochaevsk** (chosen 2026-12-10 over Fraunces and Ubuntu, from the font lab, `mockups/font-lab/finalists.html`). OFL licence, self-hosted from `@fontsource/pochaevsk`. Rules that follow from it:
  - **Size up:** it runs small and light. Body about **17 px**, secondary text (composers, counts) about **14 px**, never under 14.
  - **One weight only, but the faked bold is fine:** browsers synthesise bold for it, and on the finalists page that read well. **Bold may be used.** Check it on the real devices (phone and Surface), since each browser fakes bold slightly differently. If one renders it badly, use a hairline text stroke (`-webkit-text-stroke`) for a bold that looks the same everywhere. No real italic either; avoid relying on italics.
  - **♭ and ♯** aren't in the font. Key signatures use the Petaluma music glyphs; text mentions need a fallback font that has them.
- **Handwriting (Petaluma Script) used with restraint.** Overusing it was rejected.

## Graphics

Graphics carry the page instead of sparse text. Confirmed:

- **Frame:** a thick and thin double rule with our own scroll-and-spade corners, in the spirit of the 6th edition title page, not traced from it. Desktop. The softened version in H3 (smooth scroll curves, rounded spade tips, rounded inner rule) is approved.
- **Key signature graphic** in the tune panel: a small staff with a clef and the key's flats or sharps (from the Petaluma music font, SMuFL). Called out as a genuinely *useful* graphic.
  - **Key rule (intentional, keep as is):** a tune with iReal metadata but no listed key shows **C major**, which the iReal data set means deliberately. Tunes with no metadata at all show no key.
- **Book spines** as the edition filter, **desktop only**: one spine per edition (2–6), **numeral only** (drop the "TH" / "ND" suffix). A spine and its edition column heading are the same button (see Filters).
- **Tacet-style no-results state** (also the 404 page): a staff with a multi-bar rest. **Drop the word "tacet"**; keep the drawing.
- **Edition columns** in the result list (from mockup G4): one column per edition, marked with a **notehead** (Petaluma music font) where the edition has the tune, red if it's on the set list. Clear, and fills the row well.
- **Rehearsal letters:** A–Z in boxed handwriting, like the rehearsal marks on Real Book charts. **Kept**, as the index dividers and the A–Z filter, on desktop. Removed on phones (see Phones).
- Not now: a custom icon set.
- **Frame is desktop only.** Phones get the plain paper background, no corners.
- **Wordmark:** the clef + "Real Finder" lockup as in the mockups. **Favicon:** the clef alone, ink on paper.

## Layout and interaction

- **Search bar with suggested searches right under it** ("try …"). Draws attention to the search and shows how to use it.
- **One merged result list:** exact matches first, then fuzzy matches. Fuzzy results fill in when exact matches thin out; the threshold is a sweet spot to find by UX testing.
- **Match highlighting as you type, in red:** exact matches get a straight underline under the matched part. Fuzzy matches get a **wavy underline from the first matched character to the last**.
- The fuzzy search needs a **score cutoff**, otherwise filters pad the list with junk (found in the H mockups: "autumn" filtered to the 6th edition returned "Invitation", "Meditation").
- **No query shows the full index** (A–Z) rather than an empty page.
- **Sorting ignores a leading "The", "A" or "An"** (library style), so "A Fine Romance" sits under F and "The Girl From Ipanema" under G.
- **Filters, not pages or jumps:**
  - The **Editions page becomes an edition filter** on the main list. That also gives "search within one edition".
  - **Clicking an edition column heading and clicking its book spine do the same thing**, on every device. Phones simply don't show the spines; the headings are the filter there.
  - **Letters (A–Z) are a filter too.** Clicking one must not scroll the page.
- **Library → search transition:**
  - Focusing the search bar collapses the rehearsal-letter dividers in the list, so the list closes up into one continuous list. The A–Z filter at the top stays.
  - Typing then only removes rows.
  - Leaving the box empty plays it in reverse.
  - **300 ms** for the collapse, with a 200 ms fade so the letters disappear before the rows close up (tuned by the maintainer after trying 150 ms, 500 ms and 2 s).
  - **No reduced-motion handling anywhere** (maintainer's decision): the collapse, spine pulls and bottom sheet animate even when the system asks for reduced motion.
  - Never auto-focus the search box on load.
  - Rejected: the first typed character acting as a letter filter.
- **Filters show their state everywhere:** the active spine pulls out in paper and ink (no red), a rotated stamp names the edition in ink, and the matching column heading highlights. The count line names all active filters, with a "clear filters" link.
- **Side panel on desktop:** hovering a tune previews it. **Clicking pins it** until clicked again; while pinned, hovering doesn't change it. The pinned row gets an ink bar *outside* the row, so its text doesn't move.
- **Everything under 1100 px (phones and the Surface in portrait) behaves like a phone.**
- **Phones and tablets: a bottom sheet.** Tapping a tune opens its details in a sheet that slides up (swipe down or Back closes it). Replaces inline expansion.
- **Phones drop the spines and the rehearsal-letter dividers.** They're polish that doesn't fit the small screen. No function is lost, since the column headings filter by edition.
- **Phone filter row:** one compact line with two native dropdowns, `Edition [All]` and `Letter [All]`. They open the phone's own picker, and the edition dropdown stays in sync with the column headings. Mocked and approved in `mockups/h3-10-phone-filters.html`: square corners, at least 44 px tall, filled in the `hi` colour when set. Letter lists only letters that have tunes. Tried and rejected: a styled picker (`appearance: base-select`) with the letters as a grid of rehearsal boxes; the native picker is better.
- **Set list:**
  - Added **per edition**, from the panel.
  - A small indicator in the list shows tunes already on the set list.
  - The set list lives on its own page. A first round of layouts (S1–S4 in `mockups/s*-setlist-*.html`: running order, gig sheet, vinyl, sets) was not liked; S5 below was chosen.
  - **Its own page, never merged into search.**
  - **Layout chosen: S5** (`mockups/s5-setlist-{az,key,style,mine}.html`):
    - Rows: the typewriter title opens the chart directly. A quiet second line gives composer, key and style; whichever one the page is grouped by is left out. The edition and page sit small on the right. No numbers.
    - **Group by A to Z / key / feel** ("feel" is the label for the iReal style). **Every grouping gets the same header:** a rehearsal box, then the count. Key headers box the key name and add the key signature drawing beside the box (once per group, not per song).
    - Two columns on desktop, one on phones.
  - **"Clear the list"** crosses everything out the same way, with one "put back all". No dialog.
  - **Removing (approved, `mockups/s6-setlist-crossed-out.html`):** the row stays in place, struck through in ink and faded, and "remove" becomes "put back". It's removed from storage at once; the row disappears on reload or when you leave the page. The count line says "46 tunes, 2 crossed out". No toast, no confirm dialog.
  - **Empty list (approved, `s7-setlist-empty.html`):** the no-results drawing, "Nothing saved yet.", how to add tunes from search, and a link to the example.
  - **Shared link (approved, `s8-setlist-shared.html`):** "copy link" puts the list in the URL. Opening it shows a read-only list with the same banner as example mode and "Copy it to my set list". Example mode is a shared link that ships with the site.
  - **Copying into your list merges, never replaces (approved, `s9-setlist-after-copy.html`):** a one-time note says "Added 39 tunes. 9 were already on your list."
  - **It's a repertoire, closer to favorites than a gig set.** Order doesn't matter.
  - From the first round:
    - **Rejected:** vinyl side A / side B framing, and emphasis on the song number.
    - **Leaning away:** set breaks. They looked more interesting but hurt usability.
    - **Mixed:** song titles in the typewriter font (feels like a set list scrawled on a napkin) are liked, but not if it costs the metadata. The per-song key signature feels a little loud, though not terrible.
  - **Naming:** keep **"Set list"** (nav, page title, panel buttons). It's really a repertoire, but "set list" reads better. The site stays **slightly anonymous**: no maintainer's name anywhere.
  - **The example is called "Starter standards"**, which gives it a reason to exist: a list to begin from, then copy and make your own. Banner along the lines of "Starter standards, a set list to begin from. It's read-only. Copy it to my set list". Links that point to it ("see the example") use the name. Keep the existing `/SetList/Example` URL working (the maintainer's bookmarks).
  - **The read-only example mode matters:** the maintainer uses it as a personal set list that works on every device for free. It has to look as good as the normal mode.
- The list shows **editions, not page numbers.** Pages appear in the panel.
- **"open PDF" is the primary action** in the tune panel, drawn as a measure like the nav: pale staff lines through the words (no knockout behind the text, like the nav), a barline in and a final (thin + thick) barline out. Hover darkens the staff and fills the measure. "add to set" stays a text link.
- **The panel keeps one layout with or without metadata:** tunes without it show a pale empty staff with "Key not listed" / "Feel not listed", so hovering down the list doesn't make the panel jump.
- **Suggested searches** ("try"): misty, blue bo, autumn leaves, girl from ipanema. Clicking one is a fresh search and clears the filters.
- **Footer:** the full-book PDF links, on a hairline rule (`rule-strong`, so it shows on the desk colour) just under the frame.
- **No layout shift:** controls never move when filters or results change. "clear filters" keeps its space when hidden, and the page always reserves the scrollbar's width (thin, in the palette).
- **Page numbers are the least informative thing on any page.** Wherever they appear (panel, set list), keep them small and quiet. They're a lookup detail, not content.

## Navigation and pages

- **Nav: each item is its own five-line measure** with barlines at both ends, and a **quarter rest between items**: `‖ Search ‖ 𝄽 ‖ Set list ‖ 𝄽 ‖ How it works ‖`. **Option A** from `mockups/h3-7-nav-options.html`:
  - **Lines:** pale (rule colour) behind the text, with square corners.
  - **Current page:** ink barlines and ink text, lines stay pale. Other measures get soft text; hover darkens them.
  - **Rest:** the Petaluma music font's quarter rest, in soft colour.
  - **Tapping:** the staff is drawn about 25 px tall, with invisible padding to a 44 px tap target.
  - **Phones:** fits 360 px.
- **Nav items:** Search, Set list, How it works.
  - **No set list count** in the nav (too noisy).
  - The Editions page is gone (it's a filter now).
- **"How it works" page** for the project story. The maintainer rewrote it as a minimal page that mostly links to GitHub. **No stats or bragging** on the home page.
- **404 page approved** (`mockups/h3-9-404.html`): the no-results drawing (staff and multi-bar rest, no "tacet" word), "This page isn't in the book.", and a link back to search.

- **Tune panel:** build the structure as mocked in H3 (title, composer, key signature with key and style, one row per edition with "add to set" and "open PDF"). The maintainer may rewrite its text later.

## What we drew on

Instead of reference sites: the Real Book title pages (the 6th edition's frame), engraved-music conventions (staves, barlines, rests, rehearsal marks, key signatures in SMuFL glyphs), and typewritten set lists.

## Tokens

Taken from the H3 and S5 mockup CSS (`mockups/h3.css` and the S5 styles), then consolidated. The mockups used about fifteen font sizes and a few one-off colours; these merge them. Sizes are in `rem`, with the px they came from. Implemented in `src/style.css` (branch `ui/tokens`) as `@theme static`, so every variable is emitted and component `<style>` blocks can use them too. Two names changed in implementation because they clashed with Tailwind: the 32 px size is `display` (`text-page` collided with the `page` colour) and the reading width is `reading` (`max-w-prose` is a built-in utility). Font and text sizes are reset too (`--font-*: initial`, `--text-*: initial`).

```css
@theme {
  /* Colours. Replace Tailwind's palette entirely: nothing outside these should appear. */
  --color-*: initial;
  --color-paper: #f6f0e1;       /* page background */
  --color-page: #fbf7ec;        /* framed sheet, panel, bottom sheet, dropdowns */
  --color-desk: #ece4d0;        /* desktop only: the background around the framed sheet */
  --color-ink: #211e19;         /* text, rules, graphics */
  --color-soft: #6e6555;        /* secondary text, rests, inactive nav */
  --color-rule: #ddd2ba;        /* dividers, nav staff lines */
  --color-rule-strong: #b9ab8c; /* nav staff on hover and on the current page */
  --color-hi: #efe6d1;          /* hover / preview row, pinned row, active filter, banner */
  --color-red: #b8321f;         /* attention only: match underlines, saved-to-set-list marks */
  --color-white: #fff;          /* the search box only */
  --color-transparent: transparent;
  --color-current: currentColor;

  /* Fonts */
  --font-body: "Pochaevsk", Georgia, serif;   /* plus a fallback that has ♭ and ♯, picked in step 5 */
  --font-type: "Special Elite", "Courier New", monospace;
  --font-hand: "Petaluma Script", cursive;    /* rehearsal boxes only */

  /* Type scale. Pochaevsk runs small: body 17, never under 14. Only Special Elite labels go to 13. */
  --text-label: 0.8125rem;    /* 13  Special Elite: count line, column headings, group counts */
  --text-small: 0.875rem;     /* 14  composers, details line, edition and page */
  --text-ui: 0.9375rem;       /* 15  nav, actions, links, filter labels, "try" line */
  --text-body: 1.0625rem;     /* 17  body, titles in the search list */
  --text-body--line-height: 1.45;
  --text-title: 1.1875rem;    /* 19  set list titles (Special Elite), group headings */
  --text-title--line-height: 1.25;
  --text-input: 1.25rem;      /* 20  search input, rehearsal boxes */
  --text-lead: 1.3125rem;     /* 21  How it works lead, empty-list line */
  --text-brand: 1.5rem;       /* 24  wordmark */
  --text-heading: 1.625rem;   /* 26  tune title in the panel */
  --text-heading--line-height: 1.15;
  --text-display: 2rem;       /* 32  page titles */
  --text-display--line-height: 1.1;

  /* Spacing: Tailwind's default 4 px unit. The mockups' 6 / 10 / 14 / 18 px are p-1.5, p-2.5, p-3.5, p-4.5. */
  --spacing: 0.25rem;

  /* Radii: square by default. Only these are rounded. */
  --radius-*: initial;
  --radius-spine: 2px;        /* book spines */
  --radius-sheet: 14px;       /* top corners of the bottom sheet */
  --radius-frame: 18px;       /* the frame's thin inner rule */

  /* Shadows: these two, nothing else. */
  --shadow-*: initial;
  --shadow-sheet: 0 -10px 30px rgb(33 30 25 / 0.18);
  --shadow-search-focus: 0 0 0 3px var(--color-hi), 0 0 0 4.5px var(--color-ink);

  /* Breakpoints: two. Under 1100 px everything behaves like a phone. */
  --breakpoint-*: initial;
  --breakpoint-tab: 45rem;      /* 720   wider page padding */
  --breakpoint-desk: 68.75rem;  /* 1100  frame, side panel, spines, rehearsal letters */

  /* Layout */
  --container-sheet: 77.5rem;   /* 1240  framed sheet */
  --container-reading: 47.5rem; /* 760   How it works text */
}
```

Not tokens, but conventions to keep:

- **Borders** (Tailwind has no theme variables for widths, so use arbitrary values):
  - 1 px `rule` for dividers
  - 1.5 px `ink` for the search box, the column-heading rule and the bottom sheet's edge
  - 2 px `ink` for rehearsal boxes, the stamp and the current nav barlines
  - 3 px `ink` for the pinned-row bar and the shelf
  - 4 px `ink` for the frame
- **Sizes:** tap targets at least 44 px, result rows at least 48 px. The side panel is 360 px wide with a 56 px gap. Sheet padding is 56 × 64 px on desktop; page padding is 20 px on phones and 40 px from 720 px.
- **Motion:** hovers and spine pulls take 150 ms; the library → search collapse 300 ms. No `prefers-reduced-motion` handling (maintainer's decision).
- **Transparencies** use Tailwind's opacity modifiers, not new colours: the scrim behind the bottom sheet is `ink/28`, and the filtered column's tint is `ink/5`.
- **Music symbols are inline SVG, not a font.** The five symbols (treble clef, notehead, quarter rest, flat, sharp) are traced from Petaluma into `src/lib/music.ts` (about 5 kB) instead of loading the 225 kB Petaluma music font. They draw instantly and sit on the text baseline like the font glyphs did. Sizes (notehead 36 px, clef 34 px, rest 26 px) stay inside their components; they aren't part of the type scale. Petaluma Script (the handwriting) is still a font.

**Checked against Tailwind 4:** compiled with the project's `tailwindcss`. The token utilities are generated (`bg-paper`, `font-type`, `text-label`, `rounded-sheet`, `shadow-sheet`, `desk:grid`, `max-w-sheet`, `bg-ink/5`, `p-4.5`), and the resets remove the defaults (`bg-blue-500`, `rounded-lg`, `md:` no longer exist).

**Rollout:** the resets remove Tailwind's defaults, which the old pages used. The `ui/tokens` branch replaces all the old markup at once, so the resets are in from the start.

**Merged from the mockups** (small visual changes; flag any that matter):
- column headings 12 → 13 px
- group headings 18 → 19 px
- the index's rehearsal boxes 22 → 20 px
- the empty-list line 22 → 21 px
- set list page padding 72 → 64 px
- the nav's current-page staff lines `#c4b594` → `rule-strong`

## Avoid (reads as AI-generated)

- Three-card feature sections, centered hero headings, stat rows.
- Pills/chips, soft shadows on everything, stock icon sets.
- Copy with a bold lead-in on every sentence. Middle-dot separators everywhere. "→" arrows on every link.
- Sparse, timid pages: a little muted text floating in whitespace.
- Heavy theming: book-spread layouts, "liner notes", dot-leader index lines, handwriting everywhere. The "playful / for musicians" metaphors were rejected.

## Rejected

- **Previews of the real lead-sheet scan in the panel.** Helpful, but they don't solve the underlying problem of having no imagery.
- **Chord changes from the iReal data** in the panel.
- **Fonts:** Source Serif 4 (felt "Claude"-like), and Lobster / Rye / Jim Nightshade as display fonts.

## Open

- **The fuzzy-fallback threshold and the score cutoff:** first values in `src/lib/search.ts` (fuzzy fills in below 5 exact matches, cutoff 0.45, or 0.55 when nothing matches exactly). `bench:search` on `ui/tokens`: exact 33/33, approximate 18/22 (the old app: 31/33 and 19/22). Tune by UX testing.
- **Accessibility:** set aside for now; to be handled in the refactor from these docs. Contrast already checked: soft and red pass AA (4.5:1) on paper, page and hi (lowest: soft on hi, 4.63). The faded metadata on crossed-out rows doesn't, on purpose.
