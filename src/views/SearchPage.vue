<script setup lang="ts">
// Search and browse in one: no query shows the whole index A–Z; typing narrows it (DESIGN.md, Layout).
// Filters, the query and the pinned tune live in the URL, so they survive reloads and can be linked.
import { computed, ref } from "vue";
import { useRoute, useRouter, type HistoryState, type LocationQueryRaw } from "vue-router";
import SheetFrame from "@/components/ui/SheetFrame.vue";
import MultiRest from "@/components/ui/MultiRest.vue";
import BottomSheet from "@/components/ui/BottomSheet.vue";
import EditionShelf from "@/components/search/EditionShelf.vue";
import TuneDetails from "@/components/search/TuneDetails.vue";
import { useDesktop } from "@/composables/useMedia";
import { search, type Hit } from "@/lib/search";
import { useSetlist } from "@/lib/setlist";
import { EDITIONS, LETTERS, ordinal, songs, type Song } from "@/lib/songs";

const route = useRoute();
const router = useRouter();
const desktop = useDesktop();
const setlist = useSetlist();

const str = (v: unknown) => (typeof v === "string" ? v : "");
const q = computed(() => str(route.query.q));
const edition = computed(() => (EDITIONS as readonly number[]).includes(Number(route.query.ed)) ? Number(route.query.ed) : null);
const letter = computed(() => (LETTERS.includes(str(route.query.l)) ? str(route.query.l) : null));
const pinned = computed(() => songs.find((s) => s.title === str(route.query.tune)) ?? null);

function setQuery(patch: LocationQueryRaw, how: "push" | "replace" = "replace", state?: HistoryState) {
  const query: LocationQueryRaw = { ...route.query, ...patch };
  for (const k of Object.keys(query)) if (query[k] === null || query[k] === "") delete query[k];
  return router[how]({ query, state });
}
const toggleEdition = (e: number) => setQuery({ ed: edition.value === e ? null : String(e) });
const toggleLetter = (l: string) => setQuery({ l: letter.value === l ? null : l });
const clearFilters = () => setQuery({ ed: null, l: null });

const inEdition = (s: Song, e: number | null) => !e || s.locations.some((l) => l.edition === e);
const hits = computed(() =>
  search(q.value, (s) => inEdition(s, edition.value) && (!letter.value || s.letter === letter.value)),
);
const lettersPresent = computed(() => new Set(songs.filter((s) => inEdition(s, edition.value)).map((s) => s.letter)));

const countLine = computed(() => {
  const scope = [letter.value && `under ${letter.value}`, edition.value && `in the ${ordinal(edition.value)} edition`].filter(Boolean).join(", ");
  if (!q.value.trim()) return `${hits.value.length.toLocaleString()} tunes${scope ? ` ${scope}` : ", A to Z"}`;
  const exact = hits.value.filter((h) => h.kind === "exact").length;
  const close = hits.value.length - exact;
  return `${exact} title match${exact === 1 ? "" : "es"}${close ? `, ${close} close` : ""}${scope ? `, ${scope}` : ""}`;
});

// Rehearsal-letter dividers only in the browsing view (no query).
const rows = computed(() => {
  const out: ({ divider: string } | Hit)[] = [];
  let last = "";
  for (const h of hits.value) {
    if (!q.value.trim() && h.song.letter !== last) out.push({ divider: (last = h.song.letter) });
    out.push(h);
  }
  return out;
});

const parts = (h: Hit) =>
  h.span ? [h.song.title.slice(0, h.span[0]), h.song.title.slice(h.span[0], h.span[1] + 1), h.song.title.slice(h.span[1] + 1)] : [h.song.title, "", ""];

// Desktop: hover previews, click pins (and unpins). Phones: tap opens the bottom sheet; Back closes it.
const preview = ref<Song | null>(null);
const shown = computed(() => pinned.value ?? preview.value);
function choose(s: Song) {
  if (desktop.value) setQuery({ tune: pinned.value?.i === s.i ? null : s.title });
  else setQuery({ tune: s.title }, "push", { sheet: true });
}
function closeSheet() {
  if (history.state?.sheet) router.back();
  else setQuery({ tune: null });
}

// A suggestion is a fresh search: it clears the filters too.
// "blue bo" shows a partial title still finds "Blue Bossa"; the ellipsis and tooltip say it is meant to be unfinished.
const tries = [
  { q: "misty" },
  { q: "blue bo", label: "blue bo…", title: "Part of a title works too" },
  { q: "autumn leaves" },
  { q: "girl from ipanema" },
];
</script>

<template>
  <SheetFrame>
    <div class="wrap">
      <main>
        <h1 class="sr-only">Search the Real Book</h1>
        <label class="search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <path d="M10.5 3.5c-4 .2-7 3.4-6.8 7.2.2 3.8 3.5 6.6 7.3 6.4 3.6-.3 6.4-3.4 6.2-7-.2-3.9-3.2-6.8-6.7-6.6z" /><path d="M15.6 15.8l5 5.2" />
          </svg>
          <input id="q" type="search" :value="q" :placeholder="`Search ${songs.length.toLocaleString()} tunes`" aria-label="Search titles"
            autocomplete="off" spellcheck="false" @input="setQuery({ q: ($event.target as HTMLInputElement).value })" />
        </label>
        <p class="mt-2 text-ui text-soft">try<button v-for="t in tries" :key="t.q" type="button" class="try" :title="t.title" @click="setQuery({ q: t.q, ed: null, l: null })">{{ t.label ?? t.q }}</button></p>

        <!-- Desktop filters: book spines and the A–Z rehearsal letters -->
        <div class="mt-4.5 hidden desk:block">
          <EditionShelf :edition="edition" @pick="toggleEdition" />
          <div class="letters mt-3.5" role="group" aria-label="Filter by first letter">
            <button v-for="l in LETTERS" :key="l" type="button" class="letter" :class="{ on: l === letter }" :disabled="!lettersPresent.has(l)"
              :aria-pressed="l === letter" @click="toggleLetter(l)">{{ l }}</button>
          </div>
        </div>
        <!-- Phones and tablets: two native dropdowns -->
        <div class="pfilters">
          <label for="f-ed">Edition</label>
            <select id="f-ed" :value="edition ?? ''" :class="{ set: edition }" @change="setQuery({ ed: ($event.target as HTMLSelectElement).value })">
              <option value="">All</option>
              <option v-for="e in EDITIONS" :key="e" :value="e">{{ ordinal(e) }}</option>
            </select>
          <label for="f-l">Letter</label>
            <select id="f-l" :value="letter ?? ''" :class="{ set: letter }" @change="setQuery({ l: ($event.target as HTMLSelectElement).value })">
              <option value="">All</option>
              <option v-for="l in LETTERS.filter((x) => lettersPresent.has(x))" :key="l" :value="l">{{ l }}</option>
            </select>
        </div>

        <div class="mt-4.5 flex items-baseline justify-between gap-4">
          <p class="font-type text-label text-soft" aria-live="polite">{{ countLine }}</p>
          <!-- always rendered, only hidden, so applying a filter doesn't move the layout -->
          <button type="button" class="link text-small" :class="{ invisible: !(edition || letter) }" :tabindex="edition || letter ? 0 : -1" @click="clearFilters">clear filters</button>
        </div>
        <div class="cols" role="group" aria-label="Filter by edition">
          <span class="font-type text-label text-soft">title</span>
          <button v-for="e in EDITIONS" :key="e" type="button" :class="{ on: edition === e }" :aria-pressed="edition === e"
            :aria-label="`${ordinal(e)} edition only`" @click="toggleEdition(e)">{{ ordinal(e) }}</button>
        </div>

        <ul aria-label="Tunes">
          <template v-for="r in rows" :key="'divider' in r ? `d${r.divider}` : r.song.i">
            <li v-if="'divider' in r" class="divider" role="presentation"><span class="rehearsal">{{ r.divider }}</span></li>
            <li v-else class="row" :class="{ pinned: pinned?.i === r.song.i }" @mouseenter="desktop && (preview = r.song)">
              <button type="button" class="name" @click="choose(r.song)">
                <span class="block">{{ parts(r)[0] }}<u v-if="r.kind" :class="r.kind">{{ parts(r)[1] }}</u>{{ parts(r)[2] }}</span>
                <span v-if="r.song.composer" class="composer">{{ r.song.composer }}</span>
              </button>
              <span v-for="e in EDITIONS" :key="e" class="cell" :class="{ hot: edition === e, saved: setlist.hasEdition(r.song, e) }"
                :title="r.song.locations.some((l) => l.edition === e) ? `${ordinal(e)} edition${setlist.hasEdition(r.song, e) ? ', on your set list' : ''}` : undefined">
                <svg v-if="r.song.locations.some((l) => l.edition === e)" class="head" aria-hidden="true"><use href="#music-notehead" /></svg>
              </span>
            </li>
          </template>
          <li v-if="!hits.length" class="py-10 text-center text-soft">
            <MultiRest class="mb-3" />
            Nothing by that name{{ edition ? ` in the ${ordinal(edition)} edition` : "" }}. Try fewer letters{{ edition || letter ? ", or clear the filters" : "" }}.
          </li>
        </ul>
      </main>

      <aside v-if="desktop" class="panel" aria-label="Tune details">
        <TuneDetails v-if="shown" :song="shown" />
        <p v-else class="text-soft">Hover a tune to see where it is. Click to keep it here.</p>
      </aside>
    </div>
  </SheetFrame>

  <BottomSheet v-if="!desktop" :open="!!pinned" :label="pinned?.title ?? 'Tune details'" @close="closeSheet">
    <TuneDetails v-if="pinned" :song="pinned" />
  </BottomSheet>
</template>

<style scoped>
.wrap { padding: 12px 20px 40px; }
@media (min-width: 45rem) { .wrap { padding: 12px 40px 40px; } }
@media (min-width: 68.75rem) {
  .wrap { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 56px; padding: 56px 64px 64px; }
  .panel { position: sticky; top: 32px; align-self: start; padding-left: 28px; border-left: 1px solid var(--color-rule); }
}

/* search box */
.search { display: flex; align-items: center; gap: 10px; background: var(--color-white); border: 1.5px solid var(--color-ink); padding: 10px 14px; transition: box-shadow 0.15s; }
.search:focus-within { box-shadow: var(--shadow-search-focus); }
.search input { flex: 1; min-width: 0; font: var(--text-input) var(--font-body); background: none; border: 0; outline: none; }
.search input::-webkit-search-cancel-button { display: none; }
.try { margin-left: 8px; color: var(--color-ink); text-decoration: underline 1px var(--color-rule); text-underline-offset: 3px; }
.try:hover { text-decoration-color: var(--color-ink); }

/* A–Z filter */
/* # and A–Z are 27 buttons: 14 columns split them evenly into two rows (14 + 13) */
.letters { display: grid; grid-template-columns: repeat(14, 26px); gap: 4px; }
.letter { width: 26px; height: 26px; display: grid; place-items: center; border: 1.5px solid var(--color-ink); font: 16px/1 var(--font-hand); }
.letter:hover { background: var(--color-hi); }
.letter.on { background: var(--color-ink); color: var(--color-paper); }
.letter:disabled { border-color: var(--color-rule); color: var(--color-rule); cursor: default; background: none; }

/* phone filter row */
.pfilters { display: flex; flex-wrap: wrap; gap: 8px 20px; margin-top: 14px; font-size: var(--text-ui); color: var(--color-soft); }
.pfilters label { align-self: center; margin-right: -12px; }
.pfilters select {
  font: 16px var(--font-body); color: var(--color-ink); background-color: var(--color-page); border: 1.5px solid var(--color-ink); border-radius: 0;
  padding: 8px 28px 8px 10px; min-height: 44px; min-width: 76px; appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, var(--color-ink) 50%), linear-gradient(-45deg, transparent 50%, var(--color-ink) 50%);
  background-position: right 14px center, right 9px center; background-size: 5px 5px; background-repeat: no-repeat;
}
.pfilters select.set { background-color: var(--color-hi); }
@media (min-width: 68.75rem) { .pfilters { display: none; } }

/* the list */
.cols, .row { display: grid; grid-template-columns: minmax(0, 1fr) repeat(5, 34px); align-items: center; }
@media (min-width: 68.75rem) { .cols, .row { grid-template-columns: minmax(0, 1fr) repeat(5, 42px); } }
.cols { margin-top: 6px; border-bottom: 1.5px solid var(--color-ink); }
.cols button { height: 32px; font: var(--text-label) var(--font-type); color: var(--color-soft); }
.cols button:hover { color: var(--color-ink); background: var(--color-hi); }
.cols button.on { color: var(--color-ink); background: var(--color-hi); box-shadow: inset 0 -3px 0 var(--color-ink); }
.row { position: relative; min-height: 48px; border-bottom: 1px solid var(--color-rule); content-visibility: auto; contain-intrinsic-size: auto 49px; }
.row:hover, .row.pinned { background: var(--color-hi); }
/* pinned: the bar sits outside the row, so the text doesn't move */
.row.pinned { content-visibility: visible; }
.row.pinned::before { content: ""; position: absolute; left: -12px; top: 6px; bottom: 6px; width: 3px; background: var(--color-ink); }
.name { padding: 6px 10px 6px 0; min-width: 0; text-align: left; }
/* the whole row is the click target */
.name::after { content: ""; position: absolute; inset: 0; }
.composer { display: block; margin-top: 2px; font-size: var(--text-small); color: var(--color-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cell { height: 100%; display: grid; place-items: center; }
/* notehead at the size the 36 px font drew it: 335 × 328 font units */
.head { width: 12.06px; height: 11.8px; }
.cell.saved { color: var(--color-red); }
.cell.hot { background: rgb(33 30 25 / 0.05); }
u.exact { text-decoration: underline 2px var(--color-red); text-underline-offset: 4px; text-decoration-skip-ink: none; }
u.fuzzy { text-decoration: underline wavy 1.5px var(--color-red); text-underline-offset: 4px; text-decoration-skip-ink: none; }

/* rehearsal-letter dividers: desktop only. Focusing the search box collapses them (DESIGN.md, Library → search). */
.divider { display: none; }
@media (min-width: 68.75rem) {
  /* a fixed height (not max-height) so the whole duration is visible motion; opacity leads so the letters fade before the rows close up */
  .divider { display: block; box-sizing: border-box; height: 56px; padding: 18px 0 6px; border-bottom: 1px solid var(--color-rule); overflow: hidden;
    transition: height 0.3s cubic-bezier(0.4, 0, 0.2, 1), padding 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease, border-color 0.3s; }
  main:has(#q:focus) .divider { height: 0; padding-block: 0; opacity: 0; border-bottom-color: transparent; }
}
</style>
