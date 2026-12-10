/**
 * PDF link scheme benchmark. REPORT ONLY: this never fails on results.
 *
 * Question: if we change how "View PDF" links are built (without renaming any
 * file in public/), which links get fixed and which break?
 *
 * For every link the app can produce (by source), each scheme builds a URL, and
 * each URL is scored by two checkers:
 *  - "vite-dev": real HTTP request to the dev server. "Resolves" = 200 + application/pdf
 *    (missing files get 200 + the HTML app shell). Vite (dev AND preview) decodes paths
 *    with decodeURI, so %2C %23 %3F stay encoded and miss: a Vite quirk.
 *  - "host-model": what a typical static host does (likely Vercel; unverified, it's
 *    firewalled from the sandbox). The browser parses the URL (raw ? or # cuts the path),
 *    then the server fully decodes the path and looks the file up in public/.
 *
 * Every scheme keeps the song title in the filename, so downloaded PDFs stay readable.
 *
 * Run: npm run bench:pdf-links  → console table + bench-results/pdf-links.{json,md}
 */
import { test, type APIRequestContext } from "@playwright/test";
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../../", import.meta.url);
// Plain path for decoded filenames: new URL() would re-read a decoded "#" or "?" as fragment/query.
const publicDir = fileURLToPath(new URL("public/", root));
const readJson = (p: string) => JSON.parse(readFileSync(new URL(p, root), "utf8"));

type Metadata = { title: string; found: { edition_found: number; page_number: number; scanned_title: string }[] }[];
type EditionIndex = Record<string, { title: string; scanned_title: string; page_number: number }[]>;

// ---------------------------------------------------------------------------
// Sources: what title each part of the app passes to createLinkTarget today.
// ---------------------------------------------------------------------------
type Entry = { source: string; edition: number; page: number; input: string; label: string };

function collectEntries(): Entry[] {
  const metadata: Metadata = readJson("src/data/songs_metadata.json");
  const index: EditionIndex = readJson("src/data/keyed_songs_metadata.json");
  const entries: Entry[] = [];

  for (const song of metadata) {
    for (const f of song.found) {
      const base = { edition: f.edition_found, page: f.page_number, label: `${song.title} (ed.${f.edition_found} p.${f.page_number})` };
      // SongMetadata.vue: createLinkTarget(item.scanned_title, ...)
      entries.push({ ...base, source: "search modal", input: f.scanned_title });
      // SongMetadata.vue stores getNormalizedTitle(scanned_title); SetList.vue links from it.
      entries.push({ ...base, source: "setlist (added via search)", input: f.scanned_title.trim().toLowerCase() });
    }
  }
  for (const [ed, rows] of Object.entries(index)) {
    for (const row of rows) {
      const base = { edition: Number(ed), page: row.page_number, label: `${row.title} (ed.${ed} p.${row.page_number})` };
      // SongIndex.vue: createLinkTarget(song.scanned_title, ...)
      entries.push({ ...base, source: "edition index", input: row.scanned_title });
      // SongIndex.vue stores getNormalizedTitle(song.title) (canonical title, AUDIT F1).
      entries.push({ ...base, source: "setlist (added via index)", input: row.title.trim().toLowerCase() });
    }
  }
  return entries;
}

// ---------------------------------------------------------------------------
// Schemes: (title input, edition, page) → href, or null if it can't build one.
// ---------------------------------------------------------------------------
const dir = (ed: number, page: number) => `/jrb-${ed}-ed/${page}/`;
const underscored = (s: string) => s.trim().replaceAll(" ", "_");
const stripUnsafe = (s: string) => s.replace(/[?#%]/g, ""); // URL-reserved chars that break paths
const normalize = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, ""); // for fuzzy filename matching

const pdfsInFolder = new Map<string, string[]>();
function listFolder(ed: number, page: number): string[] {
  const key = dir(ed, page);
  if (!pdfsInFolder.has(key)) {
    const p = new URL(`public${key}`, root);
    pdfsInFolder.set(key, existsSync(p) ? readdirSync(p).filter((f) => f.endsWith(".pdf")) : []);
  }
  return pdfsInFolder.get(key)!;
}

type Scheme = { name: string; description: string; build: (input: string, ed: number, page: number) => string | null };

const SCHEMES: Scheme[] = [
  {
    name: "current",
    description: "What the app does today: trim, spaces→_, UPPERCASE, no encoding.",
    build: (s, ed, p) => `${dir(ed, p)}${underscored(s).toUpperCase()}.pdf`,
  },
  {
    name: "encoded",
    description: "current + encodeURIComponent on the filename.",
    build: (s, ed, p) => `${dir(ed, p)}${encodeURIComponent(underscored(s).toUpperCase())}.pdf`,
  },
  {
    name: "strip-unsafe",
    description: "current, with ? # % removed from the title.",
    build: (s, ed, p) => `${dir(ed, p)}${stripUnsafe(underscored(s)).toUpperCase()}.pdf`,
  },
  {
    name: "strip-unsafe+encoded",
    description: "? # % removed, then encodeURIComponent.",
    build: (s, ed, p) => `${dir(ed, p)}${encodeURIComponent(stripUnsafe(underscored(s)).toUpperCase())}.pdf`,
  },
  {
    name: "preserve-case",
    description: "Like strip-unsafe+encoded but keeps the title's original casing (no UPPERCASE).",
    build: (s, ed, p) => `${dir(ed, p)}${encodeURIComponent(stripUnsafe(underscored(s)))}.pdf`,
  },
  {
    name: "folder-lookup",
    description:
      "Link to the real file in the page folder: the only PDF there, or the one whose letters/digits match the title. " +
      "Filenames stay as-is (readable). In the app this would need a build-time manifest of public/.",
    build: (s, ed, p) => {
      const files = listFolder(ed, p);
      const pick =
        files.length === 1 ? files[0] : files.find((f) => normalize(f.replace(/\.pdf$/, "")) === normalize(s));
      return pick ? `${dir(ed, p)}${encodeURIComponent(pick.replace(/\.pdf$/, ""))}.pdf` : null;
    },
  },
];

// ---------------------------------------------------------------------------
// HTTP check with de-duplication and bounded concurrency.
// ---------------------------------------------------------------------------
async function checkAll(request: APIRequestContext, hrefs: string[], concurrency = 24) {
  const result = new Map<string, boolean>();
  const queue = [...new Set(hrefs)];
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      for (let href = queue.pop(); href !== undefined; href = queue.pop()) {
        const res = await request.get(href);
        result.set(href, res.status() === 200 && (res.headers()["content-type"] ?? "").includes("application/pdf"));
      }
    }),
  );
  return result;
}

// ---------------------------------------------------------------------------

test("PDF link scheme benchmark (report only)", async ({ request }) => {
  test.setTimeout(180_000);

  const entries = collectEntries();
  const sources = [...new Set(entries.map((e) => e.source))];
  const hrefs = SCHEMES.map((s) => entries.map((e) => s.build(e.input, e.edition, e.page)));
  const ok = await checkAll(request, hrefs.flat().filter((h): h is string => h !== null));
  const checkers: Record<string, (href: string) => boolean> = {
    "vite-dev": (h) => ok.get(h) === true,
    "host-model": (h) => {
      const { pathname } = new URL(h, "http://host"); // browser: raw ? / # end the path
      let decoded: string;
      try {
        decoded = decodeURIComponent(pathname);
      } catch {
        return false;
      }
      return decoded.endsWith(".pdf") && existsSync(join(publicDir, decoded));
    },
  };
  const checkerNames = Object.keys(checkers);
  const resolvesBy = (checker: string, si: number, ei: number) => {
    const h = hrefs[si][ei];
    return h !== null && checkers[checker](h);
  };

  // Totals per checker × scheme × source.
  const tables = Object.fromEntries(checkerNames.map((c) => [c, SCHEMES.map((scheme, si) => {
    const resolves = (s: number, i: number) => resolvesBy(c, s, i);
    const row: Record<string, string> = { scheme: scheme.name };
    let total = 0;
    for (const source of sources) {
      const idx = entries.flatMap((e, i) => (e.source === source ? [i] : []));
      const n = idx.filter((i) => resolves(si, i)).length;
      total += n;
      row[source] = `${n}/${idx.length}`;
    }
    row.total = `${total}/${entries.length} (${((100 * total) / entries.length).toFixed(1)}%)`;
    return row;
  })]));

  // Wins/losses vs. current, per checker × scheme.
  const diffsFor = (c: string) => SCHEMES.slice(1).map((scheme, j) => {
    const resolves = (s: number, i: number) => resolvesBy(c, s, i);
    const si = j + 1;
    const fixed: string[] = [];
    const broke: string[] = [];
    entries.forEach((e, i) => {
      const before = resolves(0, i);
      const after = resolves(si, i);
      const line = `[${e.source}] ${e.label}: ${hrefs[0][i]} → ${hrefs[si][i] ?? "(no match)"}`;
      if (!before && after) fixed.push(line);
      if (before && !after) broke.push(line);
    });
    return { scheme: scheme.name, fixed, broke };
  });
  const diffs = Object.fromEntries(checkerNames.map((c) => [c, diffsFor(c)]));

  // Still failing under every scheme.
  const neverResolves = entries
    .map((e, i) => ({ e, i }))
    .filter(({ i }) => checkerNames.every((c) => SCHEMES.every((_, si) => !resolvesBy(c, si, i))))
    .map(({ e, i }) => `[${e.source}] ${e.label}: ${hrefs[0][i]}`);

  // Files nothing links to (under current vs. any scheme).
  const allFiles = readdirSync(new URL("public/", root))
    .filter((d) => /^jrb-\d-ed$/.test(d))
    .flatMap((d) =>
      readdirSync(new URL(`public/${d}/`, root)).flatMap((page) =>
        listFolder(Number(d.split("-")[1]), Number(page)).map((f) => `/${d}/${page}/${f}`),
      ),
    );
  const reached = (filter: (si: number) => boolean) =>
    new Set(
      hrefs.flatMap((list, si) =>
        filter(si)
          ? list
              .filter((h): h is string => !!h && checkerNames.some((c) => checkers[c](h)))
              .map((h) => decodeURIComponent(new URL(h, "http://host").pathname))
          : [],
      ),
    );
  const reachedNow = reached((si) => si === 0);
  const reachedAny = reached(() => true);
  const orphans = {
    totalFiles: allFiles.length,
    unlinkedToday: allFiles.filter((f) => !reachedNow.has(f)),
    unlinkedByAnyScheme: allFiles.filter((f) => !reachedAny.has(f)),
  };

  // ---- Output ----
  console.log(`\nPDF link schemes: ${entries.length} links from ${sources.length} sources, ${ok.size} unique URLs checked\n`);
  for (const c of checkerNames) {
    console.log(`\n=== ${c} ===`);
    console.table(tables[c]);
    for (const d of diffs[c]) {
      console.log(`${d.scheme}: +${d.fixed.length} fixed, -${d.broke.length} broken vs current`);
      for (const l of d.fixed.slice(0, 3)) console.log(`  + ${l}`);
      for (const l of d.broke.slice(0, 3)) console.log(`  - ${l}`);
    }
  }
  console.log("\nFull lists: bench-results/pdf-links.md");
  console.log(`\nNever resolves under any scheme or checker: ${neverResolves.length}`);
  for (const l of neverResolves.slice(0, 10)) console.log(`  ${l}`);
  console.log(
    `\nPDF files in public/: ${orphans.totalFiles}; not linked today: ${orphans.unlinkedToday.length}; ` +
      `not linked by any scheme: ${orphans.unlinkedByAnyScheme.length}\n`,
  );

  const out = new URL("bench-results/", root);
  mkdirSync(out, { recursive: true });
  writeFileSync(
    new URL("pdf-links.json", out),
    JSON.stringify(
      { generatedAt: new Date().toISOString(), schemes: SCHEMES.map(({ name, description }) => ({ name, description })), tables, diffs, neverResolves, orphans },
      null,
      2,
    ),
  );
  const md = [
    `# PDF link scheme benchmark`,
    ``,
    `Generated ${new Date().toISOString()}. ${entries.length} links, ${ok.size} unique URLs.`,
    ``,
    `- **vite-dev**: real HTTP against the Vite dev server (decodeURI: %2C %23 %3F don't resolve).`,
    `- **host-model**: browser URL parsing + full decodeURIComponent + file lookup (typical static host; Vercel unverified).`,
    ``,
    `## Schemes`,
    ...SCHEMES.map((s) => `- **${s.name}**: ${s.description}`),
    ``,
    ...checkerNames.flatMap((c) => [
      `## Results: ${c} (resolving / total)`,
      `| ${Object.keys(tables[c][0]).join(" | ")} |`,
      `| ${Object.keys(tables[c][0]).map(() => "---").join(" | ")} |`,
      ...tables[c].map((r) => `| ${Object.values(r).join(" | ")} |`),
      ``,
    ]),
    ...checkerNames.flatMap((c) => diffs[c].flatMap((d) => [
      `## [${c}] ${d.scheme} vs current: +${d.fixed.length} / -${d.broke.length}`,
      ...(d.fixed.length ? [`### Fixed`, ...d.fixed.map((l) => `- ${l}`)] : []),
      ...(d.broke.length ? [`### Broken`, ...d.broke.map((l) => `- ${l}`)] : []),
      ``,
    ])),
    `## Never resolves under any scheme or checker (${neverResolves.length})`,
    ...neverResolves.map((l) => `- ${l}`),
    ``,
    `## Files nothing links to under any scheme (${orphans.unlinkedByAnyScheme.length} of ${orphans.totalFiles})`,
    ...orphans.unlinkedByAnyScheme.map((f) => `- ${f}`),
    ``,
  ].join("\n");
  writeFileSync(new URL("pdf-links.md", out), md);
});
