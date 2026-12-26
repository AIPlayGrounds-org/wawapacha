"""Copy the Tumbes gauge of an extracted CAMELS-PE download into pipeline/inputs/.

snapshot_caudal_tumbes.py CAMELS_DIR TAKEN, where TAKEN is the day of the download.
"""

import csv
import gzip
import json
import sys
from datetime import date, timedelta
from pathlib import Path

from wawapacha_pipeline.sources.senamhi_caudal_tumbes import ID, INPUT_DIRECTORY

DOI = "10.5281/zenodo.21195425"
GAUGE = "PE_4724A3F6"
MISSING = {"", "NA", "nan", "NaN"}


def read_rows(path: Path) -> list[dict]:
    with open(path, encoding="utf-8-sig") as stream:
        return list(csv.DictReader(stream))


def read_area(camels: Path) -> float:
    rows = read_rows(camels / "02_attributes" / "topographic_attributes.csv")
    gauge = next(row for row in rows if row["gauge_id"] == GAUGE)
    return float(next(value for name, value in gauge.items() if "area" in name.lower()))


def read_flow(camels: Path) -> tuple[date, list[float | None]]:
    """Return the first day and one value per day."""
    rows = read_rows(camels / "03_timeseries" / "by_catchment" / f"{GAUGE}.csv")
    days = [date.fromisoformat(row["date"][:10]) for row in rows]
    if any(day != days[0] + timedelta(days=n) for n, day in enumerate(days)):
        raise SystemExit("The series skips a day.")
    values = [row["flow_obs"] for row in rows]
    return days[0], [None if value in MISSING else float(value) for value in values]


def main(camels: Path, taken: date) -> None:
    start, flow = read_flow(camels)
    snapshot = {
        "taken": taken.isoformat(),
        "doi": DOI,
        "gauge": GAUGE,
        "area_km2": read_area(camels),
        "start": start.isoformat(),
        "flow_mm_day": flow,
    }

    output = INPUT_DIRECTORY / f"{ID}-{taken}.json.gz"
    # A fixed time keeps the file the same when its content is.
    output.write_bytes(gzip.compress(json.dumps(snapshot).encode(), mtime=0))
    print(f"{output}: {len(flow)} days from {start}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), date.fromisoformat(sys.argv[2]))
