"""Material cards for CAE solvers and for MatML (D-104, TM5).

One renderer per format, each written from the format's **public**
documentation — never from files or templates of any commercial materials
database. Every renderer reads a :class:`~app.exporters.cae.card.CaeCard`,
whose values were already converted into the unit system the user chose; none
of them converts, and none decides what is missing.

The registry below is the only place that knows which formats exist, which
quantities each can carry and which it **requires**: a card missing a required
quantity is refused (``ExportRefusedError``, HTTP 422) instead of written with
a blank the solver would fill with its own default.

The elastoplastic formats (D-119, TM5-b) live in :data:`PLASTIC_FORMATS`: they
also require the hardening table of one stress–strain series, built by
``app.domain.plasticity`` and converted by ``card.with_plastic``. A plastic
format without a table is refused like any other missing requirement.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from app.exporters.cae import (
    abaqus,
    lsdyna,
    lsdyna_plastic,
    lsdyna_temperature,
    lsdyna_thermal,
    mapdl,
    matml,
    nastran,
    nastran_temperature,
    nastran_thermal,
    workbench,
)
from app.exporters.cae.card import CaeCard
from app.exporters.cae.quantities import CaeQuantity


@dataclass(frozen=True)
class CaeFormat:
    key: str
    label: str
    #: Appended to the file stem, so two formats sharing ``.inp`` never collide.
    suffix: str
    media_type: str
    required: tuple[CaeQuantity, ...]
    supported: tuple[CaeQuantity, ...]
    render: Callable[[CaeCard], str]
    #: D-119: the format writes a plastic hardening table and requires one.
    plastic: bool = False
    #: Most points the format's table admits; a longer one is refused, never thinned.
    plastic_max_points: int | None = None
    #: TM5-b1 (D-299): writes every series of the curve, one table per temperature.
    plastic_family: bool = False
    #: D-305: the one unit system the file is written in; None lets the user choose.
    #: Only for a format that declares its units, so the reader converts.
    unit_system: str | None = None
    #: What else the format does not admit, as a Portuguese clause; None when it does.
    refuse: Callable[[CaeCard], str | None] | None = None


_XML = "application/xml; charset=utf-8"
_DECK = "text/plain; charset=utf-8"

CAE_FORMATS: dict[str, CaeFormat] = {
    f.key: f
    for f in (
        CaeFormat(
            "mapdl",
            mapdl.LABEL,
            "-mapdl.inp",
            _DECK,
            mapdl.REQUIRED,
            mapdl.SUPPORTED,
            mapdl.render,
        ),
        CaeFormat(
            "matml",
            matml.LABEL,
            "-matml.xml",
            _XML,
            matml.REQUIRED,
            matml.SUPPORTED,
            matml.render,
        ),
        CaeFormat(
            "abaqus",
            abaqus.LABEL,
            "-abaqus.inp",
            _DECK,
            abaqus.REQUIRED,
            abaqus.SUPPORTED,
            abaqus.render,
        ),
        CaeFormat(
            "nastran",
            nastran.LABEL,
            "-nastran.bdf",
            _DECK,
            nastran.REQUIRED,
            nastran.SUPPORTED,
            nastran.render,
        ),
        CaeFormat(
            "lsdyna",
            lsdyna.LABEL,
            "-lsdyna.k",
            _DECK,
            lsdyna.REQUIRED,
            lsdyna.SUPPORTED,
            lsdyna.render,
        ),
        CaeFormat(
            "nastran-thermal",
            nastran_thermal.LABEL,
            "-nastran-termico.bdf",
            _DECK,
            nastran_thermal.REQUIRED,
            nastran_thermal.SUPPORTED,
            nastran_thermal.render,
        ),
        CaeFormat(
            "lsdyna-thermal",
            lsdyna_thermal.LABEL,
            "-lsdyna-termico.k",
            _DECK,
            lsdyna_thermal.REQUIRED,
            lsdyna_thermal.SUPPORTED,
            lsdyna_thermal.render,
        ),
        CaeFormat(
            "workbench",
            workbench.LABEL,
            "-workbench.xml",
            _XML,
            workbench.REQUIRED,
            workbench.SUPPORTED,
            workbench.render,
            unit_system=workbench.SYSTEM,
        ),
    )
}


PLASTIC_FORMATS: dict[str, CaeFormat] = {
    f.key: f
    for f in (
        CaeFormat(
            "mapdl-plastic",
            mapdl.PLASTIC_LABEL,
            "-mapdl-plastico.inp",
            _DECK,
            mapdl.PLASTIC_REQUIRED,
            mapdl.SUPPORTED,
            mapdl.render,
            plastic=True,
            plastic_max_points=mapdl.PLASTIC_MAX_POINTS,
        ),
        CaeFormat(
            "abaqus-plastic",
            abaqus.PLASTIC_LABEL,
            "-abaqus-plastico.inp",
            _DECK,
            abaqus.PLASTIC_REQUIRED,
            abaqus.SUPPORTED,
            abaqus.render,
            plastic=True,
        ),
        CaeFormat(
            "nastran-plastic",
            nastran.PLASTIC_LABEL,
            "-nastran-plastico.bdf",
            _DECK,
            nastran.PLASTIC_REQUIRED,
            nastran.SUPPORTED,
            nastran.render,
            plastic=True,
        ),
        CaeFormat(
            "lsdyna-plastic",
            lsdyna_plastic.LABEL,
            "-lsdyna-plastico.k",
            _DECK,
            lsdyna_plastic.PLASTIC_REQUIRED,
            lsdyna_plastic.SUPPORTED,
            lsdyna_plastic.render,
            plastic=True,
        ),
        CaeFormat(
            "workbench-plastic",
            workbench.PLASTIC_LABEL,
            "-workbench-plastico.xml",
            _XML,
            workbench.REQUIRED,
            workbench.SUPPORTED,
            workbench.render,
            plastic=True,
            unit_system=workbench.SYSTEM,
        ),
    )
}

#: TM5-b1: every series of the curve in one card. In MAPDL and Abaqus (D-299) the
#: temperature is a plain field of the one-temperature options; Nastran needs
#: ``MATT1`` with ``TABLEST`` and LS-DYNA another material model, ``*MAT_106`` (D-305).
FAMILY_FORMATS: dict[str, CaeFormat] = {
    f.key: f
    for f in (
        CaeFormat(
            "mapdl-plastic-temp",
            mapdl.FAMILY_LABEL,
            "-mapdl-plastico-temperaturas.inp",
            _DECK,
            mapdl.PLASTIC_REQUIRED,
            mapdl.SUPPORTED,
            mapdl.render,
            plastic=True,
            plastic_max_points=mapdl.PLASTIC_MAX_POINTS,
            plastic_family=True,
        ),
        CaeFormat(
            "abaqus-plastic-temp",
            abaqus.FAMILY_LABEL,
            "-abaqus-plastico-temperaturas.inp",
            _DECK,
            abaqus.PLASTIC_REQUIRED,
            abaqus.SUPPORTED,
            abaqus.render,
            plastic=True,
            plastic_family=True,
        ),
        CaeFormat(
            "nastran-plastic-temp",
            nastran_temperature.LABEL,
            "-nastran-plastico-temperaturas.bdf",
            _DECK,
            nastran_temperature.REQUIRED,
            nastran_temperature.SUPPORTED,
            nastran_temperature.render,
            plastic=True,
            plastic_family=True,
        ),
        CaeFormat(
            "lsdyna-plastic-temp",
            lsdyna_temperature.LABEL,
            "-lsdyna-plastico-temperaturas.k",
            _DECK,
            lsdyna_temperature.REQUIRED,
            lsdyna_temperature.SUPPORTED,
            lsdyna_temperature.render,
            plastic=True,
            plastic_family=True,
            refuse=lsdyna_temperature.refusal,
        ),
        CaeFormat(
            "workbench-plastic-temp",
            workbench.FAMILY_LABEL,
            "-workbench-plastico-temperaturas.xml",
            _XML,
            workbench.REQUIRED,
            workbench.SUPPORTED,
            workbench.render,
            plastic=True,
            plastic_family=True,
            unit_system=workbench.SYSTEM,
        ),
    )
}

#: Every format the route admits, elastic and thermal first.
ALL_FORMATS: dict[str, CaeFormat] = {**CAE_FORMATS, **PLASTIC_FORMATS, **FAMILY_FORMATS}


def refusal_reason(card: CaeCard, fmt: CaeFormat) -> str | None:
    """Why ``card`` cannot be written as ``fmt``, in Portuguese; None when it can."""
    if fmt.plastic and card.plastic is None:
        return (
            f"Não é possível gerar o cartão {fmt.label} de “{card.name}”: falta a curva "
            "plástica. O formato exige uma série tensão–deformação convertida, e o arquivo "
            "não é gerado sem ela."
        )
    tables = card.plastic_family or ((card.plastic,) if card.plastic is not None else ())
    longest = max((len(table.rows) for table in tables), default=0)
    if fmt.plastic_max_points is not None and longest > fmt.plastic_max_points:
        return (
            f"Não é possível gerar o cartão {fmt.label} de “{card.name}”: a tabela plástica "
            f"tem {longest} pontos, e o formato admite até "
            f"{fmt.plastic_max_points}. Os pontos não são reamostrados nem descartados para "
            "caber."
        )
    missing = [q for q in fmt.required if not card.get(q).present]
    if missing:
        names = ", ".join(q.label for q in missing)
        required = ", ".join(q.label for q in fmt.required)
        return (
            f"Não é possível gerar o cartão {fmt.label} de “{card.name}”: falta "
            f"{names} no cadastro deste material. O formato exige {required}, e o "
            "arquivo não sai incompleto: um campo em branco seria preenchido pelo "
            "padrão do solver, não pelo catálogo."
        )
    if not any(card.get(q).present for q in fmt.supported):
        return (
            f"Não é possível gerar o cartão {fmt.label} de “{card.name}”: nenhuma das "
            "propriedades que o formato carrega está cadastrada para este material."
        )
    refused = fmt.refuse(card) if fmt.refuse is not None else None
    if refused is not None:
        return f"Não é possível gerar o cartão {fmt.label} de “{card.name}”: {refused}."
    return None
