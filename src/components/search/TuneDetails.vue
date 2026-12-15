<script setup lang="ts">
// The tune panel (desktop side panel, phone bottom sheet). Structure as mocked in H3; the maintainer may rewrite the text.
import { computed } from "vue";
import KeySignature from "@/components/ui/KeySignature.vue";
import { keyName, keyOf } from "@/lib/keys";
import { useSetlist } from "@/lib/setlist";
import { ordinal, pdfHref, type Song } from "@/lib/songs";

const props = defineProps<{ song: Song }>();
const setlist = useSetlist();
const key = computed(() => keyOf(props.song));
</script>

<template>
  <div>
    <h2 class="font-type text-heading">{{ song.title }}</h2>
    <p class="mt-0.5 text-soft">{{ song.composer ?? "Composer not listed" }}</p>
    <!-- Always the same block, so hovering down the list doesn't make the panel jump: without metadata, a pale empty staff. -->
    <div class="mt-3 mb-1.5 flex items-center gap-3">
      <KeySignature :music-key="key ?? 'C'" :muted="!key" />
      <p v-if="key">{{ keyName(key) }}<br /><span class="text-ui text-soft">{{ song.style ?? "Feel not listed" }}</span></p>
      <p v-else class="text-soft">Key not listed<br /><span class="text-ui">Feel not listed</span></p>
    </div>
    <ul class="mt-3 border-t border-rule">
      <li v-for="loc in song.locations" :key="`${loc.edition}-${loc.page}`" class="flex min-h-14 items-center gap-2 border-b border-rule">
        <span class="flex-1">{{ ordinal(loc.edition) }} edition <span class="ml-1.5 text-small text-soft">page {{ loc.page }}</span></span>
        <button type="button" class="px-2 text-ui" :class="setlist.has(loc) ? 'text-red' : 'link'" :aria-pressed="setlist.has(loc)"
          @click="setlist.toggle(loc)">{{ setlist.has(loc) ? "on set list" : "add to set" }}</button>
        <a :href="pdfHref(loc)" target="_blank" rel="noopener" class="open">open PDF</a>
      </li>
    </ul>
  </div>
</template>

<style scoped>
/* The panel's main action, drawn as a measure like the nav: a staff behind the words, a barline in, and a final barline
   (thin + thick) out. Hover darkens the staff and fills the measure. */
.open {
  position: relative; isolation: isolate; display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px 0 12px;
  font: var(--text-ui) var(--font-type); white-space: nowrap;
}
.open::before {
  content: ""; position: absolute; inset: 50% 0 auto; height: 25px; transform: translateY(-50%); z-index: -1;
  background: repeating-linear-gradient(to bottom, var(--color-rule) 0 1px, transparent 1px 6px);
  border-left: 2px solid var(--color-ink); border-right: 4px double var(--color-ink);
}
.open:hover::before { background-color: var(--color-hi); background-image: repeating-linear-gradient(to bottom, var(--color-rule-strong) 0 1px, transparent 1px 6px); }
</style>
