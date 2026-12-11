"""Classic Ashby statements and the index the rules read from each (D-267).

This is the list that grows when the course's exercise list arrives: one line
per statement, the index the rules must reach alone, or ``None`` when the
statement fits more than one load case and the rules must ask instead.
"""

from __future__ import annotations

import pytest

from app.domain.study_templates import match_templates, nearest_template, tied_templates

CASES: list[tuple[str, str | None]] = [
    ("Qual o material mais leve para um tirante que não pode alongar?", "rigidez-especifica"),
    ("Um cabo leve que não pode romper sob tração", "resistencia-especifica"),
    ("Uma haste leve sob carga axial que não pode escoar", "componente-leve-escoamento"),
    ("Um painel leve e rígido para a porta", "placa-leve-rigidez"),
    ("A tampa de uma caixa, leve e rígida", "placa-leve-rigidez"),
    ("Uma viga leve e rígida", "viga-leve-rigidez"),
    ("Uma prateleira que não pode ter flecha", "viga-leve-rigidez"),
    ("Uma viga leve que não quebra com o momento fletor", "viga-leve-resistencia"),
    ("Um pilar leve que não flamba", "viga-leve-rigidez"),
    ("Uma coluna comprimida, a mais leve possível", "viga-leve-rigidez"),
    ("Um eixo redondo leve e rígido", "viga-leve-rigidez"),
    ("Um mastro redondo que não flamba", "viga-leve-rigidez"),
    # D-269 (Bloco 7): the new indices.
    ("Uma chapa leve e resistente que não quebra", "placa-leve-resistencia"),
    ("A mola mais leve para um estilingue", "mola-leve"),
    ("Um eixo de transmissão leve que não torce", "eixo-leve-torcao"),
    ("Um vaso de pressão que escoe antes de fraturar", "vaso-escoamento-antes-fratura"),
    ("Um tanque pressurizado que vaze antes de romper", "vaso-vazamento-antes-ruptura"),
    ("A parede de um trocador de calor", "trocador-calor"),
    ("Um suporte de instrumento que não empena com o calor", "distorcao-termica"),
    ("Um material que isola o calor de forma contínua", "isolamento-regime"),
    ("Uma parede que isola o calor por pouco tempo", "isolamento-transitorio"),
    # Ties on different indices: the rules ask "qual destes casos?".
    ("Uma viga", None),
    ("Um tirante", None),
    ("Uma parede de casa", None),
    ("Uma placa", None),
    ("Um vaso de pressão", None),
    ("Um isolante térmico", None),
]


@pytest.mark.parametrize(("statement", "index"), CASES)
def test_the_rules_read_the_classic_statement(statement: str, index: str | None) -> None:
    template = nearest_template(statement)
    if index is None:
        assert template is None, statement
        assert tied_templates(match_templates(statement)), statement
    else:
        assert template is not None, statement
        assert template.index_slug == index, statement
