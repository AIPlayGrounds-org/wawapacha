<script setup lang="ts">
import { EMPTY_CELLS, place, WALL_YEARS, type WallYear } from '~/utils/tvWall'

const props = defineProps<{
  years: readonly WallYear[]
  /** The rows a step talks about. The others dim, and on a phone they leave. */
  lit?: readonly WallYear[]
}>()

const isLit = (year: WallYear) => !props.lit || props.lit.includes(year)
</script>

<template>
  <div class="wall-rows" :class="{ 'is-following': lit }" aria-hidden="true">
    <div v-for="year in years" :key="year" class="row" :class="{ 'is-lit': isLit(year) }">
      <span class="year">{{ year }}</span>
      <div class="strip" :style="{ '--row': WALL_YEARS.indexOf(year) }">
        <template v-if="year === WALL_YEARS.at(-1)">
          <i
            v-for="cell in EMPTY_CELLS"
            :key="cell"
            :style="{
              '--column': place(cell, 12).column,
              '--tall-column': place(cell, 6).column,
              '--tall-line': place(cell, 6).row % 2,
            }"
          />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wall-rows {
  display: grid;
}
.row {
  display: grid;
  grid-template-columns: 2.75rem minmax(0, 1fr);
  align-items: center;
  opacity: 0.22;
  transition: opacity 300ms ease-out;
}
.row.is-lit {
  opacity: 1;
}
.year {
  color: var(--on-scene-muted);
  font-family: var(--font-display);
  font-size: var(--text-meta);
  font-variant-numeric: tabular-nums;
}
.is-lit .year {
  color: var(--on-scene);
  font-weight: 700;
}
/* A year is one row of the wide wall and two of the tall one, so both take the same share. */
.strip {
  position: relative;
  aspect-ratio: 192 / 9;
  background: url('~/assets/tv/wall-wide.jpg') 0 calc(var(--row) * 20%) / 100% 600% var(--screen);
}
i {
  position: absolute;
  top: 0;
  left: calc(var(--column) * 100% / 12);
  width: calc(100% / 12);
  height: 100%;
  border: 1px dashed var(--on-screen-muted);
}
@media (max-width: 700px) {
  .strip {
    aspect-ratio: 96 / 18;
    background-image: url('~/assets/tv/wall-tall.jpg');
  }
  i {
    top: calc(var(--tall-line) * 50%);
    left: calc(var(--tall-column) * 100% / 6);
    width: calc(100% / 6);
    height: 50%;
  }
  /* Beside a chart that stays on screen there is room for half of each year. */
  .is-following {
    align-content: end;
    height: 4.5rem;
  }
  .is-following .row:not(.is-lit) {
    display: none;
  }
  .is-following .strip {
    height: 2.125rem;
    aspect-ratio: auto;
    overflow: hidden;
    background-size: 100% 1200%;
    background-position-y: calc(var(--row) * 2 / 11 * 100%);
  }
  .is-following i {
    height: 100%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .row {
    transition: none;
  }
}
</style>
