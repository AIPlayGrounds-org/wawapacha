# Design

WawaPacha explains El Niño Costero to someone who lives on the Peruvian coast.
The home page is a short story: it asks its questions in order and answers each
with one chart or one sentence from an official source. [`story.md`](story.md)
holds the reading path. `/metodologia`, "Cómo lo sabemos", uses the same header.

## Screen goal

The reader's goal is to understand how hot the sea is, how that is known, how it
compares with past events, and what it means where they live. The next action is
to read the official warning or open the local view of their region.

The home page carries one argument from top to bottom. Each beat shows one
thing. A chart, label or explanation that does not answer the beat's question
belongs on `/metodologia` or nowhere. Fewer labels read better than complete
ones.

## System

The shared tokens live in [`web/app/app.vue`](../web/app/app.vue). Components
read those tokens; page styles do not add local colour or type scales.

| Rule              | Token or behavior                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type scale        | 12, 14, 16, 20, 24, 32, 48px. Home questions and answers scale with the viewport width.                                                                                                                                                                                                                                                                                                                                                     |
| Families          | Source Serif 4 for questions, prose and data labels. Inter Tight for answers, the brand, chart and map values, and buttons.                                                                                                                                                                                                                                                                                                                 |
| Weights           | Serif: 300 for home questions, 400 for body, 600 for emphasis. Inter Tight: 700 for values, 800 for answers and the brand.                                                                                                                                                                                                                                                                                                                  |
| Body and metadata | 16px body; 14px metadata; 12px labels. Home prose is 20px.                                                                                                                                                                                                                                                                                                                                                                                  |
| Colour            | One ocean-blue accent. Tinted neutral roles and the warm and cold data hues use the shared palette. Warm and cold hues describe data direction, not danger.                                                                                                                                                                                                                                                                                 |
| Surfaces          | The paper, sea, sand and raised-surface roles separate evidence groups. Borders carry structure; shadows mark raised status only.                                                                                                                                                                                                                                                                                                           |
| Spacing           | The 4px steps from `--space-1` through `--space-24` group content before surface treatment.                                                                                                                                                                                                                                                                                                                                                 |
| Targets and focus | Interactive targets are at least 44px high. `:focus-visible` uses the accent outline.                                                                                                                                                                                                                                                                                                                                                       |
| Motion            | Marks on the timeline fade and grow when their step is read. A season line below the fold draws itself once it scrolls into view, and its notes fade in after it. A press quote below the fold settles into place. The rows of a drain column below the fold rise into place, one after another. The camera of the TV wall travels from clip to clip by itself. Reduced motion removes every transition. No content enters from scale zero. |
| Data chrome       | `ChartShell` owns variable, unit, period, type, source and update age: one visible line plus a "Cómo se mide" disclosure. On the home page its `bare` mode keeps a one-line caption, the source link and the stale notice.                                                                                                                                                                                                                  |

## The home scenes

Each home beat is a full-bleed scene on the ground of the TV wall that opens the
page. The dark ground is the default. One ground runs from top to bottom and a
thin rule says where a scene starts. A `.scene` restates the shared tokens for
its ground, so `ChartShell`, `SiteHeader` and the charts need no dark variant.

One warm accent marks the opening answer, the official status and the data a
sentence talks about. Blue appears only as data, for water below normal.

A small sun or moon icon in every page header switches the theme. The icon shows
where the button goes: a sun in the dark theme, a moon in the light one. The
choice is saved in `localStorage` (`wawapacha-theme`) and a script in the head
applies it before the first paint. It sets `data-theme` to `dark` or `light` on
`html`, and every token set answers to it, so the inner pages change too.
Without a saved choice the home is dark and the inner pages follow the system
theme.

The light theme swaps only tokens on the home: the ground becomes paper and the
accent terracotta.

| Element      | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Beat         | The question in light serif, then the answer as a heavy Inter Tight heading.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Map          | The maps are a dark sheet of their own, with their own text and ring colours. Two maps on one scale: today and the same day a year earlier, side by side on a desktop and stacked on a phone. Land is one flat tone with the coastline as a thin line. Country names sit on land in spaced capitals and the ocean's name on the sea in spaced italic. Only Tumbes, Piura and Lima are named, in spaced italic serif. A chalk ring marks today's warmest point with its value; the year-earlier map rings the same point in dashed, muted chalk. A small globe in the corner of today's map pins the region. One legend sits under both, with "lo normal" on its normal step. |
| Annotation   | A chart labels only the marks its beat talks about, on the chart where the value sits. No legend to consult.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Scrolly      | One chart stays on screen while its steps scroll past. Each step brings one mark forward and dims the rest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Press line   | The sea's weekly line is drawn up to the step in view. The words printed that day sit above it in serif italic with their « », death counts below it in the accent. Near labels stack in rows; a label that would pass the edge ends at its date. The chart's figure wraps its steps, so the caption follows them on a phone.                                                                                                                                                                                                                                                                                                                                                |
| Unit grid    | One dot or square per unit, 40 to a row, with the unit said once above the grid. Each row leads with its count in Inter Tight and a serif label. The accent fills the count; a second count of the same thing is muted; units out of a total are empty outlines.                                                                                                                                                                                                                                                                                                                                                                                                             |
| Scale bars   | Flat accent bars on one scale from zero, each with its serif label and its value in Inter Tight. A level to read them against is one dotted line that crosses every track, with its value and a short label at its top. Several levels stack their labels, highest first, one per row.                                                                                                                                                                                                                                                                                                                                                                                       |
| Region       | A native select picks one region; each panel opens on its score row, then sets the sea, the river and the rain side by side, each headed in Inter Tight over a plain sentence or a scale-bar chart. They stack on a phone.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Overlay      | Two events on one month axis inside a scrolly step: the step's event in the accent, drawn on scroll; the past event muted. Each peak is labelled with its event and value in Inter Tight; a pin is a ring with a serif italic note. The neutral band sits behind both lines.                                                                                                                                                                                                                                                                                                                                                                                                 |
| Hand mark    | An arrow drawn as a loose curve, with a serif italic note, ties two points the sentence compares. A narrow chart keeps the note and drops the arrow.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Print page   | A scan of the newspaper or magazine page, as tall as the screen allows, on a print's shadow. Its outlet, date, headline and source stand beside it on a desktop and under it on a phone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Press quote  | A phrase the press or ENFEN wrote, on a chart step: outlet and date on top, the lifted phrase in bold serif, and a link to the source.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Clip card    | What television said, on a dark screen in every scene and theme: the footage, a dark tag with the outlet and the date over a light chyron with the transcript line, its lifted words in bold, and a link to the cited second. The film plays muted while in view, and the button under it starts it again with sound. Without JavaScript, with reduced motion or on a data-saving connection it waits behind the browser's controls.                                                                                                                                                                                                                                         |
| Chapter      | The year of an event in the largest Inter Tight on the page, over its rows of the TV wall, the opening sentence in light serif and the peak of the index.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Score row    | One line per condition: a square mark, its label and its state in words. Filled is the accent, half fills the left half, pending is a dashed box, unknown holds a "?". The frame shows the boxes without states.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Thread mark  | A thread's line glyph in the accent and its name in serif italic, set above a clip card's frame.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Drain column | One row per drain source: its square of the TV wall, the year in Inter Tight and the lifted words in large serif italic, stacked under the thread's mark as a list named for its years.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Wall rows    | Rows of the TV wall, each beside its year, cut from the wall's own image. A step shows only the years it talks about. The squares of 2026 still to be filmed are dashed outlines. Decorative, so hidden from screen readers.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Hand-off     | The sentence that ends a beat or a step, set alone after a wide gap in the question's light serif.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Checklist    | One line per part of a system: a check or a dash, the part, and "funciona" or "falta" in bold.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

## Layout

The site uses one content rail. The home page is a run of screens: each fills the
height of the window and holds one idea, and its content fits a 1440 × 900 window
and a 390 × 844 phone without scrolling inside it. A region's panel on a phone is
the exception. In the history beat each event is a chapter. Tables keep their
accessible fallback and scroll inside their own region when a long value needs
more width.

The shared header marks the current route with `aria-current="page"`. Every page
keeps the skip link, one `main` landmark and one page heading.

## States

Charts show their loading and error placeholders where the chart will land.
Empty data uses a status message with the relevant next source or route. A stale
source keeps its provenance and adds a status notice linking to the source.
Table fallbacks remain available below the chart. The story reads in full
without JavaScript: every step and mark is in the static HTML.

## TV wall

`TvWall` opens the home page as an interactive video that fills one screen. It
plays by itself while at least half of it is in view, and it never takes the
page's scroll.

- It opens on the whole wall and says what it is: a one-minute interactive video
  that goes on by itself or by year. Then the camera comes down on the first
  stop, and at the end of each clip it pulls back until the neighbouring squares
  show and comes down on the next. The clip plays on its own square, so nothing
  jumps when it starts.
- The last scene returns to the whole wall, outlines the squares of 2026 still
  to be filmed and offers to play again.
- Sound starts off, as browsers require. The one filled button asks for it:
  "Ver con sonido" on the whole wall starts the first clip, "Activar sonido" on
  a stop starts that clip again. Sound stays on for the clips ahead. Every spoken line
  is on screen as text.
- The controls are back, play or pause or replay, and next, plus one segment per
  clip, named for its year. The arrow keys step. A press on the picture plays or
  pauses, and a press on a stop's square goes to it. A pause also stops the wall
  behind.
- With reduced motion or a data-saving connection, nothing plays until a press.
- The credit is always on screen with the clip. If the film is not at the stop's
  seconds, the clip is hidden, so a channel never shows under another's name.
- Without JavaScript the poster shows, and the transcript under it is open, with
  each quote, its credit and its link.

The footage belongs to the channels. We use short excerpts, each quoted for what
it says and credited where it plays; every video behind a square is listed under
the wall. If a rights holder asks us to take footage down, remove its stop and
its entry from `web/app/utils/tvWall.ts` and cut it from the files in
`web/app/assets/tv/`: `clips.mp4` holds the stops back to back, and the wide (12
× 6) and tall (6 × 12) walls hold the squares in the same order. The clip cards
below the wall take their footage from `web/app/utils/films.ts`. `/metodologia`
says how to ask.
