<script setup lang="ts">
// Desktop only: one book spine per edition. A spine and its column heading are the same filter button.
import { EDITIONS, EDITION_WORD, ordinal } from "@/lib/songs";

defineProps<{ edition: number | null }>();
const emit = defineEmits<{ pick: [edition: number] }>();

// Slightly different book sizes, like a real shelf.
const SIZE: Record<number, [number, number]> = { 2: [36, 96], 3: [40, 104], 4: [34, 92], 5: [42, 110], 6: [40, 100] };
</script>

<template>
  <div class="shelf">
    <div class="spines" role="group" aria-label="Filter by edition (books)">
      <button v-for="e in EDITIONS" :key="e" type="button" class="spine" :class="{ on: edition === e }"
        :aria-pressed="edition === e" :aria-label="`${ordinal(e)} edition only`" @click="emit('pick', e)">
        <svg :width="SIZE[e][0]" :height="SIZE[e][1]" :viewBox="`0 0 ${SIZE[e][0]} ${SIZE[e][1]}`" aria-hidden="true">
          <rect class="body" x=".75" y=".75" :width="SIZE[e][0] - 1.5" :height="SIZE[e][1] - 1.5" rx="2" />
          <path class="band" :d="`M3 10H${SIZE[e][0] - 3}M3 13H${SIZE[e][0] - 3}M3 ${SIZE[e][1] - 13}H${SIZE[e][0] - 3}M3 ${SIZE[e][1] - 10}H${SIZE[e][0] - 3}`" />
          <text :x="SIZE[e][0] / 2" :y="SIZE[e][1] / 2 + 9" font-size="26" text-anchor="middle">{{ e }}</text>
        </svg>
      </button>
    </div>
    <p class="label">Pick a book to<br />search only that edition</p>
    <span v-if="edition" class="stamp">{{ EDITION_WORD[edition] }} edition</span>
  </div>
</template>

<style scoped>
.shelf { display: flex; align-items: flex-end; gap: 14px; }
.spines { display: flex; align-items: flex-end; gap: 3px; padding: 0 6px; border-bottom: 3px solid var(--color-ink); }
/* will-change keeps the spines and the stamp on their own stable GPU layers. Without it, each hover animation moves them
   in and out of layers and the stamp's rotated text is re-rasterized every time, which shimmers as the mouse crosses the books. */
.spine { display: block; transition: transform 0.15s; will-change: transform; }
.spine svg { display: block; }
.body { fill: var(--color-ink); stroke: var(--color-ink); stroke-width: 1.5; }
.band { stroke: var(--color-paper); stroke-width: 1; fill: none; }
text { fill: var(--color-paper); font-family: var(--font-type); }
.spine:hover { transform: translateY(-4px); }
.spine.on { transform: translateY(-12px); }
.spine.on .body { fill: var(--color-page); }
.spine.on .band { stroke: var(--color-ink); }
.spine.on text { fill: var(--color-ink); }
.label { font-size: var(--text-small); color: var(--color-soft); padding-bottom: 6px; line-height: 1.3; }
.stamp {
  align-self: center; font: var(--text-ui) / 1.05 var(--font-type); text-transform: uppercase; letter-spacing: 0.04em; white-space: nowrap;
  border: 2px solid var(--color-ink); padding: 4px 8px; transform: rotate(-9deg); will-change: transform;
}
</style>
