import json
from datetime import UTC, date, datetime
from pathlib import Path

import pytest
from upstream import serve

from wawapacha_pipeline import contract
from wawapacha_pipeline.contract import ValidationError
from wawapacha_pipeline.sources import senamhi_rios_alerta as rios

SAMPLES = Path(__file__).parent / "samples"
# Three gauges the service returned on 2026-12-26: El Tigre with a warning, one
# without, and Puente Azángaro, which has no reading. And the one warning of El Tigre.
GAUGES = (SAMPLES / "senamhi_estaciones_monitoreo.json").read_bytes()
WARNINGS = (SAMPLES / "senamhi_aviso_hidro_pub.json").read_bytes()
DAY = date(2026, 12, 26)


def edit(layer: bytes, change) -> bytes:
    collection = json.loads(layer)
    change(collection)
    return json.dumps(collection).encode()


def test_publishes_the_gauges_with_their_warnings(monkeypatch, tmp_path):
    monkeypatch.setattr(contract, "DATA_DIR", tmp_path)
    files = {
        "/ows?typeName=estaciones_monitoreo": GAUGES,
        "/ows?typeName=aviso_hidro_pub": WARNINGS,
    }
    with serve(files) as site:
        monkeypatch.setattr(rios, "URL", f"{site}/ows?typeName=estaciones_monitoreo")
        count, path = rios.run(datetime(2026, 12, 26, 14, tzinfo=UTC))

    records = {
        record["code"]: record
        for record in json.loads(path.read_text("utf-8"))["records"]
    }
    assert count == 3
    tigre = records["4724A3F6"]
    assert (tigre["start"], tigre["observed_at"], tigre["level"]) == (
        "2026-12-26",
        "2026-12-26T04:00:00+00:00",
        1,
    )
    assert [warning["number"] for warning in tigre["warnings"]] == [1969]
    assert records["105136"]["warnings"] == []


def test_a_gauge_without_a_reading_has_no_level():
    silent = next(r for r in rios.parse(GAUGES, WARNINGS, DAY) if r["code"] == "270202")

    assert (silent["observed_at"], silent["level"]) == (None, None)


def no_gauge(collection):
    collection |= {"features": [], "totalFeatures": 0}


def one_page_of_two(collection):
    collection["totalFeatures"] += 1


def unknown_level(collection):
    collection["features"][0]["properties"]["nivel"] = 4


def unknown_gauge(collection):
    collection["features"][0]["id"] = "aviso_hidro_pub.NUEVA"


@pytest.mark.parametrize(
    ("gauges", "warnings", "message"),
    [
        (edit(GAUGES, no_gauge), WARNINGS, "lists no gauge"),
        (edit(GAUGES, one_page_of_two), WARNINGS, "3 of 4 features"),
        (edit(GAUGES, unknown_level), WARNINGS, "unknown alert level 4"),
        (GAUGES, edit(WARNINGS, unknown_gauge), "unknown gauges"),
        (b"<ServiceException/>", WARNINGS, "not a feature collection"),
    ],
)
def test_rejects_an_answer_it_cannot_trust(gauges, warnings, message):
    with pytest.raises(ValidationError, match=message):
        rios.parse(gauges, warnings, DAY)
