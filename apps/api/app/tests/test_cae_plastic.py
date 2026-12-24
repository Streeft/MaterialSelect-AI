"""Elastoplastic CAE cards (D-119, TM5-b): golden files, units, E, refusal.

Same invented material as ``test_cae_exporters.py`` (``Liga Exemplo CAE-1``)
plus an invented engineering stress–strain series and an invented E × T curve,
both marked ``is_demo``; since D-138 the golden files carry no demo-data or
usage-limitation line. Regenerate them, after a deliberate change, with
``UPDATE_CAE_GOLDEN=1 pytest app/tests/test_cae_plastic.py`` and read the diff.
"""

from __future__ import annotations

import os
import xml.etree.ElementTree as ET
from dataclasses import replace

import pytest

from app.calculations.units import to_canonical
from app.domain.plasticity import plastic_table
from app.exporters.cae import (
    ALL_FORMATS,
    CAE_FORMATS,
    FAMILY_FORMATS,
    PLASTIC_FORMATS,
    refusal_reason,
)
from app.exporters.cae.card import (
    CAE_NOTICE,
    CAE_PLASTIC_NOTICE,
    CurveProvenance,
    PlasticInput,
    build_card,
    with_plastic,
    with_plastic_family,
)
from app.exporters.cae.quantities import UNIT_SYSTEMS
from app.exporters.cae.text import ascii_fold
from app.tests.test_cae_exporters import (
    FULL,
    GOLDEN_DIR,
    _assert_no_removed_notice,
    _material,
    _prose,
    _without,
)

E_AT_T = 2.0e11  # Pa, invented: differs from the catalogue's 2.1e11 on purpose
TEMPERATURE = to_canonical(20, "degC", "K")[0]

#: Invented engineering series (strain, stress in Pa): origin, elastic limit,
#: hardening, then necking after the maximum.
ENGINEERING = [
    (0.0, 0.0),
    (0.00125, 250e6),
    (0.01, 300e6),
    (0.05, 380e6),
    (0.12, 420e6),
    (0.18, 400e6),
]


def _curve(curve_id: int, title: str, **extra) -> CurveProvenance:
    base = {
        "curve_id": curve_id,
        "title": title,
        "source_label": "Fonte de teste CAE",
        "source_is_demo": True,
        "license_label": "Licença de teste CAE",
        "citation": "Curva inventada para teste — não é ensaio.",
        "data_quality": "ESTIMADO",
        "is_demo": True,
    }
    return CurveProvenance(**{**base, **extra})


PLASTIC_INPUT = PlasticInput(
    curve=_curve(41, "Tração CAE-1 (engenharia)"),
    series_position=0,
    series_label=None,
    conditions="Tração uniaxial, 20 °C.",
    temperature=TEMPERATURE,
    modulus_curve=_curve(42, "Módulo de Young × temperatura CAE-1"),
)


def _rendered(fmt, build) -> str:
    """The file, in the format's own unit system when it has one (the Workbench XML)."""
    return fmt.render(build(fmt.unit_system or "mm-t-s"))


def _plastic_card(system: str = "mm-t-s", values=None, series=None, **material_flags):
    card = build_card(_material(values, **material_flags), UNIT_SYSTEMS[system])
    table = plastic_table(
        series or ENGINEERING, strain_measure="engineering", youngs_modulus=E_AT_T
    )
    return with_plastic(card, PLASTIC_INPUT, table)


# --- golden files -------------------------------------------------------------


@pytest.mark.parametrize("fmt", sorted(PLASTIC_FORMATS))
def test_each_plastic_format_matches_its_golden_file(fmt: str) -> None:
    rendered = _rendered(PLASTIC_FORMATS[fmt], _plastic_card)
    golden = GOLDEN_DIR / f"liga-exemplo-mm-t-s{PLASTIC_FORMATS[fmt].suffix}"
    if os.environ.get("UPDATE_CAE_GOLDEN"):
        golden.write_text(rendered, encoding="utf-8", newline="\n")
    assert rendered == golden.read_text(encoding="utf-8")


def test_the_plastic_formats_are_apart_from_the_elastic_ones() -> None:
    assert set(PLASTIC_FORMATS) == {
        "mapdl-plastic",
        "abaqus-plastic",
        "nastran-plastic",
        "lsdyna-plastic",
        "workbench-plastic",
    }
    assert not set(PLASTIC_FORMATS) & set(CAE_FORMATS)
    assert ALL_FORMATS == {**CAE_FORMATS, **PLASTIC_FORMATS, **FAMILY_FORMATS}
    assert all(f.plastic for f in PLASTIC_FORMATS.values())
    assert not any(f.plastic for f in CAE_FORMATS.values())


# --- the card ---------------------------------------------------------------------


def test_e_at_the_series_temperature_replaces_the_catalogue_value() -> None:
    card = _plastic_card("m-kg-s")
    assert card.values["young"].value == E_AT_T
    assert card.catalogue_young is not None and card.catalogue_young.value == 2.1e11
    text = _prose(ALL_FORMATS["abaqus-plastic"].render(card))
    assert "NAO usado" in text and "210000000000." in text
    assert "*ELASTIC, TYPE=ISOTROPIC\n200000000000., 0.3\n" in ALL_FORMATS["abaqus-plastic"].render(
        card
    )


def test_the_plastic_notice_replaces_the_elastic_one_and_the_rest_stay() -> None:
    card = _plastic_card()
    assert CAE_PLASTIC_NOTICE in card.notices and CAE_NOTICE not in card.notices
    assert card.notices == [CAE_PLASTIC_NOTICE]


def test_a_real_material_with_a_demo_curve_is_marked_internally() -> None:
    card = _plastic_card(is_demo=False, values=_with_real_sources())
    assert card.is_demo
    assert card.notices == [CAE_PLASTIC_NOTICE]


def _with_real_sources():
    return {
        k: replace(v, source_is_demo=False, source_label="Fonte real de teste")
        for k, v in FULL.items()
    }


@pytest.mark.parametrize(
    ("system", "yield_text"),
    [
        ("m-kg-s", "250312500."),
        ("mm-t-s", "250.3125"),
    ],
)
def test_stresses_are_converted_into_the_system_and_strain_is_not(
    system: str, yield_text: str
) -> None:
    card = _plastic_card(system)
    lines = ALL_FORMATS["abaqus-plastic"].render(card).splitlines()
    first = lines[lines.index("*PLASTIC") + 1]
    assert first == f"{yield_text}, 0."
    assert card.plastic is not None
    assert [r.plastic_strain for r in card.plastic.rows] == [
        r.plastic_strain for r in _plastic_card("in-lbf-s").plastic.rows
    ]


def test_us_system_writes_psi() -> None:
    card = _plastic_card("in-lbf-s")
    assert card.plastic is not None and card.plastic.stress_unit == "psi"
    # 250.3125 MPa in psi, through Pint (not a literal factor in the code).
    expected = to_canonical(250.3125, "MPa", "psi")[0]
    assert card.plastic.yield_stress == pytest.approx(expected)


# --- what each format writes ------------------------------------------------------


def test_abaqus_plastic_lines_are_stress_then_plastic_strain_from_zero() -> None:
    card = _plastic_card()
    lines = ALL_FORMATS["abaqus-plastic"].render(card).splitlines()
    i = lines.index("*PLASTIC")
    data = [tuple(float(x) for x in line.split(",")) for line in lines[i + 1 :]]
    assert data[0][1] == 0.0
    assert [d[1] for d in data] == sorted(d[1] for d in data)
    assert len(data) == len(card.plastic.rows)


def test_mapdl_plastic_uses_tb_plas_miso_with_one_point_per_row() -> None:
    card = _plastic_card()
    text = ALL_FORMATS["mapdl-plastic"].render(card)
    n = len(card.plastic.rows)
    assert f"\nTB,PLAS,MATID,1,{n},MISO\n" in text
    assert text.count("\nTBPT,DEFI,") == n
    assert "\nTBPT,DEFI,0.,250.3125\n" in text


def test_nastran_table_starts_at_the_origin_with_slope_e() -> None:
    card = _plastic_card()
    lines = ALL_FORMATS["nastran-plastic"].render(card).splitlines()
    start = next(i for i, line in enumerate(lines) if line.startswith("TABLES1*"))
    fields: list[str] = []
    # The parent card's second line is blank: a reader takes fields 6 to 9 from it.
    assert lines[start + 1] == "*"
    for line in lines[start + 2 :]:
        body = line[8:]
        fields += [body[k : k + 16].strip() for k in range(0, len(body), 16)]
    fields = [f for f in fields if f]
    assert fields[-1] == "ENDT"
    numbers = [float(f) for f in fields[:-1]]
    pairs = list(zip(numbers[::2], numbers[1::2], strict=True))
    assert pairs[0] == (0.0, 0.0)
    strain, stress = pairs[1]
    young_mpa = card.values["young"].value
    assert stress / strain == pytest.approx(young_mpa, rel=1e-9)
    mats1 = next(line for line in lines if line.startswith("MATS1*"))
    assert "PLASTIC" in mats1
    assert "MAT1*" in "\n".join(lines)


def test_lsdyna_plastic_points_lcss_to_a_curve_of_plastic_strain() -> None:
    card = _plastic_card()
    lines = ALL_FORMATS["lsdyna-plastic"].render(card).splitlines()
    assert lines[0] == "*KEYWORD" and lines[-1] == "*END"
    assert "*MAT_PIECEWISE_LINEAR_PLASTICITY_TITLE" in lines
    i = lines.index("*DEFINE_CURVE")
    points = [line for line in lines[i + 1 :] if line and not line.startswith(("$", "*"))][1:]
    assert len(points) == len(card.plastic.rows)
    assert float(points[0][:20]) == 0.0
    card2 = lines[lines.index("$#       c         p      lcss      lcsr        vp") + 1]
    assert card2[20:30].strip() == "1"


@pytest.mark.parametrize("fmt", sorted(PLASTIC_FORMATS))
@pytest.mark.parametrize("system", sorted(UNIT_SYSTEMS))
def test_every_plastic_file_keeps_the_notices_and_80_columns(fmt: str, system: str) -> None:
    if ALL_FORMATS[fmt].unit_system not in (None, system):
        pytest.skip("formato de sistema fixo")
    raw = ALL_FORMATS[fmt].render(_plastic_card(system))
    text = _prose(raw)
    assert ascii_fold(CAE_PLASTIC_NOTICE)[:40] in text
    _assert_no_removed_notice(raw)
    assert "D-119" in text
    assert "Medida declarada pela fonte: engenharia" in text
    assert "sigma_t = sigma*(1+eps)" in text
    if "xml" not in ALL_FORMATS[fmt].media_type:
        assert all(len(line) <= 80 for line in raw.splitlines()), fmt


def test_the_trail_counts_what_was_dropped_and_the_anchor() -> None:
    text = _prose(ALL_FORMATS["abaqus-plastic"].render(_plastic_card()))
    assert "tensao maxima de engenharia descartados: 1" in text
    assert "antes do limite elastico descartados: 1" in text
    assert "ancorado em eps_p = 0" in text
    assert "ponto exato, sem interpolacao" in text


# --- refusal ------------------------------------------------------------------------


@pytest.mark.parametrize("fmt", sorted(PLASTIC_FORMATS))
def test_a_plastic_format_without_a_table_is_refused(fmt: str) -> None:
    card = build_card(_material(), UNIT_SYSTEMS["mm-t-s"])
    reason = refusal_reason(card, PLASTIC_FORMATS[fmt]) or ""
    assert "falta a curva plástica" in reason


@pytest.mark.parametrize("fmt", sorted(PLASTIC_FORMATS))
def test_a_plastic_card_without_poisson_is_refused(fmt: str) -> None:
    card = _plastic_card(values=_without("coef_poisson"))
    assert "coeficiente de Poisson" in (refusal_reason(card, PLASTIC_FORMATS[fmt]) or "")


def test_lsdyna_plastic_also_requires_density() -> None:
    card = _plastic_card(values=_without("densidade"))
    assert "densidade" in (refusal_reason(card, PLASTIC_FORMATS["lsdyna-plastic"]) or "")
    for fmt in ("mapdl-plastic", "abaqus-plastic", "nastran-plastic"):
        assert refusal_reason(card, PLASTIC_FORMATS[fmt]) is None, fmt


def test_a_plastic_card_without_the_catalogue_e_still_has_e_at_temperature() -> None:
    card = _plastic_card(values=_without("modulo_young"))
    for fmt in PLASTIC_FORMATS.values():
        assert refusal_reason(card, fmt) is None, fmt.key


def test_mapdl_refuses_a_table_longer_than_its_limit() -> None:
    eps_y = 250e6 / E_AT_T
    series = [(eps_y, 250e6)] + [(0.01 + 0.001 * i, 300e6 + 1e5 * i) for i in range(100)]
    table = plastic_table(series, strain_measure="true", youngs_modulus=E_AT_T)
    card = with_plastic(build_card(_material(), UNIT_SYSTEMS["mm-t-s"]), PLASTIC_INPUT, table)
    assert len(card.plastic.rows) == 101
    reason = refusal_reason(card, PLASTIC_FORMATS["mapdl-plastic"]) or ""
    assert "admite até 100" in reason
    assert refusal_reason(card, PLASTIC_FORMATS["abaqus-plastic"]) is None


# --- one table per temperature (TM5-b1, D-299) --------------------------------------

#: The same alloy, hotter and softer; invented like the rest.
HOT_ENGINEERING = [(0.0, 0.0), (0.001, 180e6), (0.02, 220e6), (0.08, 280e6)]
E_HOT = 1.8e11
HOT = replace(PLASTIC_INPUT, series_position=1, temperature=to_canonical(300, "degC", "K")[0])


def _family_card(system: str = "mm-t-s", **material_flags):
    card = build_card(_material(**material_flags), UNIT_SYSTEMS[system])
    cold = plastic_table(ENGINEERING, strain_measure="engineering", youngs_modulus=E_AT_T)
    hot = plastic_table(HOT_ENGINEERING, strain_measure="engineering", youngs_modulus=E_HOT)
    # Hot first on purpose: the card orders by temperature, not by the series.
    return with_plastic_family(card, [(HOT, hot), (PLASTIC_INPUT, cold)])


@pytest.mark.parametrize("fmt", sorted(FAMILY_FORMATS))
def test_each_family_format_matches_its_golden_file(fmt: str) -> None:
    rendered = _rendered(FAMILY_FORMATS[fmt], _family_card)
    golden = GOLDEN_DIR / f"liga-exemplo-mm-t-s{FAMILY_FORMATS[fmt].suffix}"
    if os.environ.get("UPDATE_CAE_GOLDEN"):
        golden.write_text(rendered, encoding="utf-8", newline="\n")
    assert rendered == golden.read_text(encoding="utf-8")
    if "xml" not in FAMILY_FORMATS[fmt].media_type:
        assert all(len(line) <= 80 for line in rendered.splitlines() if not line.startswith("**"))


def test_the_abaqus_family_repeats_the_options_with_their_temperature() -> None:
    text = FAMILY_FORMATS["abaqus-plastic-temp"].render(_family_card())
    data = [line for line in text.splitlines() if not line.startswith("**")]
    elastic = data.index("*ELASTIC, TYPE=ISOTROPIC")
    assert data[elastic + 1 : elastic + 3] == ["200000., 0.3, 293.15", "180000., 0.3, 573.15"]
    rows = [[float(x) for x in line.split(",")] for line in data[data.index("*PLASTIC") + 1 :]]
    temperatures = [row[2] for row in rows]
    assert temperatures == sorted(temperatures) and set(temperatures) == {293.15, 573.15}
    # Every table starts at zero plastic strain.
    assert rows[0][1] == 0.0 and rows[temperatures.index(573.15)][1] == 0.0


def test_the_mapdl_family_sizes_the_table_by_the_longest() -> None:
    card = _family_card()
    text = FAMILY_FORMATS["mapdl-plastic-temp"].render(card)
    longest = max(len(member.rows) for member in card.plastic_family)
    lines = text.splitlines()
    assert f"TB,PLAS,MATID,2,{longest},MISO" in lines
    assert [line for line in lines if line.startswith("TBTEMP")] == [
        "TBTEMP,293.15",
        "TBTEMP,573.15",
    ]
    assert "MPDATA,EX,MATID,1,200000." in lines and "MPDATA,EX,MATID,2,180000." in lines
    # E comes only from the temperature table: no constant EX beside it.
    assert not any(line.startswith("MP,EX") for line in lines)


def test_a_family_in_us_units_writes_absolute_fahrenheit() -> None:
    card = _family_card("in-lbf-s")
    assert [round(member.temperature, 3) for member in card.plastic_family] == [68.0, 572.0]


def test_a_family_longer_than_the_limit_is_refused_by_its_longest_table() -> None:
    card = _family_card()
    fmt = replace(FAMILY_FORMATS["mapdl-plastic-temp"], plastic_max_points=3)
    assert "tem 4 pontos" in (refusal_reason(card, fmt) or "")


# --- Nastran, LS-DYNA and Workbench by temperature (D-305) ------------------------


def _large_fields(text: str, name: str) -> list[list[str]]:
    """Every ``name`` entry as its fields, by position, blanks included."""
    entries: list[list[str]] = []
    current: list[str] | None = None
    for line in text.splitlines():
        if line.startswith("$"):
            continue
        if not line.startswith("*"):
            current = [] if line[:8].strip() == f"{name}*" else None
            if current is not None:
                entries.append(current)
        if current is not None:
            body = line[8:].ljust(64)
            current += [body[k : k + 16].strip() for k in range(0, 64, 16)]
    return entries


def test_the_nastran_family_points_each_temperature_to_its_table() -> None:
    card = _family_card()
    text = FAMILY_FORMATS["nastran-plastic-temp"].render(card)
    (mats1,) = _large_fields(text, "MATS1")
    (tablest,) = _large_fields(text, "TABLEST")
    (matt1,) = _large_fields(text, "MATT1")
    (tablem1,) = _large_fields(text, "TABLEM1")
    tables = _large_fields(text, "TABLES1")
    assert mats1[1] == tablest[0] == "3" and mats1[2] == "PLASTIC"
    # LIMIT1 is the coldest yield: the field may not be blank with a TABLEST.
    assert float(mats1[6]) == pytest.approx(card.plastic_family[0].yield_stress)
    assert tablest[8:13] == ["293.15", "1", "573.15", "2", "ENDT"]
    assert [table[0] for table in tables] == ["1", "2"]
    assert matt1[1] == tablem1[0] == "4"
    # FLAT = 1: E is held at the ends, never extrapolated.
    assert tablem1[3] == "1"
    assert tablem1[8:13] == ["293.15", "200000.", "573.15", "180000.", "ENDT"]
    for table, member in zip(tables, card.plastic_family, strict=True):
        assert table[4:8] == [""] * 4 and table[8:10] == ["0.", "0."]
        assert float(table[11]) / float(table[10]) == pytest.approx(member.youngs_modulus)


def _dyna_curves(text: str) -> list[list[tuple[float, float]]]:
    curves: list[list[tuple[float, float]]] = []
    for block in text.split("*DEFINE_CURVE")[1:]:
        rows = [
            line
            for line in block.split("*DEFINE_TABLE")[0].splitlines()
            if line and not line.startswith(("$", "*"))
        ]
        curves.append([(float(r[:20]), float(r[20:40])) for r in rows[1:]])
    return curves


def test_the_lsdyna_family_shares_origin_and_end_as_the_manual_requires() -> None:
    card = _family_card()
    text = FAMILY_FORMATS["lsdyna-plastic-temp"].render(card)
    modulus, cold, hot = _dyna_curves(text)
    assert modulus == [(293.15, 200000.0), (573.15, 180000.0)]
    assert cold[0][0] == hot[0][0] == 0.0
    assert (
        cold[-1][0] == hot[-1][0] == pytest.approx(card.plastic_family[1].rows[-1].plastic_strain)
    )
    # The cut closes the longer curve on its own straight line, between two of its points.
    before, after = card.plastic_family[0].rows[-2:]
    share = (cold[-1][0] - before.plastic_strain) / (after.plastic_strain - before.plastic_strain)
    assert cold[-1][1] == pytest.approx(before.stress + share * (after.stress - before.stress))
    assert "1 pontos descartados no corte" in _prose(text)
    lines = text.splitlines()
    assert lines.index("*DEFINE_TABLE") < lines.index("*END")
    assert lines[-1] == "*END"


def test_the_lsdyna_family_refuses_curves_that_cross() -> None:
    card = build_card(_material(), UNIT_SYSTEMS["mm-t-s"])
    cold = plastic_table(ENGINEERING, strain_measure="engineering", youngs_modulus=E_AT_T)
    # Softer at yield and harder later than the cold one: invented, to cross it.
    crossing = [(0.0, 0.0), (0.001, 180e6), (0.02, 420e6), (0.08, 460e6)]
    hot = plastic_table(crossing, strain_measure="engineering", youngs_modulus=E_HOT)
    card = with_plastic_family(card, [(PLASTIC_INPUT, cold), (HOT, hot)])
    reason = refusal_reason(card, FAMILY_FORMATS["lsdyna-plastic-temp"]) or ""
    assert "se cruzam" in reason and "293.15" in reason and "573.15" in reason
    assert refusal_reason(card, FAMILY_FORMATS["nastran-plastic-temp"]) is None


def _workbench(fmt: str, card) -> tuple[ET.Element, dict[str, dict[str, list[float]]]]:
    """The parsed file and ``{property: {parameter: values}}``, names from ``Metadata``."""
    root = ET.fromstring(ALL_FORMATS[fmt].render(card).split("\n", 1)[1])
    names = {
        node.get("id"): node.findtext("Name")
        for tag in ("PropertyDetails", "ParameterDetails")
        for node in root.iter(tag)
    }
    content = {
        names[data.get("property")]: {
            names[p.get("parameter")]: [float(x) for x in p.findtext("Data").split(",")]
            for p in data.iter("ParameterValue")
        }
        for data in root.iter("PropertyData")
    }
    return root, content


def test_the_workbench_file_carries_the_catalogue_in_si_with_declared_units() -> None:
    card = build_card(_material(), UNIT_SYSTEMS["m-kg-s"])
    root, content = _workbench("workbench", card)
    assert root.tag == "EngineeringData"
    assert content["Density"] == {"Density": [7850.0]}
    # A single catalogue value has no temperature: none was declared.
    assert content["Elasticity"] == {"Young's Modulus": [2.1e11], "Poisson's Ratio": [0.3]}
    assert set(content) == {
        "Density",
        "Elasticity",
        "Coefficient of Thermal Expansion",
        "Thermal Conductivity",
        "Specific Heat",
    }
    units = {
        node.findtext("Name"): [
            (u.findtext("Name"), u.get("power", "1")) for u in node.iter("Unit")
        ]
        for node in root.iter("ParameterDetails")
    }
    assert units["Young's Modulus"] == [("Pa", "1")]
    assert units["Specific Heat"] == [("J", "1"), ("kg", "-1"), ("C", "-1")]
    assert units["Poisson's Ratio"] == []


def test_the_workbench_family_lists_every_point_with_its_temperature_in_celsius() -> None:
    card = _family_card("m-kg-s")
    root, content = _workbench("workbench-plastic-temp", card)
    assert "Temperatura no arquivo em graus Celsius" in root.findtext("Notes")
    hardening = content["Isotropic Hardening"]
    points = sum(len(member.rows) for member in card.plastic_family)
    assert {len(values) for values in hardening.values()} == {points}
    assert set(hardening["Temperature"]) == {20.0, 300.0}
    assert content["Elasticity"]["Young's Modulus"] == [2.0e11, 1.8e11]
    assert content["Elasticity"]["Temperature"] == [20.0, 300.0]
    # Every temperature starts at zero plastic strain.
    first_hot = hardening["Temperature"].index(300.0)
    assert hardening["Plastic Strain"][0] == hardening["Plastic Strain"][first_hot] == 0.0


def test_the_workbench_file_is_refused_without_poisson_and_omits_what_is_absent() -> None:
    fmt = CAE_FORMATS["workbench"]
    without = build_card(_material(_without("coef_poisson")), UNIT_SYSTEMS["m-kg-s"])
    assert "Poisson" in (refusal_reason(without, fmt) or "")
    card = build_card(_material(_without("densidade")), UNIT_SYSTEMS["m-kg-s"])
    _, content = _workbench("workbench", card)
    assert "Density" not in content
