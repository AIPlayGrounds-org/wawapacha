import json
from datetime import UTC, datetime
from pathlib import Path

import pytest
from upstream import serve

from wawapacha_pipeline import contract
from wawapacha_pipeline.contract import ValidationError
from wawapacha_pipeline.sources import enfen_textos as textos

SAMPLES = Path(__file__).parent / "samples"
NOW = datetime(2026, 11, 20, 17, tzinfo=UTC)


def feed(name: str) -> bytes:
    return (SAMPLES / f"enfen_feed_{name}.xml").read_bytes()


def run(monkeypatch, data_dir: Path, pages: list[str]) -> list[dict]:
    monkeypatch.setattr(contract, "DATA_DIR", data_dir)
    files = {
        f"/feed/?paged={number}": feed(name) for number, name in enumerate(pages, 1)
    }
    with serve(files) as site:
        monkeypatch.setattr(textos, "URL", f"{site}/feed/")
        _, path = textos.run(NOW)
    return json.loads(path.read_text("utf-8"))["records"]


def test_reads_pages_until_one_reaches_the_year_before(monkeypatch, tmp_path):
    # A repeated page is what a reader gets when a communiqué comes out between two requests.
    records = run(
        monkeypatch, tmp_path, ["alerta", "alerta", "vigilancia", "no_activo"]
    )

    assert [(record["start"], record["number"]) for record in records] == [
        ("2026-01-16", 1),
        ("2026-10-30", 19),
        ("2026-11-13", 20),
    ]


def test_keeps_the_words_of_the_communique_by_paragraph():
    [_, october] = textos.parse(feed("alerta"))

    assert october["title"] == "Comunicado Oficial Enfen N° 19-2026"
    assert (
        october["paragraphs"][1]
        == "Estado de sistema de alerta: Alerta de El Niño Costero"
    )
    assert october["paragraphs"][2].startswith("El calentamiento oceánico persiste")
    assert not any("<" in paragraph for paragraph in october["paragraphs"])


@pytest.mark.parametrize(
    ("page", "message"),
    [
        (b"<html>", "not valid XML"),
        (b"<rss><channel/></rss>", "lists no communiqu"),
        (
            feed("alerta").replace("N° 20-2026".encode(), b"nuevo"),
            "names no communiqu",
        ),
    ],
)
def test_rejects_a_feed_it_cannot_read(page, message):
    with pytest.raises(ValidationError, match=message):
        textos.parse(page)
