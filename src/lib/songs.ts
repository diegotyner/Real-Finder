// The song list, cleaned up once for display: natural-order titles, real casing, null for "No Metadata".
import raw from "@/data/songs_metadata.json";

export const EDITIONS = [2, 3, 4, 5, 6] as const;
export type Edition = (typeof EDITIONS)[number];

export interface Location {
  edition: number;
  page: number;
  /** The title as printed in the book; PDF filenames are built from it. */
  scanned: string;
}

export interface Song {
  i: number;
  title: string;
  composer: string | null;
  key: string | null;
  style: string | null;
  locations: Location[];
  /** Sort key: no leading punctuation or article, numbers first. */
  sortKey: string;
  /** Index letter, "#" for numbers. */
  letter: string;
}

interface RawSong {
  title: string;
  composer: string | null;
  key: string | null;
  rhythm: string | null;
  found: { edition_found: number; page_number: number; scanned_title: string }[];
}

const NO_DATA = "No Metadata";
const meta = (v: string | null) => (v && v !== NO_DATA ? v : null);

/** OCR'd titles arrive in capitals: "BLUE ROOM, THE" → "Blue Room, The". Mixed-case titles are left alone. */
export const smartCase = (t: string) =>
  t === t.toUpperCase() && /[A-Z]/.test(t)
    ? t.toLowerCase().replace(/(^|[\s(\-"“/])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
    : t;

/** "Girl From Ipanema, The" → "The Girl From Ipanema" (AUDIT.md: titles display in natural order). */
export const naturalOrder = (t: string) => t.trim().replace(/^(.*),\s*(the|a|an)$/i, "$2 $1");

const sortKeyOf = (t: string) => {
  const strip = (x: string) => x.replace(/^[^\p{L}\p{N}]+/u, "");
  const k = strip(strip(t).replace(/^(the|a|an)\s+/i, "")).toLowerCase();
  return (/^\p{L}/u.test(k) ? "1" : "0") + k;
};

export const songs: Song[] = (raw as RawSong[])
  .map((s) => {
    const title = naturalOrder(smartCase(s.title));
    const sortKey = sortKeyOf(title);
    const first = sortKey.charAt(1).toUpperCase();
    return {
      i: 0,
      title,
      composer: meta(s.composer),
      key: s.key,
      style: meta(s.rhythm),
      locations: s.found
        .map((f) => ({ edition: f.edition_found, page: f.page_number, scanned: f.scanned_title }))
        .sort((a, b) => a.edition - b.edition),
      sortKey,
      letter: /[A-Z]/.test(first) && sortKey[0] === "1" ? first : "#",
    };
  })
  .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
  .map((s, i) => ({ ...s, i }));

export const LETTERS = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

export const ordinal = (n: number) => n + (n === 2 ? "nd" : n === 3 ? "rd" : "th");
export const EDITION_WORD: Record<number, string> = { 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth" };

/** `/jrb-{edition}-ed/{page}/{SCANNED_TITLE}.pdf`, served from public/. */
export const pdfHref = (loc: Location) =>
  `/jrb-${loc.edition}-ed/${loc.page}/${loc.scanned.trim().replaceAll(" ", "_").toUpperCase()}.pdf`;
