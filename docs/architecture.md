# Architecture

WawaPacha is a Python ingestion pipeline and an Astro static site. They meet at
published JSON files and the schema that describes them. There is no runtime
backend.

```text
public source
  → pipeline source module
  → schema validation
  → data branch/<id>.json
  → deploy overlay
  → web/ Astro build
  → GitHub Pages
```

[`data-workflow.md`](data-workflow.md) covers the scheduled steps in this path.

## Code map

| Path                                                          | Owns                                                                                                           |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [`sources.toml`](../sources.toml)                             | The source registry: identity, provenance, update class, source notes and whether the site shows it.           |
| [`schema/dataset.schema.json`](../schema/dataset.schema.json) | The published JSON contract. The pipeline validates against it and the web generates TypeScript types from it. |
| [`evidence/claims.toml`](../evidence/claims.toml)             | The claim registry: each sentence with its quotes. See [`claims.md`](claims.md).                               |
| [`pipeline/`](../pipeline/)                                   | The uv package that reads or downloads inputs, validates them and publishes JSON.                              |
| [`notebooks/`](../notebooks/)                                 | marimo notebooks that walk through a source's steps. They import the pipeline and publish nothing.             |
| [`data/`](../data/)                                           | Seed JSON on `main`. Deploy overlays it with the latest JSON from the `data` branch when that branch exists.   |
| [`web/`](../web/)                                             | The Astro static site: the story, the region table and the method page.                                        |
| [`docs/`](README.md)                                          | This documentation. [`sources.md`](sources.md) is the generated, source-specific reference.                    |
| [`.github/workflows/`](../.github/workflows/)                 | CI, the daily data update, the freshness check and the GitHub Pages deployment.                                |
| [`mise.toml`](../mise.toml)                                   | The Bun and uv versions selected for contributors.                                                             |

### Pipeline

| Path                                                                                 | Owns                                                                                                                                                      |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`registry.py`](../pipeline/src/wawapacha_pipeline/registry.py)                      | Loads and validates `sources.toml`, holds the cadence rules, then imports the module named by each automatable id.                                        |
| [`contract.py`](../pipeline/src/wawapacha_pipeline/contract.py)                      | Validates a dataset against the schema, replaces the destination JSON atomically and defines the run outcomes: invalid, upstream unavailable, unchanged.  |
| [`sources/`](../pipeline/src/wawapacha_pipeline/sources/)                            | One module per published source. Most download their input. Two read a checked-in file instead: see [`manual-snapshots.md`](manual-snapshots.md).         |
| [`catalog.py`](../pipeline/src/wawapacha_pipeline/catalog.py)                        | Renders [`sources.md`](sources.md) and [`source-catalog.json`](../web/src/generated/source-catalog.json) from the registry.                               |
| [`cli.py`](../pipeline/src/wawapacha_pipeline/cli.py)                                | The `wawapacha-pipeline` commands `run`, `due`, `freshness`, `sources`, `new-source` and `snapshot-check`.                                                |
| [`tests/`](../pipeline/tests/)                                                       | Source behavior, checked against real input samples in `tests/samples/`. No test needs the network.                                                       |
| [`scripts/build_chirps_baseline.py`](../pipeline/scripts/build_chirps_baseline.py)   | Builds the checked-in CHIRPS 1991–2020 department climatology, [`chirps_baseline.json`](../pipeline/src/wawapacha_pipeline/sources/chirps_baseline.json). |
| [`scripts/snapshot_caudal_tumbes.py`](../pipeline/scripts/snapshot_caudal_tumbes.py) | Copies the Tumbes gauge of a CAMELS-PE download into `pipeline/inputs/`.                                                                                  |
| [`scripts/check_icen.py`](../pipeline/scripts/check_icen.py)                         | Checks the ICEN claims in [`claims.toml`](../evidence/claims.toml) against the live `ICEN.txt`.                                                           |
| [`scripts/check_weekly_nino.py`](../pipeline/scripts/check_weekly_nino.py)           | Checks the weekly Niño claims in [`claims.toml`](../evidence/claims.toml) against the two CPC files.                                                      |

A source id maps to its module:
`sources/<id with hyphens replaced by underscores>.py`. Discovery requires the
module to define `ID`, `fetch`, `parse` and `run`, and `ID` must equal the
registry id. The ids are listed in [`sources.md`](sources.md).

`CADENCE_RULES` in
[`registry.py`](../pipeline/src/wawapacha_pipeline/registry.py) are the cadence
rules. `due` and `freshness` apply them to published timestamps.
[`data-workflow.md`](data-workflow.md) and [`freshness.md`](freshness.md)
describe what runs them.

### Web

| Path                                                      | Owns                                                                                                                                                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`src/pages/`](../web/src/pages/)                         | One file per public route, plus the sitemap and the robots file.                                                                                                                                 |
| [`src/layouts/Page.astro`](../web/src/layouts/Page.astro) | The document around every page: fonts, shared styles, metadata, header and footer. See [`seo.md`](seo.md).                                                                                       |
| [`src/components/`](../web/src/components/)               | The stage, the chart, one step's words and evidence, the region table and the credits. Each file holds its own styles.                                                                           |
| [`src/client/`](../web/src/client/)                       | The two scripts of the home page. `stage.ts` turns the scroll position into a step. `wall.ts` draws the opening's wall. See [`design.md`](design.md).                                            |
| [`src/story/`](../web/src/story/)                         | What the page says. `beats.ts` holds the steps, `seasons.ts` the lines, `regions.ts` and `rivers.ts` the coast, and `sourceCopy.ts` the Spanish name of each source. See [`story.md`](story.md). |
| [`src/lib/datasets.ts`](../web/src/lib/datasets.ts)       | The dataset loader.                                                                                                                                                                              |
| [`src/lib/site.ts`](../web/src/lib/site.ts)               | The origin, base path, public routes and official links.                                                                                                                                         |
| [`src/lib/`](../web/src/lib/)                             | Pure functions the pages share: seasons, regions, chart geometry, formats and the source catalog.                                                                                                |
| [`src/generated/`](../web/src/generated/)                 | Generated files: the schema's types, the source catalog and the claims.                                                                                                                          |
| [`src/assets/`](../web/src/assets/)                       | The footage and the scanned page.                                                                                                                                                                |
| [`scripts/`](../web/scripts/)                             | The `types`, `claims`, `check:claims`, `check:seo` and `check:budget` commands. See [`claims.md`](claims.md), [`seo.md`](seo.md) and [`performance.md`](performance.md).                         |
| [`test/`](../web/test/)                                   | Behavior tests for the loader, the shaping functions and the scripts.                                                                                                                            |

## Dataset loading

Pages read data only while the site builds. `loadDataset` reads one file from
`data/`, validates it against
[`dataset.schema.json`](../schema/dataset.schema.json) and returns it with the
record type of its id. An invalid file fails the build:

```ts
const { records } = loadDataset("noaa-cpc-nino-weekly");
```

The modules in `src/story/` turn the records into sentences, lines and bars, and
the pages write them into the HTML. The browser receives that HTML and the lines
of the chart as one JSON block. It never requests a dataset.

`WAWAPACHA_DATA_DIR` points a local build at another folder of published JSON,
such as a checkout of the `data` branch.

The site has two pages: `/` and `/metodologia/`. The old routes `/historico`,
`/aprende`, `/territorio` and `/rios` redirect to a step of the home page
(`redirects` in [`astro.config.ts`](../web/astro.config.ts)).

[`performance.md`](performance.md) covers the route size budget. It is separate
from the 200 KiB gzip limit (`MAX_GZIP_BYTES` in
[`contract.py`](../pipeline/src/wawapacha_pipeline/contract.py)) that
[`limites_inei_ign.py`](../pipeline/src/wawapacha_pipeline/sources/limites_inei_ign.py)
and
[`open_meteo_era5.py`](../pipeline/src/wawapacha_pipeline/sources/open_meteo_era5.py)
pass to `publish` for their published JSON.

## Boundaries

- **Pipeline and web meet at published JSON and the schema.** Neither imports
  the other. Deploy overlays the `data` branch before `astro build`.
- **The registry holds source facts.** Source modules read them through
  `registry.get()` and add only source-specific parsing and validation.
- **Notebooks hold no pipeline logic.**
  [`test_notebooks.py`](../pipeline/tests/test_notebooks.py) rejects functions
  and classes outside marimo cells and requires a test that runs each notebook
  against a sample without publishing.
- **Invalid data is not published.** Schema validation runs before the atomic
  replacement, so a failed run leaves the previous JSON in place.
- **The web has one dataset entry point.** Pages and story modules call
  `loadDataset`. Scripts in `src/client/` receive what the build wrote.
- **Words live in `src/story/`.** Components lay them out and hold no facts.
