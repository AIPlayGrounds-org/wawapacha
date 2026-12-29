import json
import os
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

from wawapacha_pipeline import cli, registry
from wawapacha_pipeline.contract import validate

PIPELINE_DIR = Path(__file__).parents[1]


def scheduled_ids(*updates: str) -> list[str]:
    sources = registry.load()
    return [i for i in cli.SOURCES if sources[i]["update"] in updates]


def write_published_data(path, ingestion_time: str) -> None:
    # The record serves sources with their own stale_reason: a communiqué due that day.
    record = {"number": 1, "year": 2026, "end": ingestion_time[:10]}
    path.write_text(
        json.dumps({"ingestion_time": ingestion_time, "records": [record]}),
        encoding="utf-8",
    )


def test_freshness_uses_a_source_rule_instead_of_the_cadence(tmp_path):
    path = tmp_path / "enfen-communique.json"
    write_published_data(path, "2026-10-01T12:00:00+00:00")

    # 48 hours is within the daily tolerance, but the communiqué was due on 2026-10-01.
    issues = cli.freshness_issues(datetime(2026, 10, 3, 12, tzinfo=UTC), tmp_path)

    assert "due 2026-10-01" in issues["enfen-communique"]


def test_due_selection_uses_the_registry_update_schedule(tmp_path):
    after_monthly_threshold = datetime(2026, 10, 28, 12, tzinfo=UTC)
    for source_id in cli.SOURCES:
        write_published_data(
            tmp_path / f"{source_id}.json", "2026-10-01T12:00:00+00:00"
        )

    assert cli.due_source_ids(
        datetime(2026, 10, 28, 11, 59, tzinfo=UTC), tmp_path
    ) == scheduled_ids("daily", "weekly")
    assert cli.due_source_ids(after_monthly_threshold, tmp_path) == scheduled_ids(
        "daily", "weekly", "monthly"
    )
    assert cli.due_source_ids(
        datetime(2026, 11, 1, tzinfo=UTC), tmp_path
    ) == scheduled_ids("daily", "weekly", "monthly")
    assert cli.due_source_ids(datetime(2026, 10, 1, 13, tzinfo=UTC), tmp_path) == []


def test_due_selector_handles_every_automatable_registry_cadence(tmp_path):
    for source_id in cli.SOURCES:
        write_published_data(
            tmp_path / f"{source_id}.json", "2026-10-01T12:00:00+00:00"
        )

    expected = [
        source_id
        for source_id, entry in registry.load().items()
        if entry["verdict"] == "automatable" and entry["update"] != "manual"
    ]

    assert (
        cli.due_source_ids(datetime(2026, 10, 28, 12, tzinfo=UTC), tmp_path) == expected
    )


def test_due_thresholds_have_a_cron_safety_margin():
    ingestion = datetime(2026, 10, 1, 12, tzinfo=UTC)

    assert not cli._is_due("daily", ingestion, datetime(2026, 10, 2, 7, 59, tzinfo=UTC))
    assert cli._is_due("daily", ingestion, datetime(2026, 10, 2, 8, tzinfo=UTC))
    assert not cli._is_due(
        "weekly", ingestion, datetime(2026, 10, 7, 11, 59, tzinfo=UTC)
    )
    assert cli._is_due("weekly", ingestion, datetime(2026, 10, 7, 12, tzinfo=UTC))
    assert not cli._is_due(
        "monthly", ingestion, datetime(2026, 10, 28, 11, 59, tzinfo=UTC)
    )
    assert cli._is_due("monthly", ingestion, datetime(2026, 10, 28, 12, tzinfo=UTC))
    assert not cli._is_due("manual", ingestion, datetime(2030, 1, 1, tzinfo=UTC))


def test_due_selection_includes_missing_data_and_excludes_manual_sources(tmp_path):
    assert cli.due_source_ids(
        datetime(2026, 10, 2, tzinfo=UTC), tmp_path
    ) == scheduled_ids("daily", "weekly", "monthly")


def test_due_command_prints_one_source_per_line(tmp_path, monkeypatch, capsys):
    monkeypatch.setattr(cli, "DATA_DIR", tmp_path)

    assert cli.main(["due", "--as-of", "2026-10-02T00:00:00+00:00"]) == 0
    assert capsys.readouterr().out == "".join(
        f"{i}\n" for i in scheduled_ids("daily", "weekly", "monthly")
    )


def test_due_command_honours_an_explicit_data_dir(tmp_path, capsys):
    for source_id in cli.SOURCES:
        write_published_data(
            tmp_path / f"{source_id}.json", "2026-10-01T12:00:00+00:00"
        )

    assert (
        cli.main(
            [
                "due",
                "--data-dir",
                str(tmp_path),
                "--as-of",
                "2026-10-28T12:00:00+00:00",
            ]
        )
        == 0
    )
    assert capsys.readouterr().out == "".join(
        f"{i}\n" for i in scheduled_ids("daily", "weekly", "monthly")
    )


@pytest.mark.parametrize(
    ("update", "tolerance"),
    [
        ("daily", timedelta(hours=52)),
        ("weekly", timedelta(days=15)),
        ("monthly", timedelta(days=63)),
    ],
)
def test_freshness_tolerance_is_independent_from_due_threshold(
    update, tolerance, tmp_path, monkeypatch
):
    now = datetime(2026, 10, 4, 12, tzinfo=UTC)
    sources = registry.load().copy()
    source_id = "noaa-oisst"
    sources[source_id] = {**sources[source_id], "update": update}
    monkeypatch.setattr(registry, "load", lambda: sources)
    for candidate in cli.SOURCES:
        write_published_data(tmp_path / f"{candidate}.json", now.isoformat())

    write_published_data(tmp_path / f"{source_id}.json", (now - tolerance).isoformat())
    assert source_id not in cli.freshness_issues(now, tmp_path)

    write_published_data(
        tmp_path / f"{source_id}.json",
        (now - tolerance - timedelta(seconds=1)).isoformat(),
    )
    assert cli.freshness_issues(now, tmp_path)[source_id].startswith("last update")


def test_freshness_reports_stale_missing_and_invalid_data(tmp_path):
    write_published_data(
        tmp_path / "noaa-cpc-nino-weekly.json", "2026-09-19T11:59:59+00:00"
    )
    issues = cli.freshness_issues(datetime(2026, 10, 4, 12, tzinfo=UTC), tmp_path)

    assert issues["noaa-cpc-nino-weekly"].startswith("last update")
    assert issues["noaa-cpc-oni"].startswith("missing or invalid")
    assert issues["noaa-oisst"].startswith("missing or invalid")


def test_freshness_tsv_prints_one_stale_source_per_line(tmp_path, capsys):
    for source_id in cli.SOURCES:
        write_published_data(
            tmp_path / f"{source_id}.json", "2026-10-04T00:00:00+00:00"
        )
    write_published_data(tmp_path / "chirps.json", "2026-10-02T07:59:59+00:00")
    argv = ["freshness", "--data-dir", str(tmp_path), "--format", "tsv"]

    assert cli.main([*argv, "--as-of", "2026-10-04T12:00:00+00:00"]) == 1
    lines = capsys.readouterr().out.splitlines()
    assert [line.split("\t")[0] for line in lines] == ["chirps"]
    assert lines[0].split("\t")[1].startswith("last update 2026-10-02")

    assert cli.main([*argv, "--as-of", "2026-10-04T01:00:00+00:00"]) == 0
    assert capsys.readouterr().out == ""


def test_freshness_command_returns_failure_with_visible_errors(tmp_path, capsys):
    write_published_data(
        tmp_path / "noaa-cpc-nino-weekly.json", "2026-09-19T11:59:59+00:00"
    )

    assert (
        cli.main(
            [
                "freshness",
                "--data-dir",
                str(tmp_path),
                "--as-of",
                "2026-10-04T12:00:00+00:00",
            ]
        )
        == 1
    )
    assert "data freshness" in capsys.readouterr().err


def test_run_publishes_the_manual_senamhi_snapshot(tmp_path):
    result = subprocess.run(
        [sys.executable, "-m", "wawapacha_pipeline", "run", "senamhi-estaciones"],
        cwd=PIPELINE_DIR,
        env=os.environ | {"WAWAPACHA_DATA_DIR": str(tmp_path)},
        capture_output=True,
        text=True,
        encoding="utf-8",
    )

    assert result.returncode == 0, result.stderr
    published = json.loads(
        (tmp_path / "senamhi-estaciones.json").read_text(encoding="utf-8")
    )
    validate(published)
    assert published["id"] == "senamhi-estaciones"
    assert published["ingestion_time"] == "2026-10-04T00:00:00+00:00"
    assert f"Published senamhi-estaciones: {len(published['records'])} records" in (
        result.stdout
    )


def test_snapshot_sources_are_never_due(tmp_path):
    assert "senamhi-estaciones" in cli.SNAPSHOTS
    assert "senamhi-estaciones" not in cli.due_source_ids(
        datetime(2030, 1, 1, tzinfo=UTC), tmp_path
    )


def test_recent_ingestion_cannot_hide_old_rainfall(tmp_path):
    path = tmp_path / "chirps.json"
    path.write_text(
        json.dumps(
            {
                "ingestion_time": "2026-12-29T00:00:00+00:00",
                "records": [{"end": "2026-12-15"}],
            }
        )
    )
    issues = cli.freshness_issues(datetime(2026, 12, 29, tzinfo=UTC), tmp_path)
    assert issues["chirps"] == "last rainfall observation 2026-12-15"
