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
  progressAt,
  WALL_FOOTAGE,
  WALL_STOPS,
  WALL_YEARS,
  type Pose,
} from '~/utils/tvWall'

/** What the first and the last screen say. Both show the whole wall. */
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

const SCREENS = WALL_STOPS.length + 2
const LAST = SCREENS - 1
/** How long the opening shows the title alone before its squares speak in turn. */
const TITLE_MS = 2500
/** How fast the camera closes in on the reader's scroll: it smooths the steps of a mouse wheel. */
const EASE_MS = 90
/** How far from a stop, in screens, its clip still plays and its words still show in full. */
const REACH = 0.3
// Just inside the clip: a seek to the exact cut can land on the last frame of the clip before.
const SEEK_IN = 0.01
const TALL = '(max-width: 700px)'
const copy = messages.tvWall

const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const view = ref<HTMLElement | null>(null)
const world = ref<HTMLElement | null>(null)
const mosaic = ref<HTMLElement | null>(null)
const wall = ref<HTMLVideoElement | null>(null)
const voice = ref<HTMLVideoElement | null>(null)

// The server HTML is the poster, the first text and the open transcript.
const live = ref(false)
const screen = ref(0)
/** The stop whose square speaks while the reader stays on the opening. */
const turn = ref(0)
const playing = ref(false)
const sound = ref(false)
const shown = ref(false)
/** With sound on, a clip plays once and waits for a press. */
const ended = ref(false)
const second = ref(0)
const columns = ref(12)
const preload = ref<'none' | 'auto'>('none')
const wallSrc = ref<string>()

const index = computed(() => (screen.value === 0 ? turn.value : screen.value - 1))
const stop = computed(() => (screen.value === LAST ? undefined : WALL_STOPS[index.value]))
const spoken = computed(() =>
  stop.value ? lineAt(stop.value, second.value - stop.value.from) : '',
)
const whole = computed(() => (screen.value === 0 ? props.opening : props.closing))
const isWhole = computed(() => screen.value === 0 || screen.value === LAST)
const credited = computed(() => (screen.value > 0 || shown.value ? stop.value : undefined))
const playLabel = computed(() =>
  ended.value ? copy.replay : playing.value ? copy.pause : copy.play,
)
const square = computed(() => {
  const { column, row } = place(stop.value?.cell ?? 0, columns.value)
  const rows = columns.value === 12 ? 6 : 12
  return {
    '--column': column,
    '--line': row,
    // A lifted square grows toward the middle of the wall, so it never leaves it.
    transformOrigin: `${(column / (columns.value - 1)) * 100}% ${(row / (rows - 1)) * 100}%`,
  }
})
const when = (at: number) => {
  const { card, place: town } = WALL_STOPS[at]!
  return [formatPublished(card.published), town].filter(Boolean).join(', ')
}

/** Where the camera is, in screens from the opening. It follows the scroll and never sets it. */
let at = 0
let still = false
let inView = false
let blocked = false
let titleUntil = 0
let last = 0
let frame = 0
let poses: Pose[] = []
let center = { x: 0, y: 0 }
let sight: IntersectionObserver | undefined
let size: ResizeObserver | undefined
let tall: MediaQueryList | undefined

const progress = () => {
  const p = progressAt(
    window.scrollY - (root.value!.getBoundingClientRect().top + window.scrollY),
    stage.value!.clientHeight || window.innerHeight,
    SCREENS,
  )
  return still ? Math.round(p) : p
}

/** Measures where the camera stands at each screen: the whole wall, or one square framed. */
const measure = () => {
  const frameOf = view.value
  const grid = mosaic.value
  if (!frameOf || !grid) return
  const { clientWidth: width, clientHeight: height } = frameOf
  center = { x: width / 2, y: height / 2 }
  const cell = grid.offsetWidth / columns.value || 1
  const tallness = (cell * 9) / 16
  const share = tall?.matches ? 1 : 0.8
  const zoom = Math.max(1, Math.min(width * share, (height * 0.86 * 16) / 9) / cell)
  const all: Pose = { ...center, zoom: 1 }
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
  const from = Math.min(LAST - 1, Math.floor(at))
  const pose = between(poses[from]!, poses[from + 1]!, at - from)
  const x = center.x - pose.x * pose.zoom
  const y = center.y - pose.y * pose.zoom
  world.value!.style.transform = `translate(${x}px, ${y}px) scale(${pose.zoom})`
  const near = Math.log(pose.zoom) / Math.log(Math.max(poses[1]!.zoom, 1.01))
  const away = Math.abs(at - Math.round(at))
  stage.value!.style.setProperty('--near', near.toFixed(3))
  stage.value!.style.setProperty('--text', Math.min(1, (0.5 - away) / (0.5 - REACH)).toFixed(3))
  stage.value!.style.setProperty('--end', Math.max(0, 1 - (LAST - at) * 2).toFixed(3))
}

const speak = () => {
  const film = voice.value!
  film.play().catch((error: unknown) => {
    // A pause or a seek also rejects. Only a refusal means the browser wants a press first.
    if ((error as DOMException).name !== 'NotAllowedError') return
    if (film.muted) {
      blocked = true
      return
    }
    film.muted = true
    sound.value = false
  })
}
const rewind = () => {
  ended.value = false
  if (!stop.value) return
  second.value = stop.value.from
  if (preload.value === 'auto') voice.value!.currentTime = stop.value.from + SEEK_IN
}
const enter = (to: number) => {
  screen.value = to
  shown.value = false
  voice.value!.pause()
  rewind()
}
const finish = () => {
  if (screen.value === 0) {
    shown.value = false
    turn.value = (turn.value + 1) % WALL_STOPS.length
    // One round with sound is the whole tour. A muted one goes on behind the title.
    if (sound.value && turn.value === 0) playing.value = false
    rewind()
  } else if (sound.value) {
    ended.value = true
  } else {
    rewind()
  }
}

/** Keeps the film on the current stop. `timeupdate` comes too late to stop before the next clip. */
const follow = (now: number, elapsed: number) => {
  const film = voice.value!
  const clip = stop.value
  if (!clip) return
  const here =
    screen.value === 0 ? at < REACH && now >= titleUntil : Math.abs(at - screen.value) < REACH
  const time = film.currentTime
  // A server without byte ranges leaves the film on another channel's clip, which must never show
  // under this credit. The wall stays and the words go on for as long as the clip would.
  const inside = time >= clip.from - 0.1 && time <= clip.to + 0.1
  if (!inside || film.readyState < 2) shown.value = false
  else if (!film.seeking && (screen.value > 0 || here)) shown.value = true
  if (screen.value === 0 && !here) shown.value = false
  if (!playing.value || !here || ended.value || blocked) {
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
  if (second.value >= clip.to - 0.06) finish()
}

const tick = (now: number) => {
  frame = requestAnimationFrame(tick)
  const elapsed = Math.min(100, now - last)
  last = now
  const target = progress()
  // After a jump the camera shows the last leg of the way, not every stop between.
  if (Math.abs(target - at) > 1.5) at = target - Math.sign(target - at)
  at += (target - at) * (still ? 1 : 1 - Math.exp(-elapsed / EASE_MS))
  if (Math.abs(target - at) < 0.001) at = target
  draw()
  if (Math.round(at) !== screen.value) enter(Math.round(at))
  follow(now, elapsed)
}

/** Runs the wall only while the reader can see it. */
const sync = () => {
  cancelAnimationFrame(frame)
  if (!inView || document.hidden) {
    wall.value?.pause()
    voice.value?.pause()
    return
  }
  if (playing.value) wall.value!.play().catch(() => {})
  else wall.value!.pause()
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

/** A press is the reader's leave to load the film, whatever their settings. */
const press = () => {
  blocked = false
  titleUntil = 0
  if (preload.value === 'auto') return
  preload.value = 'auto'
  rewind()
}
const toggle = () => {
  press()
  if (ended.value) rewind()
  else playing.value = !playing.value
  sync()
}
const toggleSound = () => {
  press()
  const film = voice.value!
  sound.value = !sound.value
  film.muted = !sound.value
  if (sound.value) {
    playing.value = true
    rewind()
    // Playing during the press is what lets the browser keep the sound on for the clips ahead.
    if (stop.value) speak()
  }
  sync()
}

const pickWall = () => {
  columns.value = tall?.matches ? 6 : 12
  wallSrc.value = tall?.matches ? wallTall : wallWide
  void nextTick(() => {
    measure()
    draw()
    sync()
  })
}

onMounted(() => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  const saving = Boolean(connection?.saveData)
  still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  playing.value = !still && !saving
  preload.value = saving ? 'none' : 'auto'
  live.value = true
  titleUntil = performance.now() + TITLE_MS
  tall = window.matchMedia(TALL)
  tall.addEventListener('change', pickWall)
  at = progress()
  screen.value = Math.round(at)
  measure()
  draw()
  rewind()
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
  size = new ResizeObserver(() => {
    measure()
    draw()
  })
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
    <div ref="root" class="tour" :class="{ 'is-live': live }" :style="{ '--screens': SCREENS }">
      <div ref="stage" class="stage">
        <div ref="view" class="view">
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
              <div class="empty" aria-hidden="true">
                <span
                  v-for="cell in EMPTY_CELLS"
                  :key="cell"
                  :style="{
                    '--column': place(cell, columns).column,
                    '--line': place(cell, columns).row,
                  }"
                />
              </div>
              <div class="shade" />
              <video
                ref="voice"
                class="voice"
                :class="{ 'is-on': shown, 'is-lifted': shown && screen === 0 }"
                :style="square"
                :src="clips"
                :preload="preload"
                muted
                playsinline
                :aria-label="copy.label"
              />
            </div>
          </div>
        </div>
        <div class="panel">
          <p class="line">
            <template v-if="isWhole">
              <span>{{ whole.text }}</span>
              <span v-if="screen === 0" class="said">{{
                shown ? `«${spoken}»` : live ? copy.hint : ''
              }}</span>
            </template>
            <span v-else>{{ spoken }}</span>
          </p>
          <div class="bar">
            <p v-if="credited" class="credit">
              <b>{{ when(index) }}</b>
              <span
                ><a :href="credited.card.href" target="_blank" rel="noopener"
                  >{{ credited.source }}<span class="sr-only">{{ messages.page.newTab }}</span></a
                ><template v-if="credited.note">, {{ credited.note }}</template></span
              >
            </p>
            <p v-else class="credit">{{ whole.credit }}</p>
            <div class="controls">
              <template v-if="live">
                <button type="button" class="play" @click="toggle">{{ playLabel }}</button>
                <button
                  type="button"
                  class="sound"
                  :class="{ 'is-on': sound }"
                  @click="toggleSound"
                >
                  {{ sound ? copy.soundOff : copy.soundOn }}
                </button>
              </template>
              <a class="skip" :href="skipTo">{{ copy.skip }}</a>
            </div>
          </div>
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
/* One screen of scroll per stop. The query reserves it before the script runs, so the page below
   does not jump; the class covers browsers without the query. */
.is-live {
  height: calc(var(--screens) * 100svh);
}
@media (scripting: enabled) {
  .tour {
    height: calc(var(--screens) * 100svh);
  }
}
/* Without scripts a browser puts its own player over the poster. */
@media (scripting: none) {
  video {
    display: none !important;
  }
}
.stage {
  position: sticky;
  top: 0;
  display: grid;
  grid-template-rows: 1fr auto;
  height: 100svh;
  overflow: hidden;
}
.view {
  position: relative;
  overflow: hidden;
  container-type: size;
}
/* A square is as wide as the row allows, or the height on a flat window. The years take 0.55 of a
   square on the left. The page sets `--headroom` to the height its header covers. */
.world {
  --cell: min(
    100cqw / (var(--columns) + 0.55),
    (100cqh - var(--headroom, 0rem)) / var(--rows) * 16 / 9
  );
  --height: calc(var(--cell) * 9 / 16 * var(--rows));
  --left: calc((100cqw - var(--cell) * (var(--columns) - 0.55)) / 2);
  --top: calc((100cqh + var(--headroom, 0rem) - var(--height)) / 2);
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
/* The squares still to be filmed: outlines that show when the camera pulls back at the end. */
.empty {
  opacity: var(--end, 0);
}
.empty span,
.voice {
  position: absolute;
  top: calc(var(--cell) * 9 / 16 * var(--line));
  left: calc(var(--cell) * var(--column));
  width: var(--cell);
  aspect-ratio: 16 / 9;
}
.empty span {
  border: 1px dashed var(--on-screen-muted);
}
.shade {
  position: absolute;
  inset: 0;
  background: var(--screen);
  opacity: calc(var(--near, 0) * 0.6);
  pointer-events: none;
}
/* The clip lies on its own square inside the wall, so the camera carries both. */
.voice {
  opacity: 0;
  transition:
    opacity 200ms,
    scale 300ms ease-out;
}
.voice.is-on {
  opacity: 1;
}
.voice.is-lifted {
  scale: 3;
  outline: 1px solid var(--on-screen);
}
.panel {
  display: grid;
  gap: var(--space-3);
  justify-items: center;
  padding: var(--space-4) var(--gutter) var(--space-5);
}
.line {
  display: grid;
  align-content: center;
  width: min(100%, 46rem);
  gap: var(--space-2);
  min-height: 6em;
  margin: 0;
  font-size: clamp(1.3125rem, 2.3vw, 1.75rem);
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  text-wrap: balance;
  opacity: var(--text, 1);
}
.said {
  color: var(--on-screen-muted);
  font-size: var(--text-body);
  font-weight: 400;
}
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: min(100%, 60rem);
}
.credit {
  display: grid;
  flex: 1 1 13rem;
  align-content: center;
  min-height: 3em;
  margin: 0;
  color: var(--on-screen-muted);
  font-size: var(--text-meta);
  opacity: var(--text, 1);
}
b {
  color: var(--on-screen);
  font-weight: 600;
}
a {
  color: inherit;
  text-underline-offset: 0.2em;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-meta);
}
button {
  min-height: 2.75rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--on-screen-muted);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--on-screen);
  white-space: nowrap;
  cursor: pointer;
}
.sound:not(.is-on) {
  border-color: var(--on-screen);
  background: var(--on-screen);
  color: var(--screen);
}
.skip {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding-inline: var(--space-2);
  white-space: nowrap;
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
}
@media (prefers-reduced-motion: reduce) {
  .voice {
    transition: none;
  }
}
</style>
