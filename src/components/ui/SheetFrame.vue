<script setup lang="ts">
// Desktop only (DESIGN.md): a thick and thin double rule with scroll-and-spade corners. Phones get plain paper.
const corners = ["tl", "tr", "bl", "br"];
</script>

<template>
  <div class="sheet">
    <svg v-for="c in corners" :key="c" :class="['corner', c]" viewBox="0 0 100 100" aria-hidden="true">
      <rect x="8" y="8" width="58" height="14" class="fill" /><rect x="8" y="8" width="14" height="58" class="fill" />
      <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path stroke-width="4" d="M100 10 H68 C54 10 45 13 41 19 C37 25 38 33 44.5 35 C50 37 54 31.5 51 28 C48.5 25.5 45 27 45.5 29.5" />
        <path stroke-width="4" d="M10 100 V68 C10 54 13 45 19 41 C25 37 33 38 35 44.5 C37 50 31.5 54 28 51 C25.5 48.5 27 45 29.5 45.5" />
        <path stroke-width="1" d="M100 14.5 H76 C67 14.5 61 17 58 22.5" /><path stroke-width="1" d="M14.5 100 V76 C14.5 67 17 61 22.5 58" />
      </g>
      <path fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" transform="translate(21 21) rotate(-45)"
        d="M0 -12 C4 -6.5 10.5 -3 10.5 2.5 C10.5 7.5 5.5 9.5 2 6.5 C2.8 9 4.2 11 6.5 12 L-6.5 12 C-4.2 11 -2.8 9 -2 6.5 C-5.5 9.5 -10.5 7.5 -10.5 2.5 C-10.5 -3 -4 -6.5 0 -12 Z" />
    </svg>
    <slot />
  </div>
</template>

<style scoped>
.sheet { position: relative; }
.corner { display: none; }
@media (min-width: 68.75rem) {
  .sheet { max-width: var(--container-sheet); margin: 4px auto 20px; background: var(--color-page); border: 4px solid var(--color-ink); }
  .sheet::before { content: ""; position: absolute; inset: 6px; border: 1px solid var(--color-ink); border-radius: var(--radius-frame); pointer-events: none; }
  .corner { display: block; position: absolute; width: 100px; height: 100px; z-index: 1; pointer-events: none; color: var(--color-ink); }
  .fill { fill: var(--color-page); }
  .tl { top: -8px; left: -8px; } .tr { top: -8px; right: -8px; transform: scaleX(-1); }
  .bl { bottom: -8px; left: -8px; transform: scaleY(-1); } .br { bottom: -8px; right: -8px; transform: scale(-1); }
}
</style>
