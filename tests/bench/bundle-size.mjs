/**
 * Bundle size report. REPORT ONLY.
 *
 *   npm run bench:bundle                     → bench-results/bundle.md (paste into the PR) + bundle.json
 *   npm run bench:bundle -- --write-baseline → creates tests/bench/baselines/bundle.baseline.json
 *
 * The baseline is the ORIGINAL pre-refactor measurement and is committed. This script
 * refuses to overwrite it; to re-baseline on purpose, delete the file first.
 *
 * Measures:
 *  - every built asset (raw + gzip), with hashes stripped so builds can be compared
 *  - what each route actually downloads (same-origin JS/CSS), loading it in Chromium
 *    against `vite preview`, so this stays accurate once routes are lazy-loaded
 *
 * Builds into a temp dir with copyPublicDir: false (skips the ~140 MB of PDFs).
 */
import { build, preview } from "vite";
import { chromium } from "@playwright/test";
import { mkdtempSync, rmSync, readdirSync, readFileSync, statSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { execSync } from "node:child_process";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const BASELINE = join(ROOT, "tests/bench/baselines/bundle.baseline.json");
const OUT_DIR = join(ROOT, "bench-results");
// Routes that exist today. Routes only in the baseline (e.g. /legacy.html, removed in the
// dead-code cleanup) are listed as "removed": measuring them now would hit the SPA fallback.
const ROUTES = ["/", "/SetList/Personal", "/SetList/Example", "/index/2", "/index/6", "/how-it-works", "/this-does-not-exist"];

const writeBaseline = process.argv.includes("--write-baseline");
if (writeBaseline && existsSync(BASELINE)) {
  console.error(`Refusing to overwrite the original baseline: ${relative(ROOT, BASELINE)}\nDelete it first if you really mean to re-baseline.`);
  process.exit(1);
}

const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
const gz = (buf) => gzipSync(buf, { level: 9 }).length;
/** "assets/main-CBB5DTIs.js" → "assets/main.js" so builds can be compared. */
const stableName = (p) => p.replace(/-[A-Za-z0-9_-]{8}(\.[a-z0-9]+)$/, "$1");
const sh = (cmd) => {
  try {
    return execSync(cmd, { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
};

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

async function measure() {
  const outDir = mkdtempSync(join(tmpdir(), "rf-bundle-"));
  try {
    await build({
      root: ROOT,
      logLevel: "warn",
      build: { outDir, emptyOutDir: true, copyPublicDir: false, reportCompressedSize: false },
    });

    // 1. Static assets
    const assets = walk(outDir)
      .filter((p) => /\.(js|css|html)$/.test(p))
      .map((p) => {
        const buf = readFileSync(p);
        return { file: stableName(relative(outDir, p)), raw: buf.length, gzip: gz(buf) };
      })
      .sort((a, b) => b.raw - a.raw);
    const sum = (list, ext, k) => list.filter((a) => a.file.endsWith(ext)).reduce((n, a) => n + a[k], 0);
    const totals = {
      js: { raw: sum(assets, ".js", "raw"), gzip: sum(assets, ".js", "gzip") },
      css: { raw: sum(assets, ".css", "raw"), gzip: sum(assets, ".css", "gzip") },
    };

    // 2. Per-route downloads
    const server = await preview({ root: ROOT, logLevel: "warn", build: { outDir }, preview: { port: 4180, strictPort: false } });
    const base = server.resolvedUrls.local[0].replace(/\/$/, "");
    const browser = await chromium.launch();
    const routes = {};
    try {
      for (const route of ROUTES) {
        const page = await browser.newPage();
        const got = new Map();
        page.on("response", async (res) => {
          const url = new URL(res.url());
          if (url.origin !== new URL(base).origin || !/\.(js|css)$/.test(url.pathname)) return;
          try {
            const body = await res.body();
            got.set(stableName(url.pathname.slice(1)), { raw: body.length, gzip: gz(body) });
          } catch {}
        });
        await page.goto(base + route, { waitUntil: "networkidle" });
        await page.close();
        const files = [...got.entries()].map(([file, s]) => ({ file, ...s }));
        routes[route] = {
          files: files.map((f) => f.file).sort(),
          js: { raw: sum(files, ".js", "raw"), gzip: sum(files, ".js", "gzip") },
          css: { raw: sum(files, ".css", "raw"), gzip: sum(files, ".css", "gzip") },
        };
      }
    } finally {
      await browser.close();
      await new Promise((r) => server.httpServer.close(r));
    }

    return {
      measuredAt: new Date().toISOString(),
      commit: sh("git rev-parse --short HEAD"),
      branch: sh("git rev-parse --abbrev-ref HEAD"),
      dirty: sh("git status --porcelain -- src index.html vite.config.ts") !== "",
      totals,
      routes,
      assets,
    };
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

function delta(now, then) {
  if (then === undefined) return "new";
  const d = now - then;
  if (d === 0) return "±0";
  const pct = then ? ` (${d > 0 ? "+" : ""}${((100 * d) / then).toFixed(1)}%)` : "";
  return `${d > 0 ? "+" : "−"}${kb(Math.abs(d))}${pct}`;
}

function markdown(cur, baseline) {
  const b = baseline ?? null;
  const lines = [
    `### Bundle size`,
    ``,
    `Current: \`${cur.branch}@${cur.commit}\`${cur.dirty ? " (uncommitted changes)" : ""} · Baseline: ${b ? `\`${b.branch}@${b.commit}\` (${b.measuredAt.slice(0, 10)}, pre-refactor)` : "_none yet_"}`,
    ``,
    `| | baseline (gzip) | current (gzip) | Δ |`,
    `| --- | --- | --- | --- |`,
    `| **All JS** | ${b ? kb(b.totals.js.gzip) : "—"} | ${kb(cur.totals.js.gzip)} | ${b ? delta(cur.totals.js.gzip, b.totals.js.gzip) : ""} |`,
    `| **All CSS** | ${b ? kb(b.totals.css.gzip) : "—"} | ${kb(cur.totals.css.gzip)} | ${b ? delta(cur.totals.css.gzip, b.totals.css.gzip) : ""} |`,
    ...[...new Set([...ROUTES, ...Object.keys(b?.routes ?? {})])].map((r) => {
      const c = cur.routes[r];
      const o = b?.routes?.[r];
      const now = c ? c.js.gzip + c.css.gzip : undefined;
      const then = o ? o.js.gzip + o.css.gzip : undefined;
      if (now === undefined) return `| \`${r}\` downloads | ${kb(then)} | removed | −${kb(then)} |`;
      return `| \`${r}\` downloads | ${o ? kb(then) : "—"} | ${kb(now)} | ${o ? delta(now, then) : ""} |`;
    }),
    ``,
    `<details><summary>Assets (raw / gzip)</summary>`,
    ``,
    `| file | baseline raw | current raw | current gzip | Δ raw |`,
    `| --- | --- | --- | --- | --- |`,
  ];
  // The entry chunk was "main" while vite.config.ts listed named inputs (main + legacy); since the
  // dead-code cleanup it's Vite's default "index". Same chunk, so compare it across the rename.
  const RENAMED = { "assets/main.js": "assets/index.js", "assets/main.css": "assets/index.css" };
  const baseAssets = new Map((b?.assets ?? []).map((a) => [RENAMED[a.file] ?? a.file, a]));
  const names = [...new Set([...cur.assets.map((a) => a.file), ...baseAssets.keys()])];
  for (const name of names) {
    const c = cur.assets.find((a) => a.file === name);
    const o = baseAssets.get(name);
    lines.push(`| ${name} | ${o ? kb(o.raw) : "—"} | ${c ? kb(c.raw) : "removed"} | ${c ? kb(c.gzip) : "—"} | ${c && o ? delta(c.raw, o.raw) : c ? "new" : `−${kb(o.raw)}`} |`);
  }
  lines.push(``, `</details>`, ``, `_Route downloads = same-origin JS+CSS fetched when loading that route in Chromium against \`vite preview\`. Generated by \`npm run bench:bundle\`._`, ``);
  return lines.join("\n");
}

const current = await measure();

if (writeBaseline) {
  mkdirSync(join(ROOT, "tests/bench/baselines"), { recursive: true });
  writeFileSync(BASELINE, JSON.stringify({ note: "ORIGINAL pre-refactor bundle baseline. Do not overwrite.", ...current }, null, 2) + "\n");
  console.log(`Baseline written: ${relative(ROOT, BASELINE)}`);
}

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : null;
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, "bundle.json"), JSON.stringify({ baseline, current }, null, 2));
const md = markdown(current, baseline);
writeFileSync(join(OUT_DIR, "bundle.md"), md);
console.log(md);
console.log(`→ ${relative(ROOT, join(OUT_DIR, "bundle.md"))} (paste into the PR description)`);
