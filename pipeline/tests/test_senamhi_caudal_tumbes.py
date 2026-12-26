import json

import pytest

from wawapacha_pipeline import contract
from wawapacha_pipeline.contract import ValidationError
from wawapacha_pipeline.sources import senamhi_caudal_tumbes as caudal

# 86.4 km² turn 1 mm/day into 1 m³/s.
SNAPSHOT = {
    "taken": "2026-12-25",
    "start": "1984-06-30",
    "area_km2": 86.4,
    "flow_mm_day": [10.0, None, 20.0],
}


def test_splits_the_series_into_seasons_and_keeps_its_gaps():
    before, after = caudal.parse(SNAPSHOT)

    assert before["start"] == "1983-07-01"
    # That season has the leap day of 1984.
    assert len(before["flow_m3s"]) == 366
    assert before["flow_m3s"][-1] == 10.0
    assert after["start"] == "1984-07-01"
    assert len(after["flow_m3s"]) == 365
    assert after["flow_m3s"][:3] == [None, 20.0, None]


def test_publishes_the_checked_in_snapshot(monkeypatch, tmp_path):
    monkeypatch.setattr(contract, "DATA_DIR", tmp_path)

    count, path = caudal.run()

    published = json.loads(path.read_text("utf-8"))
    assert count == 46
    assert published["ingestion_time"] == "2026-12-25T00:00:00+00:00"
    # 15 January 1983, the highest day of the dataset.
    season_1982 = next(r for r in published["records"] if r["start"] == "1982-07-01")
    assert season_1982["flow_m3s"][198] == max(
        value for r in published["records"] for value in r["flow_m3s"] if value
    )


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"flow_mm_day": [1.0, -0.1]}, "1984-07-01: impossible flow"),
        ({"flow_mm_day": [None]}, "no flow value"),
        ({"area_km2": 0}, "needs a catchment area"),
        ({"start": None}, "incomplete"),
    ],
)
def test_rejects_an_impossible_snapshot(change, message):
    with pytest.raises(ValidationError, match=message):
        caudal.parse(SNAPSHOT | change)
