<script setup lang="ts">
// The set list (DESIGN.md, Set list): really a repertoire, so no order and no numbers. Grouped A–Z, by key or by style.
// Three modes: your own list, "Starter standards" (the shipped example), and a shared link (?list=…). The last two are read-only.
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import SheetFrame from "@/components/ui/SheetFrame.vue";
import MultiRest from "@/components/ui/MultiRest.vue";
import KeySignature from "@/components/ui/KeySignature.vue";
import starter from "@/data/exampleSetlist.json";
import { keyName, keyOf, keyOrder } from "@/lib/keys";
import { decodeList, encodeList, resolve, useSetlist, type Entry } from "@/lib/setlist";
import { ordinal, pdfHref } from "@/lib/songs";
import { useMedia } from "@/composables/useMedia";

const props = defineProps<{ mode?: string }>();
const route = useRoute();
const router = useRouter();
const setlist = useSetlist();
// "Click" with a mouse, "Tap" on touch screens (goes by the pointer, not the width).
const mouse = useMedia("(hover: hover) and (pointer: fine)");

const mode = computed(() => {
  const m = (props.mode ?? "").toLowerCase();
  return m === "example" ? "starter" : m === "shared" ? "shared" : "mine";
});
const readOnly = computed(() => mode.value !== "mine");

// Removing crosses a tune out in place; it's gone from storage at once and the row disappears when you leave.
const crossed = ref(new Set<string>());
watch(mode, () => (crossed.value = new Set()));

const sourceIds = computed<string[]>(() => {
  if (mode.value === "starter") return starter;
  if (mode.value === "shared") return decodeList(typeof route.query.list === "string" ? route.query.list : "");
  return [...new Set([...setlist.ids.value, ...crossed.value])];
});
const entries = computed(() => sourceIds.value.map((id) => ({ id, entry: resolve(id) })));
const found = computed(() => entries.value.filter((e): e is { id: string; entry: Entry } => !!e.entry).map((e) => e.entry));
const missing = computed(() => entries.value.filter((e) => !e.entry).map((e) => e.id));
const liveCount = computed(() => entries.value.filter((e) => !crossed.value.has(e.id)).length);

// ---- grouping
type GroupBy = "az" | "key" | "style";
const GROUP_KEY = "rf_setlist_group";
const groupBy = ref<GroupBy>((localStorage.getItem(GROUP_KEY) as GroupBy) || "az");
watch(groupBy, (g) => localStorage.setItem(GROUP_KEY, g));
const GROUP_LABEL: Record<GroupBy, string> = { az: "A to Z", key: "key", style: "feel" };

const groups = computed(() => {
  const sorted = [...found.value].sort((a, b) => a.song.sortKey.localeCompare(b.song.sortKey));
  const map = new Map<string, Entry[]>();
  const keyFor = (e: Entry) =>
    groupBy.value === "az" ? e.song.letter : groupBy.value === "key" ? keyOf(e.song) ?? "" : e.song.style ?? "";
  for (const e of sorted) map.set(keyFor(e), [...(map.get(keyFor(e)) ?? []), e]);
  const list = [...map].map(([name, items]) => ({ name, items }));
  if (groupBy.value === "key") list.sort((a, b) => keyOrder(a.name || null) - keyOrder(b.name || null));
  if (groupBy.value === "style") list.sort((a, b) => Number(!a.name) - Number(!b.name) || b.items.length - a.items.length || a.name.localeCompare(b.name));
  return list;
});

const details = (e: Entry) => {
  const k = keyOf(e.song);
  const out = [e.song.composer, groupBy.value !== "key" && k && keyName(k), groupBy.value !== "style" && e.song.style].filter(Boolean);
  return out.length ? out.join(", ") : "no details listed";
};

// ---- actions
function remove(id: string) {
  crossed.value = new Set(crossed.value).add(id);
  setlist.remove(id);
}
function putBack(id: string) {
  const next = new Set(crossed.value);
  next.delete(id);
  crossed.value = next;
  setlist.add(id);
}
function clearAll() {
  const all = [...setlist.ids.value];
  crossed.value = new Set([...crossed.value, ...all]);
  all.forEach(setlist.remove);
}
function putBackAll() {
  setlist.addAll([...crossed.value]);
  crossed.value = new Set();
}

const copied = ref(false);
async function copyLink() {
  const ids = mode.value === "mine" ? setlist.ids.value : sourceIds.value;
  const url = `${location.origin}/SetList/Shared?list=${encodeList(ids)}`;
  await navigator.clipboard?.writeText(url);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2500);
}

function copyToMine() {
  const ids = found.value.map((e) => e.id);
  const added = setlist.addAll(ids);
  router.push({ path: "/SetList", state: { added, already: ids.length - added } });
}
// One-time note after copying: read from history state on arrival, then cleared so a reload doesn't repeat it.
const notice = ref("");
watch(
  () => route.fullPath,
  () => {
    const st = history.state as { added?: number; already?: number } | null;
    if (mode.value !== "mine" || st?.added === undefined) return void (notice.value = "");
    const { added, already = 0 } = st;
    notice.value = `Added ${added} tune${added === 1 ? "" : "s"}.${already ? ` ${already} ${already === 1 ? "was" : "were"} already on your list.` : ""}`;
    history.replaceState({ ...st, added: undefined, already: undefined }, "");
  },
  { immediate: true },
);
</script>

<template>
  <SheetFrame>
    <div class="wrap">
      <p v-if="mode === 'starter'" class="banner">
        Starter standards, a set list to begin from. It's read-only.
        <button type="button" class="link ml-1.5" @click="copyToMine">Copy it to my set list</button>
      </p>
      <p v-else-if="mode === 'shared'" class="banner">
        Someone shared this set list with you. It's read-only.
        <button type="button" class="link ml-1.5" @click="copyToMine">Copy it to my set list</button>
      </p>
      <p v-if="notice" class="notice">{{ notice }}</p>

      <h1 class="font-type text-display">{{ mode === "starter" ? "Starter standards" : mode === "shared" ? "Shared set list" : "Set list" }}</h1>

      <template v-if="entries.length">
        <div class="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
          <p class="text-ui text-soft">
            {{ liveCount }} tune{{ liveCount === 1 ? "" : "s" }}<template v-if="crossed.size">, {{ crossed.size }} crossed out</template>.
            {{ mouse ? "Click" : "Tap" }} a title to open its chart.
          </p>
          <p class="flex flex-wrap gap-x-4.5 text-ui">
            <button type="button" class="link" @click="copyLink">{{ copied ? "link copied" : "copy link" }}</button>
            <template v-if="mode === 'mine'">
              <RouterLink to="/SetList/Example" class="link">see the starter standards</RouterLink>
              <button v-if="setlist.ids.value.size" type="button" class="link" @click="clearAll">clear the list</button>
              <button v-else-if="crossed.size > 1" type="button" class="link" @click="putBackAll">put back all</button>
            </template>
          </p>
        </div>

        <p class="switch" role="group" aria-label="Group by">group by
          <button v-for="(label, g) in GROUP_LABEL" :key="g" type="button" :aria-pressed="groupBy === g" @click="groupBy = g">{{ label }}</button>
        </p>

        <div class="groups">
          <section v-for="g in groups" :key="g.name" class="group">
            <h2 class="head">
              <!-- Every grouping gets the same header: a rehearsal box, then the count. Keys add their signature beside the box. -->
              <span v-if="groupBy === 'az'" class="rehearsal">{{ g.name }}</span>
              <template v-else-if="groupBy === 'key'">
                <span class="rehearsal word">{{ g.name ? keyName(g.name) : "No key listed" }}</span>
                <KeySignature v-if="g.name" :music-key="g.name" size="small" />
              </template>
              <span v-else class="rehearsal word">{{ g.name || "No feel listed" }}</span>
              <span class="ml-auto font-type text-label text-soft">{{ g.items.length }}</span>
            </h2>
            <ul>
              <li v-for="e in g.items" :key="e.id" class="tune" :class="{ out: crossed.has(e.id) }">
                <a :href="pdfHref(e.loc)" target="_blank" rel="noopener" class="title">{{ e.song.title }}</a>
                <span class="where">{{ ordinal(e.loc.edition) }}, p.&#8201;{{ e.loc.page }}</span>
                <span class="details">{{ details(e) }}</span>
                <template v-if="!readOnly">
                  <button v-if="crossed.has(e.id)" type="button" class="act text-ink" @click="putBack(e.id)">put back</button>
                  <button v-else type="button" class="act" :aria-label="`Remove ${e.song.title} from set list`" @click="remove(e.id)">remove</button>
                </template>
              </li>
            </ul>
          </section>
        </div>

        <section v-if="missing.length" class="mt-8">
          <h2 class="font-type text-title">Chart not found</h2>
          <p class="text-small text-soft">These saved tunes no longer match the index (a title or page may have been corrected).</p>
          <ul class="mt-2">
            <li v-for="id in missing" :key="id" class="tune">
              <span class="title">{{ id.split("|")[0] }}</span>
              <span class="where">{{ ordinal(Number(id.split("|").at(-2))) }}, p.&#8201;{{ id.split("|").at(-1) }}</span>
              <button v-if="!readOnly" type="button" class="act" @click="remove(id)">remove</button>
            </li>
          </ul>
        </section>
      </template>

      <div v-else class="empty">
        <MultiRest class="mb-4" />
        <p class="mb-2 font-type text-lead text-ink">{{ mode === "shared" ? "This link has no tunes in it." : "Nothing saved yet." }}</p>
        <p>Find a tune in <RouterLink to="/" class="link text-ink">search</RouterLink>, open it, and add the edition you play from. Your list stays in this browser.</p>
        <p class="mt-2">Or start from the <RouterLink to="/SetList/Example" class="link text-ink">starter standards</RouterLink>.</p>
      </div>
    </div>
  </SheetFrame>
</template>

<style scoped>
.wrap { padding: 20px 20px 48px; }
@media (min-width: 45rem) { .wrap { padding: 24px 40px 48px; } }
@media (min-width: 68.75rem) { .wrap { padding: 56px 64px 64px; } }
.banner { background: var(--color-hi); border: 1.5px solid var(--color-ink); padding: 10px 14px; margin-bottom: 18px; }
.notice { border-left: 3px solid var(--color-ink); padding: 6px 12px; margin-bottom: 18px; }
.switch { margin-top: 18px; padding-bottom: 10px; border-bottom: 1.5px solid var(--color-ink); font-size: var(--text-ui); color: var(--color-soft); }
.switch button { color: var(--color-ink); margin-left: 14px; padding: 2px 0; }
.switch button:hover { text-decoration: underline 1px; text-underline-offset: 4px; }
.switch button[aria-pressed="true"] { text-decoration: underline 2px; text-underline-offset: 5px; }
.groups { margin-top: 8px; }
@media (min-width: 68.75rem) { .groups { columns: 2; column-gap: 64px; } }
.group { break-inside: avoid; padding: 14px 0 8px; }
.head { display: flex; align-items: center; gap: 12px; min-height: 48px; padding-bottom: 6px; border-bottom: 1px solid var(--color-rule); font-weight: normal; }
.rehearsal.word { padding: 0 8px; font-size: var(--text-title); white-space: nowrap; }
.tune { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "t w" "d a"; gap: 0 14px; padding: 9px 0 10px; border-bottom: 1px solid var(--color-rule); }
.title { grid-area: t; font: var(--text-title) / 1.25 var(--font-type); text-decoration: underline 1px transparent; text-underline-offset: 4px; }
a.title:hover { text-decoration-color: var(--color-ink); }
.details { grid-area: d; font-size: var(--text-small); color: var(--color-soft); margin-top: 1px; }
.where { grid-area: w; align-self: baseline; font-size: var(--text-small); color: var(--color-soft); white-space: nowrap; }
.act { grid-area: a; justify-self: end; font-size: var(--text-small); color: var(--color-soft); text-decoration: underline 1px; text-underline-offset: 3px; }
.act:hover { color: var(--color-ink); }
.tune.out .title { color: var(--color-soft); text-decoration: line-through 2px var(--color-ink); }
.tune.out .details, .tune.out .where { opacity: 0.55; }
.empty { padding: 40px 0 20px; text-align: center; max-width: 520px; margin: 0 auto; color: var(--color-soft); }
</style>
