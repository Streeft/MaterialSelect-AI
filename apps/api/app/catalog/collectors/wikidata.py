"""Wikidata, structured data only (CC0), into a canonical bundle (D-305).

Approved in ``docs/catalogo/fontes.md`` §3 and §4.2, with one condition that shapes this
file: **CC0 does not launder the origin**. A statement enters only with a reference that
names a source, and the reference goes into the value's note with the item and the
statement. These do not count, or bar the statement:

* "imported from Wikipedia" and a Wikimedia page as the reference: a copy, not a source;
* any reference to a base this project refused (:data:`REFUSED`): the statement stays out
  even if another reference is acceptable;
* any reference to a base whose verdict is still conditional (:data:`PENDING`). Most of the
  elastic data of Wikidata was copied from the Materials Project, which waits for the
  author's own reading of its terms (condition C0). It is also DFT, and this bundle is not
  declared as calculated: a statement whose method is DFT stays out for that reason too.

A declared range ("lower limit", "upper limit") enters as the range. The number in the
middle of it is an average somebody made, so it is not written.

**Nothing is chosen between two numbers.** Only the statements Wikidata itself ranks best
are read; when two of them still disagree, the property stays absent for that item and the
report counts it.

Scope: the chemical elements, and the items with an accepted value of an engineering
property (:data:`TRIGGERS`). The tens of thousands of compounds with only a melting point are not a
materials catalogue.
"""

from __future__ import annotations

import json
import math
import re
import time
import urllib.parse
from collections import Counter
from pathlib import Path
from typing import Any

from app.calculations.units import UnitError, to_canonical
from app.catalog.collectors.common import (
    CollectorError,
    canonical_json,
    download,
    property_definition,
    sha256,
    write_bundle,
)

SPARQL = "https://query.wikidata.org/sparql"
API = "https://www.wikidata.org/w/api.php"
LICENCE = "CC0-1.0"
LICENCE_URL = "https://creativecommons.org/publicdomain/zero/1.0/"
LANGUAGES = ("pt-br", "pt", "en")
BATCH = 50

#: Wikidata property -> the catalogue's slug.
PROPERTIES = {
    "P2054": "densidade",
    "P5480": "modulo_young",
    "P5593": "coef_poisson",
    "P5668": "modulo_volumetrico",
    "P5673": "modulo_cisalhamento",
    "P5681": "modulo_flexao",
    "P5529": "limite_escoamento",
    "P5479": "resistencia_tracao",
    "P5669": "resistencia_compressao",
    "P5677": "resistencia_flexao",
    "P5706": "resistencia_cisalhamento",
    "P5811": "alongamento",
    "P2068": "condutividade_termica",
    "P5672": "coef_expansao_termica",
    "P2056": "calor_especifico",
    "P5674": "difusividade_termica",
    "P2101": "temp_fusao",
    "P5670": "temp_transicao_vitrea",
    "P5682": "temp_deflexao_termica",
    "P5679": "resistividade_eletrica",
    "P2055": "condutividade_eletrica",
    "P14669": "rigidez_dieletrica",
}
#: Common to every compound: alone, they do not make an item a material.
_COMMON = {"P2054", "P2101", "P2056", "P2055", "P5670"}
TRIGGERS = tuple(p for p in PROPERTIES if p not in _COMMON)
_ENGINEERING = {PROPERTIES[p] for p in TRIGGERS}
_MAY_BE_NEGATIVE = {"coef_expansao_termica", "coef_poisson"}
ELEMENT = "Q11344"

#: The unit item's English label -> the Pint unit. Any other unit leaves the value out.
UNITS = {
    "1": "dimensionless",
    "gram per cubic centimetre": "g/cm**3",
    "kilogram per cubic metre": "kg/m**3",
    "gram per cubic metre": "g/m**3",
    "gram per litre": "g/L",
    "gram per liter": "g/L",
    "kilogram per litre": "kg/L",
    "kilogram per cubic decimetre": "kg/L",
    "gigapascal": "GPa",
    "megapascal": "MPa",
    "kilopascal": "kPa",
    "pascal": "Pa",
    "newton per square millimetre": "MPa",
    "watt per metre kelvin": "W/(m*K)",
    "watt per metre-kelvin": "W/(m*K)",
    "reciprocal kelvin": "1/K",
    "micrometre per metre kelvin": "um/(m*K)",
    "per kelvin": "1/K",
    "joule per kilogram kelvin": "J/(kg*K)",
    "joule per kilogram and kelvin": "J/(kg*K)",
    "joule per gram kelvin": "J/(g*K)",
    "joule per kilogram kelvin difference": "J/(kg*K)",
    "square metre per second": "m**2/s",
    "square millimetre per second": "mm**2/s",
    "kelvin": "kelvin",
    "degree celsius": "degC",
    "degree fahrenheit": "degF",
    "ohm metre": "ohm*m",
    "ohm-metre": "ohm*m",
    "nanoohm metre": "nohm*m",
    "siemens per metre": "S/m",
    "ampere per volt metre": "S/m",
    "percent": "percent",
}

#: Bases refused in ``docs/catalogo/fontes.md`` (§3 and §5) and the Granta (§6), as they
#: appear in the name of a source or in the address of a reference.
REFUSED = re.compile(
    r"matweb|total ?materia|keytometals|key to metals|asminternational|asm international"
    r"|asm (?:metals )?(?:hand|desk)|\basm materials|aerospace specification metals"
    r"|asm\.matweb|mmpds|campusplastics|campus plastics|webbook\.nist|nist chemistry webbook"
    r"|nist\.gov/srd|srdata\.nist|nist standard reference data|granta|grantadesign|edupack",
    re.IGNORECASE,
)
#: Conditional verdict in ``docs/catalogo/fontes.md`` §4.1: the Materials Project, by name
#: and by the DOIs of its two papers Wikidata cites.
PENDING = re.compile(
    r"materials ?project|10\.1063/1\.4812323|10\.1038/sdata\.2015\.9|charting the complete elastic",
    re.IGNORECASE,
)
#: Statements read and found wrong at the source, each with why. Never corrected here:
#: the value stays absent until Wikidata fixes it.
REJECTED = {
    # 0.8 S/m for a nickel alloy: a metal conducts about a million times more.
    ("Q55843475", "P2055"),
    # 147 S/m for americium, a metal: the same kind of slip.
    ("Q1872", "P2055"),
}
_WIKIMEDIA = re.compile(
    r"//(?:[a-z0-9-]+\.)*(?:wikipedia|wikimedia|wikidata|wiktionary|wikibooks)\.org", re.IGNORECASE
)
_STATED_IN, _URL, _TITLE = "P248", "P854", "P1476"
#: Identifiers that name a source by themselves.
_IDENTIFIERS = {
    "P356": "DOI",
    "P212": "ISBN",
    "P957": "ISBN",
    "P1931": "NIOSH Pocket Guide",
}
_METHOD, _DFT = "P459", re.compile(r"density functional theory", re.IGNORECASE)
_LOWER, _UPPER = "P5447", "P5448"


def _entities(ids: list[str], props: str) -> dict[str, Any]:
    found: dict[str, Any] = {}
    for start in range(0, len(ids), BATCH):
        query = urllib.parse.urlencode(
            {
                "action": "wbgetentities",
                "ids": "|".join(ids[start : start + BATCH]),
                "props": props,
                "languages": "|".join(LANGUAGES),
                "format": "json",
                "maxlag": "5",
            }
        )
        answer = json.loads(download(f"{API}?{query}"))
        if "error" in answer:
            raise CollectorError(f"A Wikidata recusou o pedido: {answer['error'].get('info')}")
        found.update(answer["entities"])
        time.sleep(1.5)
    return found


def _items(pattern: str) -> set[str]:
    data = urllib.parse.urlencode({"query": f"SELECT DISTINCT ?i WHERE {{ {pattern} }}"}).encode()
    rows = json.loads(download(SPARQL, data, "application/sparql-results+json"))
    time.sleep(1.5)
    return {b["i"]["value"].rsplit("/", 1)[1] for b in rows["results"]["bindings"]}


def _snaks(statement: dict[str, Any]) -> list[dict[str, Any]]:
    out = [statement["mainsnak"]]
    for group in [statement.get("qualifiers", {})] + [
        reference["snaks"] for reference in statement.get("references", [])
    ]:
        for snaks in group.values():
            out += snaks
    return out


def _linked(entity: dict[str, Any]) -> set[str]:
    """Every item and property whose label ``build`` needs to write in words."""
    ids: set[str] = set()
    for statement in (s for claims in entity["claims"].values() for s in claims):
        ids |= set(statement.get("qualifiers", {}))
        for snak in _snaks(statement):
            value = snak.get("datavalue", {}).get("value")
            if isinstance(value, dict) and str(value.get("id", "")).startswith("Q"):
                ids.add(value["id"])
            if isinstance(value, dict) and "/" in str(value.get("unit", "")):
                ids.add(value["unit"].rsplit("/", 1)[1])
    return ids


def fetch(folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    elements = _items(f"?i wdt:P31 wd:{ELEMENT}")
    declared: set[str] = set()
    for prop in TRIGGERS:
        declared |= _items(f"?i p:{prop} ?s . ?s prov:wasDerivedFrom ?r")
    kept: dict[str, Any] = {}
    wanted = {*PROPERTIES, "P246"}
    for qid, entity in _entities(sorted(elements | declared), "labels|claims|info").items():
        kept[qid] = {
            "labels": entity.get("labels", {}),
            "lastrevid": entity.get("lastrevid"),
            "claims": {p: c for p, c in entity.get("claims", {}).items() if p in wanted},
        }
    linked = sorted(set().union(*(_linked(entity) for entity in kept.values())))
    labels = {
        qid: {k: v["value"] for k, v in entity.get("labels", {}).items()}
        for qid, entity in _entities(linked, "labels").items()
    }
    snapshot = {"elements": sorted(elements), "items": kept, "labels": labels}
    (folder / "wikidata.json").write_bytes(canonical_json(snapshot))


def _label(labels: dict[str, str], languages: tuple[str, ...] = LANGUAGES) -> str | None:
    return next((labels[lang] for lang in languages if labels.get(lang)), None)


def reference_text(
    statement: dict[str, Any], labels: dict[str, dict[str, str]]
) -> tuple[str | None, str]:
    """The references that name a source, in words, or None and the reason."""
    accepted: list[str] = []
    for reference in statement.get("references", []):
        parts: list[str] = []
        for prop, name in _IDENTIFIERS.items():
            for snak in reference["snaks"].get(prop, []):
                if "datavalue" in snak:
                    parts.append(f"{name} {snak['datavalue']['value']}")
        for prop in (_STATED_IN, _TITLE, _URL):
            for snak in reference["snaks"].get(prop, []):
                value = snak.get("datavalue", {}).get("value")
                if isinstance(value, dict) and "id" in value:
                    parts.append(_label(labels.get(value["id"], {}), ("en", "pt")) or value["id"])
                elif isinstance(value, dict) and "text" in value:
                    parts.append(str(value["text"]))
                elif isinstance(value, str):
                    parts.append(value)
        text = ", ".join(dict.fromkeys(parts))
        if REFUSED.search(text):
            return None, "fonte_recusada"
        if PENDING.search(text):
            return None, "fonte_com_veredito_pendente"
        if text and not _WIKIMEDIA.search(text):
            accepted.append(text)
    return "; ".join(accepted) or None, "sem_fonte_nomeada"


def _calculated(statement: dict[str, Any], labels: dict[str, dict[str, str]]) -> bool:
    methods = statement.get("qualifiers", {}).get(_METHOD, [])
    ids = [s.get("datavalue", {}).get("value", {}).get("id", "") for s in methods]
    return any(_DFT.search(labels.get(i, {}).get("en", "")) for i in ids)


def _range(
    statement: dict[str, Any], labels: dict[str, dict[str, str]], unit: str
) -> tuple[float, float] | None:
    """The declared limits, when both are there and in the unit of the value."""
    limits = []
    for prop in (_LOWER, _UPPER):
        snaks = statement.get("qualifiers", {}).get(prop, [])
        quantity = _quantity(snaks[0], labels) if len(snaks) == 1 else None
        if quantity is None or quantity[1] != unit:
            return None
        limits.append(quantity[0])
    return (limits[0], limits[1]) if limits[0] < limits[1] else None


def _quantity(snak: dict[str, Any], labels: dict[str, dict[str, str]]) -> tuple[float, str] | None:
    value = snak.get("datavalue", {}).get("value")
    if not isinstance(value, dict) or "amount" not in value:
        return None  # "unknown value" and "no value" are absences.
    unit = str(value["unit"]).rsplit("/", 1)[-1]
    name = "1" if unit == "1" else (_label(labels.get(unit, {}), ("en",)) or unit).lower()
    return float(value["amount"]), name


def _conditions(
    statement: dict[str, Any], labels: dict[str, dict[str, str]], skip: tuple[str, ...]
) -> str | None:
    parts: list[str] = []
    for prop, snaks in statement.get("qualifiers", {}).items():
        if prop in skip:
            continue
        for snak in snaks:
            quantity = _quantity(snak, labels)
            value = snak.get("datavalue", {}).get("value")
            if quantity is not None:
                text = f"{quantity[0]:g} {quantity[1] if quantity[1] != '1' else ''}".strip()
            elif isinstance(value, dict) and "id" in value:
                text = _label(labels.get(value["id"], {})) or str(value["id"])
            else:
                continue
            parts.append(f"{_label(labels.get(prop, {})) or prop}: {text}")
    return "; ".join(parts) or None


def _same(a: tuple[float, ...], b: tuple[float, ...]) -> bool:
    """Equal but for the residue of a unit conversion."""
    return len(a) == len(b) and all(
        math.isclose(x, y, rel_tol=1e-9) for x, y in zip(a, b, strict=True)
    )


def _best(claims: list[dict[str, Any]]) -> list[dict[str, Any]]:
    preferred = [c for c in claims if c["rank"] == "preferred"]
    return preferred or [c for c in claims if c["rank"] == "normal"]


def item_values(
    qid: str, claims: dict[str, Any], labels: dict[str, dict[str, str]], left_out: Counter[str]
) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for prop, slug in PROPERTIES.items():
        canonical = property_definition(slug)["canonical_unit"]
        candidates: list[tuple[tuple[float, ...], dict[str, Any]]] = []
        for statement in _best(claims.get(prop, [])):
            quantity = _quantity(statement["mainsnak"], labels)
            if quantity is None:
                continue
            if (qid, prop) in REJECTED:
                left_out["valor_implausivel_na_origem"] += 1
                continue
            reference, reason = reference_text(statement, labels)
            if reference is None:
                left_out[reason] += 1
                continue
            if _calculated(statement, labels):
                left_out["calculado_por_dft"] += 1
                continue
            amount, name = quantity
            unit = UNITS.get(name)
            if unit is None:
                left_out[f"unidade_nao_reconhecida: {name}"] += 1
                continue
            limits = _range(statement, labels, name)
            try:
                normalized = tuple(
                    to_canonical(number, unit, canonical)[0] for number in limits or (amount,)
                )
            except UnitError:
                left_out[f"unidade_incompativel: {slug} em {name}"] += 1
                continue
            if min(normalized) <= 0.0 and slug not in _MAY_BE_NEGATIVE:
                left_out["valor_fora_do_limite_fisico"] += 1
                continue
            condition = _conditions(statement, labels, (_LOWER, _UPPER) if limits else ())
            row = {
                "material_external_id": qid,
                "property_slug": slug,
                **(
                    {"value_kind": "interval", "min": limits[0], "max": limits[1]}
                    if limits
                    else {"value_kind": "scalar", "value": amount}
                ),
                "original_unit": unit,
                "notes": f"Wikidata {qid}, {prop}. Fonte citada: {reference}",
            }
            if condition is not None and len(condition) <= 200:
                row["measurement_condition"] = condition
            elif condition is not None:
                row["notes"] += f". Condição: {condition}"
            candidates.append((normalized, row))
        if not candidates:
            continue
        first = candidates[0][0]
        if any(not _same(value, first) for value, _ in candidates):
            left_out["valores_divergentes"] += 1
            continue
        out.append(candidates[0][1])
    return out


def records(snapshot: dict[str, Any]) -> tuple[dict[str, list[dict]], dict[str, int]]:
    labels, elements = snapshot["labels"], set(snapshot["elements"])
    left_out: Counter[str] = Counter()
    materials: list[dict] = []
    values: list[dict] = []
    for qid, item in sorted(snapshot["items"].items(), key=lambda pair: int(pair[0][1:])):
        name = _label({k: v["value"] for k, v in item["labels"].items()})
        rows = item_values(qid, item["claims"], labels, left_out)
        # A compound left with only a density or a melting point is not a material here.
        engineering = any(row["property_slug"] in _ENGINEERING for row in rows)
        if name is None or not rows or not (qid in elements or engineering):
            left_out["item_sem_valor_aceito"] += 1
            continue
        values += rows
        materials.append(
            {
                "external_table": "Wikidata",
                "external_id": qid,
                "name": name[:1].upper() + name[1:],
                "class_external_id": (
                    "wikidata-elementos" if qid in elements else "wikidata-materiais"
                ),
                "description": f"Item {qid} da Wikidata, revisão {item['lastrevid']}.",
                "keywords": [qid],
                "raw_sha256": sha256(canonical_json(item)),
            }
        )
    used = {row["property_slug"] for row in values}
    classes = [
        {"external_id": slug, "slug": slug, "name": name}
        for slug, name in (
            ("wikidata-elementos", "Elementos químicos (Wikidata)"),
            ("wikidata-materiais", "Materiais (Wikidata)"),
        )
    ]
    return {
        "material_classes.ndjson": classes,
        "property_definitions.ndjson": [
            property_definition(slug) for slug in PROPERTIES.values() if slug in used
        ],
        "materials.ndjson": materials,
        "material_values.ndjson": values,
    }, dict(left_out)


def build(folder: Path, output: Path, accessed_on: str) -> dict[str, Any]:
    raw = (folder / "wikidata.json").read_bytes()
    files, left_out = records(json.loads(raw))
    dataset = {
        "slug": f"wikidata-{accessed_on}",
        "name": "Wikidata",
        "release": accessed_on,
        "lineage": "wikidata",
        "source_sha256": sha256(raw),
        "license_label": LICENCE,
        "license_url": LICENCE_URL,
        "provenance": (
            "Wikidata, dados estruturados em CC0. Cada valor guarda o item, a propriedade e a "
            "fonte que a declaração cita."
        ),
        "title": "Wikidata",
        "publisher": "Wikimedia Foundation",
        "url": "https://www.wikidata.org/",
        "accessed_on": accessed_on,
    }
    counts = write_bundle(output, dataset, files)
    return {"dataset": dataset["slug"], "counts": counts, "left_out": left_out}
