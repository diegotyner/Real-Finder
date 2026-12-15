# Real Finder refactor + UI/UX redo — agent brief

**To the agent reading this:** you're helping the maintainer audit, refactor and restyle Real Finder. Read this brief before starting work, follow the locked choices, and ask before changing any of them.

- Repo: https://github.com/diegotyner/Real-Finder · Live: https://sheets.tynerlab.com/

## Goals

1. **Code quality.** The current code isn't high quality. Audit it, then refactor it into a clean, maintainable structure without breaking anything the live site does today.
2. **UI/UX polish.** A consistent design system applied sitewide, good on phone, tablet and desktop.
3. **Agentic practice (equal weight with 1–2).** This repo is a practice ground for Claude Code in an *existing* codebase: browser-in-the-loop UI work and a sandboxed container. The working habits matter as much as the output.

## Locked choices (ask before changing)

- **Environment: the `.sandbox/` container** (Docker Compose; adapted from Anthropic's reference devcontainer). See `.sandbox/README.md` for commands.
  - Runs as non-root `node`; the repo is mounted at `/workspace`; nothing else from the host is visible.
  - Egress firewall allows only GitHub (read-only, no credentials inside), the npm registry and the Anthropic API. It runs on every start and the container exits if it fails.
  - Dev server is published on `127.0.0.1:5173` only; start it with `npm run dev -- --host`.
  - Claude runs with permissions skipped *only* inside this container.
  - Git push happens outside the container; there are no push credentials inside.
  - New outbound hosts (e.g. Playwright's browser download) get added to the allowlist only when something actually needs them; installing at image build time is the alternative.
- **UI awareness: Playwright MCP.** After every UI change, screenshot at 375 / 768 / 1280 px and check the console for errors.
- **Git: small branches, one PR each** (`refactor/<step>`), no fork. `main` stays deployable; the maintainer reviews and merges every PR.

## Phases (in order)

1. ~~**Sandbox setup.**~~ Done 2026-12-09 (`.sandbox/`, merged to `main`).
2. ~~**`/init`**~~ Done 2026-12-09: instructions live in `AGENTS.md`; `CLAUDE.md` only imports it.
3. ~~**Audit (read-only, plan mode)**~~ Done 2026-12-09: `docs/AUDIT.md` (findings, decisions); the PR plan now lives in the Roadmap below. → `AUDIT.md` with ranked findings: structure, duplication, data loading, dead code, the legacy HTML page, accessibility, and `npm audit` results (don't run `npm audit fix` blindly). Combine with a Playwright UI audit (screenshots of every page at the three widths). The maintainer decides what gets fixed.
4. ~~**Smoke tests before rewriting:**~~ Done 2026-12-10 (PR #2): `tests/e2e/` plus report-only benchmarks in `tests/bench/`. Playwright tests for current behavior (search finds a song, setlists build, editions show). These later seed a CI/CD setup.
5. **Refactor, design and restyle**: reordered on 2026-12-10 to put the UI/UX work first. A few small refactors (dependencies, dead code, tsconfig), then DESIGN.md (approved before any restyling), shared components, restyle, and the remaining refactors after. See the Roadmap below.

## Roadmap

The ordered plan. This is the single source for "what's next". Finding IDs (F1…) and the evidence behind them are in `docs/AUDIT.md`. One branch and one PR per step.

**Every PR:** `npm run test:e2e` passes, `npm run typecheck` doesn't regress, and `npm run bench:bundle` output goes in the PR description. If a fix makes a `test.fail()` smoke test pass, remove the marker in the same PR.

### Done
- ~~Smoke tests~~ (PR #2): smoke suite, report-only benchmarks, original bundle baseline.
- ~~Bookkeeping~~: decisions recorded, `docs/HAND_FIX.md`, search golden set.

### Next

> **Redesign landed (2026-12-15):** steps 5 and 6 were built together on `ui/tokens` (PR #5), then merged via `redesign` into `main`. Tokens in `src/style.css`, logic in `src/lib/`, components in `src/components/{ui,search}`, new search, set list, How it works and 404 pages, smoke tests rewritten for the new UI, `strict` on (0 errors). Side effects: F1 (set list links) and F7 (Escape closes the details) now pass; routes are lazy-loaded; the app no longer reads `keyed_songs_metadata.json`. The full 1,624-row index renders without a virtual list (about 70 ms to re-render in dev) and was fine on the maintainer's phone.

1. ~~**Dependency updates**~~ Done (PR #4). (F14, F15): `npm update` within ranges, Vite 8, drop `rolldown-vite` (check that `@vitejs/plugin-vue` and `@tailwindcss/vite` support Vite 8). Clears the `npm audit` warnings. `@playwright/test` stays pinned to the sandbox's Chromium. First, so no effort is spent on tooling that's about to change.
2. ~~**Dead code**~~ Done (PR #4). (F4, F6, F13, F17): delete `OldHome`/`OldSearchResults`, `legacy.html` + `songs.ts` + the Home "Raw html site" link + the second Vite entry, `tailwind.config.js`, `public/jrb-3-ed/CAPITALIZE.sh`, unused imports, and the stale `utils/titleCase.ts` + `utils/createLinkTarget.ts` (only visible change: `The "in" Crowd` → `The "In" Crowd`). Commit messages say what was culled and that it's recoverable from git history.
3. ~~**tsconfig**~~ Done (PR #4). (F5): standard Vite+Vue config (`moduleResolution: "bundler"`, `resolveJsonModule`, `skipLibCheck`) so `typecheck` reports real errors while the new components get written.
4. ~~**DESIGN.md**~~ Approved 2026-12-15. Written with the maintainer and approved before any restyling: audience and constraints, Tailwind `@theme` tokens, reference sites, search layout (F11), dark mode, font. Ends with a tokens step: theme colours, type scale, spacing and radii written into DESIGN.md as `@theme` tokens from the final mockup.
5. ~~**Shared components**~~ Done (PR #5): built as the pieces the design needed (header, frame, bottom sheet on native `<dialog>`, key signature, music symbols, rest drawing) rather than generic `Button`/`Input`. Original plan (F7, F8): `Button`, `Modal` (native `<dialog>`: Escape, focus, scrolling), `Input` with a label, `SongRow`/result list, in `src/components/ui`, built from DESIGN.md's tokens. Merges the copy-pasted markup (result lists, setlist header). Turn on `strict` in `tsconfig.app.json` at the start of this step (+10 errors today, all in code this step and the restyle rewrite).
6. ~~**Restyle**~~ Done (PR #5), all pages at once rather than page by page. Original plan: page by page, assembled from the shared components (F9–F12): mobile nav, index table on phones, search layout, natural-order titles ("The Girl From Ipanema"). Screenshots at 375/768/1280 after every change. The new home page shows the full 1,624-row index when there's no query, so plan its render cost (render only visible rows, or in chunks) before building it.
7. **Broken links** (F1, F2). **Next.** F1 is already fixed in practice (set list entries resolve by edition + page), so the setlist key change is optional now; F2 and the other filename mismatches remain (`npm run bench:pdf-links`). `folder-lookup` scheme via a build-time manifest (99.9% in `bench:pdf-links`, +185 / −0, readable filenames), plus a setlist key based on edition + page (breaking change, no migration). Check `%2C`/`%23` links on the Vercel preview before merging.
8. **Data consolidation** (F3). Lazy-loading is done and the app no longer reads `keyed_songs_metadata.json`; what's left is moving the benchmarks off it and deleting it. Original plan: ship only `songs_metadata.json`, derive the per-edition index in code (verified lossless by `bench:data`), delete `keyed_songs_metadata.json`, lazy-load routes.
9. **Later**: Vitest unit tests for the search/data/link checks (see Test layering), search quality (the `bench:search` misses and the "Mr. P.c." casing bug), CI.

**Maintainer, after step 8:** work through `docs/HAND_FIX.md` (alias duplicates, which sit next to each other in the new A–Z list, ed. 6 p.434), with one JSON file to edit by then. Log changes in `log_of_manual_edits.txt`.

**Test layering (step 9):** Playwright keeps only what needs a browser (smoke suite, `bench:bundle`'s per-route measurement, the dev-server HTTP check). Once logic lives in plain TS modules, `bench:search`, `bench:data` and the `bench:pdf-links` host-model/manifest checks become Vitest unit tests.

### Long-term / not now
- Renaming PDF files to a new scheme (see Out of scope).
- Product features from the README roadmap (search by composer/feel/key/genre, progression finder, noodle saver). The refactor shouldn't block them.

## Working rules

- **Read the code before changing it.** The maintainer wants to understand the result; explain non-obvious changes briefly.
- **Design decisions are the maintainer's.** Propose; don't redesign on your own.
- **Styling rules (once DESIGN.md exists):** tokens only, no arbitrary values like `text-[13px]`; reuse components in `src/components/ui`.
- **Lean code:** reuse what exists → standard library / native browser and Vue features → new code last. Track before/after line counts if possible.
- **Stop and reset** if the same fix fails 2–3 times, tests get edited just to pass, or "should work" is claimed without running it.
- Small commits; never push to or merge into `main` yourself.

## Out of scope (for now)

- The Python data pipeline (`data_wrangling_notebooks/`, `utility_notebooks/`, OCR). The refactor is the site only. *(Default; can change.)*
- New features from the repo's roadmap (filtering by composer/feel/key/genre, progression finder, noodle saver). The refactor shouldn't block them, but they aren't part of this work.
- CI/CD beyond the smoke tests 
- **A backend.** The site stays static (Vercel): data, search and setlists all stay client-side. Solutions that need a server (APIs, accounts, server-side PDF lookup) are off the table.
- **Long-term: renaming PDF files in `public/` to a new scheme.** Deferred: it's riskier and slower to undo than changing how links are built. Fix links in code first, using `npm run bench:pdf-links` to compare schemes. Any future scheme must keep readable, title-based filenames, because songs often get downloaded straight from the link.

## Open questions

- [x] Keep or drop `legacy.html`? → Drop (in the dead-code refactor PR).
- [x] Dark mode in v1 of the design system? → No (recorded in DESIGN.md).
- [x] Deployment: the repo has a `vercel.json`, so likely Vercel. Confirm whether a merge to `main` auto-deploys and whether PRs get preview URLs. → Yes to both (Production deployments on merge, Preview deployments on PRs).
- [x] `@tailwindcss/oxide` install script is skipped by npm's script approval; confirm styles still build, approve it if not. → Styles build fine (native binary ships as an optional dependency; AUDIT F13). No approval needed.
