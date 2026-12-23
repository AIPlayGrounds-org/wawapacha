<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import clips from '~/assets/tv/clips.mp4'
import posterTall from '~/assets/tv/wall-tall.jpg'
import wallTall from '~/assets/tv/wall-tall.mp4'
import posterWide from '~/assets/tv/wall-wide.jpg'
import wallWide from '~/assets/tv/wall-wide.mp4'
import { messages } from '~/messages'
import { formatPublished } from '~/utils/format'
import { lineAt, screenAt, WALL_FOOTAGE, WALL_STOPS, WALL_YEARS } from '~/utils/tvWall'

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
const OPENING_MS = 6000
const TRAVEL_MS = 1000
// Just inside the clip: a seek to the exact cut can land on the last frame of the clip before.
const SEEK_IN = 0.01
const TALL = '(max-width: 700px)'
const copy = messages.tvWall

const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const view = ref<HTMLElement | null>(null)
const mosaic = ref<HTMLElement | null>(null)
const wall = ref<HTMLVideoElement | null>(null)
const voice = ref<HTMLVideoElement | null>(null)

// The server HTML is the poster, the first text and the open transcript. The tour starts on mount.
const live = ref(false)
const screen = ref(0)
const playing = ref(false)
const sound = ref(false)
const speaking = ref(false)
const second = ref(0)
const camera = ref('none')
const wallSrc = ref<string>()

const stop = computed(() => WALL_STOPS[screen.value - 1])
const whole = computed(() => (screen.value === 0 ? props.opening : props.closing))
const line = computed(() =>
  stop.value ? lineAt(stop.value, second.value - stop.value.from) : whole.value.text,
)
const playLabel = computed(() =>
  screen.value === LAST ? copy.replay : playing.value ? copy.pause : copy.play,
)
const when = (index: number) => {
  const { card, place } = WALL_STOPS[index]!
  return [formatPublished(card.published), place].filter(Boolean).join(', ')
}

let still = false
let inView = false
/** The camera has reached the stop, so its clip may show. */
let arrived = false
let byHand = false
let plays = 0
/** Where the tour itself scrolled to, so its own scroll event is not read as the reader's. */
let expectedY = Number.NaN
let timer: ReturnType<typeof setTimeout> | undefined
let frame = 0
let sight: IntersectionObserver | undefined
let size: ResizeObserver | undefined
let tall: MediaQueryList | undefined

const active = () => playing.value && inView && !document.hidden
const top = () => root.value!.getBoundingClientRect().top + window.scrollY
const screenHeight = () => stage.value!.clientHeight || window.innerHeight
const scrollToScreen = () => {
  expectedY = Math.round(top() + screen.value * screenHeight())
  window.scrollTo(0, expectedY)
}
const wait = (then: () => void, ms: number) => {
  clearTimeout(timer)
  timer = setTimeout(then, ms)
}

/** Zooms the wall until the stop's square lies under the clip's frame. */
const aim = () => {
  const grid = mosaic.value
  const film = voice.value
  if (!stop.value || !grid || !film) {
    camera.value = 'none'
    return
  }
  const columns = tall?.matches ? 6 : 12
  const width = grid.offsetWidth / columns
  const height = (width * 9) / 16
  const zoom = film.offsetWidth / width
  const x = film.offsetLeft - (grid.offsetLeft + width * (stop.value.cell % columns)) * zoom
  const y =
    film.offsetTop - (grid.offsetTop + height * Math.floor(stop.value.cell / columns)) * zoom
  camera.value = `translate(${x}px, ${y}px) scale(${zoom})`
}

const speak = () => {
  const film = voice.value!
  film.play().catch(() => {
    // The browser refuses sound without a press. The clip then plays muted, with its text.
    if (film.muted) return
    film.muted = true
    sound.value = false
    film.play().catch(() => {})
  })
}
const rewind = () => {
  voice.value!.currentTime = stop.value!.from + SEEK_IN
}
const arrive = () => {
  arrived = true
  if (active()) speak()
}

/** Plays the current screen while the reader can see it, and stops everything while they cannot. */
const sync = () => {
  clearTimeout(timer)
  if (stop.value && !arrived) wait(arrive, still ? 0 : TRAVEL_MS)
  if (!active()) {
    wall.value!.pause()
    voice.value!.pause()
    return
  }
  wall.value!.play().catch(() => {})
  if (stop.value && arrived) speak()
  else if (screen.value === 0) wait(next, OPENING_MS)
}

const show = (index: number) => {
  screen.value = index
  arrived = false
  plays = 0
  speaking.value = false
  voice.value!.pause()
  if (stop.value) {
    second.value = stop.value.from
    rewind()
  }
  aim()
  sync()
}
function next() {
  if (!active() || screen.value >= LAST) return
  show(screen.value + 1)
  scrollToScreen()
}

/** Follows the clip frame by frame: `timeupdate` comes too late to stop before the next clip. */
const follow = () => {
  frame = requestAnimationFrame(follow)
  const film = voice.value
  const now = stop.value
  if (!film || !now || !arrived) return
  const time = film.currentTime
  // A server without byte ranges leaves the film on another channel's clip, which must never show
  // under this credit. The wall stays and the text holds for as long as the clip would.
  if (time < now.from - 0.1 || time > now.to + 0.1) {
    speaking.value = false
    if (film.seeking || film.paused) return
    film.pause()
    wait(next, (now.to - now.from) * 1000)
    return
  }
  if (!film.seeking && film.readyState >= 2) speaking.value = true
  if (film.paused) return
  second.value = time
  if (time < now.to - 0.06) return
  plays += 1
  // A reader who scrolled here gets the clip twice before the tour goes on.
  if (byHand && plays < 2) return rewind()
  byHand = false
  film.pause()
  next()
}

const onScroll = () => {
  if (Math.abs(window.scrollY - expectedY) < 4) return
  expectedY = Number.NaN
  const index = screenAt(window.scrollY - top(), screenHeight(), SCREENS)
  if (index === screen.value) return
  byHand = true
  show(index)
}

const toggle = () => {
  if (screen.value === LAST) {
    playing.value = true
    show(0)
    scrollToScreen()
    return
  }
  playing.value = !playing.value
  // A press asks for the clip now, not after the camera settles or the first text has held.
  if (stop.value) arrived = true
  sync()
  if (screen.value === 0) next()
}
const toggleSound = () => {
  const film = voice.value!
  sound.value = !sound.value
  film.muted = !sound.value
  if (!sound.value) return
  if (stop.value) {
    rewind()
    arrived = true
    playing.value = true
    sync()
    return
  }
  // Playing during the press is what lets the browser keep the sound on for the clips ahead.
  film
    .play()
    .then(() => {
      if (!stop.value) film.pause()
    })
    .catch(() => {})
  if (!playing.value || screen.value === LAST) toggle()
}

const pickWall = () => {
  wallSrc.value = tall?.matches ? wallTall : wallWide
  void nextTick(() => {
    aim()
    sync()
  })
}

onMounted(() => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  playing.value = !still && !connection?.saveData
  live.value = true
  tall = window.matchMedia(TALL)
  tall.addEventListener('change', pickWall)
  pickWall()
  sight = new IntersectionObserver(
    ([entry]) => {
      if (!entry || entry.isIntersecting === inView) return
      inView = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (inView) frame = requestAnimationFrame(follow)
      sync()
    },
    { threshold: 0.5 },
  )
  sight.observe(stage.value!)
  size = new ResizeObserver(aim)
  size.observe(view.value!)
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', sync)
  onScroll()
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  sight?.disconnect()
  size?.disconnect()
  tall?.removeEventListener('change', pickWall)
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('visibilitychange', sync)
})
</script>

<template>
  <section class="tv-wall" :aria-label="copy.label">
    <div ref="root" class="tour" :class="{ 'is-live': live }" :style="{ '--screens': SCREENS }">
      <div ref="stage" class="stage">
        <div ref="view" class="view" :class="{ 'is-near': stop }">
          <div class="world" :style="{ transform: camera }">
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
                :src="wallSrc"
                muted
                loop
                playsinline
                aria-hidden="true"
                tabindex="-1"
              />
            </div>
          </div>
          <div class="shade" />
          <video
            ref="voice"
            class="voice"
            :class="{ 'is-on': speaking }"
            :src="clips"
            :preload="playing ? 'auto' : 'none'"
            muted
            playsinline
            :aria-label="copy.label"
          />
        </div>
        <div class="panel">
          <p class="line">{{ line }}</p>
          <div class="bar">
            <p v-if="stop" class="credit">
              <b>{{ when(screen - 1) }}</b>
              <span
                ><a :href="stop.card.href" target="_blank" rel="noopener"
                  >{{ stop.source }}<span class="sr-only">{{ messages.page.newTab }}</span></a
                ><template v-if="stop.note">, {{ stop.note }}</template></span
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
        <li v-for="(item, index) in WALL_STOPS" :key="item.from">
          <blockquote :cite="item.card.href">
            {{ item.lines.map(([, text]) => text).join(' ') }}
          </blockquote>
          <p>
            <b>{{ when(index) }}.</b>&#32;<a :href="item.card.href" target="_blank" rel="noopener"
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
          <template v-for="(video, position) in item.videos" :key="video"
            ><template v-if="position">, </template
            ><a :href="`https://www.youtube.com/watch?v=${video}`" target="_blank" rel="noopener"
              >{{ copy.video(position + 1, item.videos.length)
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
  transition: transform 1s cubic-bezier(0.65, 0, 0.35, 1);
}
.mosaic {
  position: absolute;
  top: var(--top);
  left: var(--left);
  width: calc(var(--cell) * var(--columns));
  height: var(--height);
}
.mosaic img,
.mosaic video {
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
  transition: opacity 400ms;
}
.is-near .years {
  opacity: 0;
}
.shade {
  position: absolute;
  inset: 0;
  background: var(--screen);
  opacity: 0;
  transition: opacity 1s;
  pointer-events: none;
}
.is-near .shade {
  opacity: 0.72;
}
.voice {
  position: absolute;
  inset: 0;
  width: min(100cqw, 92cqh * 16 / 9);
  aspect-ratio: 16 / 9;
  margin: auto;
  opacity: 0;
  transition: opacity 250ms;
}
.voice.is-on {
  opacity: 1;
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
  min-height: 5em;
  margin: 0;
  font-size: clamp(1.3125rem, 2.3vw, 1.75rem);
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  text-wrap: balance;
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
  .world,
  .years,
  .shade,
  .voice {
    transition: none;
  }
}
</style>
