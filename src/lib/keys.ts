// Keys and key signatures. Key rule (DESIGN.md): iReal metadata but no key → C major; no metadata → no key.
import type { Song } from "./songs";

/** Number of sharps (+) or flats (−) in each key signature. */
export const SIGNATURE: Record<string, number> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6,
  Amin: 0, Emin: 1, Bmin: 2, "F#min": 3, "C#min": 4, "G#min": 5, Dmin: -1, Gmin: -2, Cmin: -3, Fmin: -4, Bbmin: -5, Ebmin: -6,
};

export const keyOf = (s: Song) => s.key || (s.composer || s.style ? "C" : null);

/** "Bbmin" → "B♭ minor", "F#" → "F♯ major" */
export const keyName = (k: string) =>
  k.replace("min", " minor").replace(/b(?=$| )/, "♭").replace("#", "♯") + (k.includes("min") ? "" : " major");

/** Major keys round the circle of fifths (flats first), then minor keys. Unknown keys last. */
export const keyOrder = (k: string | null) => {
  if (!k) return 99;
  const n = SIGNATURE[k];
  if (n === undefined) return 98;
  const rank = n <= 0 ? -n : 6 + n;
  return (k.includes("min") ? 20 : 0) + rank;
};
