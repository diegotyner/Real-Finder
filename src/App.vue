<script setup lang="ts">
import MusicSprites from "@/components/ui/MusicSprites.vue";
import AppHeader from "@/components/ui/AppHeader.vue";
import { EDITIONS, ordinal } from "@/lib/songs";
</script>

<template>
  <MusicSprites />
  <AppHeader />
  <RouterView />
  <footer class="mx-auto max-w-sheet px-5 pb-8 text-small text-soft tab:px-10 desk:px-0">
    <p class="border-t border-rule-strong pt-3">
      The full books as PDFs:
      <template v-for="(e, n) in EDITIONS" :key="e">{{ n ? ", " : " " }}<a :href="`/jrb_${e}.pdf`" target="_blank" rel="noopener" class="link">{{ ordinal(e) }}</a></template>.
    </p>
  </footer>
</template>
