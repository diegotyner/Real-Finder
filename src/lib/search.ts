// One merged result list: exact (substring) matches first, then fuzzy matches once exact ones thin out.
import Fuse from "fuse.js";
import { songs, type Song } from "./songs";

export interface Hit {
  song: Song;
  kind?: "exact" | "fuzzy";
  /** First and last matched character in song.title (inclusive), for the underline. */
  span?: [number, number];
}

/** Below this many exact matches, fuzzy matches fill in. */
const FUZZY_BELOW = 5;
const FUZZY_MAX = 8;
/** Fuse scores run 0 (perfect) to 1. Above this, matches are junk (DESIGN.md: "autumn" → "Invitation"). */
const FUZZY_CUTOFF = 0.45;
/** With no exact match at all, anything close is better than nothing ("love too easy" → I Fall In Love Too Easily). */
const FUZZY_CUTOFF_ALONE = 0.55;

/**
 * Lowercase and drop punctuation, so "take the a train" finds `Take The "A" Train`.
 * `map[i]` is the index in the original string of normalized character i.
 */
function normalize(s: string) {
  let text = "";
  const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i].toLowerCase();
    if (/[\p{L}\p{N}\s]/u.test(c)) {
      text += c;
      map.push(i);
    }
  }
  return { text, map };
}

const index = songs.map((s) => normalize(s.title));
const fuse = new Fuse(
  index.map((n, i) => ({ i, t: n.text })),
  { keys: ["t"], includeMatches: true, includeScore: true, minMatchCharLength: 2 },
);

export function search(query: string, keep: (s: Song) => boolean = () => true): Hit[] {
  const needle = normalize(query.trim().replaceAll("&", "and")).text.replace(/\s+/g, " ");
  if (!needle) return songs.filter(keep).map((song) => ({ song }));

  const exact: Hit[] = [];
  for (const song of songs) {
    if (!keep(song)) continue;
    const n = index[song.i];
    const at = n.text.indexOf(needle);
    if (at >= 0) exact.push({ song, kind: "exact", span: [n.map[at], n.map[at + needle.length - 1]] });
  }
  // Titles that start with the query first; otherwise A–Z.
  const starts = (h: Hit) => (h.span![0] === 0 ? 0 : 1);
  exact.sort((a, b) => starts(a) - starts(b));
  if (exact.length >= FUZZY_BELOW) return exact;

  const cutoff = exact.length ? FUZZY_CUTOFF : FUZZY_CUTOFF_ALONE;
  const seen = new Set(exact.map((h) => h.song.i));
  const fuzzy: Hit[] = [];
  for (const r of fuse.search(needle)) {
    if (fuzzy.length >= FUZZY_MAX) break;
    const song = songs[r.item.i];
    if ((r.score ?? 1) > cutoff || seen.has(song.i) || !keep(song) || !r.matches?.length) continue;
    const idx = r.matches[0].indices;
    const map = index[song.i].map;
    const lo = Math.min(...idx.map((x) => x[0]));
    const hi = Math.max(...idx.map((x) => x[1]));
    fuzzy.push({ song, kind: "fuzzy", span: [map[lo], map[hi]] });
  }
  return [...exact, ...fuzzy];
}
