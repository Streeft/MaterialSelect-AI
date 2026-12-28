"""MIL-HDBK-5J design tables, transcribed, into a canonical bundle (D-327).

The handbook is a PDF with Distribution Statement A, cancelled in 2006. Its tables were
transcribed into ``mil_hdbk_5j.json``, cell by cell and as printed: a number may carry the letter
of its footnote, "..." is a cell the source leaves empty.

The transcription was read twice, by two programs that see the page differently: one follows the
order of the columns, the other the position of the rows. ``check`` repeats that on the PDF.

Three rules on the way to the catalogue:

* the A basis is used when the table has it, else the S basis. B is only told in the note;
* the grain directions make a range, and the note says which is which;
* compressive yield and bearing strength stay in the file: the catalogue has no such property.
"""

from __future__ import annotations

import json
import re
import subprocess
from collections import Counter
from pathlib import Path
from typing import Any

from app.catalog.collectors.common import (
    CollectorError,
    canonical_json,
    property_definition,
    sha256,
    write_bundle,
)

TABLES = Path(__file__).with_name("mil_hdbk_5j.json")
PDF_SHA256 = "a49af7df31d8c12e5bc2083c6b30d311f42b828364e33c5202b120e54396c731"
_CELL = re.compile(r"^(\.\.\.|\d+[a-f]?|[a-f])$")
_LABEL = "documento cancelado em 2006; valores históricos"
_DIRECTIONS = {"L": "longitudinal", "LT": "transversal longo", "ST": "transversal curto"}
_FORMS = {"sheet": "chapa fina", "plate": "chapa grossa", "sheet, strip, plate": "chapa ou tira"}
_ALLOYS = {
    "6061": ("Alumínio 6061", "mil5j-aluminio"),
    "2024": ("Alumínio 2024", "mil5j-aluminio"),
    "7075": ("Alumínio 7075", "mil5j-aluminio"),
    "Ti-6Al-4V": ("Titânio Ti-6Al-4V", "mil5j-titanio"),
}
_TEMPERS = {"Annealed": "recozido", "STA": "solubilizado e envelhecido"}
_STRENGTHS = {
    "resistencia_tracao": ("ftu", "ksi"),
    "limite_escoamento": ("fty", "ksi"),
    "resistencia_cisalhamento": ("fsu", "ksi"),
    "alongamento": ("e", "percent"),
}
#: Position in ``phys``. The table prints the moduli in thousands of ksi.
_PHYSICAL = {"modulo_young": 0, "modulo_cisalhamento": 2, "coef_poisson": 3}


def load() -> dict[str, Any]:
    data: dict[str, Any] = json.loads(TABLES.read_text(encoding="utf-8"))
    return data


def _split(cell: str) -> tuple[int | None, str]:
    match = re.fullmatch(r"(\d*)([a-f]?)", cell.replace("...", ""))
    if match is None:
        raise CollectorError(f"Célula inesperada na transcrição: {cell!r}")
    return (int(match[1]) if match[1] else None), match[2]


def _directions(values: dict[str, str], row: str) -> dict[str, str]:
    """Direction → printed cell. ``fsu`` has no direction."""
    return {key.partition("_")[2]: cell for key, cell in values.items() if key.split("_")[0] == row}


def _describe(cells: dict[str, int], unit: str) -> str:
    text = "%" if unit == "percent" else f" {unit}"
    return ", ".join(f"{_DIRECTIONS[d]} {n}{text}" if d else f"{n}{text}" for d, n in cells.items())


def _inches(text: str) -> str:
    return text.replace(".", ",")


def records(data: dict[str, Any]) -> tuple[dict[str, list[dict]], dict[str, int]]:
    left_out: Counter[str] = Counter()
    materials, values = [], []
    for table in data["tables"]:
        name, family = _ALLOYS[table["alloy"]]
        products: dict[tuple, dict[str, dict]] = {}
        for column in table["cols"]:
            low, high = column["thickness_in"]
            if low is None:
                # The sign before the limit is a drawn symbol that no reader could name.
                left_out["coluna_com_sinal_de_espessura_nao_lido"] += 1
                continue
            products.setdefault((column["temper"], low, high, column["form"]), {})[
                column["basis"]
            ] = column["values"]
        for (temper, low, high, form), bases in products.items():
            basis = "A" if "A" in bases else "S"
            slug = re.sub(
                r"[^a-z0-9]+", "-", f"mil5j {table['alloy']} {temper} {form} {low} {high}".lower()
            ).strip("-")
            condition = _TEMPERS.get(temper, temper.replace(", ", "/"))
            place = f"Tabela {table['table']}, página {table['page']} do PDF."
            for prop, (row, unit) in _STRENGTHS.items():
                numbers: dict[str, int] = {}
                marks: list[str] = []
                for direction, cell in _directions(bases[basis], row).items():
                    number, mark = _split(cell)
                    if number is None:
                        left_out["celula_vazia_ou_em_outra_tabela"] += 1
                        continue
                    numbers[direction] = number
                    if mark and table["footnotes"][mark] not in marks:
                        marks.append(table["footnotes"][mark])
                if not numbers:
                    continue
                # Most tables print the elongation as S-basis whatever the column says.
                own = table["elongation_basis"] if prop == "alongamento" else None
                used = own or basis
                notes = [f"Base {used}: {_describe(numbers, unit)}."]
                if used == "A" and "B" in bases:
                    second = {
                        d: n
                        for d, c in _directions(bases["B"], row).items()
                        if (n := _split(c)[0]) is not None
                    }
                    if second:
                        notes.append(f"Base B: {_describe(second, unit)}.")
                ends = (min(numbers.values()), max(numbers.values()))
                values.append(
                    {
                        "material_external_id": slug,
                        "property_slug": prop,
                        "original_unit": unit,
                        "measurement_condition": f"Temperatura ambiente, base {used}",
                        "notes": " ".join([*notes, *marks, place]),
                        **(
                            {"value_kind": "scalar", "value": ends[0]}
                            if ends[0] == ends[1]
                            else {"value_kind": "interval", "min": ends[0], "max": ends[1]}
                        ),
                    }
                )
            physical = table["phys"][form]
            constants = [(p, physical[i]) for p, i in _PHYSICAL.items()]
            for prop, printed in [*constants, ("densidade", table["density"])]:
                modulus = prop.startswith("modulo")
                unit = {"densidade": "lb/inch**3", "coef_poisson": "dimensionless"}.get(prop, "ksi")
                values.append(
                    {
                        "material_external_id": slug,
                        "property_slug": prop,
                        "value_kind": "scalar",
                        "value": round(float(printed) * 1000) if modulus else float(printed),
                        "original_unit": unit,
                        "measurement_condition": "Temperatura ambiente, sem base estatística",
                        "notes": (f"Impresso como {printed} × 10³ ksi. " if modulus else "")
                        + place,
                    }
                )
            row = {
                "external_table": "mil-hdbk-5j",
                "external_id": slug,
                "name": (
                    f"{name} {condition}, {_FORMS[form]} de {_inches(low)} a {_inches(high)} pol."
                ),
                "class_external_id": family,
                "description": (
                    "Valores de projeto do MIL-HDBK-5J (2003), "
                    f"{_LABEL}. Não use para certificar peça."
                ),
                "keywords": [table["alloy"], temper, "MIL-HDBK-5J", "aeroespacial"],
            }
            materials.append({**row, "raw_sha256": sha256(canonical_json(row))})
    definitions = []
    for slug in [*_STRENGTHS, *_PHYSICAL, "densidade"]:
        definition = property_definition(slug)
        extra = {r["original_unit"] for r in values if r["property_slug"] == slug}
        definition["accepted_units"] = [
            *definition["accepted_units"],
            *sorted(extra - set(definition["accepted_units"])),
        ]
        definitions.append(definition)
    return {
        "material_classes.ndjson": [
            {"external_id": key, "name": f"{label}: MIL-HDBK-5J", "slug": key}
            for key, label in (("mil5j-aluminio", "Alumínio"), ("mil5j-titanio", "Titânio"))
        ],
        "property_definitions.ndjson": definitions,
        "materials.ndjson": materials,
        "material_values.ndjson": values,
    }, dict(left_out)


def build(output: Path, accessed_on: str) -> dict[str, Any]:
    files, left_out = records(load())
    dataset = {
        "slug": "mil-hdbk-5j-lote-1",
        "name": f"MIL-HDBK-5J ({_LABEL})",
        "release": "5J, lote 1",
        "lineage": "mil-hdbk-5j",
        "source_sha256": PDF_SHA256,
        "license_label": "Public domain (Distribution Statement A)",
        "license_url": "https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=53876",
        "provenance": f"Tabelas transcritas do manual, {_LABEL}. Base A ou S, como impresso.",
        "authors": "U.S. Department of Defense",
        "title": "MIL-HDBK-5J: Metallic Materials and Elements for Aerospace Vehicle Structures",
        "publisher": "U.S. Department of Defense",
        "year": 2003,
        "url": "https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=53876",
        "accessed_on": accessed_on,
    }
    counts = write_bundle(output, dataset, files)
    return {"dataset": dataset["slug"], "counts": counts, "left_out": left_out}


def compare(table: dict[str, Any], by_column: str, by_row: list[str]) -> list[str]:
    """What the two readings of one page do not confirm. Empty when every number is confirmed."""
    columns = [c["values"] for c in table["cols"]]
    rows = {key: [c[key] for c in columns] for key in columns[0]}
    problems = []
    body = by_column[by_column.index("Mechanical Properties:") :]
    body = re.split(r"\nE, ?1", body)[0]
    cells = [line.strip() for line in body.split("\n") if _CELL.match(line.strip())]
    if cells != [cell for column in columns for cell in column.values()]:
        problems.append("leitura por coluna")
    confirmed: set[str] = set()
    names = list(rows)
    for text in by_row:
        at = 0
        for line in text[text.find("Ftu") :].split("\n"):
            words, tail = line.split(), []
            while words and _CELL.match(words[-1]):
                tail.insert(0, words.pop())
            if len(tail) < len(columns):
                continue
            # A reader may lose a row, never change one or its order.
            found = tail[-len(columns) :]
            match = next((i for i in range(at, len(names)) if rows[names[i]] == found), None)
            if match is None:
                problems.append(f"linha sem par: {' '.join(found)}")
                break
            confirmed.add(names[match])
            at = match + 1
    for key, cells_ in rows.items():
        if key not in confirmed and any(_split(c)[0] is not None for c in cells_):
            problems.append(f"{key} sem segunda leitura")
    return problems


def check(pdf: Path) -> dict[str, list[str]]:
    """Read the PDF again, twice. Needs ``pypdf`` and Xpdf's ``pdftotext`` on the path."""
    from pypdf import PdfReader

    if sha256(pdf.read_bytes()) != PDF_SHA256:
        raise CollectorError("O PDF não é o arquivado na aprovação")
    pages = PdfReader(pdf).pages
    report = {}
    for table in load()["tables"]:
        page = str(table["page"])
        texts = [
            subprocess.run(
                ["pdftotext", mode, "-nodiag", "-clip", "-enc", "UTF-8"]
                + ["-f", page, "-l", page, str(pdf), "-"],
                capture_output=True,
                check=True,
            ).stdout.decode("utf-8", "replace")
            for mode in ("-table", "-layout")
        ]
        report[table["table"]] = compare(table, pages[table["page"] - 1].extract_text(), texts)
    return report
