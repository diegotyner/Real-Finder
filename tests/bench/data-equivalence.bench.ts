/**
 * Data equivalence check for the F3 consolidation. REPORT ONLY: never fails on results.
 *
 * Question: can keyed_songs_metadata.json (songs grouped by edition, used by the
 * index pages) be derived from songs_metadata.json (grouped by song, used by search)
 * without losing or changing anything? If yes, the app can ship only songs_metadata.json
 * and the metadata2keyedmetadata notebook step goes away.
 *
 * deriveEditionIndex() below is the candidate derivation. When the app gets its own
 * version, it should produce exactly what this one does.
 *
 * Run: npm run bench:data  → console summary + bench-results/data-equivalence.{json,md}
 */
import { test } from "@playwright/test";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const readJson = (p: string) => JSON.parse(readFileSync(new URL(p, root), "utf8"));

type Song = {
  title: string;
  composer: string;
  key: string | null;
  found: { edition_found: number; page_number: number; scanned_title: string }[];
};
type IndexRow = { title: string; scanned_title: string; composer: string; page_number: number; key: string | null };
type EditionIndex = Record<string, IndexRow[]>;

const FIELDS: (keyof IndexRow)[] = ["title", "scanned_title", "composer", "page_number", "key"];

/** Candidate derivation: one row per (song, location), grouped by edition, sorted by page. */
export function deriveEditionIndex(songs: Song[]): EditionIndex {
  const out: EditionIndex = {};
  for (const s of songs) {
    for (const f of s.found) {
      (out[String(f.edition_found)] ??= []).push({
        title: s.title,
        scanned_title: f.scanned_title,
        composer: s.composer,
        page_number: f.page_number,
        key: s.key,
      });
    }
  }
  // Stable sort keeps songs_metadata order within a page.
  for (const rows of Object.values(out)) rows.sort((a, b) => a.page_number - b.page_number);
  return out;
}

const rowKey = (r: IndexRow) => `${r.page_number}|${r.scanned_title}`;
const show = (r: IndexRow) => `p.${r.page_number} "${r.scanned_title}" (${r.title})`;

test("data equivalence: edition index derivable from songs_metadata (report only)", async () => {
  const songs: Song[] = readJson("src/data/songs_metadata.json");
  const actual: EditionIndex = readJson("src/data/keyed_songs_metadata.json");
  const derived = deriveEditionIndex(songs);

  const editions = [...new Set([...Object.keys(actual), ...Object.keys(derived)])].sort();
  const report = editions.map((ed) => {
    const a = actual[ed] ?? [];
    const d = derived[ed] ?? [];

    // Multiset match on (page, scanned_title); duplicates are matched one-to-one.
    const pool = new Map<string, IndexRow[]>();
    for (const r of d) pool.set(rowKey(r), [...(pool.get(rowKey(r)) ?? []), r]);

    const missing: string[] = []; // in keyed file, not derivable
    const fieldDiffs: string[] = [];
    for (const r of a) {
      const match = pool.get(rowKey(r))?.shift();
      if (!match) {
        missing.push(show(r));
        continue;
      }
      for (const f of FIELDS) {
        if (r[f] !== match[f]) fieldDiffs.push(`${show(r)}: ${f} ${JSON.stringify(r[f])} → ${JSON.stringify(match[f])}`);
      }
    }
    const extra = [...pool.values()].flat().map(show); // derivable, not in keyed file

    const sameOrder =
      a.length === d.length && a.every((r, i) => rowKey(r) === rowKey(d[i]));

    return { edition: ed, keyedRows: a.length, derivedRows: d.length, missing, extra, fieldDiffs, sameOrder };
  });

  const equivalent = report.every((r) => !r.missing.length && !r.extra.length && !r.fieldDiffs.length);

  // ---- Output ----
  console.log(`\nData equivalence: ${equivalent ? "EQUIVALENT ✓" : "DIFFERENCES FOUND ✗"}`);
  console.table(
    report.map((r) => ({
      edition: r.edition,
      keyed: r.keyedRows,
      derived: r.derivedRows,
      missing: r.missing.length,
      extra: r.extra.length,
      fieldDiffs: r.fieldDiffs.length,
      sameOrder: r.sameOrder ? "✓" : "✗",
    })),
  );
  for (const r of report) {
    for (const l of r.missing.slice(0, 5)) console.log(`  ed.${r.edition} missing: ${l}`);
    for (const l of r.extra.slice(0, 5)) console.log(`  ed.${r.edition} extra:   ${l}`);
    for (const l of r.fieldDiffs.slice(0, 5)) console.log(`  ed.${r.edition} diff:    ${l}`);
  }
  console.log("Full lists: bench-results/data-equivalence.md\n");

  const out = new URL("bench-results/", root);
  mkdirSync(out, { recursive: true });
  writeFileSync(new URL("data-equivalence.json", out), JSON.stringify({ generatedAt: new Date().toISOString(), equivalent, report }, null, 2));
  writeFileSync(
    new URL("data-equivalence.md", out),
    [
      `# Data equivalence: keyed_songs_metadata.json vs derived from songs_metadata.json`,
      ``,
      `Result: **${equivalent ? "equivalent" : "differences found"}**. Rows are matched on (page, scanned_title); "missing" = in the keyed file but not derivable, "extra" = derivable but not in the keyed file.`,
      ``,
      `| edition | keyed | derived | missing | extra | field diffs | same order |`,
      `| --- | --- | --- | --- | --- | --- | --- |`,
      ...report.map((r) => `| ${r.edition} | ${r.keyedRows} | ${r.derivedRows} | ${r.missing.length} | ${r.extra.length} | ${r.fieldDiffs.length} | ${r.sameOrder ? "✓" : "✗"} |`),
      ``,
      ...report.flatMap((r) => [
        ...(r.missing.length ? [`## ed.${r.edition} missing`, ...r.missing.map((l) => `- ${l}`), ``] : []),
        ...(r.extra.length ? [`## ed.${r.edition} extra`, ...r.extra.map((l) => `- ${l}`), ``] : []),
        ...(r.fieldDiffs.length ? [`## ed.${r.edition} field diffs`, ...r.fieldDiffs.map((l) => `- ${l}`), ``] : []),
      ]),
    ].join("\n"),
  );
});
