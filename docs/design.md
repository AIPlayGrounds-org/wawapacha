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

| Rule              | Token or behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type scale        | 12, 14, 16, 20, 24, 32, 48px. Home questions and answers scale with the viewport width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Families          | Source Serif 4 for questions, prose and data labels. Inter Tight for answers, the brand, chart and map values, and buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Weights           | Serif: 300 for home questions, 400 for body, 600 for emphasis. Inter Tight: 700 for values, 800 for answers and the brand.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Body and metadata | 16px body; 14px metadata; 12px labels. Home prose is 20px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Colour            | One ocean-blue accent. Tinted neutral roles and the warm and cold data hues use the shared palette. Warm and cold hues describe data direction, not danger.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Surfaces          | The paper, sea, sand and raised-surface roles separate evidence groups. Borders carry structure; shadows mark raised status only.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Spacing           | The 4px steps from `--space-1` through `--space-24` group content before surface treatment.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Targets and focus | Interactive targets are at least 44px high. `:focus-visible` uses the accent outline.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Motion            | Marks on the timeline fade and grow when their step is read. A season line below the fold draws itself once it scrolls into view, and its notes fade in after it. A paper card below the fold drops into place, a beat after the card before it. A reel cuts between its cards in view and holds on the last; the year stamp jumps on each cut. The rows of a drain column below the fold slide in from the left, one after another. The TV wall glides between its squares. Reduced motion removes every transition and shows a reel as a column. No content enters from scale zero. |
| Data chrome       | `ChartShell` owns variable, unit, period, type, source and update age: one visible line plus a "Cómo se mide" disclosure. On the home page its `bare` mode keeps a one-line caption, the source link and the stale notice.                                                                                                                                                                                                                                                                                                                                                            |

## The home scenes

Each home beat is a full-bleed scene on its own ground. The default is dark:
green for the opening, the beat on why Lima stays dry, the rain beat and the
closing, blue for the sea and the regions, ink for history, readiness and the
footer, brick red for what to do. Every scene carries the same grain and a soft
highlight, so the page reads as one printed piece. A `.scene` restates the
shared tokens for its ground, so `ChartShell`, `SiteHeader` and the charts need
no dark variant. Warm tones mark water above normal and blue marks water below
it.

A small sun or moon icon in every page header switches the theme. The icon shows
where the button goes: a sun in the dark theme, a moon in the light one. The
choice is saved in `localStorage` (`wawapacha-theme`) and a script in the head
applies it before the first paint. It sets `data-theme` to `dark` or `light` on
`html`, and every token set answers to it, so the inner pages change too.
Without a saved choice the home is dark and the inner pages follow the system
theme.

The light theme swaps only tokens on the home: green becomes paper, blue a pale
sea tint, ink a second paper tone and red deep teal. The data carries the
colour: terracotta for what is hot and official, teal for the sea scenes, amber
on deep teal to act. Three things exist only in the light theme: the mono kicker
above each question ("Estado del mar", in IBM Plex Mono), a terracotta dot in
front of the official status in place of its strip, and the teal strip on the
sea answer.

| Element      | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kicker       | Light theme only: a small IBM Plex Mono label above each question, "Estado del mar". It names the beat and carries no count.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Beat         | The question in light serif, then the answer as a heavy Inter Tight heading.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Strip        | A torn red strip sits behind the few words the story turns on: the opening answer, the punch lines and the official status. In the light theme it is terracotta, and teal in the sea scenes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Map          | The maps are a dark sheet of their own, with their own text and ring colours. Two maps on one scale: today and the same day a year earlier, side by side on a desktop and stacked on a phone. Land is one flat tone with the coastline as a thin line. Country names sit on land in spaced capitals and the ocean's name on the sea in spaced italic. Only Tumbes, Piura and Lima are named, in spaced italic serif. A chalk ring marks today's warmest point with its value; the year-earlier map rings the same point in dashed, muted chalk. A small globe in the corner of today's map pins the region. One legend sits under both, with "lo normal" on its normal step. |
| Annotation   | A chart labels only the marks its beat talks about, on the chart where the value sits. No legend to consult.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Scrolly      | One chart stays on screen while its steps scroll past. Each step brings one mark forward and dims the rest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Press line   | The sea's weekly line is drawn up to the step in view. The words printed that day sit above it in serif italic with their « », death counts below it in the accent. Near labels stack in rows; a label that would pass the edge ends at its date. The chart's figure wraps its steps, so the caption follows them on a phone.                                                                                                                                                                                                                                                                                                                                                |
| Unit grid    | One dot or square per unit, 40 to a row, with the unit said once above the grid. Each row leads with its count in Inter Tight and a serif label. The accent fills the count; a second count of the same thing is muted; units out of a total are empty outlines.                                                                                                                                                                                                                                                                                                                                                                                                             |
| Scale bars   | Flat accent bars on one scale from zero, each with its serif label and its value in Inter Tight. A level to read them against is a dotted line through every track, with its value and a short label ending at the line. Several levels stack their labels, highest first, one per row.                                                                                                                                                                                                                                                                                                                                                                                      |
| Region       | A native select picks one region; each panel heads its sea, river and rain rows in Inter Tight over a plain sentence or a scale-bar chart.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Overlay      | Two events on one month axis inside a scrolly step: the step's event in the accent, drawn on scroll; the past event muted. Each peak is labelled with its event and value in Inter Tight; a pin is a ring with a serif italic note. The neutral band sits behind both lines.                                                                                                                                                                                                                                                                                                                                                                                                 |
| Hand mark    | An arrow drawn as a loose curve, with a serif italic note, ties two points the sentence compares.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Paper card   | What the press printed, on newsprint in every scene and theme: outlet and date on top, the passage as it was printed, torn out, with the lifted words under a highlighter, and a link to the source. A card whose passage cannot be captured sets the phrase in bold serif instead. Laid down a little askew. Measurements never sit on a card. A source in another language shows our translation large, tagged as ours, with the verbatim original small under it in its own `lang`.                                                                                                                                                                                       |
| Clip card    | What television said, on a dark screen in every scene and theme: the year stamped top left, the lifted words in bold serif, a red tag with the outlet over a light chyron with the transcript line in capitals, and a link to the cited second. The date joins the tag only when the source gives a day or a month. It plays no video and shows no frame: the link opens it on YouTube. A still is small, with no chyron line.                                                                                                                                                                                                                                               |
| Reel         | Cards of one beat in one frame that keeps the tallest card's height. The next card drops onto the pile and the one before stays under it, dimmed, so the years read as piling up. Below it: back, play or pause or replay, and next as round 44px buttons, and one tick per card that fills while the card is on. Arrow keys step. A slow reel holds lines meant to be read; a fast one is a chorus of one week. A row of stills never plays.                                                                                                                                                                                                                                |
| Score row    | Three square marks, one per condition, each with its label and its state in words. Filled is the accent, half fills the left half, pending is a dashed box, unknown holds a "?". The frame shows the boxes without states.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Thread mark  | A thread's line glyph in the accent and its name in serif italic, set above a clip card's frame.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Drain column | One row per drain card: the drain glyph, the year in Inter Tight and the lifted words in serif italic, stacked as a list named for its years.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Hand-off     | The sentence that ends a beat or a step, set alone after a wide gap in the question's light serif.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Checklist    | One line per part of a system: a check or a dash, the part, and "funciona" or "falta" in bold.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

## Layout

The site uses one content rail. The history beat pairs its steps with the
timeline. At 860px and below they become one column, and the timeline stays at
the top of the screen while its steps scroll beneath it. Tables keep their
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

## Press images

`web/scripts/capture_press.py` captures the press behind each paper card. It
finds the lifted words in the source, a PDF or a web page, crops the passage
around them at twice the display size and marks them with a highlighter. The
images go to `web/app/assets/press/` and the manifest `web/app/data/press.ts`.
Run it after adding a card:

    bun scripts/list-cards.ts > .cache/cards.json
    python scripts/capture_press.py .cache/cards.json

A card whose words the script cannot find keeps its typed phrase; the script
lists them. Clip cards carry no image of the broadcast, only the lifted words
and the link.

If a rights holder asks us to take a clipping down, add its link to
`web/scripts/press-optout.txt` and run the script again: the card goes back to
its typed phrase. `/metodologia` says what the clippings and clips are, short
quotations with their outlet, date and a link to the original, and how to ask.

## TV wall

`TvWall` opens the home page. Its stage sticks for one screen of scroll per
stop, and the camera zooms from the whole wall to a square.

- It moves on by itself, so a reader who never scrolls still sees every clip. A
  reader who scrolls takes over; the clip they reach plays twice, then the tour
  goes on. It never scrolls the page once the wall is out of view.
- Sound starts off and one press turns it on for the rest of the tour. Every
  spoken line is on screen as text.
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
× 6) and tall (6 × 12) walls hold the squares in the same order.
