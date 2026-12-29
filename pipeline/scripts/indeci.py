"""Run with uv run scripts/indeci.py WORKBOOK from pipeline/."""

# /// script
# requires-python = ">=3.11"
# dependencies = ["openpyxl==3.1.5"]
# ///

import json
import sys
from pathlib import Path

import openpyxl

MONTHS = (
    "ENERO FEBRERO MARZO ABRIL MAYO JUNIO JULIO AGOSTO SETIEMBRE OCTUBRE NOVIEMBRE DICIEMBRE"
).split()
HAZARDS = {"LLUVIA INTENSA": 0, "INUNDACIÓN": 3}
OUTPUT = Path(__file__).resolve().parents[2] / "web/src/generated/indeci.json"


def aggregate(path: Path):
    workbook = openpyxl.load_workbook(path, read_only=True)
    totals = {}
    for row in workbook.active.iter_rows(min_row=2, max_col=17, values_only=True):
        year, month, department, hazard = row[2], row[3], row[5], row[8]
        if hazard not in HAZARDS:
            continue

        key = f"{department}/{year}-{MONTHS.index(month) + 1:02}"
        counts = totals.setdefault(key, [0] * 6)
        offset = HAZARDS[hazard]
        counts[offset] += 1
        counts[offset + 1] += int(row[16])
        counts[offset + 2] += int(row[15])

    return totals


if __name__ == "__main__":
    OUTPUT.write_text(
        json.dumps(aggregate(Path(sys.argv[1])), ensure_ascii=False, sort_keys=True)
    )
