"""Study formulations generated from the load cases (D-267).

Each load case yields one formulation with its words, its index and no
number; the two formulations of D-210 keep their slug; a tie between
formulations with different indices is a question, never a pick.
"""

from __future__ import annotations

from app.ai.provider import PlanContext
from app.ai.rule_plan import confident_rule_plan, rule_plan, which_case_question
from app.calculations.load_cases import LOAD_CASES
from app.db.seed import PERFORMANCE_INDICES
from app.domain.study_templates import (
    _CASE_INDICES,
    STUDY_TEMPLATES,
    match_templates,
    nearest_template,
    template_by_slug,
    tied_templates,
)


def _context(text: str, mode: str = "single") -> PlanContext:
    return PlanContext(statement=text, properties=[], indices=[], classes=[], mode=mode)


class TestGeneratedFromLoadCases:
    def test_every_load_case_has_one_formulation(self) -> None:
        cases = {t.load_case for t in STUDY_TEMPLATES if t.load_case}
        assert cases == {case.key for case in LOAD_CASES}

    def test_the_formulation_names_the_index_of_its_case(self) -> None:
        by_key = {case.key: case for case in LOAD_CASES}
        for template in STUDY_TEMPLATES:
            if template.load_case:
                assert template.index_slug == by_key[template.load_case].index_slug

    def test_the_index_table_matches_the_seed(self) -> None:
        seeded = {i["slug"]: i for i in PERFORMANCE_INDICES}
        for slug, (name, expression, _required) in _CASE_INDICES.items():
            assert slug in seeded, slug
            assert seeded[slug]["name"] == name
            assert seeded[slug]["expression"] == expression

    def test_the_d210_slugs_are_kept(self) -> None:
        assert template_by_slug("viga-leve-rigida").load_case == "viga-rigidez"
        assert template_by_slug("painel-leve-rigido").load_case == "placa-rigidez"
        assert template_by_slug("viga-leve-rigida").name == "Viga leve e rígida"

    def test_slugs_are_unique(self) -> None:
        slugs = [t.slug for t in STUDY_TEMPLATES]
        assert len(slugs) == len(set(slugs))

    def test_every_load_case_has_words_and_an_example(self) -> None:
        for case in LOAD_CASES:
            assert case.keywords, case.key
            assert case.example, case.key


class TestTies:
    def test_a_column_and_a_tie_rod_are_recognised(self) -> None:
        assert nearest_template("um pilar de concreto").slug == "coluna-flambagem"
        # A bare tie rod is stiffness or strength: two indices, so a question.
        assert nearest_template("um tirante de aço") is None
        assert nearest_template("um tirante que não pode alongar").slug == "tirante-rigidez"

    def test_a_bare_beam_is_a_tie_on_different_indices(self) -> None:
        tied = tied_templates(match_templates("uma viga"))
        assert {t.index_slug for t in tied} == {"viga-leve-rigidez", "viga-leve-resistencia"}
        assert nearest_template("uma viga") is None

    def test_a_tie_on_the_same_index_is_not_a_question(self) -> None:
        found = match_templates("uma coluna que não flamba")
        assert found[0][1] == found[1][1]
        assert tied_templates(found) == []
        assert nearest_template("uma coluna que não flamba").slug == "coluna-flambagem"

    def test_the_rules_ask_which_case_and_pick_no_index(self) -> None:
        plan = rule_plan(_context("uma viga"))
        assert plan["open_questions"][0].startswith("Qual destes casos")
        assert "Viga leve e rígida" in plan["open_questions"][0]
        assert plan["components"][0]["index_slug"] is None

    def test_the_rules_do_not_answer_a_tie_alone(self) -> None:
        assert confident_rule_plan(_context("uma viga")) is None

    def test_the_question_lists_every_name(self) -> None:
        a, b = template_by_slug("viga-leve-rigida"), template_by_slug("viga-resistencia")
        assert which_case_question([a, b]) == (
            "Qual destes casos descreve o seu problema: " f"{a.name} ou {b.name}?"
        )
