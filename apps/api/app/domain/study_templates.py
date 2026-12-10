"""Ready-made study formulations for the selection wizard (D-210).

A template is the *formulation* of a classic Ashby problem — function,
objective, the design constraint in words, the free variable and the
performance index — and nothing else. It carries **no material number**
(principle 1): no threshold, no property value, no default limit. Every
number a run prints still comes from the catalogue.

The limits a template applies are ``exists`` constraints on the properties its
index reads: a material without Young's modulus cannot be ranked by
``E^(1/2)/ρ``, and saying so in the funnel ("Módulo de Young existe") is the
honest answer — the index would only come out undefined for it later.

The index names a catalogue index by slug when there is one (the seeded Ashby
indices, ``app/db/seed.py``) and also writes its expression down, so a
catalogue that lacks the slug still gets the same formulation as a custom
expression. The expressions use the same safe grammar as any other index and
are validated against the live catalogue before a template is offered.

References: M. F. Ashby, *Materials Selection in Mechanical Design*, chapters
on performance indices (beam, panel, spring and heat-exchanger examples).
"""

from __future__ import annotations

from dataclasses import dataclass

from app.calculations.load_cases import LOAD_CASES, LoadCase
from app.domain.text_fold import fold_accents, word_pattern

#: The criterion key that ranks by the study's own index (see
#: ``SelectionService.INDEX_KEY``). Repeated here so this module stays pure.
INDEX_CRITERION_KEY = "__index__"


@dataclass(frozen=True)
class StudyTemplate:
    """One classic formulation: words and an index expression, no data."""

    slug: str
    name: str
    summary: str
    function_text: str
    objective_text: str
    design_constraint: str
    free_variables: tuple[str, ...]
    #: Properties the index reads; each becomes an ``exists`` limit.
    required_properties: tuple[str, ...]
    #: A seeded index with this formulation, when the catalogue has it.
    index_slug: str | None
    index_name: str
    index_expression: str
    index_goal: str
    reference: str
    #: Accent-folded words that point a plain-language request at this
    #: formulation (D-224): the project assistant's rule-based fallback picks
    #: the template whose words the text holds the most of.
    keywords: tuple[str, ...] = ()
    #: D-266: the example question the agent offers for this formulation.
    #: Words only, and it must read this formulation alone (tested).
    example: str = ""
    #: D-267: the load case this formulation was generated from, when it was.
    load_case: str | None = None


_ASHBY = "Ashby, Materials Selection in Mechanical Design"

#: The seeded index each load case names (``app/db/seed.py``): its name, its
#: expression and the properties it reads, in the order the funnel shows them.
#: A test holds this table equal to the seed.
_CASE_INDICES: dict[str, tuple[str, str, tuple[str, ...]]] = {
    "rigidez-especifica": (
        "Rigidez específica",
        "modulo_young / densidade",
        ("modulo_young", "densidade"),
    ),
    "resistencia-especifica": (
        "Resistência específica",
        "resistencia_tracao / densidade",
        ("resistencia_tracao", "densidade"),
    ),
    "componente-leve-escoamento": (
        "Componente leve limitado por escoamento",
        "limite_escoamento / densidade",
        ("limite_escoamento", "densidade"),
    ),
    "placa-leve-rigidez": (
        "Placa leve limitada por rigidez",
        "cbrt(modulo_young) / densidade",
        ("modulo_young", "densidade"),
    ),
    "viga-leve-rigidez": (
        "Viga leve limitada por rigidez",
        "sqrt(modulo_young) / densidade",
        ("modulo_young", "densidade"),
    ),
    "viga-leve-resistencia": (
        "Viga leve limitada por resistência",
        "limite_escoamento ** (2 / 3) / densidade",
        ("limite_escoamento", "densidade"),
    ),
}

#: The two formulations that existed before D-267 keep their slug, name and
#: words on screen (the wizard's gallery and saved links name them).
_KEPT: dict[str, dict[str, object]] = {
    "viga-rigidez": {
        "slug": "viga-leve-rigida",
        "name": "Viga leve e rígida",
        "summary": "Viga em flexão com rigidez especificada: o mínimo de massa.",
        "function_text": "Viga em flexão",
        "design_constraint": "Rigidez à flexão especificada; comprimento fixo",
        "free_variables": ("área da seção",),
    },
    "placa-rigidez": {
        "slug": "painel-leve-rigido",
        "name": "Painel leve e rígido",
        "summary": "Placa em flexão com rigidez especificada: o mínimo de massa.",
        "function_text": "Painel (placa) em flexão",
        "design_constraint": "Rigidez à flexão especificada; comprimento e largura fixos",
        "free_variables": ("espessura",),
    },
}


def _from_case(case: LoadCase) -> StudyTemplate:
    """The formulation of one load case (D-267): its words, its index, no number."""
    index_name, expression, required = _CASE_INDICES[case.index_slug]
    fields: dict[str, object] = {
        "slug": case.key,
        "name": case.label,
        "summary": case.summary,
        "function_text": case.label.split(",")[0],
        "design_constraint": case.constraint_label,
        "free_variables": (case.free_variable_label,),
    }
    fields.update(_KEPT.get(case.key, {}))
    return StudyTemplate(
        objective_text="Minimizar a massa",
        required_properties=required,
        index_slug=case.index_slug,
        index_name=index_name,
        index_expression=expression,
        index_goal="maximize",
        reference=case.reference,
        keywords=case.keywords,
        example=case.example,
        load_case=case.key,
        **fields,  # type: ignore[arg-type]
    )


_FROM_CASES = {case.key: _from_case(case) for case in LOAD_CASES}

_HAND_WRITTEN: tuple[StudyTemplate, ...] = (
    StudyTemplate(
        slug="mola-leve",
        example="Qual material faz a mola mais leve?",
        name="Mola leve",
        summary="Mola que armazena o máximo de energia elástica por unidade de massa.",
        function_text="Mola (armazenar energia elástica)",
        objective_text="Minimizar a massa para a mesma energia armazenada",
        design_constraint="Não escoar: tensão máxima abaixo do limite de escoamento",
        free_variables=("dimensões da mola",),
        required_properties=("limite_escoamento", "modulo_young", "densidade"),
        index_slug=None,
        index_name="Mola leve (σy²/Eρ)",
        index_expression="limite_escoamento ** 2 / (modulo_young * densidade)",
        index_goal="maximize",
        reference=_ASHBY,
        keywords=("mola*", "amortec*", "trampolim", "arco", "estilingue"),
    ),
    StudyTemplate(
        slug="trocador-de-calor",
        example="Qual material usar num trocador de calor?",
        name="Trocador de calor",
        summary="Parede fina que conduz calor entre dois fluidos sob diferença de pressão.",
        function_text="Parede de trocador de calor (conduzir calor entre dois fluidos)",
        objective_text="Maximizar o fluxo de calor por unidade de área",
        design_constraint="Suportar a diferença de pressão entre os fluidos sem escoar",
        free_variables=("espessura da parede",),
        required_properties=("condutividade_termica", "limite_escoamento"),
        index_slug=None,
        index_name="Trocador de calor (λσy)",
        index_expression="condutividade_termica * limite_escoamento",
        index_goal="maximize",
        reference=_ASHBY,
        keywords=(
            "trocador*",
            "radiador*",
            "aquecedor*",
            "dissipador*",
            "panela*",
            "serpentina*",
            "caldeira*",
            "conduzir calor",
        ),
    ),
)

#: Table order is the gallery's order and breaks a tie between formulations
#: that share an index: the four of D-210 first, then the other load cases.
STUDY_TEMPLATES: tuple[StudyTemplate, ...] = (
    _FROM_CASES["viga-rigidez"],
    _HAND_WRITTEN[0],
    _FROM_CASES["placa-rigidez"],
    _HAND_WRITTEN[1],
    *(
        _FROM_CASES[key]
        for key in (
            "tirante-rigidez",
            "tirante-resistencia",
            "tirante-escoamento",
            "viga-resistencia",
            "coluna-flambagem",
            "viga-circular-rigidez",
            "viga-circular-resistencia",
            "coluna-circular-flambagem",
        )
    ),
)


def nearest_template(text: str) -> StudyTemplate | None:
    """The template whose keywords the text holds the most of, or ``None``.

    ``None`` when not one keyword appears — the caller then ranks by the
    properties its limits name instead of guessing a formulation — and, since
    D-267, when the best count is tied between formulations with different
    indices ("uma viga": stiffness or strength?): that is a question to ask,
    never a coin toss. A tie between formulations that share an index goes to
    table order, because the run would be the same.
    """
    found = match_templates(text)
    if not found or tied_templates(found):
        return None
    return found[0][0]


def tied_templates(found: list[tuple[StudyTemplate, int]]) -> list[StudyTemplate]:
    """The formulations tied at the best count that lead to different indices.

    Empty when the best count is clear, or when every formulation tied there
    names the same index (D-267): a square and a round beam rank the same way.
    """
    if not found:
        return []
    best = found[0][1]
    distinct: list[StudyTemplate] = []
    seen: set[str] = set()
    for template, hits in found:
        if hits != best:
            break
        index = template.index_slug or template.index_expression
        if index not in seen:
            seen.add(index)
            distinct.append(template)
    return distinct if len(distinct) > 1 else []


def match_templates(text: str) -> list[tuple[StudyTemplate, int]]:
    """Every template the text points at, with how many of its words it holds.

    Highest count first, ties in table order (D-266). The agent answers by
    rules only when :func:`tied_templates` finds no tie: two formulations
    with the same number of words and different indices is a question for the
    model (or for the person), never a coin toss.
    """
    folded = fold_accents(text or "").lower()
    found: list[tuple[StudyTemplate, int]] = []
    for template in STUDY_TEMPLATES:
        hits = sum(1 for word in template.keywords if word_pattern(word).search(folded))
        if hits:
            found.append((template, hits))
    # ``sorted`` is stable: equal counts keep table order.
    return sorted(found, key=lambda pair: -pair[1])


def template_by_slug(slug: str) -> StudyTemplate | None:
    """The template with this slug, or ``None``."""
    return next((t for t in STUDY_TEMPLATES if t.slug == slug), None)
