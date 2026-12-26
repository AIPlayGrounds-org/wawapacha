"""Full text of every ENFEN communiqué since FIRST_DAY. Its provenance is in sources.toml.

`enfen_communique` publishes the status the newest communiqué declares. This
source keeps what each one said, so a forecast can be compared with what happened.
"""

import html
import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import UTC, date, datetime
from pathlib import Path

from wawapacha_pipeline import registry
from wawapacha_pipeline.contract import ValidationError, download_error, publish
from wawapacha_pipeline.sources.enfen_communique import (
    CONTENT,
    LIMA,
    TITLE,
    USER_AGENT,
    published_at,
)

# Increment this when the source logic changes.
VERSION = "0.1.0"

ID = "enfen-textos"
SOURCE = registry.get(ID)
# ENFEN_TEXTOS_URL can point to a local test input. Published JSON keeps the registry URL.
URL = os.environ.get("ENFEN_TEXTOS_URL", SOURCE["access"]["url"])

FIRST_DAY = date(2026, 1, 1)
# ENFEN publishes at most every week or so: ten items a page, this is years of them.
MAX_PAGES = 20

BLOCK_END = re.compile(r"</(?:p|li|h[1-6]|div|tr)>|<br\s*/?>", re.I)
TAG = re.compile(r"<[^>]+>")


def fetch(page: int = 1, timeout: int = 60) -> bytes:
    url = f"{URL}?paged={page}"
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.read()
    except OSError as error:
        raise download_error(f"Could not download {url}", error) from None


def run(ingestion_time: datetime | None = None) -> tuple[int, Path]:
    """Return the record count and the path of the published JSON."""
    records = {}
    for page in range(1, MAX_PAGES + 1):
        found = parse(fetch(page))
        # A communiqué published during the run moves the last item to the next page.
        records |= {record["url"]: record for record in found}
        if min(record["start"] for record in found) < FIRST_DAY.isoformat():
            break
    else:
        raise ValidationError(f"{MAX_PAGES} pages do not reach {FIRST_DAY}.")

    kept = sorted(
        (r for r in records.values() if r["start"] >= FIRST_DAY.isoformat()),
        key=lambda record: (record["start"], record["number"]),
    )
    return len(kept), publish(build(kept, ingestion_time or datetime.now(UTC)))


def parse(feed: bytes) -> list[dict]:
    """Return the communiqués of one page of the feed."""
    try:
        items = ET.fromstring(feed).findall("./channel/item")
    except ET.ParseError as error:
        raise ValidationError(f"The feed is not valid XML: {error}") from None
    if not items:
        raise ValidationError("The feed lists no communiqué.")
    return [read_item(item) for item in items]


def read_item(item: ET.Element) -> dict:
    title = " ".join((item.findtext("title") or "").split())
    match = TITLE.search(title)
    if match is None:
        raise ValidationError(f"Title {title!r} names no communiqué number.")
    paragraphs = read_paragraphs(item.findtext(CONTENT) or "")
    if not paragraphs:
        raise ValidationError(f"{title}: it has no text.")
    return {
        "start": published_at(item).astimezone(LIMA).date().isoformat(),
        "number": int(match[1]),
        "year": int(match[2]),
        "title": title,
        "url": (item.findtext("link") or "").strip(),
        "paragraphs": paragraphs,
    }


def read_paragraphs(markup: str) -> list[str]:
    blocks = (
        " ".join(html.unescape(TAG.sub("", block)).split())
        for block in BLOCK_END.split(markup)
    )
    return [block for block in blocks if block]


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
