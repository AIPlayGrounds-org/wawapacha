# Design

WawaPacha explains El Niño Costero to someone who lives on the Peruvian coast.
The home page is one chart that the reader walks through. [`story.md`](story.md)
holds what each step says.

## Tokens

The shared tokens are in [`base.css`](../web/src/styles/base.css). Each
component keeps its own styles and reads those tokens.

| Token                                         | Use                                                                         |
| --------------------------------------------- | --------------------------------------------------------------------------- |
| `--sea`, `--sea-deep`                         | The page's ground, and the darker water above the 26 °C line.               |
| `--foam`                                      | The normal line, text on dark ground, and the ground of the plain sections. |
| `--ink`, `--ink-soft`                         | Text and past years' lines, and secondary text.                             |
| `--now`                                       | This year's data. Nothing else uses it.                                     |
| `--sans`, `--serif`                           | Inter Tight for titles, labels and controls. Source Serif 4 for prose.      |
| `--size-title`, `--size-text`, `--size-label` | The three text sizes. The first two shrink in a short window.               |
| `--edge`                                      | The space between the content and the sides of the screen.                  |
| `--evidence-height`, `--evidence-bottom`      | On a phone, where the evidence starts and so where the chart ends.          |

The site has one light theme.

## The stage

[`Stage.astro`](../web/src/components/Stage.astro) holds one screen that stays
in place while the reader scrolls: the words, the chart and the evidence of the
current step. The chart never leaves the screen, so a change on it is always a
change in the data. [`stage.ts`](../web/src/client/stage.ts) reads the scroll
position, picks the step and moves the lines.

In the steps about the river, the sea chart shrinks and the river chart takes
the space below it. Both keep the same left and right edges, so a date is at the
same place in the two. `--pair-left` and `--pair-split` on the stage set where
they meet.

"Atrás" and "Siguiente" move one step. "Ir a hoy" goes to this year. They come
before the steps in the page, so the keyboard reaches them first. A link inside
a step brings that step to the screen when it takes focus. An address such as
`#enero-1983` opens the page on that step.

## The wall

The opening is a wall of 72 squares of footage. Each row is a year and the last
five squares are empty, because this season is not over.
[`wall.ts`](../web/src/client/wall.ts) draws it on a canvas from one video, wide
or tall to fit the screen. When the story starts, each square flies to its place
on its year's line. This year's squares fade where they are, since their line
comes later.

[`wallFootage.ts`](../web/src/lib/wallFootage.ts) lists every video the squares
come from. The credits at the foot of the page print that list.

## Evidence

A clip or a scanned page sits beside the chart on a wide screen and under it on
a phone. It carries its quote, its credit and a link to the original. A clip
plays without sound while its step is on screen and stops when the reader
leaves. Its button turns the sound on.

## Without JavaScript or motion

- Without JavaScript the page shows the title, the two whole charts and then
  every step in order. The controls and the wall are hidden.
- With reduced motion the lines, the wall and the clips do not move. Each step
  shows its final state, and the wall shows its still picture.

## Taking footage down

A clip or a scan is used in one step of [`beats.ts`](../web/src/story/beats.ts).
To remove it:

1. Delete the step's `evidence`, or the whole step when its text needs it.
2. Delete the file from [`web/src/assets/`](../web/src/assets/).
3. Run `bun run build`. A file nothing imports does not ship.

A video of the wall is inside `wall-wide.mp4` and `wall-tall.mp4`. Render both
again without its squares, with their posters, and delete its line from
[`wallFootage.ts`](../web/src/lib/wallFootage.ts).
