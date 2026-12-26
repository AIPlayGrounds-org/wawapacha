# Chart rules

Rules for every chart and data table on the site. Product copy is in Spanish.

## The sea chart

[`SeasonPlot.astro`](../web/src/components/SeasonPlot.astro) draws the weekly
Niño 1+2 temperature on one axis from 1 July to 30 June, so the summer sits
whole in the middle.

- Every year shares both axes. [`plot.ts`](../web/src/lib/plot.ts) holds their
  bounds for the build and for the script that moves the lines.
- A past year uses the ink colour. This year alone uses `--now`.
- The normal is the week's temperature minus its published anomaly.
- A line ends in a label with its season and the value at its last drawn day.
- The mark at 26 °C and the band above it say that heavy rain becomes likely.
  The text says that below it heavy rain is unlikely, not impossible.
- This year's line stops at its latest published week. No line is a forecast.

## The river chart

[`RiverPlot.astro`](../web/src/components/RiverPlot.astro) draws the flow of the
Tumbes river at El Tigre under the sea, on the same 365 days.
[`river.ts`](../web/src/story/river.ts) holds its data.

- Each line is one season of the daily series
  [`senamhi-caudal-tumbes`](sources.md). A day without a value breaks the line.
- All seasons are thin lines, so together they show the usual year. The season
  with the highest day is stronger.
- This year is drawn as points, because the daily series ends in 2025. Each
  point is a one-hour reading that the press published, and it has its own
  [claim](claims.md). The build fails when the claim does not state the number.
- A one-hour reading can be higher than its day's value. A sentence that
  compares the two names the daily record.
- The mark at 1 000 m³/s is SENAMHI's red threshold for the station.

## The region table

[`Regions.astro`](../web/src/components/Regions.astro) draws two bars per
region, from [`regions.ts`](../web/src/story/regions.ts):

- The sea is the OISST anomaly at the sea cell nearest a point on the region's
  coast, on the latest day.
- The rain is the sum of the last six CHIRPS pentads over the whole department.
  A tick marks the normal of the same pentads.
- The rain counts as above or below normal when it misses the normal by at least
  5 mm and by at least half of it, so a dry month's few millimetres do not read
  as a change. [`region.ts`](../web/src/lib/region.ts) holds both limits.
- A region with a missing pentad says "sin dato". A total never covers fewer
  days than its text says.
- Bars of one measure share one scale across regions.

## Words and dates

- A sentence about the data names its date or period, so it stays true when a
  source stops updating.
- A number in the text comes from a dataset or from a
  [verified claim](claims.md).
- A comparison names both sides: this week and the same week of 1982.
- Observed, estimated, forecast and official values are never mixed without
  naming their type.
- Each drawn value is also readable as text. The steps say the values the lines
  show, and the open row of a region says its bars in words.

## Provenance

`/metodologia` says how each chart is built. For each source marked `on_site` in
[`sources.toml`](../sources.toml) it prints the variable, unit, resolution,
reference period, license, data type and last update, with links to the provider
and to the file. Those facts come from the generated source catalog.
[`sourceCopy.ts`](../web/src/story/sourceCopy.ts) holds the Spanish name,
provider and license, and the build fails when a shown source has none.
Source-specific facts and license notes are in [`sources.md`](sources.md).
