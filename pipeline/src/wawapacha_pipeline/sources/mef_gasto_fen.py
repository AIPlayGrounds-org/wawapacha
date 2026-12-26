"""MEF El Niño emergency budget: granted and spent by decree. Its provenance is in sources.toml.

MEF keeps one CSV per fiscal year and rewrites it in place. Each run reads every
year since FIRST_YEAR and publishes what the files say today. The git history of
the `data` branch keeps the earlier readings.
"""

import csv
import io
import os
import urllib.error
import urllib.request
from collections import defaultdict
from datetime import UTC, date, datetime
from decimal import Decimal, InvalidOperation
from email.utils import parsedate_to_datetime
from pathlib import Path

from wawapacha_pipeline import registry
from wawapacha_pipeline.contract import ValidationError, download_error, publish

# Increment this when the source logic changes.
VERSION = "0.2.0"

ID = "mef-gasto-fen"
SOURCE = registry.get(ID)
# MEF_GASTO_FEN_URL can point to a local test input. Published JSON keeps the registry URL.
URL = os.environ.get("MEF_GASTO_FEN_URL", SOURCE["access"]["url"])
# The registry URL names this year's file. The other files differ only in the year.
URL_YEAR = "2026"
FIRST_YEAR = 2023

GROUP_COLUMNS = (
    "FECHA_PUBLICACION",
    "DISPOSITIVO_LEGAL_NOMBRE",
    "PROGRAMA_PPTO_NOMBRE",
    "ACTIVIDAD_ACCION_OBRA_NOMBRE",
    "PLIEGO_NOMBRE",
)
AMOUNT_COLUMNS = {
    "budget": "MARCO_PRESUPUESTAL",
    "certified": "MONTO_CERTIFICADO",
    "committed": "MONTO_COMPROMETIDO_ANUAL",
    "spent": "MONTO_DEVENGADO",
}
REQUIRED_COLUMNS = {"ANO_EJE", *GROUP_COLUMNS, *AMOUNT_COLUMNS.values()}


def year_url(year: int) -> str:
    return URL.replace(URL_YEAR, str(year))


def fetch(year: int, timeout: int = 60) -> tuple[bytes, date] | None:
    """Return the file of a year and the day MEF last changed it, or None if it does not exist."""
    url = year_url(year)
    request = urllib.request.Request(url, headers={"User-Agent": "WawaPacha/0.1"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            modified = response.headers["Last-Modified"]
            content = response.read()
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return None
        raise download_error(f"Could not download {url}", error) from None
    except OSError as error:
        raise download_error(f"Could not download {url}", error) from None

    try:
        return content, parsedate_to_datetime(modified).date()
    except (TypeError, ValueError):
        raise ValidationError(
            f"{url}: unreadable Last-Modified {modified!r}."
        ) from None


def run(ingestion_time: datetime | None = None) -> tuple[int, Path]:
    """Return the record count and the path of the published JSON."""
    ingestion_time = ingestion_time or datetime.now(UTC)
    current_year = ingestion_time.year

    records = []
    for year in range(FIRST_YEAR, current_year + 1):
        download = fetch(year)
        if download is None:
            # MEF opens a year's file when it grants that year's first money.
            if year == current_year:
                continue
            raise ValidationError(f"The file of {year} is gone: {year_url(year)}")
        content, as_of = download
        records += parse(content, year, as_of)

    return len(records), publish(build(records, ingestion_time))


def parse(content: bytes, year: int, as_of: date) -> list[dict]:
    """Add up the rows of one year's file by decree, programme, activity and entity.

    A file with only its header is valid: MEF granted no money that year.
    """
    try:
        reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig")))
    except UnicodeDecodeError as error:
        raise ValidationError(f"{year}: the file is not UTF-8: {error}") from None
    missing = REQUIRED_COLUMNS - set(reader.fieldnames or ())
    if missing:
        raise ValidationError(f"{year}: missing columns {sorted(missing)}.")

    totals = defaultdict(lambda: dict.fromkeys(AMOUNT_COLUMNS, Decimal(0)))
    for row in reader:
        if row["ANO_EJE"] != str(year):
            raise ValidationError(f"{year}: a row belongs to {row['ANO_EJE']!r}.")
        group = totals[tuple(row[column] for column in GROUP_COLUMNS)]
        for name, column in AMOUNT_COLUMNS.items():
            group[name] += read_amount(row[column], column, year)

    records = [
        {
            "start": read_day(published, year),
            "year": year,
            "as_of": as_of.isoformat(),
            "decree": decree,
            "programme": programme,
            "activity": activity,
            "entity": entity,
            **{name: float(amount) for name, amount in amounts.items()},
        }
        for (published, decree, programme, activity, entity), amounts in totals.items()
    ]
    return sorted(
        records,
        key=lambda r: (
            r["start"],
            r["decree"],
            r["programme"],
            r["activity"],
            r["entity"],
        ),
    )


def read_amount(value: str | None, column: str, year: int) -> Decimal:
    try:
        amount = Decimal(value or "")
    except InvalidOperation:
        amount = Decimal("NaN")
    if not amount.is_finite():
        raise ValidationError(f"{year}: {column} has {value!r}, not an amount.")
    return amount


def read_day(value: str, year: int) -> str:
    try:
        return datetime.strptime(value, "%d/%m/%Y").date().isoformat()
    except ValueError:
        raise ValidationError(f"{year}: unreadable date {value!r}.") from None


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
