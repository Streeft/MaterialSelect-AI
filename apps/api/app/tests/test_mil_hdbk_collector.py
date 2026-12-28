"""The MIL-HDBK-5J transcription (D-327): what is printed, and how it reaches the catalogue."""

from __future__ import annotations

from copy import deepcopy
from pathlib import Path

from app.catalog.collectors import mil_hdbk


def _value(rows: list[dict], material: str, slug: str) -> dict:
    return next(
        r for r in rows if r["material_external_id"] == material and r["property_slug"] == slug
    )


def _printed(table: dict) -> tuple[str, str]:
    """The page as each reader would give it, from the transcription itself."""
    columns = [c["values"] for c in table["cols"]]
    by_column = "\n".join(
        ["Mechanical Properties:", *(cell for c in columns for cell in c.values()), "E, 103 ksi"]
    )
    by_row = "\n".join(["Ftu, ksi:", *(" ".join(c[k] for c in columns) for k in columns[0])])
    return by_column, by_row


def test_every_column_of_a_table_has_the_same_rows() -> None:
    for table in mil_hdbk.load()["tables"]:
        keys = {tuple(c["values"]) for c in table["cols"]}
        assert len(keys) == 1, table["table"]
        for column in table["cols"]:
            for cell in column["values"].values():
                _, mark = mil_hdbk._split(cell)
                assert not mark or mark in table["footnotes"]


def test_basis_b_is_never_below_basis_a() -> None:
    for table in mil_hdbk.load()["tables"]:
        for a, b in zip(table["cols"], table["cols"][1:], strict=False):
            if (a["basis"], b["basis"]) != ("A", "B"):
                continue
            assert a["thickness_in"] == b["thickness_in"]
            for key, cell in a["values"].items():
                low, high = mil_hdbk._split(cell)[0], mil_hdbk._split(b["values"][key])[0]
                assert low is None or high is None or low <= high, (table["table"], key)


def test_the_a_basis_is_used_and_b_is_only_told() -> None:
    files, _ = mil_hdbk.records(mil_hdbk.load())
    row = _value(
        files["material_values.ndjson"],
        "mil5j-6061-t6-t62-sheet-0-010-0-249",
        "limite_escoamento",
    )
    assert (row["min"], row["max"], row["original_unit"]) == (35, 36, "ksi")
    assert "Base B: longitudinal 38 ksi, transversal longo 37 ksi." in row["notes"]
    assert row["measurement_condition"].endswith("base A")


def test_an_empty_cell_writes_no_value() -> None:
    files, left_out = mil_hdbk.records(mil_hdbk.load())
    slugs = {
        r["property_slug"]
        for r in files["material_values.ndjson"]
        if r["material_external_id"] == "mil5j-6061-t6-t62-sheet-0-010-0-249"
    }
    assert "alongamento" not in slugs
    assert left_out["celula_vazia_ou_em_outra_tabela"] > 0


def test_a_thickness_sign_nobody_read_keeps_the_column_out() -> None:
    files, left_out = mil_hdbk.records(mil_hdbk.load())
    assert left_out["coluna_com_sinal_de_espessura_nao_lido"] == 3
    names = [m["name"] for m in files["materials.ndjson"]]
    assert len(set(names)) == len(names)
    assert not any("None" in name for name in names)


def test_every_material_says_the_document_was_cancelled() -> None:
    files, _ = mil_hdbk.records(mil_hdbk.load())
    assert all("cancelado em 2006" in m["description"] for m in files["materials.ndjson"])


def test_the_two_readings_confirm_or_accuse() -> None:
    table = mil_hdbk.load()["tables"][-1]
    by_column, by_row = _printed(table)
    assert mil_hdbk.compare(table, by_column, [by_row]) == []

    wrong = deepcopy(table)
    wrong["cols"][0]["values"]["fty_L"] = "999"
    assert mil_hdbk.compare(wrong, by_column, [by_row])

    lost = "\n".join(line for i, line in enumerate(by_row.split("\n")) if i != 3)
    assert mil_hdbk.compare(table, by_column, [lost]) == ["fty_L sem segunda leitura"]


def test_the_bundle_passes_the_importer_checks(tmp_path: Path) -> None:
    report = mil_hdbk.build(tmp_path / "b.zip", "2026-12-28")
    assert report["counts"]["materials.ndjson"] == len(
        {
            (t["table"], c["temper"], c["form"], *c["thickness_in"])
            for t in mil_hdbk.load()["tables"]
            for c in t["cols"]
            if c["thickness_in"][0] is not None
        }
    )
