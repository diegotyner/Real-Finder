<script setup lang="ts">
import MusicGlyph from "@/components/ui/MusicGlyph.vue";
import { useRoute } from "vue-router";

const route = useRoute();
// Each nav item is its own measure; quarter rests sit between them (DESIGN.md, Nav).
const items = [
  { to: "/", label: "Search", match: (p: string) => p === "/" },
  { to: "/SetList", label: "Set list", match: (p: string) => p.toLowerCase().startsWith("/setlist") },
  { to: "/how-it-works", label: "How it works", match: (p: string) => p === "/how-it-works" },
];
</script>

<template>
  <header class="mx-auto flex max-w-sheet flex-col items-start gap-x-6 gap-y-2.5 px-5 pt-3.5 pb-2.5 tab:flex-row tab:items-center tab:justify-between tab:px-10 tab:pt-4.5">
    <RouterLink to="/" class="font-type text-brand whitespace-nowrap">
      <MusicGlyph name="clef" :size="34" class="clef" />Real Finder
    </RouterLink>
    <nav aria-label="Main" class="flex w-full items-center justify-between tab:w-auto tab:justify-start tab:gap-0.5">
      <template v-for="(item, n) in items" :key="item.to">
        <MusicGlyph v-if="n" name="rest" :size="26" class="rest" />
        <RouterLink :to="item.to" class="measure" :aria-current="item.match(route.path) ? 'page' : undefined">{{ item.label }}</RouterLink>
      </template>
    </nav>
  </header>
</template>

<style scoped>
.clef { position: relative; top: 4px; margin-right: 6px; }
.measure {
  position: relative; isolation: isolate; display: flex; align-items: center; min-height: 44px; padding: 0 10px;
  font: var(--text-small) var(--font-type); color: var(--color-soft); white-space: nowrap;
}
/* the five-line staff and its barlines, drawn behind the word; 25 px tall inside a 44 px tap target */
.measure::before {
  content: ""; position: absolute; inset: 50% 0 auto; height: 25px; transform: translateY(-50%); z-index: -1;
  background: repeating-linear-gradient(to bottom, var(--color-rule) 0 1px, transparent 1px 6px);
  border-inline: 1.5px solid var(--color-rule);
}
.measure:hover { color: var(--color-ink); }
.measure:hover::before { background-image: repeating-linear-gradient(to bottom, var(--color-rule-strong) 0 1px, transparent 1px 6px); border-color: var(--color-rule-strong); }
.measure[aria-current] { color: var(--color-ink); }
.measure[aria-current]::before { background-image: repeating-linear-gradient(to bottom, var(--color-rule-strong) 0 1px, transparent 1px 6px); border-inline: 2px solid var(--color-ink); }
.rest { color: var(--color-soft); margin: 0 6px; position: relative; top: 2px; }
@media (min-width: 68.75rem) { .measure { padding: 0 14px; font-size: var(--text-ui); } }
</style>
