import json
from datetime import UTC, date, datetime
from pathlib import Path

import pytest
from upstream import serve

from wawapacha_pipeline import contract
from wawapacha_pipeline.contract import ValidationError
from wawapacha_pipeline.sources import mef_gasto_fen as mef

SAMPLES = Path(__file__).parent / "samples"
NOW = datetime(2026, 12, 26, 14, tzinfo=UTC)
CHANGED = date(2026, 12, 23)


def sample(year: int) -> bytes:
    """Rows of the file MEF served on 2026-12-26. The one of 2025 has only its header."""
    return (SAMPLES / f"mef_gasto_fen_{year}.csv").read_bytes()


def run(monkeypatch, data_dir: Path, years: list[int]) -> list[dict]:
    monkeypatch.setattr(contract, "DATA_DIR", data_dir)
    with serve({f"/fen_{year}.csv": sample(year) for year in years}) as site:
        monkeypatch.setattr(mef, "URL", f"{site}/fen_2026.csv")
        _, path = mef.run(NOW)
    return json.loads(path.read_text("utf-8"))["records"]


def test_publishes_every_year_with_the_day_mef_changed_its_file(monkeypatch, tmp_path):
    records = run(monkeypatch, tmp_path, [2023, 2024, 2025, 2026])

    assert {record["year"] for record in records} == {2023, 2024, 2026}
    assert {record["as_of"] for record in records} == {"2026-12-23"}


def test_the_current_year_may_have_no_file_and_a_past_year_may_not(
    monkeypatch, tmp_path
):
    assert run(monkeypatch, tmp_path, [2023, 2024, 2025])

    with pytest.raises(ValidationError, match="2024 is gone"):
        run(monkeypatch, tmp_path, [2023, 2025, 2026])


def test_adds_up_the_rows_of_one_activity_and_keeps_activities_apart():
    water, interventions = (
        record
        for record in mef.parse(sample(2023), 2023, CHANGED)
        if record["entity"] == "M. DE DESARROLLO AGRARIO Y RIEGO"
    )

    assert water["activity"] == "GESTION DE RECURSOS HIDRICOS"
    assert water["budget"] == 3150032.0
    # The sample has two rows of this group.
    assert interventions == {
        "start": "2023-07-27",
        "year": 2023,
        "as_of": "2026-12-23",
        "decree": "D.U. Nº 030-2023 - ART. 2.3",
        "programme": "ASIGNACIONES PRESUPUESTARIAS QUE NO RESULTAN EN PRODUCTOS",
        "activity": "INTERVENCIONES EXTRAORDINARIAS DEL FENOMENO EL NIÑO - FEN",
        "entity": "M. DE DESARROLLO AGRARIO Y RIEGO",
        "budget": 192108.0,
        "certified": 182249.4,
        "committed": 182249.4,
        "spent": 182249.4,
    }


@pytest.mark.parametrize(
    ("old", "new", "message"),
    [
        ("MONTO_DEVENGADO", "DEVENGADO", "missing columns"),
        ("44445500", "s/d", "not an amount"),
        ("27/11/2026", "2026-11-27", "unreadable date"),
    ],
)
def test_rejects_a_file_it_cannot_read(old, new, message):
    text = sample(2026).decode()
    assert old in text

    with pytest.raises(ValidationError, match=message):
        mef.parse(text.replace(old, new).encode(), 2026, CHANGED)


def test_rejects_the_file_of_another_year():
    with pytest.raises(ValidationError, match="belongs to '2023'"):
        mef.parse(sample(2023), 2026, CHANGED)
