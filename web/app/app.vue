<script setup lang="ts">
import { messages } from '~/messages'
import '@fontsource-variable/source-serif-4/opsz.css'
import '@fontsource-variable/source-serif-4/opsz-italic.css'
import '@fontsource-variable/inter-tight/wght.css'

// Apply the saved theme before the first paint. Without one, the home is dark and the inner pages follow the system.
useHead({
  script: [
    {
      innerHTML:
        "try{var t=localStorage.getItem('wawapacha-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}",
      tagPosition: 'head',
    },
  ],
})
</script>

<template>
  <div>
    <a class="skip-link" href="#main-content">{{ messages.page.skipLink }}</a>
    <NuxtRouteAnnouncer />
    <NuxtPage />
  </div>
</template>

<style>
:root {
  --paper: #f3f9f8;
  --surface: #e8f2f0;
  --surface-raised: #fbfaf4;
  --text: #20353a;
  --muted: #49636a;
  --faint: #71838a;
  --border: #c9dcda;
  --land: #e2d1ad;
  --band: #e0efec;
  --sea: #e0efec;
  --sea-edge: #93bdb8;
  --sand: #f5ecda;
  --deep: #113f47;
  --on-deep: #edf7f5;
  --on-deep-muted: #aacac5;
  --warm-on-deep: #ffad78;
  --neutral-data: #9aa9aa;
  --warm: #bc551d;
  --warm-text: #8f3d13;
  --warm-tint: #fae7db;
  --cold: #356ba6;
  --cold-text: #2f5e92;
  --accent: #13676b;
  --link: var(--accent);
  --focus: var(--accent);
  --chart-grid: #dce8e6;
  --notice-bg: #f8edc8;
  --notice-text: #5a430d;
  --bg: var(--paper);
  --content-width: 80rem;
  --reading-width: 42rem;
  --gutter: clamp(1rem, 3vw, 2.5rem);
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;
  --space-16: 4rem;
  --space-24: 6rem;
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --shadow-card:
    0 0 0 1px color-mix(in oklch, var(--text) 5%, transparent),
    0 0.375rem 0.75rem color-mix(in oklch, var(--deep) 12%, transparent);
  --text-label: 0.75rem;
  --text-meta: 0.875rem;
  --text-body: 1rem;
  --text-lead: 1.25rem;
  --text-title-sm: 1.5rem;
  --text-title: 2rem;
  --text-display: 3rem;
  --font: 'Source Serif 4 Variable', Georgia, serif;
  --font-display: 'Inter Tight Variable', 'Helvetica Neue', Arial, sans-serif;
  /* Home scenes, dark by default on the TV wall's ground. The light theme below swaps it for paper. */
  --scene-ground: #0b0e0f;
  --on-scene: #f6f7f4;
  --on-scene-muted: #c5cfca;
  --scene-accent: var(--warm-on-deep);
  --scene-warm: #ffad78;
  --scene-cold-data: #6fa8dc;
  --scene-ring: #f6f7f4;
  /* A paper card is newsprint on every ground and in both themes: it is what the press printed. */
  --clipping: #efe9da;
  --on-clipping: #1e1c19;
  --on-clipping-muted: #5a5449;
  --clipping-rule: #c9bfa8;
  --shadow-clipping: 0 1px 0 rgb(0 0 0 / 0.08), 0 0.75rem 1.75rem rgb(0 0 0 / 0.35);
  /* A clip card is a television frame on every ground and in both themes: it is what TV aired. */
  --screen: #0b0e0f;
  --on-screen: #f4f2ea;
  --on-screen-muted: #b5b9b3;
  --chyron: #f4f2ea;
  --on-chyron: #141414;
  --chyron-tag: #2b3133;
  --on-chyron-tag: #ffffff;
  color-scheme: light dark;
}
:root[data-theme='dark'] {
  color-scheme: dark;
  --paper: #13272b;
  --surface: #1b3438;
  --surface-raised: #244047;
  --text: #e7f1ef;
  --muted: #b1c7c5;
  --faint: #8ca5a2;
  --border: #3d5a5d;
  --land: #4b402c;
  --band: #1a3739;
  --sea: #153236;
  --sea-edge: #397075;
  --sand: #312a1c;
  --deep: #09272f;
  --on-deep: #e3f0ee;
  --on-deep-muted: #9fbfbc;
  --warm-on-deep: #ffab75;
  --accent: #8bd4d0;
  --neutral-data: #809796;
  --warm: #f09555;
  --warm-text: #f8a46c;
  --warm-tint: #4a2a1b;
  --cold: #83b8f0;
  --cold-text: #95c7fa;
  --chart-grid: #294348;
  --notice-bg: #3d3217;
  --notice-text: #f4dca5;
}
:root[data-theme='light'] {
  color-scheme: light;
}
/* Without a saved choice the inner pages follow the system theme. */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --paper: #13272b;
    --surface: #1b3438;
    --surface-raised: #244047;
    --text: #e7f1ef;
    --muted: #b1c7c5;
    --faint: #8ca5a2;
    --border: #3d5a5d;
    --land: #4b402c;
    --band: #1a3739;
    --sea: #153236;
    --sea-edge: #397075;
    --sand: #312a1c;
    --deep: #09272f;
    --on-deep: #e3f0ee;
    --on-deep-muted: #9fbfbc;
    --warm-on-deep: #ffab75;
    --accent: #8bd4d0;
    --neutral-data: #809796;
    --warm: #f09555;
    --warm-text: #f8a46c;
    --warm-tint: #4a2a1b;
    --cold: #83b8f0;
    --cold-text: #95c7fa;
    --chart-grid: #294348;
    --notice-bg: #3d3217;
    --notice-text: #f4dca5;
  }
}
/* The light theme turns the home scenes into near-white paper and ink, with one terracotta accent. */
:root[data-theme='light'] {
  --scene-ground: #f4f2ec;
  --on-scene: #16150f;
  --on-scene-muted: #55534b;
  --scene-accent: #b4472a;
  --scene-warm: #b75f29;
  --scene-cold-data: #4b8ac2;
  --scene-ring: #ff9a5a;
}
html {
  -webkit-text-size-adjust: 100%;
}
body {
  margin: 0;
  background: var(--paper);
  color: var(--text);
  font-family: var(--font);
  font-size: var(--text-body);
  font-optical-sizing: auto;
  font-synthesis: none;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
a {
  color: var(--link);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
  text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
}
a:hover {
  text-decoration-color: currentColor;
  text-decoration-thickness: 2px;
}
strong,
th,
dt {
  font-weight: 600;
}
button,
select,
summary {
  font: inherit;
}
button {
  color: inherit;
  transition: transform 120ms ease-out;
}
button:active {
  transform: scale(0.96);
}
main p,
main li,
main dd {
  text-wrap: pretty;
}
main h1,
main h2,
main h3 {
  text-wrap: balance;
  font-weight: 600;
}
:where(.chart, .map, .chart-region) {
  min-width: 0;
  max-width: 100%;
  overflow-x: hidden;
}
canvas {
  max-width: 100%;
}
::selection {
  background: color-mix(in srgb, var(--text) 16%, transparent);
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
:where(button, select, summary) {
  min-height: 44px;
}
:where(.links a, .alerts a, .source-links a, .site-footer a, .detail-link, .skip-link, li > a) {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  padding-inline: 4px;
  margin-inline: -4px;
}
summary {
  align-items: center;
}
.skip-link {
  position: fixed;
  z-index: 10;
  top: 8px;
  left: 8px;
  padding: 8px 12px;
  transform: translateY(-150%);
  background: var(--text);
  color: var(--paper);
  text-decoration: none;
}
.skip-link:focus-visible {
  transform: translateY(0);
}
:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
</style>
