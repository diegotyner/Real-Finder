<script setup lang="ts">
// The "nothing here" drawing: a staff with a multi-bar rest (no "tacet" word). Used for no results, empty lists and the 404.
withDefaults(defineProps<{ width?: number }>(), { width: 240 });
</script>

<template>
  <svg :viewBox="`0 0 ${width} ${width * 0.233}`" :width="width" :height="width * 0.233" aria-hidden="true" class="mx-auto block">
    <line v-for="l in 5" :key="l" x1="0" :x2="width" :y1="width * (0.058 + (l - 1) * 0.033)" :y2="width * (0.058 + (l - 1) * 0.033)" />
    <rect :x="width * 0.29" :y="width * 0.108" :width="width * 0.42" :height="width * 0.033" />
    <line class="end" :x1="width * 0.29" :x2="width * 0.29" :y1="width * 0.092" :y2="width * 0.158" />
    <line class="end" :x1="width * 0.71" :x2="width * 0.71" :y1="width * 0.092" :y2="width * 0.158" />
  </svg>
</template>

<style scoped>
line { stroke: var(--color-ink); stroke-width: 1; }
line.end { stroke-width: 2; }
rect { fill: var(--color-ink); }
</style>
