# WawaPacha

![A step of the home page: this year's sea temperature in red, above the lines of 1982–83, 1997–98 and 2016–17](docs/assets/site.png)

WawaPacha asks whether this year's El Niño looks like 1983, 1998 or 2017 in
Peru. It draws the sea temperature of each year as one line, tells what happened
on land with television and newspapers of the time, and shows the sea and the
rain of each coastal region today. The site is in Spanish. Live at
<https://aiplaygrounds-org.github.io/wawapacha/>.

The site is static. A Python pipeline reads registered public sources, validates
each dataset and publishes it as `data/<id>.json`. An
[Astro](https://astro.build/) build turns that JSON into pages for GitHub Pages.
There is no runtime backend, account system or public API, and the browser never
calls an upstream source.

## Get started

You need [Git](https://git-scm.com/) and
[mise](https://mise.jdx.dev/getting-started). mise installs the Bun and uv
versions selected in [`mise.toml`](mise.toml).

```sh
mise install
cd web
mise exec -- bun install
mise exec -- bun run dev
```

Open <http://localhost:3100/wawapacha/>. If mise is active in your shell, omit
`mise exec --`.

To publish one source, run it from `pipeline/`:

```sh
cd pipeline
uv run wawapacha-pipeline run noaa-cpc-oni
```

The command downloads the NOAA CPC table, validates it and replaces
[`data/noaa-cpc-oni.json`](data/noaa-cpc-oni.json). If validation fails, the
previous file stays in place.

## Features

- `/` tells the story in 25 steps on one chart. Each step draws the sea up to a
  date and shows what happened that day, with a dated clip or front page that
  links to its original.
- Below the story, a table compares the sea and the last month of rain with
  their normal in the ten coastal regions, and says what ENFEN expects of their
  rivers.
- `/metodologia`, "Cómo lo sabemos", lists the sources the site shows with their
  last update, says how each chart is built and names the site's limits.
- Every quote and number taken from a document is in
  [`evidence/claims.toml`](evidence/claims.toml) with its source.
- One registry, [`sources.toml`](sources.toml), holds the facts about each
  source. The source catalog is generated from it. The TypeScript types are
  generated from [`schema/dataset.schema.json`](schema/dataset.schema.json).

## Learn more

- [Documentation](docs/README.md): architecture, data workflow, contract and
  per-subsystem guides.
- [Contributing](.github/CONTRIBUTING.md): branches, checks and pull requests.
