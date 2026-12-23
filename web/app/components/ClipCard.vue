<script setup lang="ts">
import type { ClipCard } from '~/data/claims'
import { messages } from '~/messages'
import { formatClipTime, formatPublished } from '~/utils/format'
import { filmOf } from '~/utils/films'
import type { Threaded } from '~/utils/threads'
import ClipFilm from '~/components/ClipFilm.vue'
import ThreadMark from '~/components/ThreadMark.vue'

const props = defineProps<{
  card: Threaded<ClipCard>
}>()

const date = formatPublished(props.card.published)
const film = filmOf(props.card)
const time = formatClipTime(props.card.clip.start)

// The spoken line around the lifted words, which the chyron sets bold.
const { quote } = props.card.clip
const liftAt = quote.toLowerCase().indexOf(props.card.lift.toLowerCase())
const spoken =
  liftAt < 0
    ? { before: quote, lift: '', after: '' }
    : {
        before: quote.slice(0, liftAt),
        lift: quote.slice(liftAt, liftAt + props.card.lift.length),
        after: quote.slice(liftAt + props.card.lift.length),
      }
</script>

<template>
  <figure class="clip-card">
    <ThreadMark v-if="card.thread" :thread="card.thread" />
    <div class="frame">
      <ClipFilm :film="film" :label="`${card.outlet}, ${date}`" />
      <blockquote class="chyron" :cite="card.href">
        <p class="tag">
          <span class="outlet">{{ card.outlet }}</span>
          <time :datetime="card.published">{{ date }}</time>
        </p>
        <p class="quote">
          {{ spoken.before }}<b>{{ spoken.lift }}</b
          >{{ spoken.after }}
        </p>
      </blockquote>
    </div>
    <figcaption>
      <a :href="card.href" target="_blank" rel="noopener"
        >{{ messages.clipCard.watch(time)
        }}<span class="sr-only">{{ messages.page.newTab }}</span></a
      >
    </figcaption>
  </figure>
</template>

<style scoped>
.clip-card {
  margin: 0;
  width: 100%;
  /* Bounded by the height too, so the footage and the words under it share one screen. */
  max-width: min(56rem, 84vh);
}
.frame {
  display: grid;
  gap: var(--space-3);
  overflow: clip;
  border-radius: var(--radius-sm);
  border: 1px solid color-mix(in srgb, var(--on-screen) 18%, transparent);
  background: var(--screen);
  color: var(--on-screen);
}
.chyron {
  margin: 0 var(--space-3) var(--space-3);
  font-family: var(--font-display);
}
.tag {
  display: flex;
  width: fit-content;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-1) var(--space-2);
  background: var(--chyron-tag);
  color: var(--on-chyron-tag);
  font-size: var(--text-label);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.quote {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  background: var(--chyron);
  color: var(--on-chyron);
  font-size: var(--text-body);
  line-height: 1.4;
  text-wrap: pretty;
}
a:focus-visible {
  outline: 2px solid var(--on-scene);
  outline-offset: 2px;
}
figcaption {
  margin-top: var(--space-2);
}
a {
  display: inline-block;
  padding-block: var(--space-2);
  color: var(--on-scene);
  font-family: var(--font-display);
  font-size: var(--text-meta);
  font-weight: 600;
  text-underline-offset: 0.2em;
}
</style>
