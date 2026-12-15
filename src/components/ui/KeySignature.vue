<script setup lang="ts">
// A small staff with a treble clef and the key's sharps or flats (Petaluma's symbols, see src/lib/music.ts).
import { computed } from "vue";
import { SIGNATURE, keyName } from "@/lib/keys";
import { GLYPHS, UNITS_PER_EM, type GlyphName } from "@/lib/music";

const props = withDefaults(defineProps<{ musicKey: string; size?: "small" | "large"; muted?: boolean }>(), { size: "large", muted: false });

const sig = computed(() => {
  const n = props.muted ? 0 : (SIGNATURE[props.musicKey] ?? 0);
  const s = props.size === "large" ? 7 : 6; // space between staff lines
  const top = props.size === "large" ? 10 : 6;
  const bottom = top + 4 * s;
  const y = (step: number) => bottom - (step * s) / 2; // step 0 = bottom line
  const steps = n < 0 ? [4, 7, 3, 6, 2, 5, 1] : [8, 5, 9, 6, 3, 7, 4];
  const x0 = s * 5, dx = s * 1.3;
  const width = Math.max(s * 10, x0 + Math.abs(n) * dx + s);
  // A glyph's origin goes on (x, y); one staff space is a quarter of the em.
  const k = (4 * s) / UNITS_PER_EM;
  const place = (name: GlyphName, x: number, gy: number) => {
    const g = GLYPHS[name];
    return { name, x: x + g.x * k, y: gy + g.y * k, width: g.w * k, height: g.h * k };
  };
  return {
    s, top, width, height: bottom + top,
    glyphs: [
      place("clef", 3, y(2)),
      ...Array.from({ length: Math.abs(n) }, (_, j) => place(n < 0 ? "flat" : "sharp", x0 + j * dx, y(steps[j]))),
    ],
  };
});
</script>

<template>
  <svg class="sig" :class="{ muted }" :viewBox="`0 0 ${sig.width} ${sig.height}`" :width="size === 'large' ? sig.width * 1.25 : sig.width" :height="size === 'large' ? sig.height * 1.25 : sig.height"
    :role="muted ? undefined : 'img'" :aria-hidden="muted || undefined" :aria-label="muted ? undefined : `Key signature, ${keyName(musicKey)}`">
    <line v-for="l in 5" :key="l" x1="0" :x2="sig.width" :y1="sig.top + (l - 1) * sig.s" :y2="sig.top + (l - 1) * sig.s" />
    <use v-for="(g, j) in sig.glyphs" :key="j" :href="`#music-${g.name}`" :x="g.x" :y="g.y" :width="g.width" :height="g.height" />
  </svg>
</template>

<style scoped>
.sig { flex: none; color: var(--color-ink); }
line { stroke: currentColor; stroke-width: 0.8; }
.muted { color: var(--color-rule-strong); }
</style>
