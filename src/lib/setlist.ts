// The set list: a Set of IDs "{scanned title, lowercase}|{edition}|{page}" in localStorage ("jrb_setlist").
// The ID format is unchanged from the old app so existing lists keep working; resolving falls back to
// edition + page, which also finds entries whose title part doesn't match the data (AUDIT F1).
import { computed, ref } from "vue";
import { naturalOrder, songs, type Location, type Song } from "./songs";

const KEY = "jrb_setlist";

export interface Entry {
  id: string;
  song: Song;
  loc: Location;
}

export const idOf = (loc: Location) => `${loc.scanned.trim().toLowerCase()}|${loc.edition}|${loc.page}`;

const byId = new Map<string, Entry>();
const byPage = new Map<string, Entry[]>();
for (const song of songs) {
  for (const loc of song.locations) {
    const e = { id: idOf(loc), song, loc };
    byId.set(e.id, e);
    const p = `${loc.edition}|${loc.page}`;
    byPage.set(p, [...(byPage.get(p) ?? []), e]);
  }
}

const alnum = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Find the song and location an ID points at, or null if the data no longer has it. */
export function resolve(id: string): Entry | null {
  const direct = byId.get(id);
  if (direct) return direct;
  const parts = id.split("|");
  if (parts.length < 3) return null;
  const [page, edition] = [parts.pop()!, parts.pop()!];
  // The old edition index saved canonical titles as written in the data ("swinging shepherd blues, the"); songs display them
  // in natural order, so try both forms.
  const titles = new Set([alnum(parts.join("|")), alnum(naturalOrder(parts.join("|")))]);
  const candidates = byPage.get(`${edition}|${page}`) ?? [];
  return (
    candidates.find((c) => titles.has(alnum(c.loc.scanned)) || titles.has(alnum(c.song.title))) ??
    (candidates.length === 1 ? candidates[0] : null)
  );
}

// ---- share links: "6-277.6-39.5-13", one edition-page pair per tune (-k picks the k-th tune on a shared page)
export function encodeList(ids: Iterable<string>) {
  const out: string[] = [];
  for (const id of ids) {
    const e = resolve(id);
    if (!e) continue;
    const same = byPage.get(`${e.loc.edition}|${e.loc.page}`)!;
    const k = same.indexOf(e);
    out.push(`${e.loc.edition}-${e.loc.page}${same.length > 1 && k > 0 ? `-${k}` : ""}`);
  }
  return out.join(".");
}
export function decodeList(s: string): string[] {
  return s
    .split(".")
    .map((p) => {
      const [ed, page, k] = p.split("-");
      return byPage.get(`${ed}|${page}`)?.[Number(k) || 0]?.id;
    })
    .filter((id): id is string => !!id);
}

// ---- state (module-level singleton: one set list per browser)
function load(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return new Set(Array.isArray(v) ? v : []);
  } catch {
    return new Set();
  }
}

const ids = ref(load());
// Replace the Set on every change so Vue sees it, and persist as an array.
function save(next: Set<string>) {
  ids.value = next;
  localStorage.setItem(KEY, JSON.stringify([...next]));
}

/** "{song index}|{edition}" for every saved tune, for the red noteheads in the result list. */
const savedEditions = computed(() => {
  const out = new Set<string>();
  for (const id of ids.value) {
    const e = resolve(id);
    if (e) out.add(`${e.song.i}|${e.loc.edition}`);
  }
  return out;
});

export function useSetlist() {
  return {
    ids: computed(() => ids.value),
    has: (loc: Location) => ids.value.has(idOf(loc)),
    hasEdition: (song: Song, edition: number) => savedEditions.value.has(`${song.i}|${edition}`),
    add(id: string) {
      save(new Set(ids.value).add(id));
    },
    remove(id: string) {
      const next = new Set(ids.value);
      next.delete(id);
      save(next);
    },
    toggle(loc: Location) {
      const id = idOf(loc);
      const next = new Set(ids.value);
      if (!next.delete(id)) next.add(id);
      save(next);
    },
    /** Merge a list into the set list. Returns how many were new. */
    addAll(list: string[]) {
      const next = new Set(ids.value);
      let added = 0;
      for (const id of list) if (!next.has(id)) (next.add(id), added++);
      save(next);
      return added;
    },
  };
}
