"""Daily flow of the river Tumbes at El Tigre since 1981. Its provenance is in sources.toml.

The input is a checked-in copy of one gauge of CAMELS-PE. The dataset stores the
flow as a depth over the catchment, in mm/day; this module returns it to m³/s.
"""

import gzip
import json
import math
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

from wawapacha_pipeline import registry
from wawapacha_pipeline.contract import REPO_ROOT, ValidationError, publish

# Increment this when the source logic changes.
VERSION = "0.1.0"

ID = "senamhi-caudal-tumbes"
SOURCE = registry.get(ID)
INPUT_DIRECTORY = REPO_ROOT / "pipeline" / "inputs"

SECONDS_PER_DAY = 86_400
# 1 mm over 1 km² is 1 000 m³.
CUBIC_METRES_PER_MM_KM2 = 1_000


def input_path() -> Path:
    candidates = sorted(INPUT_DIRECTORY.glob(f"{ID}-*.json.gz"))
    if not candidates:
        raise ValidationError(f"There is no {ID}-*.json.gz in {INPUT_DIRECTORY}.")
    return candidates[-1]


def load_snapshot(path: Path | None = None) -> dict:
    """Read the checked-in snapshot. It makes no network request."""
    path = path or input_path()
    try:
        with gzip.open(path, "rt", encoding="utf-8") as stream:
            return json.load(stream)
    except (OSError, ValueError) as error:
        raise ValidationError(f"Could not read {path}: {error}.") from None


def run() -> tuple[int, Path]:
    """Return the record count and the path of the published JSON."""
    snapshot = load_snapshot()
    records = parse(snapshot)
    return len(records), publish(build(records, snapshot))


def parse(snapshot: dict) -> list[dict]:
    """Return one record per July-to-June season that has at least one value."""
    flow = daily_flow(snapshot)
    first, last = min(flow), max(flow)

    records = []
    for year in range(first.year - 1, last.year + 1):
        season_start, next_start = date(year, 7, 1), date(year + 1, 7, 1)
        days = (next_start - season_start).days
        values = [flow.get(season_start + timedelta(days=n)) for n in range(days)]
        if any(value is not None for value in values):
            records.append({"start": season_start.isoformat(), "flow_m3s": values})
    if not records:
        raise ValidationError("The snapshot has no flow value.")
    return records


def daily_flow(snapshot: dict) -> dict[date, float | None]:
    try:
        first_day = date.fromisoformat(snapshot["start"])
        area_km2 = float(snapshot["area_km2"])
        depths = snapshot["flow_mm_day"]
    except (KeyError, TypeError, ValueError) as error:
        raise ValidationError(f"The snapshot is incomplete: {error!r}.") from None
    if not area_km2 > 0 or not depths:
        raise ValidationError("The snapshot needs a catchment area and daily values.")

    to_flow = area_km2 * CUBIC_METRES_PER_MM_KM2 / SECONDS_PER_DAY
    flow = {}
    for position, depth in enumerate(depths):
        day = first_day + timedelta(days=position)
        if depth is not None and not (math.isfinite(depth) and depth >= 0):
            raise ValidationError(f"{day}: impossible flow {depth!r}.")
        flow[day] = None if depth is None else round(depth * to_flow, 1)
    return flow


def build(records: list[dict], snapshot: dict) -> dict:
    """Add the provenance the registry declares. The ingestion time is the day of the snapshot."""
    taken = datetime.fromisoformat(snapshot["taken"]).replace(tzinfo=UTC)
    return {
        "id": ID,
        "source": {
            "institution": SOURCE["institution"],
            "product": SOURCE["product"],
            "url": SOURCE["access"]["url"],
        },
        "variable": SOURCE["variable"],
        "unit": SOURCE["unit"],
        "data_type": SOURCE["data_type"],
        "spatial_resolution": SOURCE["spatial_resolution"],
        "temporal_resolution": SOURCE["temporal_resolution"],
        "ingestion_time": taken.isoformat(timespec="seconds"),
        "processing_version": VERSION,
        "records": records,
    }
