<script setup lang="ts">
import SheetFrame from "@/components/ui/SheetFrame.vue";
import MultiRest from "@/components/ui/MultiRest.vue";
</script>

<template>
  <SheetFrame>
    <div class="px-5 pt-15 pb-20 text-center">
      <MultiRest :width="300" class="mb-6.5" />
      <h1 class="font-type text-display">This page isn't in the book.</h1>
      <p class="mt-1 text-ui text-soft">The link may be old, or the address mistyped.</p>
      <p class="mt-3 text-ui"><RouterLink to="/" class="link">Back to search</RouterLink></p>
    </div>
  </SheetFrame>
</template>
