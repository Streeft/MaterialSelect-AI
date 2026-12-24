"""Ansys Workbench: the Engineering Data XML (D-305, TM5-c).

Engineering Data reads a MatML dialect: an ``EngineeringData`` root, ``Materials/MatML_Doc``
with the ``Material`` and its ``Metadata``, and property names, qualifiers and parameter
tables of its own. Written from the MatML writer that **Ansys publishes** as open source
(``ansys/pymaterials-manager``, MIT licence, ``integrations/matml`` and its test data), never
from a file exported by Workbench or by a materials database (D-104).

* Every number is a ``ParameterValue`` marked ``Dependent``; what it depends on (plastic
  strain, temperature) is another one marked ``Independent``, all lists of the same length.
* **Units are declared, one per parameter**, so Workbench converts by itself. The file is
  always in SI with temperatures in degC, the unit names that writer's own data uses.
* A property with one catalogue value carries **no temperature**. That writer's data puts a
  tiny placeholder number in its place; nobody measured it, so it is not written.
* The coefficient of thermal expansion is declared ``Secant``, like ``ALPX`` in the MAPDL
  card. Its reference temperature belongs to the model and is not written.
* E and Poisson's ratio are required: the isotropic elasticity is one property made of both.
* Provenance, notices and what was omitted go in the root ``Notes``, which the solver ignores.
"""

from __future__ import annotations

import xml.etree.ElementTree as ET

from app.calculations.units import from_canonical
from app.exporters.cae.card import CaeCard, PlasticCard
from app.exporters.cae.deck import header_lines
from app.exporters.cae.matml import _sub
from app.exporters.cae.quantities import CONDUCTIVITY, CTE, DENSITY, POISSON, SPECIFIC_HEAT, YOUNG
from app.exporters.cae.text import real
from app.exporters.xml_text import xml_legal

LABEL = "Ansys Workbench (Engineering Data, XML)"
PLASTIC_LABEL = "Ansys Workbench elastoplástico (Engineering Data, XML)"
FAMILY_LABEL = "Ansys Workbench por temperatura (Engineering Data, XML)"
#: The unit system the file is always written in: Workbench converts from it.
SYSTEM = "m-kg-s"
REQUIRED = (YOUNG, POISSON)
SUPPORTED = (DENSITY, YOUNG, POISSON, CTE, CONDUCTIVITY, SPECIFIC_HEAT)

FIELDS = {
    DENSITY.key: "Density",
    YOUNG.key: "Elasticity: Young's Modulus",
    POISSON.key: "Elasticity: Poisson's Ratio",
    CTE.key: "Coefficient of Thermal Expansion (Secant)",
    CONDUCTIVITY.key: "Thermal Conductivity",
    SPECIFIC_HEAT.key: "Specific Heat (Constant Pressure)",
}

#: (unit name, power), the names the published writer's data uses.
_PA = (("Pa", 1),)
_CELSIUS = (("C", 1),)
_STRAIN = (("m", 1), ("m", -1))
Units = tuple[tuple[str, int], ...]


class _Document:
    """The property and parameter ids of ``Metadata``, given in order of first use."""

    def __init__(self, bulk: ET.Element) -> None:
        self.bulk = bulk
        self.properties: list[str] = []
        self.parameters: dict[str, tuple[str, Units]] = {}

    def add(
        self,
        name: str,
        qualifiers: dict[str, str],
        dependent: list[tuple[str, Units, list[float]]],
        independent: list[tuple[str, Units, list[float]]] | None = None,
    ) -> None:
        data = _sub(self.bulk, "PropertyData", property=f"pr{len(self.properties)}")
        self.properties.append(name)
        _sub(data, "Data", "-", format="string")
        for key, value in qualifiers.items():
            _sub(data, "Qualifier", value, name=key)
        for kind, columns in (("Dependent", dependent), ("Independent", independent or [])):
            for label, units, values in columns:
                parameter_id, _ = self.parameters.setdefault(
                    label, (f"pa{len(self.parameters)}", units)
                )
                column = _sub(data, "ParameterValue", parameter=parameter_id, format="float")
                _sub(column, "Data", ",".join(real(v) for v in values))
                _sub(column, "Qualifier", ",".join([kind] * len(values)), name="Variable Type")

    def metadata(self, parent: ET.Element) -> None:
        metadata = _sub(parent, "Metadata")
        for index, name in enumerate(self.properties):
            details = _sub(metadata, "PropertyDetails", id=f"pr{index}")
            _sub(details, "Unitless")
            _sub(details, "Name", name)
        for label, (parameter_id, units) in self.parameters.items():
            details = _sub(metadata, "ParameterDetails", id=parameter_id)
            if units:
                group = _sub(details, "Units")
                for unit, power in units:
                    unit_node = _sub(group, "Unit", **({} if power == 1 else {"power": str(power)}))
                    _sub(unit_node, "Name", unit)
            else:
                _sub(details, "Unitless")
            _sub(details, "Name", label)


def _celsius(member: PlasticCard) -> float:
    # Canonical K to degC leaves a residue in the last digits; ``real`` absorbs it.
    return from_canonical(member.source.temperature, "K", "degC")


def _temperature(values: list[float]) -> tuple[str, Units, list[float]]:
    return ("Temperature", _CELSIUS, values)


def render(card: CaeCard) -> str:
    assert card.system.key == SYSTEM, "o XML do Workbench sai sempre em SI"
    tables = card.plastic_family or ((card.plastic,) if card.plastic is not None else ())
    label = FAMILY_LABEL if card.plastic_family else PLASTIC_LABEL if tables else LABEL

    root = ET.Element(
        "EngineeringData", {"version": "18.0.0.60", "versiondate": "29.08.2016 15:02:00"}
    )
    notes = _sub(root, "Notes")
    lines = [
        *header_lines(
            card,
            label,
            FIELDS,
            temperature_note="Temperatura no arquivo em graus Celsius, unidade que ele declara.",
        ),
        "",
        "Cada parametro declara a propria unidade: o Workbench converte para o sistema do projeto.",
        "Propriedade sem temperatura no arquivo e um valor unico de catalogo.",
        "A temperatura de referencia da expansao termica e parametro do modelo: defina no projeto.",
    ]
    notes.text = xml_legal("\n".join(lines), " ")
    document = _sub(_sub(root, "Materials"), "MatML_Doc")
    bulk = _sub(_sub(document, "Material"), "BulkDetails")
    _sub(bulk, "Name", card.name)
    content = _Document(bulk)

    def constant(quantity, name: str, units: Units, qualifiers: dict[str, str]) -> None:
        value = card.get(quantity).value
        if value is not None:
            content.add(name, qualifiers, [(name, units, [value])])

    constant(DENSITY, "Density", (("kg", 1), ("m", -3)), {})

    poisson = card.get(POISSON).value
    young = card.get(YOUNG).value
    assert poisson is not None and young is not None
    content.add(
        "Elasticity",
        {"Behavior": "Isotropic", "Derive from": "Young's Modulus and Poisson's Ratio"},
        [
            ("Young's Modulus", _PA, [t.youngs_modulus for t in tables] or [young]),
            ("Poisson's Ratio", (), [poisson] * (len(tables) or 1)),
        ],
        [_temperature([_celsius(t) for t in tables])] if tables else None,
    )
    constant(
        CTE,
        "Coefficient of Thermal Expansion",
        (("C", -1),),
        {"Definition": "Secant", "Behavior": "Isotropic"},
    )
    constant(
        CONDUCTIVITY,
        "Thermal Conductivity",
        (("W", 1), ("m", -1), ("C", -1)),
        {"Behavior": "Isotropic"},
    )
    constant(
        SPECIFIC_HEAT,
        "Specific Heat",
        (("J", 1), ("kg", -1), ("C", -1)),
        {"Definition": "Constant Pressure"},
    )
    if tables:
        rows = [(row, table) for table in tables for row in table.rows]
        content.add(
            "Isotropic Hardening",
            {"Definition": "Multilinear"},
            [("Stress", _PA, [row.stress for row, _ in rows])],
            [
                ("Plastic Strain", _STRAIN, [row.plastic_strain for row, _ in rows]),
                _temperature([_celsius(table) for _, table in rows]),
            ],
        )
    content.metadata(document)

    ET.indent(root, space="  ")
    return f'<?xml version="1.0" encoding="UTF-8"?>\n{ET.tostring(root, encoding="unicode")}\n'
