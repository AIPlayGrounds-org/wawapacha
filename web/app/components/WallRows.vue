<script setup lang="ts">
import { EMPTY_CELLS, place, WALL_YEARS, type WallYear } from '~/utils/tvWall'

defineProps<{ years: readonly WallYear[] }>()
</script>

<template>
  <div class="wall-rows" aria-hidden="true">
    <div v-for="year in years" :key="year" class="row">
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
  grid-template-columns: 3.25rem minmax(0, 1fr);
  align-items: center;
}
.year {
  color: var(--on-scene);
  font-family: var(--font-display);
  font-size: var(--text-body);
  font-variant-numeric: tabular-nums;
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
}
</style>
