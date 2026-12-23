<script setup lang="ts">
import { ref } from 'vue'
import { useReveal } from '~/composables/useReveal'
import { messages } from '~/messages'
import { THREADS } from '~/utils/threads'
import { place } from '~/utils/tvWall'

const props = defineProps<{
  /** One row per drain mark: the year of its card and the drain words lifted from it. */
  rows: readonly {
    readonly year: string
    readonly words: string
    /** The square of the opening wall the words come from. */
    readonly cell: number | null
  }[]
}>()

const root = ref<HTMLElement | null>(null)
const placed = useReveal(root)
const squareOf = (cell: number) => ({
  '--column': place(cell, 12).column,
  '--line': place(cell, 12).row,
  '--tall-column': place(cell, 6).column,
  '--tall-line': place(cell, 6).row,
})
const label = messages.threads.column(props.rows[0]?.year ?? '', props.rows.at(-1)?.year ?? '')
</script>

<template>
  <ol ref="root" class="drain-column" :class="{ 'is-placed': placed }" :aria-label="label">
    <li v-for="(row, position) in rows" :key="row.year + row.words" :style="{ '--row': position }">
      <span
        class="square"
        :class="{ 'is-filmed': row.cell !== null }"
        :style="row.cell === null ? undefined : squareOf(row.cell)"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24"><path :d="THREADS.dren.glyph" /></svg>
      </span>
      <span class="year">{{ row.year }}</span>
      <span class="words">«{{ row.words }}»</span>
    </li>
  </ol>
</template>

<style scoped>
.drain-column {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: grid;
  grid-template-columns: clamp(6rem, 16vw, 11rem) 4rem minmax(0, 1fr);
  align-items: center;
  gap: var(--space-2) var(--space-6);
  color: var(--on-scene);
  transition:
    opacity 240ms ease-out calc(var(--row) * 120ms),
    translate 320ms cubic-bezier(0.2, 0.9, 0.3, 1) calc(var(--row) * 120ms);
}
/* The marks slide in from the margin, one after another, and stack into one column. */
.drain-column:not(.is-placed) li {
  opacity: 0;
  translate: -1.5rem 0;
}
.square {
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 9;
  border: 1px dashed var(--on-scene-muted);
}
.square.is-filmed {
  border: 0;
  background: url('~/assets/tv/wall-wide.jpg') calc(var(--column) * 100% / 11)
    calc(var(--line) * 100% / 5) / 1200% 600%;
}
.is-filmed svg {
  display: none;
}
svg {
  width: 1.5rem;
  height: 1.5rem;
  fill: none;
  stroke: var(--accent);
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.75;
}
.year {
  font-family: var(--font-display);
  font-size: var(--text-lead);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
}
.words {
  font-family: var(--font);
  font-size: clamp(1.25rem, 1rem + 1.4vw, 2rem);
  font-style: italic;
  line-height: 1.3;
}
@media (max-width: 700px) {
  li {
    grid-template-columns: 6rem minmax(0, 1fr);
    column-gap: var(--space-3);
  }
  .square {
    grid-row: 1 / 3;
  }
  .year {
    align-self: end;
  }
  .words {
    grid-column: 2;
    align-self: start;
  }
  .square.is-filmed {
    background: url('~/assets/tv/wall-tall.jpg') calc(var(--tall-column) * 100% / 5)
      calc(var(--tall-line) * 100% / 11) / 600% 1200%;
  }
}
@media (prefers-reduced-motion: reduce) {
  li {
    transition: none;
  }
}
</style>
