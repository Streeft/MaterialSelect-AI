"""JARVIS-DFT, 3D and 2D, from the two approved figshare items (D-305).

Approved in ``docs/catalogo/fontes.md`` §3: item 6815699 **v11** (3D) and 6815705 **v8**
(2D), CC-BY-4.0, read from DataCite because the figshare API returns an empty licence. The
file of each version is pinned by its MD5: another file is another verdict.

Everything here is **calculated** (DFT, OptB88vdW functional), never measured, and the
bundle declares it (``data_quality: CALCULADO``, D-302).

What enters:

* **3D:** crystals on the convex hull (``ehull`` = 0) with both Voigt moduli above zero.
  The whole item has 93 902 crystals, most of them unstable or without elastic data.
* **2D:** every monolayer, with band gap, formation and exfoliation energy. Its ``density``
  is **left out**: it counts the vacuum of the simulation cell, not the material.
* Poisson's ratio only between -1 and 0.5, the bounds of a stable isotropic solid.
* The composition in mass percent, from the formula and the standard atomic weights. It
  is stoichiometry, not an analysis, and each row says so in its condition.

The ICSD number and the identifier of the starting structure are not copied.
"""

from __future__ import annotations

import hashlib
import io
import json
import re
import zipfile
from dataclasses import dataclass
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
from app.domain.atomic_weights import atomic_weight

CITATION = (
    "Choudhary, K. et al. The joint automated repository for various integrated simulations "
    "(JARVIS) for data-driven materials design. npj Computational Materials 6, 173 (2020)."
)
LICENCE = "CC-BY-4.0"
LICENCE_URL = "https://creativecommons.org/licenses/by/4.0/legalcode"
_TABLE = "JARVIS-DFT"


@dataclass(frozen=True)
class Item:
    key: str
    name: str
    doi: str
    release: str
    file_url: str
    file_md5: str
    year: int


ITEMS = {
    "3d": Item(
        "3d",
        "JARVIS-DFT 3D",
        "10.6084/m9.figshare.6815699.v11",
        "v11",
        "https://ndownloader.figshare.com/files/64391379",
        "c3179161ef0d029cf1fa70da463aac6e",
        2025,
    ),
    "2d": Item(
        "2d",
        "JARVIS-DFT 2D",
        "10.6084/m9.figshare.6815705.v8",
        "v8",
        "https://ndownloader.figshare.com/files/38521268",
        "d0ef2601c2d0459e2f2190a53e672c15",
        2022,
    ),
}

_ENERGY = "[mass] * [length] ** 2 / [time] ** 2"


def _energy_definition(slug: str, name: str, symbol: str, description: str, category: str) -> dict:
    return {
        "slug": slug,
        "name": name,
        "symbol": symbol,
        "description": description,
        "category": category,
        "physical_dimension": _ENERGY,
        "canonical_unit": "eV",
        "accepted_units": ["eV", "meV"],
        "is_interval": False,
        "better_direction": "NEUTRAL",
        "allows_log_scale": False,
    }


#: Properties the catalogue did not have. No value here, only what the number means.
NEW_PROPERTIES = {
    "gap_optb88vdw": _energy_definition(
        "gap_optb88vdw",
        "Gap de banda (DFT, OptB88vdW)",
        "Eg",
        "Calculado com o funcional OptB88vdW, que costuma dar um gap menor que o medido.",
        "ELETRICA",
    ),
    "gap_tbmbj": _energy_definition(
        "gap_tbmbj",
        "Gap de banda (DFT, TBmBJ)",
        "Eg",
        "Calculado com o potencial TBmBJ.",
        "ELETRICA",
    ),
    "energia_formacao_dft": _energy_definition(
        "energia_formacao_dft",
        "Energia de formação por átomo (DFT)",
        "ΔHf",
        "Por átomo, calculada com o funcional OptB88vdW.",
        "FISICA",
    ),
    "energia_esfoliacao_dft": _energy_definition(
        "energia_esfoliacao_dft",
        "Energia de esfoliação por átomo (DFT)",
        "Eexf",
        "Por átomo, para separar uma camada do cristal.",
        "FISICA",
    ),
}

#: slug -> (field of the item, unit the item declares).
_VALUES = {
    "3d": {
        "densidade": ("density", "g/cm**3"),
        "modulo_volumetrico": ("bulk_modulus_kv", "GPa"),
        "modulo_cisalhamento": ("shear_modulus_gv", "GPa"),
        "coef_poisson": ("poisson", "dimensionless"),
        "gap_optb88vdw": ("optb88vdw_bandgap", "eV"),
        "gap_tbmbj": ("mbj_bandgap", "eV"),
        "energia_formacao_dft": ("formation_energy_peratom", "eV"),
    },
    "2d": {
        "gap_optb88vdw": ("optb88vdw_bandgap", "eV"),
        "gap_tbmbj": ("mbj_bandgap", "eV"),
        "energia_formacao_dft": ("formation_energy_peratom", "eV"),
        "energia_esfoliacao_dft": ("exfoliation_energy", "meV"),
    },
}
_NOTES = {
    "modulo_volumetrico": "Média de Voigt do tensor elástico calculado.",
    "modulo_cisalhamento": "Média de Voigt do tensor elástico calculado.",
}
_CRYSTAL = {
    "cubic": "Cúbico",
    "tetragonal": "Tetragonal",
    "orthorhombic": "Ortorrômbico",
    "monoclinic": "Monoclínico",
    "hexagonal": "Hexagonal",
    "trigonal": "Trigonal",
    "triclinic": "Triclínico",
}
_FORMULA = re.compile(r"([A-Z][a-z]?)(\d*)")


def _number(value: object) -> float | None:
    """The item writes an absent number as ``"na"``: absent, never zero."""
    if isinstance(value, bool) or not isinstance(value, int | float):
        return None
    return float(value)


def check_licence(datacite: bytes, item: Item) -> None:
    attributes = json.loads(datacite)["data"]["attributes"]
    identifiers = {str(r.get("rightsIdentifier")).lower() for r in attributes["rightsList"]}
    if attributes["doi"].lower() != item.doi or identifiers != {LICENCE.lower()}:
        raise CollectorError(f"O DataCite não confirma {item.doi} em {LICENCE}: {identifiers}")


def fetch(item: Item, folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    licence = download(f"https://api.datacite.org/dois/{item.doi}")
    check_licence(licence, item)
    (folder / f"{item.key}.datacite.json").write_bytes(licence)
    (folder / f"{item.key}.zip").write_bytes(download(item.file_url, accept="*/*"))


def read_snapshot(folder: Path, item: Item) -> tuple[list[dict[str, Any]], str]:
    check_licence((folder / f"{item.key}.datacite.json").read_bytes(), item)
    raw = (folder / f"{item.key}.zip").read_bytes()
    if hashlib.md5(raw, usedforsecurity=False).hexdigest() != item.file_md5:
        raise CollectorError(f"O arquivo de {item.name} não é o da versão aprovada {item.release}.")
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        (name,) = archive.namelist()
        return json.loads(archive.read(name)), sha256(raw)


def mass_percent(formula: str) -> dict[str, float] | None:
    """The formula as mass percent; None when an element has no standard atomic weight."""
    atoms: dict[str, int] = {}
    if "".join(f"{e}{n}" for e, n in _FORMULA.findall(formula)) != formula or not formula:
        return None
    for element, count in _FORMULA.findall(formula):
        atoms[element] = atoms.get(element, 0) + int(count or 1)
    masses: dict[str, float] = {}
    for element, count in atoms.items():
        weight = atomic_weight(element)
        if weight is None:
            return None
        masses[element] = weight * count
    total = sum(masses.values())
    return {element: 100.0 * (mass / total) for element, mass in masses.items()}


def selects(record: dict[str, Any], key: str) -> bool:
    if key == "2d":
        return True
    bulk, shear = _number(record["bulk_modulus_kv"]), _number(record["shear_modulus_gv"])
    return (
        _number(record["ehull"]) == 0.0
        and bulk is not None
        and shear is not None
        and bulk > 0.0
        and shear > 0.0
    )


def _admitted(slug: str, value: float) -> bool:
    if slug == "coef_poisson":
        return -1.0 < value < 0.5
    if slug == "densidade":
        return value > 0.0
    return True


def records(rows: list[dict[str, Any]], item: Item) -> tuple[dict[str, list[dict]], dict[str, int]]:
    """The bundle's files and what was left out, counted by reason."""
    root = f"jarvis-dft-{item.key}"
    fields = _VALUES[item.key]
    classes = [
        {
            "external_id": root,
            "name": item.name,
            "slug": root,
            "description": "Cristais calculados por DFT. Nenhum valor é de ensaio.",
        }
    ]
    left_out: dict[str, int] = {"fora_do_recorte": 0, "valor_fora_do_limite_fisico": 0}
    left_out["sem_composicao"] = 0
    materials: list[dict] = []
    values: list[dict] = []
    compositions: list[dict] = []
    systems: set[str] = set()
    for record in sorted(rows, key=lambda r: int(str(r["jid"]).rsplit("-", 1)[1])):
        if not selects(record, item.key):
            left_out["fora_do_recorte"] += 1
            continue
        jid, formula = str(record["jid"]), str(record["formula"])
        system = str(record["crys"])
        systems.add(system)
        kept = {
            field: record.get(field)
            for field in ("jid", "formula", "spg_symbol", "crys", "ehull")
            + tuple(field for field, _ in fields.values())
        }
        materials.append(
            {
                "external_table": _TABLE,
                "external_id": jid,
                "name": f"{formula} ({record['spg_symbol']}, {jid})",
                "class_external_id": f"{root}-{system}",
                "description": (
                    f"Calculado por DFT, funcional OptB88vdW. Grupo espacial "
                    f"{record['spg_symbol']}. Não é medida de ensaio."
                ),
                "keywords": [formula, jid, "DFT"],
                "raw_sha256": sha256(canonical_json(kept)),
            }
        )
        for slug, (field, unit) in fields.items():
            value = _number(record.get(field))
            if value is None:
                continue
            if not _admitted(slug, value):
                left_out["valor_fora_do_limite_fisico"] += 1
                continue
            row = {
                "material_external_id": jid,
                "property_slug": slug,
                "value_kind": "scalar",
                "value": value,
                "original_unit": unit,
                "measurement_condition": "Cálculo DFT, sem temperatura",
            }
            values.append({**row, "notes": _NOTES[slug]} if slug in _NOTES else row)
        shares = mass_percent(formula)
        if shares is None:
            left_out["sem_composicao"] += 1
            continue
        for position, (element, share) in enumerate(shares.items()):
            compositions.append(
                {
                    "material_external_id": jid,
                    "element": element,
                    "state": "range",
                    "nominal": share,
                    "unit": "percent",
                    "position": position,
                    "notes": "Da fórmula química, não de análise.",
                }
            )
    classes += [
        {
            "external_id": f"{root}-{system}",
            "parent_external_id": root,
            "name": f"{item.name}: {_CRYSTAL[system].lower()}",
            "slug": f"{root}-{system}",
        }
        for system in sorted(systems)
    ]
    used = {row["property_slug"] for row in values}
    return {
        "material_classes.ndjson": classes,
        "property_definitions.ndjson": [
            NEW_PROPERTIES.get(slug) or property_definition(slug) for slug in fields if slug in used
        ],
        "materials.ndjson": materials,
        "material_values.ndjson": values,
        "material_compositions.ndjson": compositions,
    }, left_out


def build(folder: Path, output: Path, item: Item, accessed_on: str) -> dict[str, Any]:
    rows, digest = read_snapshot(folder, item)
    files, left_out = records(rows, item)
    dataset = {
        "slug": f"jarvis-dft-{item.key}-{item.release}",
        "name": item.name,
        "release": item.release,
        "lineage": f"jarvis-dft-{item.key}",
        "source_sha256": digest,
        "license_label": LICENCE,
        "license_url": LICENCE_URL,
        "provenance": f"{CITATION} Item: https://doi.org/{item.doi}",
        "data_quality": "CALCULADO",
        "authors": "Choudhary, Kamal et al.",
        "title": item.name,
        "publisher": "figshare",
        "year": item.year,
        "url": f"https://doi.org/{item.doi}",
        "accessed_on": accessed_on,
    }
    counts = write_bundle(output, dataset, files)
    return {"dataset": dataset["slug"], "counts": counts, "left_out": left_out}
