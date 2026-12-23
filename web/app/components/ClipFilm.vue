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
.clip-film {
  position: relative;
}
video {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
}
button {
  position: absolute;
  right: var(--space-3);
  bottom: var(--space-3);
  min-height: 2.75rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--on-screen-muted);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--screen) 80%, transparent);
  color: var(--on-screen);
  font-family: var(--font-display);
  font-size: var(--text-meta);
  cursor: pointer;
}
</style>
