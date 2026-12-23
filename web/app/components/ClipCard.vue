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

const year = props.card.published.slice(0, 4)
const date = formatPublished(props.card.published)
// The year stamp already says the year; the chyron adds the day only when the source gives one.
const chyronDate = props.card.published.length > 4 ? date : null
const film = filmOf(props.card)
const time = formatClipTime(props.card.clip.start)
</script>

<template>
  <figure class="clip-card">
    <ThreadMark v-if="card.thread" :thread="card.thread" />
    <div class="frame" :class="{ 'has-film': film }">
      <ClipFilm v-if="film" :film="film" :label="`${card.outlet}, ${date}`" />
      <span class="stamp">{{ year }}</span>
      <p v-if="!film" class="lift" aria-hidden="true">«{{ card.lift }}»</p>
      <blockquote class="chyron" :cite="card.href">
        <p class="tag">
          <span class="outlet">{{ card.outlet }}</span>
          <time v-if="chyronDate" :datetime="card.published">{{ chyronDate }}</time>
          <time v-else class="sr-only" :datetime="card.published">{{ date }}</time>
        </p>
        <p class="quote">{{ card.clip.quote }}</p>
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
  max-width: 36rem;
}
.frame {
  display: grid;
  grid-template-rows: auto 1fr auto;
  aspect-ratio: 4 / 3;
  /* clip, not hidden: a frame that hides its overflow could not grow past 4:3 for a long quote. */
  overflow: clip;
  border-radius: var(--radius-sm);
  border: 1px solid color-mix(in srgb, var(--on-screen) 18%, transparent);
  background: var(--screen);
  color: var(--on-screen);
}
/* Footage takes the place of the lifted words; the chyron under it says them in full. */
.frame.has-film {
  position: relative;
  grid-template-rows: auto auto;
  gap: var(--space-3);
  aspect-ratio: auto;
}
.has-film .stamp {
  position: absolute;
  margin: var(--space-3);
  padding: 0 var(--space-2);
  background: var(--screen);
  color: var(--on-screen);
}
.stamp {
  justify-self: start;
  margin: var(--space-4) 0 0 var(--space-4);
  color: var(--on-screen-muted);
  font-family: var(--font-display);
  font-size: var(--text-meta);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  letter-spacing: 0.12em;
}
.lift {
  align-self: center;
  margin: 0;
  padding: 0 var(--space-6);
  font-family: var(--font);
  font-size: clamp(1.75rem, 1rem + 3.6vw, 3.25rem);
  font-weight: 700;
  line-height: 1.02;
  letter-spacing: -0.01em;
  text-wrap: balance;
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
  font-size: var(--text-meta);
  font-weight: 700;
  line-height: 1.25;
  text-transform: uppercase;
  text-wrap: balance;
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
