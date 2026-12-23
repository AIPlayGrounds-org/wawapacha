<script setup lang="ts">
import { messages } from '~/messages'
import { formatPublished } from '~/utils/format'
import type { Print } from '~/utils/prints'

const props = defineProps<{ print: Print }>()

const date = formatPublished(props.print.card.published)
</script>

<template>
  <figure class="print-page" :style="{ '--shape': print.width / print.height }">
    <img
      :src="print.src"
      :width="print.width"
      :height="print.height"
      :alt="print.alt"
      loading="lazy"
      decoding="async"
    />
    <figcaption>
      <p class="origin">
        <span class="outlet">{{ print.card.outlet }}</span>
        <time :datetime="print.card.published">{{ date }}</time>
      </p>
      <p class="text">{{ print.text }}</p>
      <a :href="print.card.href" target="_blank" rel="noopener"
        >{{ messages.printPage.source }}<span class="sr-only">{{ messages.page.newTab }}</span></a
      >
    </figcaption>
  </figure>
</template>

<style scoped>
/* The page takes the height of the screen and its words stand beside it, as at a newsstand. */
.print-page {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-12);
  margin: 0;
}
img {
  display: block;
  width: min(34rem, 84vh * var(--shape));
  height: auto;
  background: var(--newsprint);
  box-shadow: var(--shadow-print);
}
figcaption {
  display: grid;
  gap: var(--space-4);
}
p {
  margin: 0;
}
.origin {
  display: grid;
  gap: var(--space-1);
  color: var(--on-scene-muted);
  font-family: var(--font-display);
  font-size: var(--text-meta);
}
.outlet {
  color: var(--on-scene);
  font-weight: 700;
}
.text {
  max-width: 24rem;
  color: var(--on-scene);
  font-size: clamp(1.125rem, 1rem + 0.6vw, 1.5rem);
  line-height: 1.45;
  text-wrap: pretty;
}
a {
  justify-self: start;
  padding-block: var(--space-2);
  color: var(--on-scene);
  font-family: var(--font-display);
  font-size: var(--text-meta);
  font-weight: 600;
  text-underline-offset: 0.2em;
}
a:focus-visible {
  outline: 2px solid var(--on-scene);
  outline-offset: 2px;
}
@media (max-width: 700px) {
  .print-page {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-5);
  }
  img {
    width: min(100%, 52vh * var(--shape));
  }
}
</style>
