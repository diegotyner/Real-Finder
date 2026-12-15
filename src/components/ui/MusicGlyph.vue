<script setup lang="ts">
// A music symbol at a given font size, sitting on the text baseline exactly as the font glyph did.
import { computed } from "vue";
import { GLYPHS, UNITS_PER_EM, type GlyphName } from "@/lib/music";

const props = defineProps<{ name: GlyphName; size: number }>();
const box = computed(() => {
  const g = GLYPHS[props.name];
  const k = props.size / UNITS_PER_EM;
  return { width: g.w * k, height: g.h * k, below: (g.y + g.h) * k };
});
</script>

<template>
  <!-- Negative margins give it a zero-height box on the baseline, like a font glyph with line-height 0: it draws above and
       below the line without making the line taller. -->
  <svg :width="box.width" :height="box.height" :style="{ marginTop: `${box.below - box.height}px`, marginBottom: `${-box.below}px` }"
    class="inline-block overflow-visible align-baseline" aria-hidden="true">
    <use :href="`#music-${name}`" />
  </svg>
</template>
