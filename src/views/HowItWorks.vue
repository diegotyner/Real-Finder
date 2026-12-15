<script setup lang="ts">
import MusicGlyph from "@/components/ui/MusicGlyph.vue";
import SheetFrame from "@/components/ui/SheetFrame.vue";

const steps = [
  { name: "Read", text: "The book was read with OCR, indexing song names and locations" },
  { name: "Match", text: "Songs matched against a metadata database to enrich index" },
  { name: "Find", text: "Search for songs: exact matches shown first with close spellings after." },
];
</script>

<template>
  <SheetFrame>
    <div class="wrap">
      <div class="max-w-reading">
        <h1 class="font-type text-display">How it works</h1>
        <p class="mt-3 text-lead">
          Real Finder is an index of the Real Book, editions 2 through 6. Type part of a title and it tells you which books have the
          tune, on which page, and opens that page.
        </p>
        <ol class="steps">
          <template v-for="(s, n) in steps" :key="s.name">
            <li v-if="n" class="rest" aria-hidden="true"><MusicGlyph name="rest" :size="26" /></li>
            <li class="step"><div class="bar">{{ s.name }}</div><p>{{ s.text }}</p></li>
          </template>
        </ol>
        <h2>Read</h2>
        <p>
          Each edition's table of contents was run through OCR (Optimal Character Recognition) and then corrected by hand where needed.
          Song names and locations within each book were saved, before the book was spliced to allow viewing individual songs.
        </p>
        <h2>Match</h2>
        <p>
          The cleaned dataset was then fuzzy matched against itself to combine the same song across Real Book editions,
          and then against a list of jazz standards from iReal Pro to add composer, key, and feel to the data.
        </p>
        <h2>Find</h2>
        <p>
          The data is loaded on this website, and searched live with an indexed search. Preference is given to exact matches (underlines),
          but when that fails close spellings show as well (wavy underlines).
        </p>
        <h2>More Info</h2>
        <p>
          More details on implementation can be found in the GitHub README. Feel free to chat, love to talk tech or jazz <3.
        </p>
        <p class="mt-3 text-ui"><a class="link" href="https://github.com/diegotyner/Real-Finder">Source on GitHub</a></p>
      </div>
    </div>
  </SheetFrame>
</template>

<style scoped>
.wrap { padding: 20px 20px 48px; }
@media (min-width: 45rem) { .wrap { padding: 24px 40px 48px; } }
@media (min-width: 68.75rem) { .wrap { padding: 56px 64px 64px; } }
h2 { font: var(--text-input) var(--font-type); margin: 30px 0 8px; }
p + p { margin-top: 10px; }
.steps { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 18px 4px; margin: 28px 0 6px; list-style: none; padding: 0; }
.step { flex: 1 1 140px; min-width: 130px; }
.bar { position: relative; isolation: isolate; height: 44px; display: grid; place-items: center; font: var(--text-body) var(--font-type); }
.bar::before {
  content: ""; position: absolute; inset: 9px 0; z-index: -1;
  background: repeating-linear-gradient(to bottom, var(--color-rule) 0 1px, transparent 1px 6px);
  border-inline: 2px solid var(--color-ink);
}
.step p { font-size: var(--text-ui); color: var(--color-soft); margin-top: 6px; }
.rest { color: var(--color-soft); padding: 10px 6px 0; }
</style>
