import { onScopeDispose, ref } from "vue";

/** Reactive `matchMedia`. */
export function useMedia(query: string) {
  const list = window.matchMedia(query);
  const matches = ref(list.matches);
  const update = (e: MediaQueryListEvent) => (matches.value = e.matches);
  list.addEventListener("change", update);
  onScopeDispose(() => list.removeEventListener("change", update));
  return matches;
}

/** DESIGN.md: everything under 1100 px behaves like a phone. Matches the `desk` breakpoint. */
export const useDesktop = () => useMedia("(min-width: 68.75rem)");
