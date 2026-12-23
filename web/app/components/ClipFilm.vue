<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { messages } from '~/messages'
import type { Film } from '~/utils/films'

defineProps<{ film: Film; label: string }>()

const video = ref<HTMLVideoElement | null>(null)
// The browser's own controls stay for a reader without scripts, or who asked for less motion or data.
const plays = ref(false)
const sound = ref(false)
let sight: IntersectionObserver | undefined

const play = () => {
  video.value?.play().catch(() => {})
}
const toggleSound = () => {
  sound.value = !sound.value
  video.value!.muted = !sound.value
  if (sound.value) video.value!.currentTime = 0
  play()
}

onMounted(() => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (connection?.saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  plays.value = true
  sight = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) play()
      else video.value?.pause()
    },
    { threshold: 0.6 },
  )
  sight.observe(video.value!)
})
onBeforeUnmount(() => sight?.disconnect())
</script>

<template>
  <div class="clip-film">
    <video
      ref="video"
      :src="film.src"
      :poster="film.poster"
      :controls="!plays"
      :loop="plays && !sound"
      preload="none"
      muted
      playsinline
      :aria-label="label"
    />
    <button v-if="plays" type="button" @click="toggleSound">
      {{ sound ? messages.tvWall.soundOff : messages.tvWall.soundOn }}
    </button>
  </div>
</template>

<style scoped>
/* The button sits under the footage: the broadcaster's own logo and captions fill its corners. */
.clip-film {
  display: grid;
}
video {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
}
button {
  justify-self: start;
  min-height: 2.75rem;
  margin: var(--space-3) var(--space-3) 0;
  padding: 0 var(--space-4);
  border: 1px solid var(--on-screen-muted);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--on-screen);
  font-family: var(--font-display);
  font-size: var(--text-meta);
  font-weight: 600;
  cursor: pointer;
}
button:hover {
  border-color: var(--on-screen);
}
button:focus-visible {
  outline: 2px solid var(--on-screen);
  outline-offset: 2px;
}
</style>
