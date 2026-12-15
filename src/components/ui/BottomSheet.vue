<script setup lang="ts">
// Phones and tablets: details slide up in a sheet. A native <dialog>, so Escape and focus come for free;
// swiping the handle down, tapping outside, or Back (handled by the page) closes it.
import { ref, watch, nextTick } from "vue";

const props = defineProps<{ open: boolean; label: string }>();
const emit = defineEmits<{ close: [] }>();
const dialog = ref<HTMLDialogElement>();
const drag = ref(0);
let startY: number | null = null;

watch(
  () => props.open,
  async (open) => {
    await nextTick();
    if (open && !dialog.value?.open) dialog.value?.showModal();
    if (!open && dialog.value?.open) dialog.value.close();
  },
  { immediate: true },
);

const onDown = (e: PointerEvent) => (startY = e.clientY);
const onMove = (e: PointerEvent) => startY !== null && (drag.value = Math.max(0, e.clientY - startY));
const onUp = () => {
  if (drag.value > 80) emit("close");
  drag.value = 0;
  startY = null;
};
</script>

<template>
  <dialog ref="dialog" class="sheet" :aria-label="label" :style="drag ? { transform: `translateY(${drag}px)` } : undefined"
    @cancel.prevent="emit('close')" @click.self="emit('close')">
    <div class="grab" aria-hidden="true" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp"><span /></div>
    <!-- initial focus goes here, not to the first button -->
    <div class="px-5 pb-6 outline-none" tabindex="-1" autofocus><slot /></div>
  </dialog>
</template>

<style scoped>
.sheet {
  position: fixed; inset: auto 0 0; margin: 0; width: 100%; max-width: none; max-height: 72vh; overflow: auto; padding: 0;
  background: var(--color-page); color: var(--color-ink); border: 0; border-top: 1.5px solid var(--color-ink);
  border-radius: var(--radius-sheet) var(--radius-sheet) 0 0; box-shadow: var(--shadow-sheet);
}
.sheet[open] { animation: up 0.25s ease-out; }
.sheet::backdrop { background: rgb(33 30 25 / 0.28); }
.grab { padding: 10px 0 12px; touch-action: none; cursor: grab; }
.grab span { display: block; width: 44px; height: 5px; border-radius: 3px; background: var(--color-rule); margin: 0 auto; }
@keyframes up { from { transform: translateY(100%); } }
</style>
