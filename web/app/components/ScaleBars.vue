<script setup lang="ts">
import { formatCount } from '~/utils/units'

export type ScaleBar = { id: string; label: string; value: number }
export type ScaleLine = { value: number; label: string }

const props = withDefaults(
  defineProps<{
    /** Drawn on one scale from zero, so a small value stays a sliver beside a big one. */
    bars: readonly ScaleBar[]
    unit: string
    /** Levels the bars are read against, such as the flow that closes the bridges. */
    lines?: readonly ScaleLine[]
    format?: (value: number) => string
  }>(),
  { lines: () => [], format: formatCount },
)

const max = Math.max(
  ...props.bars.map((bar) => bar.value),
  ...props.lines.map((line) => line.value),
)
const share = (value: number) => `${((value / max) * 100).toFixed(2)}%`
// Each level's label sits on its own row, highest first, so near levels never collide.
// Past the middle a label ends at its line, so it stays inside the column.
const levels = [...props.lines]
  .sort((a, b) => b.value - a.value)
  .map((line, index) => ({
    ...line,
    at: share(line.value),
    ends: line.value / max > 0.5,
    row: index + 1,
  }))
</script>

<template>
  <div class="scale">
    <span
      v-for="level in levels"
      :key="level.value"
      class="level"
      :style="{ '--at': level.at, gridRow: `${level.row} / ${levels.length + 2}` }"
      aria-hidden="true"
    />
    <p
      v-for="level in levels"
      :key="level.value"
      class="line-label"
      :class="{ 'is-end': level.ends }"
      :style="{ '--at': level.at, gridRow: level.row }"
    >
      <span
        ><strong>{{ format(level.value) }} {{ unit }}</strong> {{ level.label }}</span
      >
    </p>
    <ul class="bars" :style="{ gridRow: levels.length + 1 }">
      <li v-for="bar in bars" :key="bar.id" class="bar">
        <p class="label">
          <span>{{ bar.label }}</span>
          <strong>{{ format(bar.value) }} {{ unit }}</strong>
        </p>
        <span class="track" aria-hidden="true">
          <span class="fill" :style="{ width: share(bar.value) }" />
        </span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.scale {
  display: grid;
}
.scale > * {
  grid-column: 1;
}
p {
  margin: 0;
}
.bars {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: var(--space-4) 0 var(--space-1);
  list-style: none;
}
.bar {
  display: grid;
  gap: var(--space-1);
}
.label {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-2);
  align-items: baseline;
  color: var(--on-deep-muted);
  font-size: var(--text-meta);
}
.label strong {
  color: var(--on-deep);
  font-family: var(--font-display);
  font-size: 1.5em;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.track {
  display: block;
  height: 1.75rem;
}
.fill {
  display: block;
  min-width: 2px;
  height: 100%;
  border-radius: 0 2px 2px 0;
  background: var(--accent);
}
/* A level runs from its label down through every bar, over the fills and under the words. */
.level {
  z-index: 1;
  width: 0;
  margin-left: calc(var(--at) - 1px);
  border-left: 2px dotted var(--on-deep);
}
.line-label {
  padding-left: calc(var(--at) + var(--space-2));
  color: var(--on-deep-muted);
  font-size: var(--text-meta);
  line-height: 1.5;
}
.line-label strong {
  color: var(--on-deep);
  font-family: var(--font-display);
  white-space: nowrap;
}
.line-label.is-end {
  padding-right: calc(100% - var(--at) + var(--space-2));
  padding-left: 0;
  text-align: right;
}
.line-label span,
.label span,
.label strong {
  position: relative;
  z-index: 2;
  background: var(--deep);
}
</style>
