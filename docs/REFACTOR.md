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
3. ~~**Audit (read-only, plan mode)**~~ Done 2026-12-09: `docs/AUDIT.md` (findings, decisions, PR sequence). → `AUDIT.md` with ranked findings: structure, duplication, data loading, dead code, the legacy HTML page, accessibility, and `npm audit` results (don't run `npm audit fix` blindly). Combine with a Playwright UI audit (screenshots of every page at the three widths). The maintainer decides what gets fixed.
4. ~~**Smoke tests before rewriting:**~~ Done 2026-12-10 (PR #2): `tests/e2e/` plus report-only benchmarks in `tests/bench/`. Playwright tests for current behavior (search finds a song, setlists build, editions show). These later seed a CI/CD setup.
5. **Refactor PRs.** Restructuring into shared components (Button, Card, Input, SearchResult, ...) is also the first step of the design system.
6. **DESIGN.md**, written with the maintainer and approved before any restyling: audience and constraints, Tailwind tokens (colors, type scale, spacing, radius), a few reference sites.
7. **Restyle PRs** following DESIGN.md.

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
- [ ] Dark mode in v1 of the design system? → Decide in DESIGN.md.
- [x] Deployment: the repo has a `vercel.json`, so likely Vercel. Confirm whether a merge to `main` auto-deploys and whether PRs get preview URLs. → Yes to both (Production deployments on merge, Preview deployments on PRs).
- [x] `@tailwindcss/oxide` install script is skipped by npm's script approval; confirm styles still build, approve it if not. → Styles build fine (native binary ships as an optional dependency; AUDIT F13). No approval needed.
