"""The classic Ashby charts, as data (D-211).

A preset is a *question*, not an answer: which two properties go on the axes,
in which scale, and which merit index is overlaid as a line. It carries no
number about any material — the map draws whatever the catalogue holds for
those axes, and a preset whose properties the catalogue does not define is
offered as unavailable, with the missing ones named, never filled in.

The list follows the charts of Ashby, *Materials Selection in Mechanical
Design*, chap. 4, restricted to the properties this catalogue defines. The
index expressions use property slugs, the same grammar as
:mod:`app.calculations.expressions`; when a catalogued
:class:`~app.models.performance_index.PerformanceIndex` has the same slug and
expression, the service hands its slug over so the page selects it by name.

Pure data: no I/O, no ORM.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class PresetIndex:
    """The merit index a preset overlays as a line."""

    name: str
    expression: str
    goal: Literal["maximize", "minimize"]
    #: A catalogued index with this slug, when one exists (checked by the service).
    slug: str | None = None


@dataclass(frozen=True)
class MapPreset:
    slug: str
    name: str
    description: str
    x: str
    y: str
    scale: Literal["linear", "log"] = "log"
    index: PresetIndex | None = None


MAP_PRESETS: tuple[MapPreset, ...] = (
    MapPreset(
        slug="modulo-densidade",
        name="Módulo de Young × Densidade",
        description="Leveza e rigidez: tirantes, vigas e placas leves.",
        x="densidade",
        y="modulo_young",
        index=PresetIndex(
            name="Viga leve limitada por rigidez",
            expression="sqrt(modulo_young) / densidade",
            goal="maximize",
            slug="viga-leve-rigidez",
        ),
    ),
    MapPreset(
        slug="resistencia-densidade",
        name="Limite de escoamento × Densidade",
        description="Leveza e resistência: componentes que não podem escoar.",
        x="densidade",
        y="limite_escoamento",
        index=PresetIndex(
            name="Viga leve limitada por resistência",
            expression="limite_escoamento ** (2 / 3) / densidade",
            goal="maximize",
            slug="viga-leve-resistencia",
        ),
    ),
    MapPreset(
        slug="modulo-resistencia",
        name="Módulo de Young × Limite de escoamento",
        description="Molas e articulações: energia elástica armazenada por volume.",
        x="limite_escoamento",
        y="modulo_young",
        index=PresetIndex(
            name="Mola compacta",
            expression="limite_escoamento ** 2 / modulo_young",
            goal="maximize",
            slug="mola-volume",
        ),
    ),
    MapPreset(
        slug="modulo-custo",
        name="Módulo de Young × Custo por volume",
        description="Rigidez barata: o custo de cada unidade de rigidez.",
        x="custo_volume",
        y="modulo_young",
        index=PresetIndex(
            name="Rigidez por custo de volume (E/Cv)",
            expression="modulo_young / custo_volume",
            goal="maximize",
        ),
    ),
    MapPreset(
        slug="condutividade-expansao",
        name="Condutividade térmica × Expansão térmica",
        description="Distorção térmica: peças que não podem empenar sob calor.",
        x="coef_expansao_termica",
        y="condutividade_termica",
        index=PresetIndex(
            name="Distorção térmica",
            expression="condutividade_termica / coef_expansao_termica",
            goal="maximize",
            slug="distorcao-termica",
        ),
    ),
    MapPreset(
        slug="tenacidade-resistencia",
        name="Tenacidade à fratura × Limite de escoamento",
        description="Tolerância a defeitos: escoar antes de fraturar.",
        x="limite_escoamento",
        y="tenacidade_fratura",
        index=PresetIndex(
            name="Vaso de pressão: escoar antes de fraturar",
            expression="tenacidade_fratura / limite_escoamento",
            goal="maximize",
            slug="vaso-escoamento-antes-fratura",
        ),
    ),
    # --- D-269 (Bloco 7): um mapa por índice novo de dois eixos ----------------
    MapPreset(
        slug="placa-resistencia-densidade",
        name="Limite de escoamento × Densidade (placa)",
        description="Placas e chapas leves que não podem escoar.",
        x="densidade",
        y="limite_escoamento",
        index=PresetIndex(
            name="Placa leve limitada por resistência",
            expression="sqrt(limite_escoamento) / densidade",
            goal="maximize",
            slug="placa-leve-resistencia",
        ),
    ),
    MapPreset(
        slug="cisalhamento-densidade",
        name="Módulo de cisalhamento × Densidade",
        description="Eixos leves e rígidos à torção.",
        x="densidade",
        y="modulo_cisalhamento",
        index=PresetIndex(
            name="Eixo leve limitado por rigidez à torção",
            expression="sqrt(modulo_cisalhamento) / densidade",
            goal="maximize",
            slug="eixo-leve-torcao",
        ),
    ),
    MapPreset(
        slug="vazamento-antes-ruptura",
        name="Tenacidade à fratura × Limite de escoamento (vazar)",
        description="Vasos de pressão que vazam antes de romper.",
        x="limite_escoamento",
        y="tenacidade_fratura",
        index=PresetIndex(
            name="Vaso de pressão: vazar antes de romper",
            expression="tenacidade_fratura ** 2 / limite_escoamento",
            goal="maximize",
            slug="vaso-vazamento-antes-ruptura",
        ),
    ),
    MapPreset(
        slug="condutividade-resistencia",
        name="Condutividade térmica × Limite de escoamento",
        description="Trocadores de calor: conduzir calor numa parede que aguenta a pressão.",
        x="limite_escoamento",
        y="condutividade_termica",
        index=PresetIndex(
            name="Trocador de calor",
            expression="condutividade_termica * limite_escoamento",
            goal="maximize",
            slug="trocador-calor",
        ),
    ),
    MapPreset(
        slug="condutividade-difusividade",
        name="Condutividade térmica × Difusividade térmica",
        description="Isolamento: pouco fluxo em regime permanente ou pouco tempo de travessia.",
        x="difusividade_termica",
        y="condutividade_termica",
        index=PresetIndex(
            name="Isolamento em regime permanente",
            expression="condutividade_termica",
            goal="minimize",
            slug="isolamento-regime",
        ),
    ),
)
