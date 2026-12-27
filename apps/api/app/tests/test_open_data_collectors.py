"""The open-data collectors (D-305): what enters a bundle, and what stays out.

Every record here is invented. No test reaches the network.
"""

from __future__ import annotations

import json
import zipfile
from collections import Counter
from pathlib import Path

import pytest

from app.calculations.atomic_percent import derive_atomic_percent
from app.catalog.bundle import verify_bundle
from app.catalog.collectors import common, jarvis, wikidata
from app.catalog.collectors.common import CollectorError, property_definition, write_bundle
from app.tests.test_composition_domain import closed

ITEM = jarvis.ITEMS["3d"]


def _crystal(jid: str, **extra) -> dict:
    return {
        "jid": jid,
        "formula": "Ti3Al",
        "spg_symbol": "P6_3/mmc",
        "crys": "hexagonal",
        "ehull": 0.0,
        "density": 4.0,
        "bulk_modulus_kv": 100.0,
        "shear_modulus_gv": 50.0,
        "poisson": 0.29,
        "optb88vdw_bandgap": 0.0,
        "mbj_bandgap": "na",
        "formation_energy_peratom": -0.3,
        "exfoliation_energy": "na",
        "icsd": "123",
        "reference": "mp-1",
        **extra,
    }


def _values(files: dict, material: str) -> dict[str, float]:
    return {
        row["property_slug"]: row["value"]
        for row in files["material_values.ndjson"]
        if row["material_external_id"] == material
    }


def test_only_stable_crystals_with_positive_moduli_enter() -> None:
    rows = [
        _crystal("JVASP-1"),
        _crystal("JVASP-2", ehull=0.1),
        _crystal("JVASP-3", bulk_modulus_kv="na"),
        _crystal("JVASP-4", shear_modulus_gv=-5.0),
    ]
    files, left_out = jarvis.records(rows, ITEM)
    assert [m["external_id"] for m in files["materials.ndjson"]] == ["JVASP-1"]
    assert left_out["fora_do_recorte"] == 3


def test_an_absent_number_is_absent_and_an_impossible_poisson_stays_out() -> None:
    files, left_out = jarvis.records([_crystal("JVASP-1", poisson=0.7)], ITEM)
    values = _values(files, "JVASP-1")
    assert "gap_tbmbj" not in values and "coef_poisson" not in values
    # A gap of zero is a metal, not an absence.
    assert values["gap_optb88vdw"] == 0.0
    assert left_out["valor_fora_do_limite_fisico"] == 1


def test_the_identifiers_of_other_bases_are_not_copied() -> None:
    files, _ = jarvis.records([_crystal("JVASP-1")], ITEM)
    assert "mp-1" not in json.dumps(files) and '"123"' not in json.dumps(files)


def test_the_density_of_a_monolayer_is_left_out() -> None:
    files, _ = jarvis.records([_crystal("JVASP-9", exfoliation_energy=60.0)], jarvis.ITEMS["2d"])
    values = _values(files, "JVASP-9")
    assert "densidade" not in values and values["energia_esfoliacao_dft"] == 60.0


def test_the_mass_percent_of_a_formula_gives_back_its_atoms() -> None:
    shares = jarvis.mass_percent("Ti3Al")
    assert shares is not None and sum(shares.values()) == pytest.approx(100.0)
    derived = derive_atomic_percent([(e, closed(w)) for e, w in shares.items()])
    atoms = {row.element: row.atomic_min for row in derived.rows}
    assert atoms == {"Ti": pytest.approx(75.0), "Al": pytest.approx(25.0)}
    # No standard atomic weight, or a text that is not a formula: no composition.
    assert jarvis.mass_percent("TcO2") is None
    assert jarvis.mass_percent("Ti3(Al)") is None


def test_a_file_that_is_not_the_approved_version_is_refused(tmp_path: Path) -> None:
    licence = {
        "data": {"attributes": {"doi": ITEM.doi, "rightsList": [{"rightsIdentifier": "cc-by-4.0"}]}}
    }
    (tmp_path / "3d.datacite.json").write_text(json.dumps(licence), encoding="utf-8")
    with zipfile.ZipFile(tmp_path / "3d.zip", "w") as archive:
        archive.writestr("x.json", "[]")
    with pytest.raises(CollectorError, match="versão aprovada"):
        jarvis.read_snapshot(tmp_path, ITEM)
    licence["data"]["attributes"]["rightsList"] = [{"rightsIdentifier": "cc-by-nc-4.0"}]
    with pytest.raises(CollectorError, match="DataCite"):
        jarvis.check_licence(json.dumps(licence).encode(), ITEM)


def test_the_bundle_passes_the_importers_own_checks_and_declares_calculado(tmp_path: Path) -> None:
    files, _ = jarvis.records([_crystal("JVASP-1")], ITEM)
    dataset = {
        "slug": "jarvis-teste",
        "name": "Teste",
        "source_sha256": "0" * 64,
        "license_label": "CC-BY-4.0",
        "data_quality": "CALCULADO",
    }
    first, second = tmp_path / "a.zip", tmp_path / "b.zip"
    counts = write_bundle(first, dataset, files)
    # Poisson's ratio is dimensionless: its empty dimension is an answer, not a gap.
    assert counts["property_definitions.ndjson"] == 6
    assert verify_bundle(first).manifest["dataset"]["data_quality"] == "CALCULADO"
    write_bundle(second, dataset, files)
    assert first.read_bytes() == second.read_bytes()


# --- Wikidata -----------------------------------------------------------------------

LABELS = {
    "Q1": {"en": "gigapascal"},
    "Q2": {"en": "furlong"},
    "Q10": {"en": "Livro inventado de materiais"},
    "Q11": {"en": "MatWeb"},
    "Q12": {"en": "English Wikipedia"},
    "Q13": {"en": "density functional theory"},
    "P2076": {"pt": "temperatura", "en": "temperature"},
    "Q3": {"en": "degree Celsius"},
}


def _amount(value: str, unit: str) -> dict:
    return {
        "datavalue": {"value": {"amount": value, "unit": f"http://www.wikidata.org/entity/{unit}"}}
    }


def _reference(prop: str, value: object) -> dict:
    return {"snaks": {prop: [{"datavalue": {"value": value}}]}}


BOOK = _reference("P248", {"id": "Q10"})


def _statement(value: str, *references: dict, unit: str = "Q1", rank: str = "normal", **extra):
    return {
        "mainsnak": _amount(value, unit),
        "rank": rank,
        "references": list(references),
        **extra,
    }


def _young(*statements: dict) -> tuple[list[dict], Counter]:
    left_out: Counter = Counter()
    return wikidata.item_values("Q99", {"P5480": list(statements)}, LABELS, left_out), left_out


def test_a_referenced_statement_enters_with_its_source_written() -> None:
    (row,), _ = _young(_statement("+70", BOOK))
    assert (row["value"], row["original_unit"]) == (70.0, "GPa")
    assert "Q99, P5480" in row["notes"] and "Livro inventado de materiais" in row["notes"]


@pytest.mark.parametrize(
    "references",
    [
        [],
        [_reference("P143", {"id": "Q12"})],
        [_reference("P854", "https://en.wikipedia.org/wiki/Steel")],
        [_reference("P248", {"id": "Q11"})],
        [_reference("P854", "https://www.matweb.com/search/DataSheet.aspx")],
        [_reference("P854", "https://webbook.nist.gov/cgi/cbook.cgi")],
        # One refused base bars the statement, whatever the other reference is.
        [BOOK, _reference("P248", {"id": "Q11"})],
    ],
)
def test_no_source_a_copy_or_a_refused_base_stays_out(references: list[dict]) -> None:
    rows, left_out = _young(_statement("+70", *references))
    assert rows == [] and left_out["fonte_recusada"] + left_out["sem_fonte_nomeada"] == 1


@pytest.mark.parametrize("doi", ["10.1063/1.4812323", "10.1038/SDATA.2015.9"])
def test_the_materials_project_stays_out_of_the_measured_bundle(doi: str) -> None:
    rows, left_out = _young(_statement("+70", _reference("P356", doi)))
    assert rows == [] and left_out["vai_no_pacote_calculado"] == 1
    # Any other DOI names a source.
    (row,), _ = _young(_statement("+70", _reference("P356", "10.0000/inventado")))
    assert "DOI 10.0000/inventado" in row["notes"]


def test_a_calculated_statement_stays_out_of_a_bundle_not_declared_calculated() -> None:
    method = {"P459": [{"datavalue": {"value": {"id": "Q13"}}}]}
    rows, left_out = _young(_statement("+70", BOOK, qualifiers=method))
    assert rows == [] and left_out["calculado_por_dft"] == 1


DFT = {"P459": [{"datavalue": {"value": {"id": "Q13"}}}]}
PROJECT = _reference("P356", "10.1063/1.4812323")


def _item(k: str, system: str, space: str = "Q30", **claims: list[dict]) -> dict:
    """An invented item with the whole elastic set of an invented crystal."""

    def link(target: str) -> list[dict]:
        return [{"mainsnak": {"datavalue": {"value": {"id": target}}}, "rank": "normal"}]

    def value(number: str, unit: str) -> list[dict]:
        return [_statement(number, PROJECT, unit=unit, qualifiers=DFT)]

    return {
        "labels": {"pt": {"value": "cristal"}},
        "lastrevid": 5,
        "claims": {
            "P5668": value(k, "Q1"),
            "P5673": value("+30", "Q1"),
            "P5593": value("+0.25", "Q0"),
            "P556": link(system),
            "P690": link(space),
            **claims,
        },
    }


def _calculated_records(items: dict[str, dict], elements: list[str] | None = None):
    labels = {
        **LABELS,
        "Q0": {"en": "1"},
        "Q20": {"en": "tetragonal crystal system"},
        "Q21": {"en": "cubic crystal system"},
        "Q22": {"en": "face-centered cubic"},
        "Q30": {"en": "space group P1"},
        "Q31": {"en": "space group P2"},
    }
    snapshot = {"elements": elements or [], "labels": labels, "items": items}
    files, left_out = wikidata.records(snapshot, calculated=True)
    return [m["external_id"] for m in files["materials.ndjson"]], files, left_out


def test_the_calculated_bundle_takes_only_dft_that_cites_the_project() -> None:
    def rows(*references: dict, **extra: dict) -> tuple[list[dict], Counter]:
        left_out: Counter = Counter()
        claims = {"P5480": [_statement("+70", *references, **extra)]}
        return wikidata.item_values("Q99", claims, LABELS, left_out, True), left_out

    (row,), _ = rows(PROJECT, qualifiers=DFT)
    assert row["value"] == 70.0 and "10.1063/1.4812323" in row["notes"]
    assert "density functional theory" in row["measurement_condition"]
    assert rows(BOOK, qualifiers=DFT)[0] == []
    refused, left_out = rows(PROJECT)
    assert refused == [] and left_out["metodo_nao_e_dft"] == 1


def test_a_crystal_says_it_is_calculated_in_its_name_and_text() -> None:
    ids, files, _ = _calculated_records({"Q99": _item("+50", "Q21")})
    (material,) = files["materials.ndjson"]
    assert ids == ["Q99"] and material["name"] == "Cristal (cálculo DFT)"
    assert "Não é medida de ensaio" in material["description"]
    assert material["class_external_id"] == "wikidata-mp-materiais"


@pytest.mark.parametrize(
    ("second", "reason"),
    [
        (_item("+50", "Q20"), "mesmo_numero_em_estruturas_diferentes"),
        (_item("+50", "Q21", "Q31"), "mesmo_numero_em_estruturas_diferentes"),
        (_item("+50", "Q21", P556=[]), "sem_estrutura_unica_declarada"),
    ],
)
def test_one_number_in_two_structures_enters_in_neither(second: dict, reason: str) -> None:
    ids, _, left_out = _calculated_records({"Q98": _item("+50", "Q21"), "Q99": second})
    assert ids == [] and left_out[reason] == 2


def test_two_items_of_one_crystal_become_one_and_the_element_is_kept() -> None:
    items = {"Q98": _item("+50", "Q21"), "Q99": _item("+50", "Q22")}
    assert _calculated_records(items)[0] == ["Q98"]
    assert _calculated_records(items, elements=["Q99"])[0] == ["Q99"]


def test_an_incomplete_elastic_set_or_a_rejected_item_stays_out() -> None:
    items = {"Q98": _item("+50", "Q21", P5673=[]), "Q1096": _item("+60", "Q21")}
    ids, _, left_out = _calculated_records(items)
    assert ids == [] and left_out["conjunto_elastico_incompleto"] == 1
    assert left_out["valor_implausivel_na_origem"] == 1


def test_the_calculated_bundle_declares_it_and_passes_the_importers_checks(
    tmp_path: Path,
) -> None:
    labels = {**LABELS, "Q0": {"en": "1"}, "Q21": {"en": "cubic crystal system"}}
    snapshot = {"elements": [], "labels": labels, "items": {"Q99": _item("+50", "Q21")}}
    (tmp_path / "wikidata.json").write_bytes(common.canonical_json(snapshot))
    output = tmp_path / "mp.zip"
    report = wikidata.build(tmp_path, output, "2026-12-27", calculated=True)
    dataset = verify_bundle(output).manifest["dataset"]
    assert dataset["data_quality"] == "CALCULADO" and "10.1063/1.4812323" in dataset["provenance"]
    assert dataset["lineage"] == "wikidata-materials-project" == report["dataset"][:-11]


def test_a_declared_range_enters_as_a_range_without_the_middle() -> None:
    limits = {"P5447": [_amount("+60", "Q1")], "P5448": [_amount("+80", "Q1")]}
    (row,), _ = _young(_statement("+70", BOOK, qualifiers=limits))
    assert (row["value_kind"], row["min"], row["max"]) == ("interval", 60.0, 80.0)
    assert "value" not in row and "measurement_condition" not in row


def test_two_numbers_that_disagree_are_not_chosen_between() -> None:
    rows, left_out = _young(_statement("+70", BOOK), _statement("+72", BOOK))
    assert rows == [] and left_out["valores_divergentes"] == 1
    # The rank is Wikidata's own answer, not this program's choice.
    (row,), _ = _young(_statement("+70", BOOK), _statement("+72", BOOK, rank="preferred"))
    assert row["value"] == 72.0
    assert _young(_statement("+70", BOOK, rank="deprecated"))[0] == []


def test_an_unknown_unit_leaves_the_value_out_and_is_named() -> None:
    rows, left_out = _young(_statement("+70", BOOK, unit="Q2"))
    assert rows == [] and left_out["unidade_nao_reconhecida: furlong"] == 1


def test_the_qualifiers_become_the_condition() -> None:
    qualifiers = {"P2076": [_amount("+20", "Q3")]}
    (row,), _ = _young(_statement("+70", BOOK, qualifiers=qualifiers))
    assert row["measurement_condition"] == "temperatura: 20 degree celsius"


def test_an_item_without_an_accepted_value_does_not_enter() -> None:
    item = {"labels": {"pt": {"value": "liga"}}, "lastrevid": 5}
    snapshot = {
        "elements": ["Q98"],
        "labels": LABELS,
        "items": {
            "Q98": {**item, "claims": {"P5480": [_statement("+70", BOOK)]}},
            "Q99": {**item, "claims": {"P5480": [_statement("+70")]}},
        },
    }
    files, left_out = wikidata.records(snapshot)
    (material,) = files["materials.ndjson"]
    assert material["name"] == "Liga" and material["class_external_id"] == "wikidata-elementos"
    assert left_out["item_sem_valor_aceito"] == 1


def test_a_compound_left_with_only_a_density_is_not_a_material() -> None:
    density = {"P2054": [_statement("+1", BOOK, unit="Q4")]}
    item = {"labels": {"pt": {"value": "ácido"}}, "lastrevid": 5, "claims": density}
    snapshot = {
        "elements": ["Q98"],
        "labels": {**LABELS, "Q4": {"en": "gram per cubic centimetre"}},
        "items": {"Q98": item, "Q99": item},
    }
    files, _ = wikidata.records(snapshot)
    assert [m["external_id"] for m in files["materials.ndjson"]] == ["Q98"]


def test_every_mapped_property_exists_in_the_catalogue() -> None:
    for slug in wikidata.PROPERTIES.values():
        assert property_definition(slug)["slug"] == slug


def test_the_client_name_carries_no_person() -> None:
    assert "@" not in common.USER_AGENT and "http" not in common.USER_AGENT
