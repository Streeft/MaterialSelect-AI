"""The metal-test collectors (D-326): what enters, and what a source error leaves out.

Every record here is invented. No test reaches the network.
"""

from __future__ import annotations

from pathlib import Path

import pytest

from app.catalog.collectors import tensile
from app.catalog.collectors.common import CollectorError, write_bundle

AL_HEAD = b"Strain,Stress_MPa\n"


def _al(*rows: str) -> bytes:
    return AL_HEAD + "\n".join(rows).encode() + b"\n"


def _steel(index: int, source: str, **extra: str) -> dict[str, str]:
    row = {
        "hidden_index": str(index),
        "grade": "S355",
        "spec": "J2",
        "source": source,
        "id": f"T{index}",
        "lp": "LP1",
        "citekey": "",
        "yield_stress__mpa_": "400",
        "elastic_modulus__mpa_": "200000",
        "file": f"{index}.csv",
        **{e.lower(): "" for e in tensile._ELEMENTS},
    }
    return {**row, **extra}


def _trace(scale: float = 1.0, start: float = 0.0) -> bytes:
    lines = [f"{i},{start + i / 1000},{i * scale}" for i in range(12)]
    return ("\n".join([",e_true,Sigma_true", *lines]) + "\n").encode()


def test_only_plain_tension_enters_and_the_family_is_by_temperature() -> None:
    files, left_out = tensile.al_records(
        {
            "T_300_A_1_001_002_03.csv": _al("0,1", "0.1,50"),
            "T_020_A_1_004_005_06.csv": _al("0,1", "0.1,300"),
            "P_020_A_1_007_008_09.csv": _al("0,1", "0.1,300"),
        }
    )
    (curve,) = files["material_curves.ndjson"]
    assert [s["parameter"] for s in curve["series"]] == [20, 300]
    assert curve["strain_measure"] == "engineering"
    assert left_out["ensaio_fora_da_tracao_simples"] == 1


def test_a_curve_keeps_only_measured_points() -> None:
    rows = ("0,1", "0.002,5", "0.001,4", "nan,6", "0.003,7", "0.003001,0")
    files, left_out = tensile.al_records({"T_020_A_1_001_002_03.csv": _al(*rows)})
    points = files["material_curves.ndjson"][0]["series"][0]["points"]
    assert points == [[0.0, 1.0], [0.002, 5.0], [0.003, 7.0]]
    assert left_out["ponto_com_deformacao_que_recua"] == 1
    assert left_out["ponto_sem_numero"] == 1
    assert left_out["linha_de_fecho_em_zero"] == 1


def test_several_tests_make_a_range_and_never_an_average() -> None:
    summary = [
        _steel(1, "15mm plate"),
        _steel(2, "15mm plate", yield_stress__mpa_="420"),
    ]
    files, _ = tensile.steel_records(summary, {"1.csv": _trace(), "2.csv": _trace(1.1, 0.01)})
    row = next(
        r for r in files["material_values.ndjson"] if r["property_slug"] == "limite_escoamento"
    )
    assert (row["value_kind"], row["min"], row["max"]) == ("interval", 400.0, 420.0)
    assert "typical" not in row


def test_one_strain_record_in_two_pieces_is_trusted_in_neither() -> None:
    summary = [_steel(1, "HEA160 flange"), _steel(2, "15mm plate"), _steel(3, "15mm plate")]
    curves = {"1.csv": _trace(), "2.csv": _trace(1.05), "3.csv": _trace(1.0, 0.01)}
    files, left_out = tensile.steel_records(summary, curves)
    assert left_out["ensaio_repetido_na_origem"] == 2
    assert [m["name"] for m in files["materials.ndjson"]] == ["Aço S355 J2, chapa de 15 mm"]
    assert len(files["material_curves.ndjson"]) == 1


def test_known_bad_pieces_and_heated_metal_stay_out() -> None:
    summary = [_steel(1, "IPE270 flange"), _steel(2, "HAZ"), _steel(3, "15mm plate 10 C/s")]
    files, left_out = tensile.steel_records(summary, {})
    assert files["materials.ndjson"] == []
    assert left_out == {"ensaio_repetido_na_origem": 1, "material_aquecido_ou_soldado": 2}


def test_a_zero_content_is_not_written() -> None:
    files, left_out = tensile.steel_records([_steel(1, "15mm plate", c="0.16", nb="0.0")], {})
    assert [r["element"] for r in files["material_compositions.ndjson"]] == ["C"]
    assert left_out["teor_zero_ambiguo"] == 1


def test_a_cyclic_test_makes_no_monotonic_curve() -> None:
    back = b",e_true,Sigma_true\n0,0,0\n1,0.02,300\n2,-0.02,-300\n3,0.03,310\n"
    files, left_out = tensile.steel_records([_steel(1, "15mm plate")], {"1.csv": back})
    assert files["material_curves.ndjson"] == []
    assert left_out["ensaio_monotonico_que_recua"] == 1


def test_the_bundle_passes_the_importer_checks(tmp_path: Path) -> None:
    files, _ = tensile.steel_records([_steel(1, "15mm plate", c="0.16")], {"1.csv": _trace()})
    dataset = {
        "slug": "teste",
        "name": "Teste",
        "release": "1",
        "source_sha256": "0" * 64,
        "license_label": tensile.LICENCE,
        "license_url": tensile.LICENCE_URL,
        "provenance": "Teste",
    }
    counts = write_bundle(tmp_path / "b.zip", dataset, files)
    assert counts["material_curves.ndjson"] == 1


@pytest.mark.parametrize("key", ["al6061", "acos"])
def test_another_file_is_refused(tmp_path: Path, key: str) -> None:
    for name in [tensile.AL_FILE, *tensile.STEEL_MD5]:
        (tmp_path / name).write_bytes(b"outro")
    with pytest.raises(CollectorError, match="versão aprovada"):
        tensile.build(tmp_path, tmp_path / "x.zip", key, "2026-12-28")
