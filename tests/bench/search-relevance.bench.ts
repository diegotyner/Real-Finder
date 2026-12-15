/**
 * Search relevance benchmark. REPORT ONLY: never fails on results.
 *
 * Golden cases live in search-relevance.golden.json:
 *  - exact:  the expected song must be the 1st result
 *  - approx: the expected song must be in the top 5
 *
 * Drives the real search box in the browser and reads results in on-screen order
 * (one merged list: exact matches, then fuzzy), de-duplicated by title.
 *
 * Run: npm run bench:search  → console table + bench-results/search-relevance.{json,md}
 */
import { test, expect, type Page } from "@playwright/test";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const readJson = (p: string) => JSON.parse(readFileSync(new URL(p, root), "utf8"));

const LIMITS = { exact: 1, approx: 5 } as const;
type Kind = keyof typeof LIMITS;
type Case = { query: string; expected: string };

/** "Girl From Ipanema, The" → "The Girl From Ipanema" (the display form decided in AUDIT.md). */
const naturalOrder = (s: string) => s.trim().replace(/^(.*),\s*(the|a|an)$/i, "$2 $1");
/**
 * Compare titles ignoring case, punctuation, spacing and article placement:
 * "Ain't Misbehavin'" == "aint misbehavin", "Girl From Ipanema, The" == "The Girl From Ipanema".
 */
const norm = (s: string) => naturalOrder(s).toLowerCase().replace(/[^a-z0-9]/g, "");

async function resultsFor(page: Page, query: string): Promise<string[]> {
  const box = page.getByRole("searchbox").or(page.getByRole("textbox")).first();
  // The redesign shows the whole index for an empty query, so wait for the count line to switch to match counts.
  const items = page.getByRole("list", { name: "Tunes" }).getByRole("listitem");

  await box.fill("");
  await expect(page.getByText(/A to Z$/)).toBeVisible();
  await box.fill(query);
  await expect(page.getByText(/title match/)).toBeVisible();

  const texts = (await items.allInnerTexts()).slice(0, 20);
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const t of texts) {
    // The first line of a row is the title (the composer follows on the next line).
    const title = t.split(/\n/)[0].trim();
    if (!seen.has(norm(title))) {
      seen.add(norm(title));
      ordered.push(title);
    }
  }
  return ordered;
}

test("search relevance (report only)", async ({ page }) => {
  test.setTimeout(180_000);

  const golden: Record<Kind, Case[]> = readJson("tests/bench/search-relevance.golden.json");
  const titles = new Set(
    (readJson("src/data/songs_metadata.json") as { title: string }[]).map((s) => norm(s.title)),
  );

  await page.goto("/");

  type Row = { kind: Kind; query: string; expected: string; rank: number | null; pass: boolean; top: string; note?: string };
  const rows: Row[] = [];

  for (const kind of Object.keys(LIMITS) as Kind[]) {
    for (const c of golden[kind] ?? []) {
      const note = titles.has(norm(c.expected)) ? undefined : "GOLDEN ERROR: expected title not in songs_metadata.json";
      const results = await resultsFor(page, c.query);
      const idx = results.findIndex((r) => norm(r) === norm(c.expected));
      const rank = idx === -1 ? null : idx + 1;
      rows.push({
        kind,
        query: c.query,
        expected: c.expected,
        rank,
        pass: rank !== null && rank <= LIMITS[kind],
        top: results.slice(0, LIMITS.approx).join(" · "),
        note,
      });
    }
  }

  const summary = (Object.keys(LIMITS) as Kind[]).map((kind) => {
    const r = rows.filter((x) => x.kind === kind);
    const passed = r.filter((x) => x.pass).length;
    return { kind, rule: `rank ≤ ${LIMITS[kind]}`, passed: `${passed}/${r.length}` };
  });

  // ---- Output ----
  console.log("\nSearch relevance");
  console.table(summary);
  console.table(rows.map(({ kind, query, expected, rank, pass }) => ({ kind, query, expected, rank: rank ?? "—", pass: pass ? "✓" : "✗" })));
  for (const r of rows.filter((x) => !x.pass || x.note)) {
    console.log(`✗ [${r.kind}] "${r.query}" → expected "${r.expected}" (rank ${r.rank ?? "not shown"})${r.note ? `  ${r.note}` : ""}\n    top: ${r.top || "(no results)"}`);
  }

  const out = new URL("bench-results/", root);
  mkdirSync(out, { recursive: true });
  writeFileSync(new URL("search-relevance.json", out), JSON.stringify({ generatedAt: new Date().toISOString(), limits: LIMITS, summary, rows }, null, 2));
  writeFileSync(
    new URL("search-relevance.md", out),
    [
      `# Search relevance`,
      ``,
      `Exact titles must rank 1st; approximate queries must be in the top 5.`,
      ``,
      ...summary.map((s) => `- **${s.kind}** (${s.rule}): ${s.passed}`),
      ``,
      `| kind | query | expected | rank | pass | top 5 shown |`,
      `| --- | --- | --- | --- | --- | --- |`,
      ...rows.map((r) => `| ${r.kind} | ${r.query} | ${r.expected} | ${r.rank ?? "—"} | ${r.pass ? "✓" : "✗"} | ${r.top}${r.note ? ` **${r.note}**` : ""} |`),
      ``,
    ].join("\n"),
  );
});
