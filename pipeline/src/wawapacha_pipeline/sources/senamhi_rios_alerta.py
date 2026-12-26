"""SENAMHI river gauges: alert level and open warnings. Its provenance is in sources.toml.

Two layers of the public map service describe the same gauges. One has the
current level of each gauge and the other the text of the warnings in force.
"""

import json
import os
import urllib.request
from datetime import UTC, date, datetime
from pathlib import Path

from wawapacha_pipeline import registry
from wawapacha_pipeline.contract import ValidationError, download_error, publish

# Increment this when the source logic changes.
VERSION = "0.1.0"

ID = "senamhi-rios-alerta"
SOURCE = registry.get(ID)
# SENAMHI_RIOS_ALERTA_URL can point to a local test input. Published JSON keeps the registry URL.
URL = os.environ.get("SENAMHI_RIOS_ALERTA_URL", SOURCE["access"]["url"])
# The registry URL requests the gauges. The warnings URL differs only in the layer name.
GAUGES_LAYER = "estaciones_monitoreo"
WARNINGS_LAYER = "aviso_hidro_pub"

# 0 is normal, 1 yellow, 2 orange and 3 red.
LEVELS = range(4)


def fetch(layer: str = GAUGES_LAYER, timeout: int = 60) -> bytes:
    url = URL.replace(GAUGES_LAYER, layer)
    request = urllib.request.Request(url, headers={"User-Agent": "WawaPacha/0.1"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.read()
    except OSError as error:
        raise download_error(f"Could not download {url}", error) from None


def run(ingestion_time: datetime | None = None) -> tuple[int, Path]:
    """Return the record count and the path of the published JSON."""
    ingestion_time = ingestion_time or datetime.now(UTC)
    day = ingestion_time.astimezone(UTC).date()
    records = parse(fetch(GAUGES_LAYER), fetch(WARNINGS_LAYER), day)
    return len(records), publish(build(records, ingestion_time))


def parse(gauges: bytes, warnings: bytes, day: date) -> list[dict]:
    """Return one record per gauge as the service shows it on `day`, with its open warnings."""
    gauge_features = read_layer(gauges, GAUGES_LAYER)
    if not gauge_features:
        raise ValidationError("The service lists no gauge.")

    warnings_by_gauge = {}
    for code, warning in read_layer(warnings, WARNINGS_LAYER):
        warnings_by_gauge.setdefault(code, []).append(read_warning(warning))

    records = [
        read_gauge(code, gauge, warnings_by_gauge.pop(code, []), day)
        for code, gauge in gauge_features
    ]
    if warnings_by_gauge:
        raise ValidationError(f"Warnings for unknown gauges: {[*warnings_by_gauge]}.")
    return sorted(records, key=lambda record: record["code"])


def read_layer(content: bytes, layer: str) -> list[tuple[str, dict]]:
    """Return the gauge code and the properties of each feature.

    The service pages long answers, so a count below `totalFeatures` is an error.
    """
    try:
        collection = json.loads(content)
        features = [
            (feature["id"].removeprefix(f"{layer}."), feature["properties"])
            for feature in collection["features"]
        ]
        total = collection["totalFeatures"]
    except (ValueError, KeyError, TypeError) as error:
        raise ValidationError(f"{layer}: not a feature collection: {error!r}") from None
    if len(features) != total:
        raise ValidationError(f"{layer}: {len(features)} of {total} features.")
    return features


def read_gauge(code: str, gauge: dict, warnings: list[dict], day: date) -> dict:
    """The service gives level 0 to a gauge with no reading. It is published as null."""
    has_reading = gauge.get("fecha_hora") is not None
    observed_at = read_time(gauge["fecha_hora"], code) if has_reading else None
    return {
        "start": day.isoformat(),
        "observed_at": observed_at,
        "code": code,
        "station": gauge.get("nom_estacion"),
        "basin": gauge.get("nom_cuenca"),
        "department": gauge.get("nom_departamento"),
        "lat": gauge.get("latitud"),
        "lon": gauge.get("longitud"),
        "level": read_level(gauge.get("nivel"), code) if has_reading else None,
        "warnings": sorted(warnings, key=lambda warning: warning["number"]),
    }


def read_warning(warning: dict) -> dict:
    number = warning.get("num_aviso")
    return {
        "number": number,
        "issued_at": read_time(warning.get("fecha_hora"), f"warning {number}"),
        "level": read_level(warning.get("nivel"), f"warning {number}"),
        "title": warning.get("titulo"),
        "danger": warning.get("peligro_nivel"),
        "advice": warning.get("recomendacion_nivel"),
    }


def read_level(value: object, name: str) -> int:
    if not isinstance(value, int) or value not in LEVELS:
        raise ValidationError(f"{name}: unknown alert level {value!r}.")
    return value


def read_time(value: object, name: str) -> str:
    """Return the UTC time as ISO 8601."""
    try:
        time = datetime.fromisoformat(value)
    except (TypeError, ValueError):
        raise ValidationError(f"{name}: unreadable time {value!r}.") from None
    if time.tzinfo is None:
        raise ValidationError(f"{name}: time {value!r} has no zone.")
    return time.astimezone(UTC).isoformat(timespec="seconds")


def build(records: list[dict], ingestion_time: datetime) -> dict:
    """Add to the records the provenance the registry declares, the ingestion time and the version."""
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
        "ingestion_time": ingestion_time.astimezone(UTC).isoformat(timespec="seconds"),
        "processing_version": VERSION,
        "records": records,
    }
