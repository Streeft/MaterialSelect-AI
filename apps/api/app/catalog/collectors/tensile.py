"""Measured metal tests from two open repositories, into canonical bundles (D-326).

* ``al6061``: Mendeley Data rd6jm9tyb6 v2, CC BY 4.0. Engineering curves of one alloy in
  tension, nine lots and six temperatures. The plane-strain tests stay out: that is another
  stress state, and the sheet reads a stress–strain curve as plain tension.
* ``acos``: Zenodo 6965147 v1.0.0, CC BY 4.0. Structural steels: yield stress and modulus per
  specimen, composition, and the true curve of the monotonic tests.

Both snapshots are fixed files, checked by hash. What the source does not say is not filled in,
and no average is written: several tests make a range from the lowest to the highest.

**A curve keeps only measured points.** Strain read by a camera or an extensometer jitters, and
a function needs x to increase. So a point enters when its strain passes the highest one before
it. The others are counted in the report. Nothing is resampled or smoothed.
"""

from __future__ import annotations

import csv
import hashlib
import io
import math
import re
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

from app.catalog.collectors.common import (
    CollectorError,
    canonical_json,
    download,
    property_definition,
    sha256,
    write_bundle,
)

LICENCE = "CC-BY-4.0"
LICENCE_URL = "https://creativecommons.org/licenses/by/4.0/"
Points = list[tuple[float, float]]

AL_FILE = "al6061.zip"
AL_SHA256 = "985dd2409c761a6c2670db88b102238b9e9773c8f20ffb300ebb2aedb827feb7"
AL_URL = (
    "https://data.mendeley.com/public-files/datasets/rd6jm9tyb6/files/"
    "559cd828-c044-418a-837c-35ce161c02ab/file_downloaded"
)
_AL_NAME = re.compile(r"^T_(\d{3})_([A-I])_(\d)_\d{3}_\d{3}_\d{2}\.csv$")

STEEL_SUMMARY = "Overall_Summary_2022-08-30_v1-0-0.csv"
STEEL_CURVES = "Clean_Data_v1-0-0.zip"
STEEL_REFERENCES = "Database_References_v1-0-0.bib"
#: As Zenodo publishes them.
STEEL_MD5 = {
    STEEL_SUMMARY: "15411d5b67ffc6c87da78aa388f586b7",
    STEEL_CURVES: "fece95a8a88c54f39ef9ffc518922b31",
    STEEL_REFERENCES: "846887f787b06b6f0cf92e366e946428",
}
_STEEL_URL = "https://zenodo.org/api/records/6965147/files/{}/content"
#: Sources of specimens that are not the product as sold: welded or heated on purpose.
_HEATED = re.compile(r"\bHAZ\b|C/s")
#: Read and found wrong at the source. Never corrected here.
REJECTED_SOURCES = {
    "IPE270 flange": (
        "os ensaios repetem os do HEA160 e do IPE200, ponto a ponto, com a tensão multiplicada"
    ),
}
#: The row has 0.17% iron in an iron alloy: the columns are shifted.
REJECTED_COMPOSITIONS = {"Fe-SMA"}
_ELEMENTS = "C Si Mn P S N Cu Mo Ni Cr V Nb Ti Al B Zr Sn Ca H".split()
_MONOTONIC = "LP1"
#: First author of the campaigns that tested a plate of the same size, by citation key.
_AUTHORS = {"eljisr": "El Jisr", "ozden": "Ozden"}
#: A monotonic test never goes back this much. One that does is another protocol.
_MAX_REVERSAL = 0.005
_VALUES = {
    "limite_escoamento": (
        "yield_stress__mpa_",
        "Escoamento inicial, calculado pela fonte em cada ensaio.",
    ),
    "modulo_young": (
        "elastic_modulus__mpa_",
        "Módulo elástico inicial, calculado pela fonte em cada ensaio.",
    ),
}
_PIECES = [
    (re.compile(r"^(\d+)mm plate$"), r"chapa de \1 mm"),
    (re.compile(r"^(.+) web$"), r"alma do \1"),
    (re.compile(r"^(.+) flange$"), r"mesa do \1"),
    (re.compile(r"^(.+) corner$"), r"canto do \1"),
    (re.compile(r"^(.+) flat$"), r"face plana do \1"),
    (re.compile(r"^Rebar$"), "barra"),
]


def fetch(folder: Path, key: str) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    if key == "al6061":
        (folder / AL_FILE).write_bytes(download(AL_URL, accept="*/*"))
        return
    for name in STEEL_MD5:
        (folder / name).write_bytes(download(_STEEL_URL.format(name), accept="*/*"))


def increasing(points: Points) -> Points:
    """The measured points whose strain passes every strain before them."""
    kept: Points = []
    for x, y in points:
        if not kept or x > kept[-1][0]:
            kept.append((x, y))
    return kept


def largest_reversal(points: Points) -> float:
    top, worst = -math.inf, 0.0
    for x, _ in points:
        top = max(top, x)
        worst = max(worst, top - x)
    return worst


def _finite(rows: list[tuple[str, str]]) -> Points:
    points = []
    for x, y in rows:
        pair = (float(x), float(y))
        if all(math.isfinite(v) for v in pair):
            points.append(pair)
    return points


def _curve(external_id: str, material: str, title: str, series: list[dict], **extra: Any) -> dict:
    row = {
        "external_id": external_id,
        "material_external_id": material,
        "kind": "TENSAO_DEFORMACAO",
        "title": title,
        "x": {"quantity": "deformacao", "unit": "dimensionless"},
        "y": {"quantity": "tensao", "unit": "MPa"},
        "series": series,
        **extra,
    }
    return {**row, "raw_sha256": sha256(canonical_json(row))}


# --- Aluminium 6061-T651 -----------------------------------------------------


def al_records(files: dict[str, bytes]) -> tuple[dict[str, list[dict]], dict[str, int]]:
    left_out: Counter[str] = Counter()
    tests: dict[tuple[str, str], dict[int, Points]] = defaultdict(dict)
    for name, data in sorted(files.items()):
        match = _AL_NAME.match(name)
        if match is None:
            left_out["ensaio_fora_da_tracao_simples"] += 1
            continue
        rows = list(csv.reader(io.StringIO(data.decode())))
        if rows[0] != ["Strain", "Stress_MPa"]:
            raise CollectorError(f"{name}: colunas inesperadas {rows[0]}")
        raw = [(r[0], r[1]) for r in rows[1:] if r]
        points = _finite(raw)
        left_out["ponto_sem_numero"] += len(raw) - len(points)
        # The files close with a line at zero stress, one microstrain after the last reading.
        if points and points[-1][1] == 0.0:
            points.pop()
            left_out["linha_de_fecho_em_zero"] += 1
        kept = increasing(points)
        left_out["ponto_com_deformacao_que_recua"] += len(points) - len(kept)
        tests[match[2], match[3]][int(match[1])] = kept
    material = "al-6061-t651"
    curves = [
        _curve(
            f"{material}-{lot}{specimen}",
            material,
            f"Tração por temperatura, lote {lot}, corpo de prova {specimen}",
            [
                {"parameter": temperature, "points": [list(p) for p in points]}
                for temperature, points in sorted(by_temperature.items())
            ],
            parameter={"quantity": "temperatura", "unit": "degC"},
            strain_measure="engineering",
            description=(
                "Temperatura constante no ensaio. Deformação lida por correlação de imagens, "
                "com base de medida de 2 polegadas."
            ),
        )
        for (lot, specimen), by_temperature in sorted(tests.items())
    ]
    row = {
        "external_table": "mendeley-rd6jm9tyb6",
        "external_id": material,
        "name": "Alumínio 6061-T651, barras de 9 lotes",
        "class_external_id": "ensaios-aluminio",
        "description": (
            "Curvas de tração medidas em barras comerciais de nove lotes, de 20 a 300 °C. "
            "A fonte só traz as curvas."
        ),
        "keywords": ["6061", "6061-T651", "alumínio", "tração a quente"],
    }
    return {
        "material_classes.ndjson": [
            {
                "external_id": "ensaios-aluminio",
                "name": "Alumínio: ensaios de tração a quente",
                "slug": "ensaios-aluminio",
            }
        ],
        "materials.ndjson": [{**row, "raw_sha256": sha256(canonical_json(row))}],
        "material_curves.ndjson": curves,
    }, dict(left_out)


# --- Structural steels -------------------------------------------------------


def piece_name(source: str) -> str:
    for pattern, text in _PIECES:
        if pattern.match(source):
            return pattern.sub(text, source).replace("_", "/")
    raise CollectorError(f"Peça desconhecida: {source!r}")


def _specimen_key(row: dict[str, str]) -> str:
    return row["hidden_index"]


def _trace(data: bytes) -> tuple[Points, tuple[str, ...]]:
    rows = [
        {k.strip(): (v or "").strip() for k, v in r.items()}
        for r in csv.DictReader(io.StringIO(data.decode("utf-8-sig")))
    ]
    pairs = [(r["e_true"], r["Sigma_true"]) for r in rows if r["e_true"] and r["Sigma_true"]]
    return _finite(pairs), tuple(x for x, _ in pairs[:40])


def _range_row(material: str, slug: str, numbers: list[float], note: str) -> dict[str, Any]:
    base = {
        "material_external_id": material,
        "property_slug": slug,
        "original_unit": "MPa",
        "measurement_condition": "Temperatura ambiente",
        "notes": f"{note} {len(numbers)} ensaio(s), do menor ao maior.",
    }
    low, high = min(numbers), max(numbers)
    if low == high:
        return {**base, "value_kind": "scalar", "value": low}
    return {**base, "value_kind": "interval", "min": low, "max": high}


def steel_records(
    summary: list[dict[str, str]], curves: dict[str, bytes]
) -> tuple[dict[str, list[dict]], dict[str, int]]:
    left_out: Counter[str] = Counter()
    groups: dict[tuple[str, str, str, str], list[dict[str, str]]] = defaultdict(list)
    for row in summary:
        if row["source"] in REJECTED_SOURCES:
            left_out["ensaio_repetido_na_origem"] += 1
        elif _HEATED.search(row["source"]):
            left_out["material_aquecido_ou_soldado"] += 1
        else:
            groups[row["grade"], row["spec"], row["source"], row["citekey"]].append(row)

    traces = {
        _specimen_key(row): _trace(curves[row["file"]])
        for rows in groups.values()
        for row in rows
        if row["file"] in curves
    }
    # One strain record in two pieces is one test written twice: neither side is trusted.
    owners: dict[tuple[str, ...], set[str]] = defaultdict(set)
    for (_, _, source, _), rows in groups.items():
        for row in rows:
            _, head = traces.get(_specimen_key(row), ([], ()))
            if len(set(head)) > 8:
                owners[head].add(source)
    repeated = {head for head, sources in owners.items() if len(sources) > 1}

    materials, values, compositions, curve_rows = [], [], [], []
    for (grade, spec, source, citekey), rows in sorted(groups.items()):
        good = []
        for row in rows:
            if traces.get(_specimen_key(row), ([], ()))[1] in repeated:
                left_out["ensaio_repetido_na_origem"] += 1
            else:
                good.append(row)
        title = " ".join(part for part in (grade, spec) if part)
        # Two campaigns tested plates of the same size from different heats.
        slug = re.sub(r"[^a-z0-9]+", "-", f"{title} {source} {citekey[:12]}".lower()).strip("-")
        numbers = {
            prop: [float(r[column]) for r in good if r[column]]
            for prop, (column, _) in _VALUES.items()
        }
        if not all(numbers.values()):
            left_out["peca_sem_escoamento_ou_modulo"] += 1
            continue
        for prop, (_, note) in _VALUES.items():
            values.append(_range_row(slug, prop, numbers[prop], note))
        shares = {e: rows[0][e.lower()] for e in _ELEMENTS if rows[0][e.lower()]}
        if any({e: r[e.lower()] for e in _ELEMENTS if r[e.lower()]} != shares for r in rows):
            raise CollectorError(f"{slug}: composições diferentes na mesma peça")
        if grade in REJECTED_COMPOSITIONS and shares:
            left_out["composicao_em_coluna_errada"] += 1
            shares = {}
        position = 0
        for element, text in shares.items():
            # "0.0" may be a measured trace or a blank: it does not say which.
            if float(text) == 0.0:
                left_out["teor_zero_ambiguo"] += 1
                continue
            compositions.append(
                {
                    "material_external_id": slug,
                    "element": element,
                    "state": "range",
                    "nominal": float(text),
                    "unit": "percent",
                    "position": position,
                }
            )
            position += 1
        for row in good:
            points, _ = traces.get(_specimen_key(row), ([], ()))
            if row["lp"] != _MONOTONIC or not points:
                continue
            if largest_reversal(points) > _MAX_REVERSAL:
                left_out["ensaio_monotonico_que_recua"] += 1
                continue
            kept = increasing(points)
            left_out["ponto_com_deformacao_que_recua"] += len(points) - len(kept)
            name = f", corpo de prova {row['id']}" if row["id"] else ""
            curve_rows.append(
                _curve(
                    f"{slug}-{row['hidden_index']}",
                    slug,
                    f"Tração monotônica{name}",
                    [{"points": [list(p) for p in kept]}],
                    strain_measure="true",
                    description="Curva reduzida pela fonte, até a deformação que ela registrou.",
                )
            )
        entry = {
            "external_table": "zenodo-6965147",
            "external_id": slug,
            "name": (
                f"Aço {title}, {piece_name(source)}"
                if grade != "Fe-SMA"
                else f"Liga de ferro com memória de forma, {piece_name(source)}"
            ),
            "class_external_id": "ensaios-acos-estruturais",
            "description": (
                "Ensaios de tração e cíclicos de laboratório nesta peça. "
                + (f"Referência na base: {citekey}." if citekey else "Sem artigo citado na base.")
            ),
            "keywords": [grade, *([f"{grade}{spec}"] if spec else []), "aço estrutural"],
        }
        materials.append(entry)
    names = Counter(m["name"] for m in materials)
    for entry in materials:
        if names[entry["name"]] > 1:
            author = next((a for k, a in _AUTHORS.items() if k in entry["external_id"]), None)
            entry["name"] += f" (ensaios de {author})"
    if len({m["name"] for m in materials}) != len(materials):
        raise CollectorError("Dois materiais ficaram com o mesmo nome")
    materials = [{**m, "raw_sha256": sha256(canonical_json(m))} for m in materials]
    return {
        "material_classes.ndjson": [
            {
                "external_id": "ensaios-acos-estruturais",
                "name": "Aços estruturais: ensaios de laboratório",
                "slug": "ensaios-acos-estruturais",
            }
        ],
        "property_definitions.ndjson": [property_definition(slug) for slug in _VALUES],
        "materials.ndjson": materials,
        "material_values.ndjson": values,
        "material_compositions.ndjson": compositions,
        "material_curves.ndjson": curve_rows,
    }, dict(left_out)


# --- Snapshots and bundles ---------------------------------------------------


def _read(folder: Path, name: str) -> bytes:
    path = folder / name
    if not path.is_file():
        raise CollectorError(f"Falta {name} em {folder}")
    return path.read_bytes()


def _csv_members(data: bytes) -> dict[str, bytes]:
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        return {n: archive.read(n) for n in archive.namelist() if n.endswith(".csv")}


def build(folder: Path, output: Path, key: str, accessed_on: str) -> dict[str, Any]:
    if key == "al6061":
        data = _read(folder, AL_FILE)
        if sha256(data) != AL_SHA256:
            raise CollectorError("O arquivo do alumínio não é o da versão aprovada")
        members = {n.rsplit("/", 1)[-1]: d for n, d in _csv_members(data).items()}
        files, left_out = al_records(members)
        meta = {
            "slug": "mendeley-al6061-t651-v2",
            "name": "Curvas de tração do alumínio 6061-T651",
            "release": "v2",
            "lineage": "mendeley-al6061-t651",
            "source_sha256": AL_SHA256,
            "authors": "Aakash, B.S.; Connors, JohnPatrick; Shields, Michael",
            "title": (
                "Stress-strain data for aluminum 6061-T651 from 9 lots at 6 temperatures under "
                "uniaxial and plain strain tension"
            ),
            "publisher": "Mendeley Data",
            "year": 2019,
            "provenance": (
                "Ensaios de laboratório em CC BY 4.0. Entram só os de tração simples, com os pontos "
                "que a fonte mediu."
            ),
            "url": "https://doi.org/10.17632/rd6jm9tyb6.2",
        }
    else:
        raw = {name: _read(folder, name) for name in STEEL_MD5}
        for name, data in raw.items():
            if hashlib.md5(data, usedforsecurity=False).hexdigest() != STEEL_MD5[name]:
                raise CollectorError(f"{name} não é o da versão aprovada")
        summary = list(csv.DictReader(io.StringIO(raw[STEEL_SUMMARY].decode("utf-8-sig"))))
        files, left_out = steel_records(summary, _csv_members(raw[STEEL_CURVES]))
        meta = {
            "slug": "zenodo-acos-estruturais-1-0-0",
            "name": "Ensaios de aços estruturais",
            "release": "1.0.0",
            "lineage": "zenodo-acos-estruturais",
            "source_sha256": sha256(b"".join(raw[name] for name in sorted(raw))),
            "authors": (
                "Hartloper, Alexander R.; Ozden, Selimcan; de Castro e Sousa, Albano; "
                "Lignos, Dimitrios G."
            ),
            "title": (
                "Database of Uniaxial Cyclic and Tensile Coupon Tests for Structural "
                "Metallic Materials"
            ),
            "publisher": "Zenodo",
            "year": 2022,
            "provenance": (
                "Ensaios de laboratório em CC BY 4.0. Ficam fora as peças aquecidas e os ensaios "
                "repetidos na origem."
            ),
            "url": "https://doi.org/10.5281/zenodo.6965147",
        }
    dataset = {
        **meta,
        "license_label": LICENCE,
        "license_url": LICENCE_URL,
        "accessed_on": accessed_on,
    }
    counts = write_bundle(output, dataset, files)
    return {"dataset": dataset["slug"], "counts": counts, "left_out": left_out}
