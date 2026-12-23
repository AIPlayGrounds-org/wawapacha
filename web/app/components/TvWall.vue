<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import clips from '~/assets/tv/clips.mp4'
import posterTall from '~/assets/tv/wall-tall.jpg'
import wallTall from '~/assets/tv/wall-tall.mp4'
import posterWide from '~/assets/tv/wall-wide.jpg'
import wallWide from '~/assets/tv/wall-wide.mp4'
import { messages } from '~/messages'
import { formatPublished } from '~/utils/format'
import {
  between,
  EMPTY_CELLS,
  lineAt,
  place,
  WALL_FOOTAGE,
  WALL_STOPS,
  WALL_YEARS,
  type Pose,
} from '~/utils/tvWall'

/** What the first and the last scene say. Both show the whole wall. */
interface WholeWall {
  readonly text: string
  readonly credit?: string
}
const props = defineProps<{
  opening: WholeWall
  closing: WholeWall
  /** Where the link past the wall goes, as `#id`. */
  skipTo: string
}>()

/** The scenes are the opening, one per stop, and the closing. */
const LAST = WALL_STOPS.length + 1
/** How long the opening holds before the video goes in by itself. */
const OPENING_MS = 4500
const TRAVEL_MS = 1300
/** The clip starts while the camera settles, so no scene opens on a silence. */
const CUE = 0.7
// Just inside the clip: a seek to the exact cut can land on the last frame of the clip before.
const SEEK_IN = 0.01
const TALL = '(max-width: 700px)'
const copy = messages.tvWall

const stage = ref<HTMLElement | null>(null)
const view = ref<HTMLElement | null>(null)
const world = ref<HTMLElement | null>(null)
const mosaic = ref<HTMLElement | null>(null)
const wall = ref<HTMLVideoElement | null>(null)
const voice = ref<HTMLVideoElement | null>(null)

// The server HTML is the poster, the first text and the open transcript.
const live = ref(false)
const scene = ref(0)
const playing = ref(false)
const sound = ref(false)
const shown = ref(false)
const second = ref(0)
const columns = ref(12)
const preload = ref<'none' | 'auto'>('none')
const wallSrc = ref<string>()

const stop = computed(() => WALL_STOPS[scene.value - 1])
const whole = computed(() => (scene.value === 0 ? props.opening : props.closing))
const spoken = computed(() =>
  stop.value ? lineAt(stop.value, second.value - stop.value.from) : '',
)
const playLabel = computed(() =>
  scene.value === LAST ? copy.replay : playing.value ? copy.pause : copy.play,
)
const soundLabel = computed(() =>
  sound.value ? copy.soundOff : scene.value === 0 ? copy.soundStart : copy.soundOn,
)
const squareOf = (cell: number) => {
  const { column, row } = place(cell, columns.value)
  return { '--column': column, '--line': row }
}
const yearOf = (at: number) => WALL_STOPS[at]!.card.published.slice(0, 4)
const when = (at: number) => {
  const { card, place: town } = WALL_STOPS[at]!
  return [formatPublished(card.published), town].filter(Boolean).join(', ')
}

let still = false
let inView = false
let last = 0
let frame = 0
/** How long the opening has been on screen. A pause stops this clock too. */
let held = 0
/** How much of the way from `origin` to the scene the camera has done, from 0 to 1. */
let share = 1
let pose: Pose = { x: 0, y: 0, zoom: 1 }
let origin: Pose = pose
let poses: Pose[] = []
let sight: IntersectionObserver | undefined
let size: ResizeObserver | undefined
let tall: MediaQueryList | undefined

/** Measures where the camera stands in each scene: the whole wall, or one square framed. */
const measure = () => {
  const { clientWidth: width, clientHeight: height } = view.value!
  const grid = mosaic.value!
  const cell = grid.offsetWidth / columns.value || 1
  const tallness = (cell * 9) / 16
  const zoom = Math.max(1, Math.min(width * (tall?.matches ? 1 : 0.9), (height * 16) / 9) / cell)
  const all: Pose = { x: width / 2, y: height / 2, zoom: 1 }
  poses = [
    all,
    ...WALL_STOPS.map((item) => {
      const { column, row } = place(item.cell, columns.value)
      return {
        x: grid.offsetLeft + cell * (column + 0.5),
        y: grid.offsetTop + tallness * (row + 0.5),
        zoom,
      }
    }),
    all,
  ]
}
const draw = () => {
  pose = share < 1 ? between(origin, poses[scene.value]!, share) : poses[scene.value]!
  const x = poses[0]!.x - pose.x * pose.zoom
  const y = poses[0]!.y - pose.y * pose.zoom
  world.value!.style.transform = `translate(${x}px, ${y}px) scale(${pose.zoom})`
  const near = Math.log(pose.zoom) / Math.log(Math.max(poses[1]!.zoom, 1.01))
  const clip = stop.value
  const done = clip ? (second.value - clip.from) / (clip.to - clip.from) : 0
  stage.value!.style.setProperty('--near', near.toFixed(3))
  stage.value!.style.setProperty('--done', Math.max(0, Math.min(1, done)).toFixed(3))
}
/** Redraws for a window or a wall that changed shape. */
const reframe = () => {
  measure()
  share = 1
  draw()
}

const speak = () => {
  const film = voice.value!
  film.play().catch((error: unknown) => {
    // A pause or a seek also rejects. Only a refusal means the browser wants a press first.
    if ((error as DOMException).name !== 'NotAllowedError') return
    if (film.muted) {
      playing.value = false
      return
    }
    film.muted = true
    sound.value = false
  })
}
const rewind = () => {
  if (!stop.value) return
  second.value = stop.value.from
  if (preload.value === 'auto') voice.value!.currentTime = stop.value.from + SEEK_IN
}
/** Sends the camera to a scene from wherever it is, even halfway to another square. */
const go = (to: number) => {
  scene.value = to
  held = 0
  shown.value = false
  voice.value!.pause()
  rewind()
  origin = pose
  share = still ? 1 : 0
  if (to === LAST) playing.value = false
}

/** Keeps the film on the current stop. `timeupdate` comes too late to stop before the next clip. */
const follow = (elapsed: number) => {
  const film = voice.value!
  const clip = stop.value
  if (!clip) {
    if (playing.value) held += elapsed
    if (scene.value === 0 && held >= OPENING_MS) go(1)
    return
  }
  const time = film.currentTime
  // A server without byte ranges leaves the film on another channel's clip, which must never show
  // under this credit. The wall stays and the words go on for as long as the clip would.
  const inside = time >= clip.from - 0.1 && time <= clip.to + 0.1
  if (!inside || film.readyState < 2) shown.value = false
  else if (!film.seeking) shown.value = true
  if (!playing.value || share < CUE) {
    if (!film.paused) film.pause()
    return
  }
  if (inside) {
    if (film.paused) speak()
    if (!film.seeking) second.value = time
  } else if (!film.seeking) {
    film.pause()
    second.value += elapsed / 1000
  }
  if (second.value >= clip.to - 0.06) go(scene.value + 1)
}
/** The wall behind stops with the video, so a pause leaves nothing moving. */
const followWall = () => {
  const film = wall.value!
  if (playing.value && film.paused) film.play().catch(() => {})
  else if (!playing.value && !film.paused) film.pause()
}

const tick = (now: number) => {
  frame = requestAnimationFrame(tick)
  const elapsed = Math.min(100, now - last)
  last = now
  share = Math.min(1, share + elapsed / TRAVEL_MS)
  follow(elapsed)
  followWall()
  draw()
}

/** Runs the wall only while the reader can see it. */
const sync = () => {
  cancelAnimationFrame(frame)
  if (!inView || document.hidden) {
    wall.value?.pause()
    voice.value?.pause()
    return
  }
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

/** A press is the reader's leave to load the film, whatever their settings. */
const press = () => {
  if (preload.value === 'auto') return
  preload.value = 'auto'
  rewind()
}
const jump = (to: number) => {
  if (to < 0 || to > LAST) return
  press()
  playing.value = true
  go(to)
  // Playing during the press is what lets the browser keep the sound on for the clips ahead.
  if (sound.value && stop.value) speak()
}
const toggle = () => {
  if (scene.value === LAST) return jump(1)
  press()
  playing.value = !playing.value
}
const toggleSound = () => {
  sound.value = !sound.value
  voice.value!.muted = !sound.value
  if (!sound.value) return
  if (!stop.value) return jump(1)
  press()
  playing.value = true
  rewind()
  speak()
}

const pickWall = () => {
  columns.value = tall?.matches ? 6 : 12
  wallSrc.value = tall?.matches ? wallTall : wallWide
  void nextTick(reframe)
}

onMounted(() => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  const saving = Boolean(connection?.saveData)
  still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  playing.value = !still && !saving
  preload.value = saving ? 'none' : 'auto'
  live.value = true
  tall = window.matchMedia(TALL)
  tall.addEventListener('change', pickWall)
  pickWall()
  sight = new IntersectionObserver(
    ([entry]) => {
      if (!entry || entry.isIntersecting === inView) return
      inView = entry.isIntersecting
      sync()
    },
    { threshold: 0.5 },
  )
  sight.observe(stage.value!)
  size = new ResizeObserver(reframe)
  size.observe(view.value!)
  document.addEventListener('visibilitychange', sync)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  sight?.disconnect()
  size?.disconnect()
  tall?.removeEventListener('change', pickWall)
  document.removeEventListener('visibilitychange', sync)
})
</script>

<template>
  <section class="tv-wall" :aria-label="copy.label">
    <div ref="stage" class="stage" @keydown.left="jump(scene - 1)" @keydown.right="jump(scene + 1)">
      <!-- A press on the picture is a shortcut: the buttons below do the same for a keyboard. -->
      <div ref="view" class="view" @click="toggle">
        <div ref="world" class="world">
          <div class="years" aria-hidden="true">
            <span v-for="year in WALL_YEARS" :key="year">{{ year }}</span>
          </div>
          <div ref="mosaic" class="mosaic">
            <picture>
              <source :media="TALL" :srcset="posterTall" />
              <img :src="posterWide" alt="" />
            </picture>
            <video
              ref="wall"
              class="wall"
              :src="wallSrc"
              muted
              loop
              playsinline
              aria-hidden="true"
              tabindex="-1"
            />
            <div class="empty" :class="{ 'is-on': scene === LAST }" aria-hidden="true">
              <span v-for="cell in EMPTY_CELLS" :key="cell" :style="squareOf(cell)" />
            </div>
            <div class="shade" />
            <video
              ref="voice"
              class="voice"
              :class="{ 'is-on': shown }"
              :style="squareOf(stop?.cell ?? 0)"
              :src="clips"
              :preload="preload"
              muted
              playsinline
              :aria-label="copy.label"
            />
            <div v-if="live && !stop" class="squares" aria-hidden="true">
              <span
                v-for="(item, position) in WALL_STOPS"
                :key="item.from"
                :style="squareOf(item.cell)"
                @click.stop="jump(position + 1)"
              />
            </div>
          </div>
        </div>
      </div>
      <div class="panel">
        <div :key="scene" class="words" :class="{ 'is-spoken': stop }">
          <p v-if="scene === 0" class="kind">{{ copy.kind }}</p>
          <p class="line">{{ stop ? spoken : whole.text }}</p>
          <p v-if="stop" class="credit">
            <b>{{ when(scene - 1) }}</b>
            <span
              ><a :href="stop.card.href" target="_blank" rel="noopener"
                >{{ stop.source }}<span class="sr-only">{{ messages.page.newTab }}</span></a
              ><template v-if="stop.note">, {{ stop.note }}</template></span
            >
          </p>
          <p v-else class="credit">{{ whole.credit }}</p>
        </div>
        <div class="deck">
          <template v-if="live">
            <ol class="segments">
              <li v-for="(item, position) in WALL_STOPS" :key="item.from">
                <button
                  type="button"
                  :class="{ 'is-seen': position < scene - 1, 'is-current': position === scene - 1 }"
                  :aria-label="`${when(position)}, ${item.source}`"
                  :aria-current="position === scene - 1 ? 'step' : undefined"
                  @click="jump(position + 1)"
                >
                  {{ yearOf(position) }}
                </button>
              </li>
            </ol>
            <div class="controls">
              <button
                type="button"
                class="round"
                :aria-label="messages.newsReel.previous"
                :disabled="scene === 0"
                @click="jump(scene - 1)"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <button type="button" class="round" :aria-label="playLabel" @click="toggle">
                <svg v-if="scene === LAST" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12a7 7 0 1 0 2-5M5 4v4h4" />
                </svg>
                <svg v-else-if="playing" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6v12M15 6v12" />
                </svg>
                <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                  <path class="fill" d="M8 5.5v13l10.5-6.5z" />
                </svg>
              </button>
              <button
                type="button"
                class="round"
                :aria-label="messages.newsReel.next"
                :disabled="scene === LAST"
                @click="jump(scene + 1)"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
              </button>
              <button type="button" class="sound" :class="{ 'is-on': sound }" @click="toggleSound">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z" />
                  <path v-if="sound" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.7a7.5 7.5 0 0 1 0 10.6" />
                  <path v-else d="M16 9.5l5 5M21 9.5l-5 5" />
                </svg>
                {{ soundLabel }}
              </button>
            </div>
          </template>
          <a class="skip" :class="{ 'is-next': scene === LAST }" :href="skipTo">
            {{ copy.skip }}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
          </a>
        </div>
      </div>
    </div>
    <details class="transcript" :open="!live">
      <summary>{{ copy.transcript }}</summary>
      <ol>
        <li v-for="(item, position) in WALL_STOPS" :key="item.from">
          <blockquote :cite="item.card.href">
            {{ item.lines.map(([, text]) => text).join(' ') }}
          </blockquote>
          <p>
            <b>{{ when(position) }}.</b>&#32;<a
              :href="item.card.href"
              target="_blank"
              rel="noopener"
              >{{ item.source }}<span class="sr-only">{{ messages.page.newTab }}</span></a
            ><template v-if="item.note">, {{ item.note }}</template>
          </p>
        </li>
      </ol>
      <p class="footage-title">{{ copy.footage }}</p>
      <ul>
        <li v-for="item in WALL_FOOTAGE" :key="item.videos[0]">
          <b>{{ item.year }}</b
          >&#32;<span>{{ item.source }}</span
          >:
          <template v-for="(video, order) in item.videos" :key="video"
            ><template v-if="order">, </template
            ><a :href="`https://www.youtube.com/watch?v=${video}`" target="_blank" rel="noopener"
              >{{ copy.video(order + 1, item.videos.length)
              }}<span class="sr-only">{{ messages.page.newTab }}</span></a
            ></template
          >
        </li>
      </ul>
    </details>
  </section>
</template>

<style scoped>
.tv-wall {
  --columns: 12;
  --rows: 6;
  --focus: var(--on-screen);
  background: var(--screen);
  color: var(--on-screen);
  font-family: var(--font-display);
}
/* Without scripts a browser puts its own player over the poster. */
@media (scripting: none) {
  video {
    display: none !important;
  }
}
/* One screen. The page sets `--headroom` to the height its header covers. */
.stage {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  box-sizing: border-box;
  height: 100svh;
  min-height: 34rem;
  padding-top: var(--headroom, 0rem);
  overflow: hidden;
}
.view {
  position: relative;
  overflow: hidden;
  container-type: size;
  cursor: pointer;
}
/* A square is as wide as the row allows, or the height on a flat window. The years take 0.55 of a
   square on the left. */
.world {
  --cell: min(100cqw / (var(--columns) + 0.55), 100cqh / var(--rows) * 16 / 9);
  --height: calc(var(--cell) * 9 / 16 * var(--rows));
  --left: calc((100cqw - var(--cell) * (var(--columns) - 0.55)) / 2);
  --top: calc((100cqh - var(--height)) / 2);
  position: absolute;
  inset: 0;
  transform-origin: 0 0;
  will-change: transform;
}
.mosaic {
  position: absolute;
  top: var(--top);
  left: var(--left);
  width: calc(var(--cell) * var(--columns));
  height: var(--height);
}
.mosaic img,
.wall {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.years {
  position: absolute;
  top: var(--top);
  left: calc(var(--left) - var(--cell) * 0.5);
  display: grid;
  grid-template-rows: repeat(6, 1fr);
  height: var(--height);
  color: var(--on-screen-muted);
  font-size: calc(var(--cell) * 0.2);
  font-variant-numeric: tabular-nums;
  line-height: calc(var(--cell) * 9 / 16);
  opacity: calc(1 - var(--near, 0) * 3);
}
.empty span,
.squares span,
.voice {
  position: absolute;
  top: calc(var(--cell) * 9 / 16 * var(--line));
  left: calc(var(--cell) * var(--column));
  width: var(--cell);
  aspect-ratio: 16 / 9;
}
/* The squares still to be filmed: outlines that show once the camera is back at the end. */
.empty {
  opacity: 0;
}
.empty.is-on {
  opacity: 1;
  transition: opacity 600ms ease-out 900ms;
}
.empty span {
  border: 1px dashed var(--on-screen-muted);
}
/* On the whole wall, the squares the video visits. */
.squares span {
  border: 2px solid var(--on-screen);
}
.squares span:hover {
  background: color-mix(in srgb, var(--on-screen) 25%, transparent);
}
.shade {
  position: absolute;
  inset: 0;
  background: var(--screen);
  opacity: calc(var(--near, 0) * 0.7);
  pointer-events: none;
}
/* The clip lies on its own square inside the wall, so the camera carries both. */
.voice {
  opacity: 0;
  transition: opacity 200ms;
}
.voice.is-on {
  opacity: 1;
}
.panel {
  display: grid;
  gap: var(--space-4);
  justify-items: center;
  padding: var(--space-4) var(--gutter) var(--space-5);
}
/* The words leave with their scene, and the next ones arrive with the camera. */
.words {
  display: grid;
  align-content: center;
  gap: var(--space-2);
  width: min(100%, 46rem);
  min-height: 8.5rem;
  text-align: center;
  animation: arrive 400ms ease-out 500ms both;
}
.words p {
  margin: 0;
}
@keyframes arrive {
  from {
    opacity: 0;
  }
}
.kind,
.credit {
  color: var(--on-screen-muted);
  font-size: var(--text-meta);
  text-wrap: balance;
}
.line {
  font-size: clamp(1.25rem, 2.1vw, 1.75rem);
  font-weight: 600;
  line-height: 1.25;
  text-wrap: balance;
}
/* Holds two lines, so the credit stays put while the speaker goes on. */
.is-spoken .line {
  display: grid;
  align-content: center;
  min-height: 2.5em;
}
.credit b {
  display: block;
}
b {
  color: var(--on-screen);
  font-weight: 600;
}
a {
  color: inherit;
  text-underline-offset: 0.2em;
}
.deck {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: var(--space-2) var(--space-4);
  align-items: center;
  width: min(100%, 60rem);
  min-height: 6.25rem;
  font-size: var(--text-meta);
}
.segments {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
button {
  min-height: 2.75rem;
  color: var(--on-screen);
  cursor: pointer;
}
.segments button {
  --fill: 0;
  position: relative;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: var(--on-screen-muted);
  font-variant-numeric: tabular-nums;
}
.segments button::before,
.segments button::after {
  content: '';
  position: absolute;
  inset: 0.25rem 0 auto;
  height: 4px;
  background: color-mix(in srgb, var(--on-screen) 28%, transparent);
}
.segments button::after {
  background: var(--on-screen);
  transform: scaleX(var(--fill));
  transform-origin: 0 0;
}
.segments .is-seen {
  --fill: 1;
}
.segments .is-current {
  --fill: var(--done, 0);
  font-weight: 700;
}
.segments .is-current,
.segments button:hover {
  color: var(--on-screen);
}
.controls {
  display: flex;
  grid-column: 2;
  align-items: center;
  gap: var(--space-2);
}
.controls button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: 1px solid var(--on-screen-muted);
  border-radius: 1.375rem;
  background: transparent;
  white-space: nowrap;
}
.controls .round {
  width: 2.75rem;
  padding: 0;
}
.controls button:hover:not(:disabled) {
  border-color: var(--on-screen);
}
.controls button:disabled {
  opacity: 0.4;
  cursor: default;
}
.controls .sound {
  min-width: 11rem;
  padding: 0 var(--space-4);
}
.controls .sound:not(.is-on),
.skip.is-next {
  border-color: var(--on-screen);
  background: var(--on-screen);
  color: var(--screen);
  font-weight: 700;
}
.controls svg,
.skip svg {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}
.controls .fill {
  fill: currentColor;
  stroke: none;
}
.skip {
  display: inline-flex;
  grid-column: 3;
  align-items: center;
  justify-self: end;
  gap: var(--space-1);
  min-height: 2.75rem;
  padding-inline: var(--space-3);
  border-radius: 1.375rem;
  white-space: nowrap;
}
.skip.is-next {
  text-decoration: none;
}
.transcript {
  max-width: var(--content-width);
  margin: 0 auto;
  padding: var(--space-4) var(--gutter);
  color: var(--on-screen-muted);
  font-size: var(--text-meta);
}
summary {
  align-content: center;
  color: var(--on-screen);
  cursor: pointer;
}
.transcript ol,
.transcript ul {
  display: grid;
  gap: var(--space-4);
  max-width: 46rem;
  margin: var(--space-4) 0 var(--space-6);
  padding: 0;
  list-style: none;
}
.transcript ul {
  gap: 0;
}
.transcript p {
  margin: 0;
}
blockquote {
  margin: 0;
  color: var(--on-screen);
  font-size: var(--text-lead);
  line-height: 1.35;
}
.footage-title {
  color: var(--on-screen);
  font-weight: 600;
}
@media (max-width: 700px) {
  .tv-wall {
    --columns: 6;
    --rows: 12;
  }
  .panel {
    gap: var(--space-3);
    padding-block: var(--space-3);
  }
  .deck {
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    min-height: 9rem;
  }
  .segments {
    width: 100%;
  }
  .controls,
  .skip {
    grid-column: 1;
    justify-self: center;
  }
}
@media (max-width: 374px) {
  .controls .sound {
    min-width: 8rem;
    padding: 0 var(--space-3);
  }
}
@media (max-width: 340px) {
  .controls .sound svg {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .voice,
  .empty.is-on {
    transition: none;
  }
  .words {
    animation: none;
  }
}
</style>
