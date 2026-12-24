"""Nastran bulk data with one table per temperature: ``MATT1`` and ``TABLEST`` (D-305).

Extends the elastoplastic card of ``nastran.py`` (D-119) to every series of a curve.
Written from the public bulk-data pages of Altair (OptiStruct: ``MATT1``, ``TABLEM1``,
``MATS1``, ``TABLEST``) and Autodesk (Nastran: the same entries):

* ``MATT1`` repeats the fields of ``MAT1`` with table ids: ``MID, T(E), T(G), T(NU),
  T(RHO), T(A), blank, T(GE)``. A table given through ``TABLEM1`` **replaces** the
  ``MAT1`` value (Altair, remark 5); a blank field has no temperature dependence.
* ``TABLEM1`` holds E against temperature. Its fifth field (``FLAT``, Altair) chooses what
  happens outside the table: blank extrapolates the last slope, which could drive E to zero
  or below. The card writes 1, which holds the end value.
* ``MATS1`` points its ``TID`` at a ``TABLEST``, whose pairs ``Ti, TIDi`` (ascending) name
  one ``TABLES1`` per temperature. Table ids are unique across ``TABLES1`` and ``TABLEST``.
  Each ``TABLES1`` is the one the single-temperature card writes: stress against total
  strain, from the origin, with the slope of that temperature's E.
* **Not every Nastran reads it.** Altair documents ``TABLEST`` with ``TYPE = PLASTIC``;
  Autodesk documents it for ``NLELAST`` only and says ``PLASTIC`` may not use it. The
  format is therefore offered as OptiStruct's, and the file says so.
* ``LIMIT1`` cannot be blank with a ``TABLEST`` (Altair admits blank for ``TABLES1`` only),
  so it carries the yield stress of the lowest temperature, declared in a comment.
"""

from __future__ import annotations

from app.exporters.cae.card import CaeCard
from app.exporters.cae.deck import header_lines
from app.exporters.cae.nastran import FIELD_WIDTH, FIELDS, OUTSIDE, _field, _number
from app.exporters.cae.quantities import CTE, DENSITY, POISSON, YOUNG
from app.exporters.cae.text import comment_block

LABEL = "Nastran OptiStruct por temperatura (MATT1, TABLEST, campo largo)"
REQUIRED = (YOUNG, POISSON)
SUPPORTED = (YOUNG, POISSON, DENSITY, CTE)

_BLANK = " " * FIELD_WIDTH


def _int(value: int) -> str:
    return str(value).rjust(FIELD_WIDTH)


def _entry(name: str, first: list[str], fields: list[str]) -> list[str]:
    """One large-field entry: ``first`` on the parent line, ``fields`` four to a line.

    A table's pairs start on the continuation, after the eight fields of the parent
    card: ``_table`` leaves the parent's second line blank.
    """
    out = [f"{name}*".ljust(8) + "".join(first)]
    for start in range(0, len(fields), 4):
        out.append("*".ljust(8) + "".join(fields[start : start + 4]))
    return out


def _table(name: str, first: list[str], pairs: list[str]) -> list[str]:
    return _entry(name, first, [*([_BLANK] * 4), *pairs, "ENDT".rjust(FIELD_WIDTH)])


def render(card: CaeCard) -> str:
    family = card.plastic_family
    assert family, "cartao por temperatura sem familia"
    stress_ids = range(1, len(family) + 1)
    family_id = len(family) + 1
    modulus_id = len(family) + 2

    out = comment_block("$ ", header_lines(card, LABEL, FIELDS, OUTSIDE))
    notes = [
        "",
        "Escrito para o OptiStruct (Altair), que documenta TABLEST com TYPE=PLASTIC. A "
        "documentacao do Autodesk Nastran so admite TABLEST com TYPE=NLELAST e nao le este "
        "cartao. Noutro Nastran, confira o manual da sua versao.",
        f"MID = 1 e tabelas 1 a {modulus_id}: troque se os numeros ja estiverem em uso.",
        f"MATT1: E vem da TABLEM1 {modulus_id}, que substitui o E do MAT1. G em branco: o "
        "solver o calcula de E e NU.",
        "TABLEM1 com FLAT = 1: fora das temperaturas da tabela vale o E da ponta, sem "
        "extrapolar.",
        f"MATS1: TYPE=PLASTIC, YF=1 (von Mises), HR=1 (isotropico), TID = TABLEST {family_id}. "
        "LIMIT1 = escoamento da temperatura mais baixa, porque o campo nao pode ficar em branco.",
        "TABLES1: tensao verdadeira x deformacao verdadeira TOTAL, uma por temperatura; "
        "origem, depois o escoamento, com inclinacao igual ao E da mesma temperatura.",
        "O solver so usa estas tabelas com uma temperatura de material no caso de carga "
        "(TEMPERATURE ou TEMP(MATERIAL)).",
        "TREF e GE em branco: parametros do modelo, nao do material (o solver assume 0,0).",
    ]
    if not card.get(DENSITY).present:
        notes.append(
            "RHO em branco: o solver assume 0,0 (massa nula). Nao use este cartao "
            "em analise dinamica ou com carga inercial sem cadastrar a densidade."
        )
    if not card.get(CTE).present:
        notes.append("A em branco: o solver assume 0,0 (sem deformacao termica).")
    out += comment_block("$ ", notes)

    out += _entry(
        "MAT1",
        [_int(1), _field(card, YOUNG), _BLANK, _field(card, POISSON)],
        [_field(card, DENSITY), _field(card, CTE), _BLANK, _BLANK],
    )
    out += _entry("MATT1", [_int(1), _int(modulus_id), _BLANK, _BLANK], [_BLANK] * 4)
    pairs: list[str] = []
    for member in family:
        pairs += [_number(member.temperature), _number(member.youngs_modulus)]
    out += _table("TABLEM1", [_int(modulus_id), _BLANK, _BLANK, _int(1)], pairs)
    out += _entry(
        "MATS1",
        [_int(1), _int(family_id), "PLASTIC".rjust(FIELD_WIDTH), _BLANK],
        [_int(1), _int(1), _number(family[0].yield_stress), _BLANK],
    )
    references: list[str] = []
    for table_id, member in zip(stress_ids, family, strict=True):
        references += [_number(member.temperature), _int(table_id)]
    out += _table("TABLEST", [_int(family_id)], references)
    for table_id, member in zip(stress_ids, family, strict=True):
        out += comment_block("$ ", [f"TABLES1 {table_id}: {member.temperature_label}"])
        points = [_number(0.0), _number(0.0)]
        for row in member.rows:
            points += [_number(row.total_strain), _number(row.stress)]
        out += _table("TABLES1", [_int(table_id)], points)
    return "\n".join(line.rstrip() for line in out) + "\n"
