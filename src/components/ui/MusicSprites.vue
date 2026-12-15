<script setup lang="ts">
// Each music symbol defined once (in App.vue); MusicGlyph and KeySignature point at them with <use>.
import { GLYPHS } from "@/lib/music";
</script>

<template>
  <svg width="0" height="0" class="absolute" aria-hidden="true">
    <symbol v-for="(g, name) in GLYPHS" :id="`music-${name}`" :key="name" :viewBox="`${g.x} ${g.y} ${g.w} ${g.h}`">
      <path :d="g.d" fill="currentColor" />
    </symbol>
  </svg>
</template>
