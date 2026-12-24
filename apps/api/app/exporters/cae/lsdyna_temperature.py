"""LS-DYNA with one table per temperature: ``*MAT_ELASTIC_VISCOPLASTIC_THERMAL`` (D-305).

Written from LSTC's own *Keyword User's Manual*, version 971, volume II (``*MAT_106``) and
volume I (``*DEFINE_TABLE``, ``*DEFINE_CURVE``):

* Card 1 is ``MID, RO, E, PR, SIGY, ALPHA, LCSS``; card 2 the ``QR/CR/QX/CX`` hardening
  parameters; card 3 ``C, P, LCE, LCPR, LCSIGY, LCR, LCX, LCALPH``; card 4 ``LCC, LCP``.
* ``LCSS`` may be a **table id**: for each temperature, a load curve of effective stress
  against effective plastic strain. Card 2 is ignored with this option. Outside the
  temperatures of the table the solver uses the curve of the nearest end.
* ``LCE`` is E against temperature, and E on card 1 is ignored with it.
* ``*DEFINE_TABLE`` is the table id, then one ascending value per card (``E20.0``), then
  one ``*DEFINE_CURVE`` per value, in the same order. Tables and curves share one id space.
* The manual requires the curves of a table to **share the same origin and end point** and
  not to cross. The origin is shared by construction (plastic strain zero). The end is not:
  each temperature was tested up to its own strain. The curves are therefore cut at the
  shortest one's last strain (``domain.plasticity.cut_at``), on the straight line between
  two registered points, and the file says how many points that dropped. Curves that cross
  are refused.
* ``C``, ``P`` (Cowper-Symonds) and the scaling curves stay blank: the catalogue holds no
  rate dependence. ``ALPHA`` blank is declared: the solver reads no thermal expansion.
"""

from __future__ import annotations

from app.domain.plasticity import common_end, curves_cross, cut_at
from app.exporters.cae.card import CaeCard, PlasticCard
from app.exporters.cae.deck import header_lines
from app.exporters.cae.lsdyna import FIELD_WIDTH, _title
from app.exporters.cae.lsdyna_plastic import CURVE_FIELD_WIDTH, _field
from app.exporters.cae.quantities import CONDUCTIVITY, CTE, DENSITY, POISSON, SPECIFIC_HEAT, YOUNG
from app.exporters.cae.text import comment_block, real

LABEL = "LS-DYNA por temperatura (*MAT_ELASTIC_VISCOPLASTIC_THERMAL)"
TABLE_ID = 1
MODULUS_CURVE_ID = 2
#: The first stress curve; one per temperature from here on.
FIRST_CURVE_ID = 3

FIELDS = {DENSITY.key: "RO", YOUNG.key: "E", POISSON.key: "PR", CTE.key: "ALPHA"}
_THERMAL = (
    "fora do *MAT_106; pertence a um material termico, nao exportado (formato lsdyna-thermal)"
)
OUTSIDE = {CONDUCTIVITY.key: _THERMAL, SPECIFIC_HEAT.key: _THERMAL}
REQUIRED = (DENSITY, YOUNG, POISSON)
SUPPORTED = (DENSITY, YOUNG, POISSON, CTE)


def _points(member: PlasticCard) -> list[tuple[float, float]]:
    return [(row.plastic_strain, row.stress) for row in member.rows]


def refusal(card: CaeCard) -> str | None:
    """What ``*DEFINE_TABLE`` does not admit, in Portuguese; None when it does."""
    curves = [_points(member) for member in card.plastic_family]
    end = common_end(curves)
    if end <= 0.0:
        return (
            "uma das temperaturas tem só o ponto de escoamento, e a tabela exige que todas as "
            "curvas terminem na mesma deformação"
        )
    for i, first in enumerate(curves):
        for j in range(i + 1, len(curves)):
            if curves_cross(cut_at(first, end), cut_at(curves[j], end)):
                a, b = card.plastic_family[i], card.plastic_family[j]
                return (
                    f"as curvas de {real(a.temperature, 6)} e {real(b.temperature, 6)} "
                    f"{a.temperature_unit} se cruzam, e o *DEFINE_TABLE não admite curvas que "
                    "se cruzam"
                )
    return None


def _define_curve(curve_id: int, points: list[tuple[float, float]]) -> list[str]:
    out = [
        "*DEFINE_CURVE",
        "$#    lcid      sidr       sfa       sfo      offa      offo    dattyp",
    ]
    out.append(str(curve_id).rjust(FIELD_WIDTH))
    out.append("$#                a1                  o1")
    out += [_field(x, CURVE_FIELD_WIDTH) + _field(y, CURVE_FIELD_WIDTH) for x, y in points]
    return out


def render(card: CaeCard) -> str:
    family = card.plastic_family
    assert family, "cartao por temperatura sem familia"
    curves = [_points(member) for member in family]
    end = common_end(curves)
    cut = [cut_at(points, end) for points in curves]
    last_id = FIRST_CURVE_ID + len(family) - 1

    out = ["*KEYWORD"]
    out += comment_block("$ ", header_lines(card, LABEL, FIELDS, OUTSIDE))
    notes = [
        "",
        f"MID = 1, tabela {TABLE_ID} e curvas {MODULUS_CURVE_ID} a {last_id}: troque se os "
        "numeros ja estiverem em uso no seu modelo.",
        f"LCSS = tabela {TABLE_ID}: uma curva por temperatura. Fora delas o solver usa a da "
        "ponta mais proxima. O cartao 2 fica em branco: e ignorado com esta opcao.",
        f"LCE = curva {MODULUS_CURVE_ID}: E por temperatura. O E do cartao 1 e ignorado.",
        "C, P e as curvas de escala em branco: sem dependencia da taxa (o catalogo nao a tem).",
        "SIGY = escoamento da temperatura mais baixa; com LCSS vale a curva.",
        "O manual exige que as curvas de uma tabela terminem na mesma deformacao. Todas foram "
        f"cortadas em eps_p = {real(end, 8)}, a menor das ultimas deformacoes. O ponto do corte "
        "fica na reta entre dois pontos cadastrados. Depois dele vale a extrapolacao do solver.",
    ]
    for member, kept in zip(family, cut, strict=True):
        dropped = sum(1 for row in member.rows if row.plastic_strain > end)
        notes.append(
            f"  {member.temperature_label}: {dropped} pontos descartados no corte, "
            f"{len(kept)} escritos."
        )
    if not card.get(CTE).present:
        notes.append("ALPHA em branco: o solver le sem deformacao termica.")
    out += comment_block("$ ", notes)

    out.append("*MAT_ELASTIC_VISCOPLASTIC_THERMAL_TITLE")
    out.append(_title(card.name))
    out.append("$#     mid        ro         e        pr      sigy     alpha      lcss")
    out.append(
        "1".rjust(FIELD_WIDTH)
        + _field(card.get(DENSITY).value)
        + _field(card.get(YOUNG).value)
        + _field(card.get(POISSON).value)
        + _field(family[0].yield_stress)
        + _field(card.get(CTE).value)
        + str(TABLE_ID).rjust(FIELD_WIDTH)
    )
    out.append("$#     qr1       cr1       qr2       cr2       qx1       cx1       qx2       cx2")
    out.append("")
    out.append("$#       c         p       lce      lcpr    lcsigy       lcr       lcx    lcalph")
    out.append(" " * (2 * FIELD_WIDTH) + str(MODULUS_CURVE_ID).rjust(FIELD_WIDTH))
    out.append("$#     lcc       lcp")
    out.append("")
    out += comment_block("$ ", ["Curva LCE: temperatura x modulo de Young"])
    out += _define_curve(MODULUS_CURVE_ID, [(m.temperature, m.youngs_modulus) for m in family])
    out += comment_block("$ ", ["Tabela LCSS: uma temperatura por cartao, em ordem crescente"])
    out.append("*DEFINE_TABLE")
    out.append("$#    tbid")
    out.append(str(TABLE_ID).rjust(FIELD_WIDTH))
    out.append("$#             value")
    out += [_field(member.temperature, CURVE_FIELD_WIDTH) for member in family]
    for index, points in enumerate(cut):
        out += _define_curve(FIRST_CURVE_ID + index, points)
    out.append("*END")
    return "\n".join(line.rstrip() for line in out) + "\n"
