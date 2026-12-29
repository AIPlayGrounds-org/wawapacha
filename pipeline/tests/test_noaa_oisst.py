import gzip
import io
import json
import os
import subprocess
import sys
import threading
from datetime import UTC, date, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import h5py
import numpy as np
import pytest

from wawapacha_pipeline import contract, registry
from wawapacha_pipeline.contract import (
    REPO_ROOT,
    Unchanged,
    UpstreamError,
    ValidationError,
    publish,
)
from wawapacha_pipeline.sources import noaa_oisst as oisst

PIPELINE_DIR = Path(__file__).parents[1]
NOTEBOOK = REPO_ROOT / "notebooks" / "noaa_oisst.py"
SAMPLES = Path(__file__).parent / "samples"
# Real copies of what PSL returned on 2026-10-02: SST for 2026-09-30 and 2026-10-01, and the
# climatology for 1 October. The SST for 2025-10-01 is what PSL returned on 2026-11-25.
SST = (SAMPLES / "oisst.sst.day.mean.2026.nc").read_bytes()
SST_2025 = (SAMPLES / "oisst.sst.day.mean.2025.nc").read_bytes()
CLIMATOLOGY = (SAMPLES / "oisst.sst.day.mean.ltm.1991-2020.nc").read_bytes()
NOW = datetime(2026, 10, 2, 12, tzinfo=UTC)

OCEAN = (0.125, 260.125)  # a cell in the open Pacific, in the source's own axes
# Two days of grid. The page loads only its cropped window, so this is a size budget, not a load limit.
LIMIT = 40 * 1024


def cell(nc, day: int, lat: float, lon: float) -> tuple[int, int, int]:
    """The index of a cell in the sst array."""
    return (
        day,
        int(np.flatnonzero(nc.variables["lat"][:] == lat)[0]),
        int(np.flatnonzero(nc.variables["lon"][:] == lon)[0]),
    )


def anomaly_record(sst, climatology) -> dict:
    return oisst.anomaly_record(sst, climatology)


@pytest.fixture
def sst():
    return oisst.read_netcdf(SST)


@pytest.fixture
def climatology():
    return oisst.read_netcdf(CLIMATOLOGY)


def description(end: str) -> str:
    """The part of an NCSS dataset.xml that fetch reads, as PSL wrote it on 2026-11-25."""
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<gridDataset location="/thredds/ncss/grid/Datasets/noaa.oisst.v2.highres/sst.day.mean.2026.nc">'
        f"<TimeSpan><begin>{end[:4]}-01-01T00:00:00Z</begin><end>{end}T00:00:00Z</end></TimeSpan>"
        "</gridDataset>"
    )


class Upstream:
    """A local server that answers like PSL's NCSS, with the sample files, and keeps the requests it got."""

    def __init__(self):
        # A 2025 SST file answers with the 2025 sample; any other year, with the 2026 one.
        self.files = {"sst.2026": SST, "sst.2025": SST_2025, "climatology": CLIMATOLOGY}
        # The last day of each year's SST file. A year not listed answers 404.
        self.ends = {2026: "2026-10-01"}
        self.status = 200
        self.requests = []
        upstream = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                upstream.requests.append(self.path)
                path = urlsplit(self.path).path
                if path.endswith("/dataset.xml"):
                    year = int(path.split("sst.day.mean.")[1][:4])
                    if year not in upstream.ends:
                        self.send_error(404)
                        return
                    body = description(upstream.ends[year]).encode()
                else:
                    if "ltm" in path:
                        kind = "climatology"
                    else:
                        kind = "sst.2025" if ".2025." in path else "sst.2026"
                    body = upstream.files[kind]
                if upstream.status != 200:
                    self.send_error(upstream.status)
                    return
                self.send_response(200)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, *args):
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_port}/thredds/ncss/grid/Datasets/noaa.oisst.v2.highres"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def names(self) -> list[str]:
        return [
            urlsplit(request).path.split("noaa.oisst.v2.highres/")[1]
            for request in self.requests
        ]

    def query(self, number: int) -> dict[str, str]:
        return {
            key: values[0]
            for key, values in parse_qs(urlsplit(self.requests[number]).query).items()
        }


@pytest.fixture
def upstream():
    server = Upstream()
    yield server
    server.server.shutdown()
    server.server.server_close()


def run_cli(upstream: Upstream, data_dir: Path) -> subprocess.CompletedProcess:
    """Run the CLI as in production, reading from `upstream` and publishing to `data_dir`."""
    env = os.environ | {
        "NOAA_OISST_URL": upstream.url,
        "WAWAPACHA_DATA_DIR": str(data_dir),
    }
    return subprocess.run(
        [sys.executable, "-m", "wawapacha_pipeline", "run", "noaa-oisst"],
        cwd=PIPELINE_DIR,
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )


def test_reads_the_real_files(sst, climatology):
    record = anomaly_record(sst, climatology)

    assert record["start"] == record["end"] == "2026-10-01"
    assert len(record["lat"]) == 90 and len(record["lon"]) == 120
    assert (record["lat"][0], record["lat"][-1]) == (-24.75, 19.75)
    assert (record["lon"][0], record["lon"][-1]) == (-119.75, -60.25)
    assert len(record["anomaly"]) == 90 and all(
        len(row) == 120 for row in record["anomaly"]
    )
    assert record["anomaly"][0][:5] == [-0.65, -0.68, -0.67, -0.51, -0.23]
    assert record["anomaly"][45][60] == 5.47


def test_the_grid_matches_an_independent_count_of_the_native_cells(sst, climatology):
    """On 2026-10-01 the scout measured 10,812 missing 0.25° cells, a mean of +2.3352 °C and a range of -1.95 to +7.786 °C."""
    lat_index, _ = oisst.axis(sst, "lat", oisst.SOUTH, oisst.NORTH)
    lon_index, _ = oisst.axis(sst, "lon", oisst.WEST, oisst.EAST)
    today = oisst.cells(sst, 1, lat_index, lon_index)
    normal = oisst.cells(climatology, 0, lat_index, lon_index)
    anomalies = (today - normal)[~np.isnan(today - normal)]

    assert today.size - anomalies.size == 10812
    assert anomalies.mean() == pytest.approx(2.3352, abs=1e-3)
    assert (anomalies.min(), anomalies.max()) == pytest.approx((-1.95, 7.786), abs=1e-3)


def test_land_is_null_and_ocean_has_a_value(sst, climatology):
    record = anomaly_record(sst, climatology)
    row, column = (record["lat"].index(-10.25), record["lon"].index(-75.25))

    assert record["anomaly"][row][column] is None
    assert (
        record["anomaly"][record["lat"].index(-0.25)][record["lon"].index(-100.25)]
        is not None
    )
    assert sum(value is None for line in record["anomaly"] for value in line) == 2594


def test_the_file_has_cells_outside_the_box_that_are_dropped(sst):
    assert len(sst.variables["lat"][:]) == 181 and len(sst.variables["lon"][:]) == 241

    assert len(oisst.axis(sst, "lat", oisst.SOUTH, oisst.NORTH)[0]) == 180
    assert len(oisst.axis(sst, "lon", oisst.WEST, oisst.EAST)[0]) == 240


def test_block_means_ignore_missing_cells():
    nan = float("nan")

    grid = oisst.block_means(np.array([[1.0, 3.0, nan, nan], [nan, nan, nan, nan]]))

    assert grid == [[2.0, None]]


def test_block_means_are_rounded_to_two_decimals_and_never_negative_zero():
    nan = float("nan")

    grid = oisst.block_means(
        np.array([[0.123, 0.123, -0.001, nan], [0.124, 0.123, nan, nan]])
    )

    assert grid == [[0.12, 0.0]]
    assert str(grid[0][1]) == "0.0"


def test_a_missing_value_in_either_file_gives_null(sst, climatology):
    sst.variables["sst"][cell(sst, 1, *OCEAN)] = np.nan
    climatology.variables["sst"][cell(climatology, 0, 0.125, 260.375)] = np.nan

    kept = [
        float(sst.variables["sst"][cell(sst, 1, 0.375, lon)])
        - float(climatology.variables["sst"][cell(climatology, 0, 0.375, lon)])
        for lon in (260.125, 260.375)
    ]

    record = anomaly_record(sst, climatology)

    # The 2 × 2 block of lat 0.25, lon -99.75 has two missing cells: it is the mean of the other two.
    assert record["anomaly"][record["lat"].index(0.25)][
        record["lon"].index(-99.75)
    ] == round(sum(kept) / 2, 2)


def test_a_fill_value_counts_as_missing(sst, climatology):
    fill = sst.variables["sst"].missing_value
    for lat in (0.125, 0.375):
        for lon in (260.125, 260.375):
            sst.variables["sst"][cell(sst, 1, lat, lon)] = fill

    record = anomaly_record(sst, climatology)

    assert (
        record["anomaly"][record["lat"].index(0.25)][record["lon"].index(-99.75)]
        is None
    )


def test_rejects_a_file_that_is_not_netcdf():
    with pytest.raises(ValidationError, match="not a complete NetCDF classic file"):
        oisst.read_netcdf(b"<html>Service unavailable</html>")


def test_rejects_a_truncated_file():
    with pytest.raises(ValidationError, match="not a complete NetCDF classic file"):
        oisst.read_netcdf(SST[:100_000])


def test_rejects_a_missing_variable(sst, climatology):
    del sst.variables["sst"]

    with pytest.raises(ValidationError, match="no variable 'sst'"):
        anomaly_record(sst, climatology)


def test_rejects_other_units(sst, climatology):
    sst.variables["sst"].units = b"degF"

    with pytest.raises(ValidationError, match="degC"):
        anomaly_record(sst, climatology)


def test_rejects_a_changed_grid(sst, climatology):
    sst.variables["lon"][100] += 0.25

    with pytest.raises(ValidationError, match="lon is not the expected grid"):
        anomaly_record(sst, climatology)


def test_rejects_climatology_on_another_grid(sst, climatology):
    climatology.variables["lat"][100] += 0.25

    with pytest.raises(ValidationError, match="lat is not the expected grid"):
        anomaly_record(sst, climatology)


@pytest.mark.parametrize("actual_range", [None, np.array([])], ids=["missing", "empty"])
def test_rejects_a_climatology_without_an_actual_range(sst, climatology, actual_range):
    climatology.variables["time"].actual_range = actual_range

    with pytest.raises(ValidationError, match="not the one for"):
        anomaly_record(sst, climatology)


def test_rejects_days_with_a_gap(sst, climatology):
    sst.variables["time"][1] += 1

    with pytest.raises(ValidationError, match="not consecutive"):
        anomaly_record(sst, climatology)


def test_rejects_a_duplicated_day(sst, climatology):
    sst.variables["time"][1] = sst.variables["time"][0]

    with pytest.raises(ValidationError, match="not consecutive"):
        anomaly_record(sst, climatology)


def test_rejects_days_out_of_order(sst, climatology):
    sst.variables["time"][:] = sst.variables["time"][::-1].copy()

    with pytest.raises(ValidationError, match="not consecutive"):
        anomaly_record(sst, climatology)


def test_rejects_other_time_units(sst, climatology):
    sst.variables["time"].units = b"hours since 1800-01-01 00:00:00"

    with pytest.raises(ValidationError, match="Unexpected time units"):
        anomaly_record(sst, climatology)


def test_rejects_a_climatology_of_another_day(sst, climatology):
    climatology.variables["time"][0] += 1

    with pytest.raises(ValidationError, match="climatology is not the one for 10-01"):
        anomaly_record(sst, climatology)


def test_the_climatology_day_is_placed_from_the_first_day_of_the_file(climatology):
    oisst.check_climatology_day(climatology, date(2026, 10, 1))
    with pytest.raises(ValidationError):
        oisst.check_climatology_day(climatology, date(2026, 10, 2))


def test_29_february_uses_the_climatology_of_28_february(climatology):
    first = climatology.variables["time"].actual_range[0]
    climatology.variables["time"][0] = first + 31 + 27

    oisst.check_climatology_day(climatology, date(2028, 2, 29))
    oisst.check_climatology_day(climatology, date(2026, 2, 28))
    with pytest.raises(ValidationError):
        oisst.check_climatology_day(climatology, date(2026, 3, 1))


def test_rejects_an_sst_out_of_range(sst, climatology):
    sst.variables["sst"][cell(sst, 1, *OCEAN)] = 50.0

    with pytest.raises(
        ValidationError, match=r"SST out of range at lat 0.125, lon -99.875 \(50.0 °C\)"
    ):
        anomaly_record(sst, climatology)


def test_rejects_a_climatology_out_of_range(sst, climatology):
    climatology.variables["sst"][cell(climatology, 0, *OCEAN)] = -20.0

    with pytest.raises(ValidationError, match="Climatology out of range"):
        anomaly_record(sst, climatology)


def test_rejects_an_anomaly_out_of_range(sst, climatology):
    sst.variables["sst"][cell(sst, 1, *OCEAN)] = 34.0
    climatology.variables["sst"][cell(climatology, 0, *OCEAN)] = 20.0

    with pytest.raises(ValidationError, match="Anomaly out of range"):
        anomaly_record(sst, climatology)


def test_rejects_a_grid_with_almost_no_values(sst, climatology):
    sst.variables["sst"][:] = np.nan

    with pytest.raises(ValidationError, match="Only 0 of 10800 cells have a value"):
        anomaly_record(sst, climatology)


def assert_matches_registry(dataset: dict) -> None:
    entry = registry.get(dataset["id"])

    assert dataset["source"] == {
        "institution": entry["institution"],
        "product": entry["product"],
        "url": entry["access"]["url"],
    }
    assert dataset["variable"] == entry["variable"]
    assert dataset["unit"] == entry["unit"]
    assert dataset["data_type"] == entry["data_type"]
    assert dataset["spatial_resolution"] == entry["spatial_resolution"]
    assert dataset["temporal_resolution"] == entry["temporal_resolution"]
    assert dataset["reference_period"] == entry["reference_period"]


def test_build_adds_provenance_metadata():
    dataset = oisst.build(oisst.parse(SST, SST_2025, CLIMATOLOGY), NOW)

    assert dataset["id"] == "noaa-oisst"
    assert dataset["ingestion_time"] == "2026-10-02T12:00:00+00:00"
    assert dataset["processing_version"] == oisst.VERSION
    assert [record["start"] for record in dataset["records"]] == [
        "2026-10-01",
        "2025-10-01",
    ]
    assert_matches_registry(dataset)


def test_the_day_a_year_before_reads_its_own_file_against_the_same_climatology(
    climatology,
):
    """An independent read of one open-ocean block of 2025-10-01: its SST minus the climatology."""
    earlier = oisst.read_netcdf(SST_2025)
    record = oisst.parse(SST, SST_2025, CLIMATOLOGY)[1]
    row = record["lat"].index(0.25)
    column = record["lon"].index(-99.75)
    block = [
        earlier.variables["sst"][cell(earlier, 0, a, b)]
        - climatology.variables["sst"][cell(climatology, 0, a, b)]
        for a in (0.125, 0.375)
        for b in (260.125, 260.375)
    ]

    assert record["start"] == record["end"] == "2025-10-01"
    assert record["anomaly"][row][column] == round(float(np.mean(block)), 2)


def test_rejects_a_year_before_that_is_another_day():
    with pytest.raises(
        ValidationError, match="a year before 2026-10-01 is for 2026-10-01"
    ):
        oisst.parse(SST, SST, CLIMATOLOGY)


@pytest.mark.parametrize(
    ("day", "earlier"),
    [
        (date(2026, 10, 1), date(2025, 10, 1)),
        (date(2028, 2, 29), date(2027, 2, 28)),
        (date(2027, 3, 1), date(2026, 3, 1)),
    ],
)
def test_a_year_before_keeps_the_day_and_turns_29_february_into_28(day, earlier):
    assert oisst.a_year_before(day) == earlier


def test_publish_writes_the_json_under_the_size_limit(tmp_path):
    dataset = oisst.build(oisst.parse(SST, SST_2025, CLIMATOLOGY), NOW)

    path = publish(dataset, tmp_path)

    assert json.loads(path.read_text(encoding="utf-8")) == dataset
    assert len(gzip.compress(path.read_bytes())) < LIMIT


@pytest.mark.parametrize(
    ("change", "where"),
    [
        (lambda record: record.pop("lat"), "lat"),
        (lambda record: record["anomaly"][0].__setitem__(0, "warm"), "anomaly/0/0"),
        (lambda record: record.update(start="2026-10"), "start"),
        (lambda record: record["lon"].__setitem__(0, 240.25), "lon/0"),
        (lambda record: record["anomaly"].pop(), "anomaly"),
        (lambda record: record["anomaly"][0].pop(), "anomaly/0"),
    ],
    ids=[
        "no-lat",
        "text-cell",
        "month-instead-of-day",
        "longitude-in-0-360",
        "missing-row",
        "short-row",
    ],
)
def test_publish_rejects_a_grid_that_breaks_the_grid_schema(tmp_path, change, where):
    dataset = oisst.build(oisst.parse(SST, SST_2025, CLIMATOLOGY), NOW)
    change(dataset["records"][0])

    with pytest.raises(ValidationError, match=where):
        publish(dataset, tmp_path)

    assert list(tmp_path.iterdir()) == []


@pytest.fixture
def data_dir(tmp_path, monkeypatch):
    """An empty published-data folder, so fetch finds no published day."""
    monkeypatch.setattr(contract, "DATA_DIR", tmp_path)
    return tmp_path


def publish_day(data_dir: Path, day: str, version: str = oisst.VERSION) -> None:
    dataset = {"processing_version": version, "records": [{"start": day}]}
    (data_dir / "noaa-oisst.json").write_text(json.dumps(dataset), encoding="utf-8")


def test_fetch_asks_for_the_newest_day_the_day_a_year_before_and_their_climatology(
    upstream, data_dir
):
    files = oisst.fetch(NOW, upstream.url)

    assert files == (SST, SST_2025, CLIMATOLOGY)
    assert upstream.names() == [
        "sst.day.mean.2026.nc/dataset.xml",
        "sst.day.mean.2026.nc",
        "sst.day.mean.2025.nc",
        "sst.day.mean.ltm.1991-2020.nc",
    ]
    assert upstream.query(1) == {
        "var": "sst",
        "north": "20.0",
        "south": "-25.0",
        "west": "240.0",
        "east": "300.0",
        "horizStride": "1",
        "accept": "netcdf",
        "time": "2026-10-01T00:00:00Z",
    }
    assert upstream.query(2)["time"] == "2025-10-01T00:00:00Z"
    assert upstream.query(3)["time"] == "0001-10-01T00:00:00Z"


def test_fetch_never_asks_for_a_day_past_the_servers_last_one(upstream, data_dir):
    """PSL lags by days. On 2026-11-25 the 2026 file ended on 2026-11-18."""
    upstream.ends = {2026: "2026-11-18"}

    oisst.fetch(datetime(2026, 11, 25, 12, tzinfo=UTC), upstream.url)

    assert upstream.query(1)["time"] == "2026-11-18T00:00:00Z"
    assert upstream.query(2)["time"] == "2025-11-18T00:00:00Z"
    assert upstream.query(3)["time"] == "0001-11-18T00:00:00Z"


def test_in_early_january_fetch_reads_the_previous_years_file(upstream, data_dir):
    upstream.ends = {2026: "2026-12-28"}

    oisst.fetch(datetime(2027, 1, 2, tzinfo=UTC), upstream.url)

    assert upstream.names()[:4] == [
        "sst.day.mean.2027.nc/dataset.xml",
        "sst.day.mean.2026.nc/dataset.xml",
        "sst.day.mean.2026.nc",
        "sst.day.mean.2025.nc",
    ]
    assert upstream.query(2)["time"] == "2026-12-28T00:00:00Z"
    assert upstream.query(3)["time"] == "2025-12-28T00:00:00Z"


def test_fetch_reports_no_new_day_without_downloading(upstream, data_dir):
    publish_day(data_dir, "2026-10-01")

    with pytest.raises(Unchanged, match="no day after 2026-10-01"):
        oisst.fetch(NOW, upstream.url)

    assert upstream.names() == ["sst.day.mean.2026.nc/dataset.xml"]


def test_fetch_downloads_the_same_day_again_when_the_version_changed(
    upstream, data_dir
):
    publish_day(data_dir, "2026-10-01", version="0.2.0")

    oisst.fetch(NOW, upstream.url)

    assert len(upstream.requests) == 4


def test_a_description_without_a_readable_end_fails_validation(upstream, data_dir):
    upstream.ends = {2026: "soon"}

    with pytest.raises(ValidationError, match="no TimeSpan end"):
        oisst.fetch(NOW, upstream.url)


@pytest.mark.parametrize(
    ("status", "error"),
    [(429, UpstreamError), (503, UpstreamError), (400, ValidationError)],
)
def test_a_busy_server_is_upstream_and_a_rejected_request_is_ours(
    upstream, data_dir, status, error
):
    upstream.status = status

    with pytest.raises(error):
        oisst.fetch(NOW, upstream.url)


def test_archive_rebuilds_the_same_calendar_day_after_gateway_timeout(
    data_dir, monkeypatch
):
    def download(url, timeout):
        if url.endswith("dataset.xml"):
            raise TimeoutError()

        day = datetime.strptime(
            url.split(".")[-2].removesuffix("_preliminary"), "%Y%m%d"
        ).date()
        assert (day.month, day.day) == (10, 1)
        stream = io.BytesIO()
        with h5py.File(stream, "w") as dataset:
            dataset["time"] = [(day - date(1978, 1, 1)).days]
            dataset["time"].attrs["units"] = np.bytes_("days since 1978-01-01 12:00:00")
            dataset["lat"] = np.arange(-24.875, 20, 0.25)
            dataset["lon"] = np.arange(240.125, 300, 0.25)
            temperature = {2026: 2800, 2025: 2600}.get(day.year, 2500)
            dataset["sst"] = np.full((1, 1, 180, 240), temperature, dtype=np.int16)
            dataset["sst"].attrs.update(
                units=np.bytes_("Celsius"),
                scale_factor=0.01,
                add_offset=0,
                _FillValue=-999,
            )
        return stream.getvalue()

    monkeypatch.setattr(oisst, "get", download)
    _, path = oisst.run(NOW)
    result = json.loads(path.read_text())
    assert result["source"]["url"] == oisst.ARCHIVE
    assert [
        (record["start"], record["anomaly"][0][0]) for record in result["records"]
    ] == [("2026-10-01", 3), ("2025-10-01", 1)]


def test_cli_publishes_the_json(upstream, tmp_path):
    result = run_cli(upstream, tmp_path)

    assert result.returncode == 0, result.stderr
    assert result.stdout.startswith("Published noaa-oisst: 2 records in ")
    published = json.loads((tmp_path / "noaa-oisst.json").read_text(encoding="utf-8"))
    assert published["records"][0]["start"] == "2026-10-01"
    assert published["records"][0]["anomaly"][45][60] == 5.47
    assert_matches_registry(published)
    assert len(gzip.compress((tmp_path / "noaa-oisst.json").read_bytes())) < LIMIT


@pytest.mark.parametrize("broken", ["sst.2026", "sst.2025", "climatology"])
def test_cli_keeps_the_previous_json_when_validation_fails(upstream, tmp_path, broken):
    upstream.files[broken] = b"<html>Service unavailable</html>"
    previous = tmp_path / "noaa-oisst.json"
    previous.write_text('{"version": "previous"}', encoding="utf-8")

    result = run_cli(upstream, tmp_path)

    assert result.returncode == 1
    assert "not a complete NetCDF classic file" in result.stderr
    assert previous.read_text(encoding="utf-8") == '{"version": "previous"}'


def test_cli_exits_0_and_keeps_the_json_when_there_is_no_new_day(upstream, tmp_path):
    publish_day(tmp_path, "2026-10-01")
    previous = (tmp_path / "noaa-oisst.json").read_text(encoding="utf-8")

    result = run_cli(upstream, tmp_path)

    assert result.returncode == 0, result.stderr
    assert (
        result.stdout
        == "noaa-oisst: nothing new. PSL has no day after 2026-10-01 yet.\n"
    )
    assert (tmp_path / "noaa-oisst.json").read_text(encoding="utf-8") == previous


def test_cli_exits_75_when_the_server_throttles(upstream, tmp_path):
    upstream.status = 429

    result = run_cli(upstream, tmp_path)

    assert result.returncode == 75, result.stderr
    assert "429" in result.stderr
    assert list(tmp_path.iterdir()) == []


def test_the_published_json_is_the_registered_source_and_under_the_size_limit():
    path = REPO_ROOT / "data" / "noaa-oisst.json"
    published = json.loads(path.read_text(encoding="utf-8"))

    assert_matches_registry(published)
    # The file written before v0.4.0 holds one day; the next refresh adds the year-earlier day.
    records = published["records"]
    assert 1 <= len(records) <= 2
    if len(records) == 2:
        newest = date.fromisoformat(records[0]["start"])
        assert records[1]["start"] == oisst.a_year_before(newest).isoformat()
    assert len(gzip.compress(path.read_bytes())) < LIMIT


def test_notebook_runs_to_the_end_without_publishing(upstream, tmp_path):
    env = os.environ | {
        "NOAA_OISST_URL": upstream.url,
        "WAWAPACHA_DATA_DIR": str(tmp_path),
    }

    result = subprocess.run(
        [sys.executable, str(NOTEBOOK)],
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )

    assert result.returncode == 0, result.stderr
    assert list(tmp_path.iterdir()) == []
