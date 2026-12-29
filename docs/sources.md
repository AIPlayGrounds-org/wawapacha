# Sources

The sources the pipeline reads. The rest of the registry is in
[`sources.toml`](../sources.toml). `uv run wawapacha-pipeline sources`, run from
`pipeline/`, generates this file. Do not edit it by hand.

Verdicts: **automatable** (the pipeline publishes it) and **manual** (a person
loads it).

| ID                                                | Source                                                                                                                                          | Block         | Verdict     |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------- |
| [`noaa-cpc-oni`](#noaa-cpc-oni)                   | NOAA Climate Prediction Center (CPC): Oceanic Niño Index (ONI)                                                                                  | ENSO          | automatable |
| [`noaa-cpc-nino-weekly`](#noaa-cpc-nino-weekly)   | NOAA Climate Prediction Center (CPC): Weekly SST indices (file `wksst9120.for`)                                                                 | ENSO          | automatable |
| [`enfen-icen`](#enfen-icen)                       | Comisión Multisectorial ENFEN: Índice Costero El Niño (ICEN)                                                                                    | ENSO          | automatable |
| [`enfen-communique`](#enfen-communique)           | Comisión Multisectorial ENFEN: Comunicado Oficial ENFEN                                                                                         | Alerts        | automatable |
| [`noaa-oisst`](#noaa-oisst)                       | NOAA NCEI, distributed by NOAA PSL: Daily Optimum Interpolation Sea Surface Temperature (OISST), version 2.1                                    | SST           | automatable |
| [`noaa-cpc-outlook`](#noaa-cpc-outlook)           | NOAA Climate Prediction Center (CPC): Official NOAA CPC ENSO Strength Probabilities                                                             | Forecasts     | automatable |
| [`chirps`](#chirps)                               | Climate Hazards Center (CHC), University of California Santa Barbara: CHIRPS v3 (CHC Infrared Precipitation with Stations)                      | Precipitation | automatable |
| [`open-meteo-era5`](#open-meteo-era5)             | Open-Meteo (intermediary); ERA5 data from the Copernicus Climate Change Service (C3S) and ECMWF: Historical Weather API, model `era5`           | Precipitation | automatable |
| [`senamhi-estaciones`](#senamhi-estaciones)       | Servicio Nacional de Meteorología e Hidrología del Perú (SENAMHI): Datos hidrometeorológicos a nivel nacional: estaciones meteorológicas        | Precipitation | manual      |
| [`limites-inei-ign`](#limites-inei-ign)           | Instituto Geográfico Nacional (IGN), via OCHA ROLAC/OCHA FIS and HDX: Peru administrative boundaries: departments and provinces                 | Territory     | automatable |
| [`open-meteo-glofas`](#open-meteo-glofas)         | Open-Meteo (intermediary); GloFAS data from the Copernicus Emergency Management Service: Flood API, GloFAS v4 (continuous history and forecast) | Rivers        | automatable |
| [`noaa-ersst`](#noaa-ersst)                       | NOAA National Centers for Environmental Information (NCEI): ERSSTv5 monthly Niño-region indices                                                 | History       | automatable |
| [`enfen-textos`](#enfen-textos)                   | Comisión Multisectorial ENFEN: Comunicados Oficiales ENFEN: texto completo                                                                      | Alerts        | automatable |
| [`senamhi-rios-alerta`](#senamhi-rios-alerta)     | Servicio Nacional de Meteorología e Hidrología del Perú (SENAMHI): Estaciones hidrológicas de monitoreo y avisos hidrológicos                   | Rivers        | automatable |
| [`senamhi-caudal-tumbes`](#senamhi-caudal-tumbes) | Servicio Nacional de Meteorología e Hidrología del Perú (SENAMHI): CAMELS-PE: caudal diario de la estación El Tigre                             | Rivers        | manual      |
| [`mef-gasto-fen`](#mef-gasto-fen)                 | Ministerio de Economía y Finanzas (MEF): Gasto en emergencias por el Fenómeno El Niño                                                           | Money         | automatable |

### noaa-cpc-oni

Reviewed on 2026-09-27.
[Official page](https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/oni/v6/).

| Field               | Value                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------- |
| Institution         | NOAA Climate Prediction Center (CPC)                                                  |
| Product             | Oceanic Niño Index (ONI)                                                              |
| Variable            | Anomalía de la temperatura superficial del mar en Niño 3.4, media móvil de tres meses |
| Unit                | °C                                                                                    |
| Data type           | observed                                                                              |
| Update              | monthly                                                                               |
| Spatial resolution  | Región Niño 3.4 (5°N–5°S, 170°W–120°W)                                                |
| Temporal resolution | Trimestral móvil                                                                      |
| History             | From DJF 1950                                                                         |
| Cadence             | Monthly. CPC updates the table by the 5th of each month at the latest.                |
| Reference period    | Periodos de 30 años que CPC actualiza cada 5 años                                     |
| Access              | HTTP, text file                                                                       |
| Download URL        | https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt                              |
| Format              | Column text: `SEAS YR TOTAL ANOM`                                                     |
| Authentication      | none                                                                                  |

Notes:

- The file declares no version. CPC keeps historical tables for v5 (ERSSTv5) and
  v6 (ERSSTv6). The JJA 2026 value matches v6.
- The year of `DJF` is the year of January and February: `DJF 1950` runs from
  December 1949 to February 1950.
- Recent values can be revised up to two months after they are first published.
- CPC uses the RONI, not the ONI, for its official monitoring and forecasts. The
  ONI stays as the historical series.
- CPC flags a warm or cold period when the ONI reaches ±0.5 °C for at least five
  consecutive, overlapping seasons.

### noaa-cpc-nino-weekly

Reviewed on 2026-12-26.
[Official page](https://www.cpc.ncep.noaa.gov/data/indices/).

| Field               | Value                                                                            |
| ------------------- | -------------------------------------------------------------------------------- |
| Institution         | NOAA Climate Prediction Center (CPC)                                             |
| Product             | Weekly SST indices (file `wksst9120.for`)                                        |
| Variable            | Temperatura superficial del mar y su anomalía en las regiones Niño               |
| Unit                | °C                                                                               |
| Data type           | observed                                                                         |
| Update              | daily                                                                            |
| Spatial resolution  | Un valor por región Niño: Niño 1+2, 3, 3.4 y 4                                   |
| Temporal resolution | Semanal                                                                          |
| History             | From the week centered on 02SEP1981                                              |
| Cadence             | A new week every seven days. Checked daily, so a new week waits one day at most. |
| Reference period    | 1991–2020                                                                        |
| Access              | HTTP, fixed-width text file                                                      |
| Download URL        | https://www.cpc.ncep.noaa.gov/data/indices/wksst9120.for                         |
| Format              | Fixed-width text: date, SST and anomaly for four regions                         |
| Authentication      | none                                                                             |

Notes:

- Fixed-width text with 4 header lines. Negative anomalies are glued to the SST
  (`20.6-0.1`), so the file is read by position, not by spaces.
- Each row is one week, identified by its central day (a Wednesday), for example
  `02SEP1981`.
- The base period comes from the file name and the indices page. The header does
  not declare it.
- Do not compare this anomaly with the ONI one (moving base).
- These are regional averages, not maps.

### enfen-icen

Reviewed on 2026-10-04. [Official page](https://enfen.imarpe.gob.pe/).

| Field               | Value                                                             |
| ------------------- | ----------------------------------------------------------------- |
| Institution         | Comisión Multisectorial ENFEN                                     |
| Product             | Índice Costero El Niño (ICEN)                                     |
| Variable            | Anomalía de la temperatura superficial del mar en Niño 1+2        |
| Unit                | °C                                                                |
| Data type           | observed                                                          |
| Update              | daily                                                             |
| Spatial resolution  | Región Niño 1+2                                                   |
| Temporal resolution | Mensual, media móvil de tres meses                                |
| History             | IGP numeric table from 1950                                       |
| Cadence             | Daily check; the upstream update lag is unconfirmed.              |
| Reference period    | Climatología móvil de 30 años; 1991–2020 desde 2006 (ENFEN, 2024) |
| Access              | HTTP text file                                                    |
| Download URL        | http://met.igp.gob.pe/datos/ICEN.txt                              |
| Format              | Whitespace-delimited text: `yy mm ICEN`, with `%` comment lines   |
| Authentication      | none                                                              |

Notes:

- The official table header cites ENFEN (2024) and says `Versión oficial`.
- The update lag is unconfirmed; outreach email is pending.
- Terms for automated access and reuse are unconfirmed; outreach email is
  pending.
- The ICENtmp.txt path at the same host returned 404; this source uses the
  official ICEN.txt table only.

### enfen-communique

Reviewed on 2026-11-25.
[Official page](https://enfen.imarpe.gob.pe/comunicados/).

| Field               | Value                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------- |
| Institution         | Comisión Multisectorial ENFEN                                                                 |
| Product             | Comunicado Oficial ENFEN                                                                      |
| Variable            | Estado del sistema de alerta de El Niño Costero                                               |
| Unit                | Estado oficial                                                                                |
| Data type           | official                                                                                      |
| Update              | daily                                                                                         |
| Spatial resolution  | Costa del Perú                                                                                |
| Temporal resolution | Por comunicado, cada dos semanas aproximadamente                                              |
| Cadence             | Irregular, about every two weeks; each communiqué states the date of the next. Checked daily. |
| Access              | RSS feed with the full communiqué text                                                        |
| Download URL        | https://enfen.imarpe.gob.pe/download-category/comunicados/feed/                               |
| Format              | RSS 2.0 with `content:encoded` HTML; 10 items per page                                        |
| Authentication      | none                                                                                          |

Notes:

- The feed is the RSS of the communiqué archive. Each item carries the title,
  the detail-page link, the publication time and the full communiqué text in
  `content:encoded`. `?paged=2` lists older items. The server answers HTTP 403
  to curl's default User-Agent, so the pipeline sends `WawaPacha/0.1`.
- The pipeline publishes the newest item by publication time. The number and
  year come from the title, which reads `Comunicado Oficial ENFEN N° 20-2026` or
  `Comunicado Extraordinario Enfen N° 01-2025`, with varying case and spacing.
  The URL is the item's link; its slug does not always repeat the number.
- The status is one of five exact phrases: `No Activo`,
  `Vigilancia de El Niño Costero`, `Alerta de El Niño Costero`,
  `Vigilancia de La Niña Costera`, `Alerta de La Niña Costera`. The text usually
  labels it `Estado del sistema de alerta:` or `Estado de sistema de alerta:`,
  followed by a footnote mark. Without the label, the status is the first phrase
  in the first 200 characters. `No activo` and `No activa` mean `No Activo`. Any
  other wording fails the run, and the previous JSON stays.
- The next-due date is the one in the sentence about the
  `próximo Comunicado Oficial`, in the form `<day> de <month> de <year>`. A
  communiqué without it fails the run.
- Computed: `start` is the publication date in Lima and `end` is the next-due
  date, because the status holds until the next communiqué. `stale` is true when
  the ingestion date in Lima is after `end`.
- A run whose record equals the published one publishes nothing and exits 0. The
  freshness check follows `end`, not the ingestion time: the source is stale
  from the second day after `end` in Lima.
- Communiqué N° 20-2026, published 2026-11-13, states
  `Alerta de El Niño Costero` and says the next one is due on 2026-11-30.

### noaa-oisst

Reviewed on 2026-10-02.
[Official page](https://www.ncei.noaa.gov/products/optimum-interpolation-sst).

| Field               | Value                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Institution         | NOAA NCEI, distributed by NOAA PSL                                                                                         |
| Product             | Daily Optimum Interpolation Sea Surface Temperature (OISST), version 2.1                                                   |
| Variable            | Anomalía de la temperatura superficial del mar respecto a la climatología 1991–2020                                        |
| Unit                | °C                                                                                                                         |
| Data type           | estimated                                                                                                                  |
| Update              | daily                                                                                                                      |
| Spatial resolution  | Malla de 0,5° × 0,5° entre 20°N–25°S y 120°W–60°W                                                                          |
| Temporal resolution | Diaria                                                                                                                     |
| History             | From 1981-09-01. The published file holds the latest day and the same day a year earlier.                                  |
| Cadence             | Daily, with preliminary data. On 2026-10-02 PSL held up to 2026-10-01. NCEI's final version arrives about two weeks later. |
| Reference period    | 1991–2020                                                                                                                  |
| License             | The ERDDAP metadata allow free use and redistribution, with a disclaimer. They do not name a formal license.               |
| Access              | NOAA PSL NCSS (NetCDF subset service)                                                                                      |
| Download URL        | https://psl.noaa.gov/thredds/ncss/grid/Datasets/noaa.oisst.v2.highres                                                      |
| Format              | NetCDF classic (`accept=netcdf`): `sst.day.mean.<year>.nc` and `sst.day.mean.ltm.1991-2020.nc`                             |
| Authentication      | none                                                                                                                       |

Notes:

- A level 4 product: it merges satellite (AVHRR and VIIRS) and in situ
  observations, interpolated onto a complete grid.
- Computed here: the daily SST of the latest day, and of the same day a year
  earlier, minus the PSL daily climatology (`sst.day.mean.ltm.1991-2020.nc`) for
  that month and day, on the 0.25° grid. The latest day is the first record. A
  year before 29 February is 28 February, so both days always share one
  climatology day. The product's own `anom` variable is not used: it is based on
  1971–2000.
- The published grid is the mean of each 2 × 2 block of 0.25° cells, ignoring
  missing cells, rounded to 2 decimals. A block with no value is `null`. The
  axes are the block centers, with longitude in °E, negative to the west
  (-119.75 to -60.25).
- Baseline checked on 2026-10-02. The climatology file's global metadata says
  1971–2000, but its time axis says 1991/01/01–2020/12/31. Over the 38 CPC weeks
  of 2026 up to 23SEP2026, the mean of this anomaly over the Niño 3.4 box
  (5°N–5°S, 170°W–120°W) differs from `wksst9120.for` by -0.005 °C on average
  and by 0.10 °C at most. PSL's own 1971–2000 `anom` differs by +0.07 °C on
  average and by 0.23 °C at most. The baseline is 1991–2020, the same as CPC's
  weekly indices. The 1971–2000 text is inherited metadata.
- The climatology has 365 days, numbered in the Julian calendar, with no 29
  February. 29 February uses 28 February. The pipeline places the day from the
  first day of the file, because Python decodes the dates two days early.
- PSL keeps one SST file per year (`sst.day.mean.<year>.nc`). The pipeline reads
  the server's last day from the file's NCSS `dataset.xml` (`TimeSpan/end`) and
  asks for that day, then for the same day a year earlier from that year's file.
  PSL often lags a few days. When the current year's file does not exist yet
  (HTTP 404), it reads the previous year's. When the server has no day after the
  published one, the run downloads nothing, publishes nothing and exits 0.
- PSL answers HTTP 429 when it is busy. The run then exits 75 and the previous
  JSON stays.
- During a PSL outage the pipeline reads preliminary SST and the previous year's
  final SST from the NCEI daily AVHRR archive. It averages the same calendar day
  across 1991–2020 to reconstruct the baseline. The published source URL
  identifies the distributor.
- NCSS returns the cells just outside the box too (one row and one column). The
  pipeline keeps the 180 × 240 cells inside it. Land arrives as `NaN`.
- Data less than 15 days old is preliminary and can change.
- The NCEI ERDDAP returns final data as CSV, about two weeks late. It is not
  used. Its timestamp query failed with HTTP 400 on 2026-10-02: only the `last`
  index form works.

### noaa-cpc-outlook

Reviewed on 2026-10-01.
[Official page](https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/strengths/).

| Field               | Value                                                                           |
| ------------------- | ------------------------------------------------------------------------------- |
| Institution         | NOAA Climate Prediction Center (CPC)                                            |
| Product             | Official NOAA CPC ENSO Strength Probabilities                                   |
| Variable            | Probabilidad de cada categoría de intensidad ENSO, por temporada                |
| Unit                | %                                                                               |
| Data type           | forecast                                                                        |
| Update              | monthly                                                                         |
| Spatial resolution  | Un valor por categoría de intensidad y temporada                                |
| Temporal resolution | Nueve temporadas móviles de tres meses                                          |
| Cadence             | Monthly. CPC says the second Thursday, together with the ENSO diagnostic.       |
| Reference period    | 1991–2020 (RONI)                                                                |
| Access              | HTTP, HTML table                                                                |
| Download URL        | https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/strengths/ |
| Format              | HTML with a table of percentages                                                |
| Authentication      | none                                                                            |

Notes:

- The HTML holds a hidden comment with an old issue (`Issued April 2026`). Read
  the issue date from the visible text, never from the first “Issued” in the
  code.
- The probabilities are computed on the RONI, not on the ONI.
- A team of about ten forecasters sets the official probability from
  observations and models. It is not the output of a single model.
- The page shows the limits of each category in °C.
- The parser computes ISO start and end months from the visible issue date and
  the rolling season labels because the source season cells do not include
  years.

### chirps

Reviewed on 2026-10-03. [Official page](https://chc.ucsb.edu/data/chirps3).

| Field               | Value                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Institution         | Climate Hazards Center (CHC), University of California Santa Barbara                                                                  |
| Product             | CHIRPS v3 (CHC Infrared Precipitation with Stations)                                                                                  |
| Variable            | Precipitación                                                                                                                         |
| Unit                | mm por intervalo de acumulación                                                                                                       |
| Data type           | estimated                                                                                                                             |
| Update              | daily                                                                                                                                 |
| Spatial resolution  | 0,05°                                                                                                                                 |
| Temporal resolution | Pentadal (P = 1–6; P6 va del día 26 al fin de mes)                                                                                    |
| History             | More than 40 years                                                                                                                    |
| Reference period    | 1991–2020                                                                                                                             |
| License             | CC BY 4.0. Attribution: CHIRPS v3, Climate Hazards Center, UC Santa Barbara, in collaboration with FEWS NET and USGS EROS; CC BY 4.0. |
| Access              | HTTP, FTP and RSYNC with public indexes                                                                                               |
| Download URL        | https://data.chc.ucsb.edu/products/CHIRPS/v3.0/prelim/pentads/latam/tifs/                                                             |
| Format              | GeoTIFF, NetCDF, BIL and COG                                                                                                          |
| Authentication      | none                                                                                                                                  |

Notes:

- The daily products derive from the pentadal and monthly totals, spread with
  IMERG Late V07 or ERA5 depending on the product.
- The satellite daily product (`sat`), the reanalysis daily product (`rnl`) and
  the pentadal and monthly products are different things.
- v3 can have different properties from v2.
- The preliminary Latin America pentad GeoTIFF directory is discovered at
  runtime; the newest file in its listing ends the rolling 36-month window.
- Preliminary pentads are published about two days after the pentad ends.
  Missing values are -9999; values above 5,000 mm per pentad fail validation.
- A department value is the exact overlap mean of valid 0.05° cells, weighted by
  the overlap area and cos(latitude) in WGS84.
- The live preliminary archive begins in 2025-01 and can omit a pentad or return
  HTTP 404 for it; the module skips that pentad, publishes only files it can
  download, and never fills gaps from the final product.
- A run reuses the published department values of each pentad when the
  processing version matches. It downloads again only the newest 2 months, which
  preliminary updates can revise, and any pentad not yet published, with 2
  parallel downloads. The server answers HTTP 429 when a client downloads too
  many files; the run then exits 75.
- The static department baseline is the exact overlap mean of 1991–2020 CHC v3
  final pentad GeoTIFFs from
  https://data.chc.ucsb.edu/products/CHIRPS/v3.0/pentads/latam/tifs/, weighted
  by overlap area and cos(latitude) in WGS84; February P6 is split into common
  and leap years.
- Anomalies subtract this final-pentad climatology from preliminary pentad
  department means, so an anomaly compares a preliminary value with a final base
  and is provisional until the final product replaces it.

### open-meteo-era5

Reviewed on 2026-10-01.
[Official page](https://open-meteo.com/en/docs/historical-weather-api).

| Field               | Value                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| Institution         | Open-Meteo (intermediary); ERA5 data from the Copernicus Climate Change Service (C3S) and ECMWF        |
| Product             | Historical Weather API, model `era5`                                                                   |
| Variable            | Precipitación diaria acumulada (`precipitation_sum`)                                                   |
| Unit                | mm                                                                                                     |
| Data type           | estimated                                                                                              |
| Update              | daily                                                                                                  |
| Spatial resolution  | 0,25° (unos 28 km)                                                                                     |
| Temporal resolution | Diaria; también horaria                                                                                |
| History             | From 1940                                                                                              |
| Cadence             | Daily                                                                                                  |
| License             | CC BY 4.0. Free use is non-commercial only. The terms include public research and educational content. |
| Access              | REST API (HTTP GET)                                                                                    |
| Download URL        | https://archive-api.open-meteo.com/v1/archive                                                          |
| Format              | JSON                                                                                                   |
| Authentication      | none                                                                                                   |

Notes:

- Always request `models=era5`. The default (`best_match`) mixes ERA5 with other
  models (IFS since 2017), and the documentation recommends ERA5 alone for long
  series.
- The latest days arrive about 6 days late and come as `null`, never as zero. On
  2026-10-03 the last day with data was 2026-09-27.
- The response carries the coordinates of the cell it used, which differ from
  the ones requested.
- The pipeline requests one rounded Shapely representative point inside each of
  Peru's 25 department boundaries. Each record is a point sample of its
  0.25-degree cell, not a department mean.
- Each run requests the last 90 UTC days and discovers the latest non-null day;
  one run uses one API call because 25 coordinates fit under the 100-coordinate
  request limit.
- Values below 0 or above 2,000 mm/day are rejected for review and never
  clipped. The published JSON is kept below 200 KiB gzip.
- Attribution: a “Weather data by Open-Meteo.com” link to
  https://open-meteo.com/ and credit to ERA5 and the Copernicus Climate Change
  Service.
- Limits: 600 calls per minute, 5,000 per hour, 10,000 per day and 300,000 per
  month.
- Open-Meteo is an intermediary. If its terms change, the original source is the
  Copernicus CDS, which needs an account.

### senamhi-estaciones

Reviewed on 2026-10-04.
[Official page](https://www.senamhi.gob.pe/servicios/?p=estaciones).

| Field               | Value                                                                           |
| ------------------- | ------------------------------------------------------------------------------- |
| Institution         | Servicio Nacional de Meteorología e Hidrología del Perú (SENAMHI)               |
| Product             | Datos hidrometeorológicos a nivel nacional: estaciones meteorológicas           |
| Variable            | Lluvia, temperatura y otras variables, según la estación                        |
| Unit                | mm; °C                                                                          |
| Data type           | observed                                                                        |
| Update              | manual                                                                          |
| Spatial resolution  | Punto de estación                                                               |
| Temporal resolution | Mensual                                                                         |
| History             | Manual snapshot taken 2026-10-04; most station series end between 2013 and 2015 |
| License             | Unconfirmed; outreach pending                                                   |
| Access              | Web viewer and download                                                         |
| Download URL        | https://www.senamhi.gob.pe/site/descarga-datos/map_hist_data.php                |
| Authentication      | Cloudflare Turnstile bot check                                                  |

Notes:

- Snapshot taken 2026-10-04 from the public histogram pages, with no login and
  no bot-check bypass.
- The licence is unconfirmed; only derived monthly aggregates are published.
- Publish the newest snapshot with
  `uv run wawapacha-pipeline run senamhi-estaciones` from `pipeline/`; due
  selection never runs it.
- Most station series end between 2013 and 2015, so the 2017 coastal El Niño is
  not covered.

### limites-inei-ign

Reviewed on 2026-10-02.
[Official page](https://data.humdata.org/dataset/cod-ab-per).

| Field               | Value                                                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Institution         | Instituto Geográfico Nacional (IGN), via OCHA ROLAC/OCHA FIS and HDX                                                                                          |
| Product             | Peru administrative boundaries: departments and provinces                                                                                                     |
| Variable            | Geometría, código y nombre de la unidad administrativa                                                                                                        |
| Unit                | No aplica (geometría)                                                                                                                                         |
| Data type           | official                                                                                                                                                      |
| Update              | manual                                                                                                                                                        |
| Spatial resolution  | Polígonos por departamento y provincia                                                                                                                        |
| Temporal resolution | Versión cartográfica, no es una serie                                                                                                                         |
| History             | Valid on 2020-07-14; HDX metadata reviewed through 2025-10-30                                                                                                 |
| Cadence             | Annual. HDX reports a 365-day update frequency.                                                                                                               |
| License             | CC BY 3.0 IGO                                                                                                                                                 |
| Access              | HDX API resource download                                                                                                                                     |
| Download URL        | https://data.humdata.org/dataset/54fc7f4d-f4c0-4892-91f6-2fe7c1ecf363/resource/63647792-0951-40d2-a30e-4a0e60f7a176/download/per_admin_boundaries.geojson.zip |
| Format              | ZIP containing GeoJSON FeatureCollections                                                                                                                     |
| Authentication      | none                                                                                                                                                          |

Notes:

- HDX publishes the IGN layers through OCHA ROLAC, OCHA FIS and HDX at
  https://data.humdata.org/dataset/cod-ab-per.
- The ZIP contains `per_admin1.geojson` and `per_admin2.geojson`; the module
  requires 25 departments and 196 provinces and checks WGS84 polygon geometry,
  codes, names and common valid_on/version/lang metadata.
- The module keeps only name, code and province parent, then simplifies with
  Shapely at 0.02 degrees while preserving topology; the published geometry is
  an adaptation.
- Attribution: Peru administrative boundaries: Instituto Geográfico Nacional
  (IGN), via OCHA ROLAC/OCHA FIS and HDX, CC BY 3.0 IGO. Adapted and simplified
  by WawaPacha.

### open-meteo-glofas

Reviewed on 2026-10-02.
[Official page](https://open-meteo.com/en/docs/flood-api).

| Field               | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Institution         | Open-Meteo (intermediary); GloFAS data from the Copernicus Emergency Management Service                                                                                                                                                                                                                                                                                                                                                              |
| Product             | Flood API, GloFAS v4 (continuous history and forecast)                                                                                                                                                                                                                                                                                                                                                                                               |
| Variable            | Caudal diario (`river_discharge`); para fechas futuras, también media, mediana, máximo, mínimo y percentiles del conjunto                                                                                                                                                                                                                                                                                                                            |
| Unit                | m³/s                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Data type           | estimated                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Update              | daily                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Spatial resolution  | 0,05° (unos 5 km)                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Temporal resolution | Diaria                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| History             | Availability from 1984                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Cadence             | Daily                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| License             | CC BY 4.0. Free use is non-commercial only. The terms include public research and educational content.                                                                                                                                                                                                                                                                                                                                               |
| Access              | REST API (HTTP GET)                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Download URL        | https://flood-api.open-meteo.com/v1/flood?latitude=-5.175,-3.625,-4.875,-11.975,-8.975,-11.825,-12.975,-14.075,-13.675,-16.225,-12.075,-7.325&longitude=-80.675,-80.475,-80.725,-76.825,-78.675,-77.075,-76.225,-75.775,-76.225,-72.525,-75.275,-79.475&daily=river_discharge,river_discharge_mean,river_discharge_median,river_discharge_max,river_discharge_min,river_discharge_p25,river_discharge_p75&past_days=7&forecast_days=210&timezone=GMT |
| Format              | JSON                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Authentication      | none                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Notes:

- Discharge comes from a hydrological model, not from a measurement. Future
  dates are forecast (up to about 7 months).
- The 12 published points are fixed representatives of the Piura, Tumbes, Chira,
  Rimac, Santa, Chillon, Canete, Ica, Pisco, Majes/Colca, Mantaro and
  Jequetepeque basins. The returned snapped grid coordinates are preserved and
  checked against their named point; the API does not identify the river for us.
- Canete and Mantaro are represented by Andes cells about 12 km and 11 km from
  the coastal locations; their values describe those selected cells rather than
  coastal outlets. Chillon's selected cell has a mean near 85 m³/s versus about
  90 m³/s for Rimac; whether the model routes them as separate rivers is
  unverified.
- The pipeline expands each daily array into one basin/date record. It copies
  the API values without recomputing them, retains null forecast tails, and
  assigns `estimated` through the UTC ingestion date and `forecast` afterward.
- There are no thresholds. SENAMHI or ANA sets the critical levels of each
  river.
- No noticeable delay: on 2026-10-01 it returned values up to that date and a
  forecast for the following days. It accepts several points per request (143 in
  one test).
- Attribution: show “Weather data by Open-Meteo.com” linked to
  https://open-meteo.com/, and credit GloFAS and the Copernicus Emergency
  Management Service.
- Limits: 600 calls per minute, 5,000 per hour, 10,000 per day and 300,000 per
  month.
- Open-Meteo is an intermediary. If its terms change, the alternative is GloFAS
  at Copernicus, which needs an account.

### noaa-ersst

Reviewed on 2026-10-02.
[Official page](https://www.ncei.noaa.gov/products/extended-reconstructed-sst).

| Field               | Value                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------- |
| Institution         | NOAA National Centers for Environmental Information (NCEI)                                    |
| Product             | ERSSTv5 monthly Niño-region indices                                                           |
| Variable            | Anomalía mensual de la temperatura superficial del mar en Niño 1+2, Niño 3, Niño 3.4 y Niño 4 |
| Unit                | °C                                                                                            |
| Data type           | estimated                                                                                     |
| Update              | monthly                                                                                       |
| Spatial resolution  | Regiones Niño 1+2, Niño 3, Niño 3.4 y Niño 4                                                  |
| Temporal resolution | Mensual                                                                                       |
| History             | From January 1854                                                                             |
| Cadence             | Monthly                                                                                       |
| Reference period    | 1971–2000                                                                                     |
| License             | No access or use restrictions according to the NCEI ERDDAP metadata, with a disclaimer.       |
| Access              | HTTP text file                                                                                |
| Download URL        | https://www.ncei.noaa.gov/pub/data/cmb/ersst/v5/index/ersst.v5.el_nino.dat                    |
| Format              | Six-column whitespace-delimited text: year, month, NINO3, NINO4, NINO3.4, NINO1.2             |
| Authentication      | none                                                                                          |

Notes:

- The published file is the small NCEI index, not the 2° grid. Its columns are
  NINO3, NINO4, NINO3.4 and NINO1.2; the module publishes them as
  `nino3_anomaly`, `nino4_anomaly`, `nino34_anomaly` and `nino12_anomaly`.
- The NCEI index supplies one row per month and does not document a
  missing-value token. A month is accepted only when all four finite anomalies
  are present.
- Event labels use the inclusive ENFEN Technical Note 01-2024 chronology:
  1982-07–1983-11, 1997-04–1998-08 and 2017-01–2017-04. This is computed
  metadata; it is not an additional anomaly.
- The anomalies are ERSSTv5 values on the 1971–2000 climatology. They are not
  ONI or ICEN values.
- Citation: Huang et al. (2017), NOAA NCEI, DOI 10.7289/V5T72FNM. Accessed
  2026-10-02.

### enfen-textos

Reviewed on 2026-12-26.
[Official page](https://enfen.imarpe.gob.pe/comunicados/).

| Field               | Value                                                                               |
| ------------------- | ----------------------------------------------------------------------------------- |
| Institution         | Comisión Multisectorial ENFEN                                                       |
| Product             | Comunicados Oficiales ENFEN: texto completo                                         |
| Variable            | Texto de los comunicados sobre El Niño Costero                                      |
| Unit                | Texto                                                                               |
| Data type           | official                                                                            |
| Update              | daily                                                                               |
| Spatial resolution  | Costa del Perú                                                                      |
| Temporal resolution | Por comunicado, cada dos semanas aproximadamente                                    |
| History             | The feed goes back to at least 2019. The pipeline keeps the texts since 2026-01-01. |
| Cadence             | Irregular, about every two weeks. Checked daily.                                    |
| Access              | RSS feed with the full communiqué text                                              |
| Download URL        | https://enfen.imarpe.gob.pe/download-category/comunicados/feed/                     |
| Format              | RSS 2.0 with `content:encoded` HTML; 10 items per page                              |
| Authentication      | none                                                                                |

Notes:

- It is the same feed as `enfen-communique`, read page by page with `?paged=N`
  until an item is older than 2026-01-01.
- `paragraphs` holds the text of each paragraph and list item in order, without
  markup. Nothing is summarized or corrected.
- ENFEN can edit a communiqué after it publishes it. The file has the text of
  the last run, and the history of the `data` branch has the earlier ones.

### senamhi-rios-alerta

Reviewed on 2026-12-26. [Official page](https://idesep.senamhi.gob.pe/).

| Field               | Value                                                                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Institution         | Servicio Nacional de Meteorología e Hidrología del Perú (SENAMHI)                                                                                                |
| Product             | Estaciones hidrológicas de monitoreo y avisos hidrológicos                                                                                                       |
| Variable            | Nivel de alerta de los ríos y avisos hidrológicos vigentes                                                                                                       |
| Unit                | Nivel de alerta, de 0 a 3                                                                                                                                        |
| Data type           | official                                                                                                                                                         |
| Update              | daily                                                                                                                                                            |
| Spatial resolution  | Punto de estación                                                                                                                                                |
| Temporal resolution | Una lectura por día                                                                                                                                              |
| Cadence             | The service updates the gauges through the day. The pipeline reads it once a day.                                                                                |
| License             | The service declares no fees and no access constraints.                                                                                                          |
| Access              | WFS 2.0.0 map service                                                                                                                                            |
| Download URL        | https://idesep.senamhi.gob.pe/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&typeNames=g_dbphisis:estaciones_monitoreo |
| Format              | GeoJSON                                                                                                                                                          |
| Authentication      | none                                                                                                                                                             |

Notes:

- The layer `estaciones_monitoreo` has the current level of each gauge and
  `aviso_hidro_pub` the warnings in force. A warning belongs to the gauge with
  the same code.
- Level 0 is normal, 1 yellow, 2 orange and 3 red. SENAMHI assigns the levels.
- The service gives level 0 to a gauge with no `fecha_hora`. The pipeline
  publishes that level as `null`, because the gauge has no reading.
- Neither layer has the flow in m³/s.
- The service keeps no past levels. The history of the `data` branch has one
  reading per day, so it misses an alert that starts and ends between two
  readings.
- `fecha_hora` is in UTC. `observed_at` and `issued_at` keep it.

### senamhi-caudal-tumbes

Reviewed on 2026-12-26.
[Official page](https://doi.org/10.5281/zenodo.21195425).

| Field               | Value                                                             |
| ------------------- | ----------------------------------------------------------------- |
| Institution         | Servicio Nacional de Meteorología e Hidrología del Perú (SENAMHI) |
| Product             | CAMELS-PE: caudal diario de la estación El Tigre                  |
| Variable            | Caudal diario del río Tumbes                                      |
| Unit                | m³/s                                                              |
| Data type           | observed                                                          |
| Update              | manual                                                            |
| Spatial resolution  | Estación El Tigre, Tumbes                                         |
| Temporal resolution | Diaria                                                            |
| History             | From January 1981 to December 2025, with gaps                     |
| License             | CC BY 4.0                                                         |
| Access              | Zenodo dataset                                                    |
| Download URL        | https://doi.org/10.5281/zenodo.21195425                           |
| Format              | CSV per catchment                                                 |
| Authentication      | none                                                              |

Notes:

- The snapshot holds the column `flow_obs` of gauge `PE_4724A3F6`, in mm/day,
  and its catchment area of 4 733.6 km².
- Computed: `flow_m3s` is the depth times the area over the seconds of a day,
  rounded to one decimal. Each record is a season from 1 July to 30 June, with
  one value per day.
- A day without a measurement is `null`.

### mef-gasto-fen

Reviewed on 2026-12-26. [Official page](https://datosabiertos.mef.gob.pe/).

| Field               | Value                                                                             |
| ------------------- | --------------------------------------------------------------------------------- |
| Institution         | Ministerio de Economía y Finanzas (MEF)                                           |
| Product             | Gasto en emergencias por el Fenómeno El Niño                                      |
| Variable            | Presupuesto y gasto público en emergencias por El Niño                            |
| Unit                | S/                                                                                |
| Data type           | official                                                                          |
| Update              | daily                                                                             |
| Spatial resolution  | Nacional, por entidad                                                             |
| Temporal resolution | Acumulado del año fiscal                                                          |
| History             | One file per fiscal year since 2023. The file of 2025 has no rows.                |
| Cadence             | MEF rewrites the file of the current year, with no fixed day. Checked daily.      |
| Access              | HTTP CSV file per year                                                            |
| Download URL        | https://fs.datosabiertos.mef.gob.pe/datastorefiles/2026-Gasto-Emergencias-FEN.csv |
| Format              | CSV, UTF-8, 46 columns                                                            |
| Authentication      | none                                                                              |

Notes:

- The URL differs between years only in the year. MEF rewrites each file in
  place, so an earlier reading exists only in the history of the `data` branch.
- Computed: the rows are added up by decree, programme, activity and entity.
  `start` is the publication date of the decree and `as_of` the day MEF last
  changed the file.
- `budget` is `MARCO_PRESUPUESTAL`, `certified` is `MONTO_CERTIFICADO`,
  `committed` is `MONTO_COMPROMETIDO_ANUAL` and `spent` is `MONTO_DEVENGADO`. A
  negative budget is money that a decree moved out of an entity.
- The totals of 2023 and 2026 are not comparable. The file of 2023 holds the
  rain emergency of that year, local and regional governments and the air fleet.
  The file of 2026 holds only the national government and the coming El Niño.
