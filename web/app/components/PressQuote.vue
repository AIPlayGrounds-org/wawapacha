<script setup lang="ts">
import { ref } from 'vue'
import { useReveal } from '~/composables/useReveal'
import type { PaperCard } from '~/data/claims'
import { messages } from '~/messages'
import { formatPublished } from '~/utils/format'

const props = defineProps<{ card: PaperCard }>()

const date = formatPublished(props.card.published)

const root = ref<HTMLElement | null>(null)
const placed = useReveal(root)
</script>

<template>
  <figure ref="root" class="press-quote" :class="{ 'is-placed': placed }">
    <figcaption>
      <span class="outlet">{{ card.outlet }}</span>
      <time :datetime="card.published">{{ date }}</time>
    </figcaption>
    <blockquote :cite="card.href">
      <p>«{{ card.lift }}»</p>
    </blockquote>
    <a :href="card.href" target="_blank" rel="noopener"
      >{{ messages.pressQuote.read(card.outlet)
      }}<span class="sr-only">{{ messages.page.newTab }}</span></a
    >
  </figure>
</template>

<style scoped>
/* A quotation set by this page. It never looks like paper: a printed page is a PrintPage. */
.press-quote {
  display: grid;
  gap: var(--space-4);
  max-width: 42rem;
  margin: 0;
  color: var(--on-scene);
  opacity: 0;
  translate: 0 0.5rem;
  transition:
    opacity 240ms ease-out,
    translate 420ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.press-quote.is-placed {
  opacity: 1;
  translate: 0 0;
}
figcaption {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-3);
  color: var(--on-scene-muted);
  font-family: var(--font-display);
  font-size: var(--text-meta);
}
.outlet {
  color: var(--on-scene);
  font-weight: 700;
}
blockquote,
p {
  margin: 0;
}
blockquote p {
  font-family: var(--font);
  font-size: clamp(1.5rem, 1.1rem + 1.8vw, 2.5rem);
  font-weight: 700;
  line-height: 1.15;
  text-wrap: balance;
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
@media (prefers-reduced-motion: reduce) {
  .press-quote {
    transition: none;
  }
}
</style>
