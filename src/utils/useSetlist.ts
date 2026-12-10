import { ref, readonly, inject, computed, type App, type InjectionKey } from "vue";
import {
  readLocalStorage,
  writeLocalStorage,
} from "@/utils/localStorageWrapper";

const SETLIST_KEY = "jrb_setlist";

function createSetlist() {
  const setlistIds = ref<Set<string>>(new Set());

  const init = () => {
    const saved = readLocalStorage(SETLIST_KEY);
    if (Array.isArray(saved)) {
      setlistIds.value = new Set(saved);
    } else if (typeof saved === "object" && Object.keys(saved).length === 0) {
      setlistIds.value = new Set();
    }
  };

  init();

  const toggleSong = (title: string, edition: number, page_num: number) => {
    const id = `${title}|${edition}|${page_num}`;
    const newSet = new Set(setlistIds.value);

    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }

    // Trigger reactivity by replacing the reference
    setlistIds.value = newSet;

    // Persist as array
    writeLocalStorage(SETLIST_KEY, Array.from(newSet));
  };

  const isInSetlist = (title: string, edition: number, page_num: number) => {
    return setlistIds.value.has(`${title}|${edition}|${page_num}`);
  };

  const context = {
    setlistIds: readonly(setlistIds),
    count: computed(() => setlistIds.value.size),
    toggleSong: toggleSong,
    isInSetlist: isInSetlist,
  };

  return context;
}

// The type comes from the implementation, so the two can't drift apart.
export type SetlistContext = ReturnType<typeof createSetlist>;
const SETLIST_CONTEXT: InjectionKey<SetlistContext> = Symbol("setlist");

export function setupSetlistGlobal(app: App) {
  app.provide(SETLIST_CONTEXT, createSetlist());
}

export function useSetlist() {
  const context = inject(SETLIST_CONTEXT);

  if (!context) {
    throw new Error("useSetlist must be used after setupSetlistGlobal(app) (called in main.ts)");
  }
  return context;
}
