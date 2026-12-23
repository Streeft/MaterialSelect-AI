"""The issued laudo of a project with parts (D-304).

The document of D-263 — the parts, the sums and the trial — with a cover, a one-page
summary and a signature, frozen by the same :func:`~app.services.laudo_service.freeze`
that freezes a study's laudo (D-241). Sending it, attaching the signed PDF, the client's
link and the public check are the ones a study's laudo already has: they work on an
issued version, whatever it is about.

It computes nothing. The verdicts, the totals and the reasons are the ones
``AssemblyService`` answers for the screen; this only chooses which come first.
"""

from __future__ import annotations

from datetime import date

from sqlalchemy.orm import Session

from app.domain.errors import NotFoundError, ValidationError
from app.exporters.figures import Light, TrafficLightFigure, render_traffic_light
from app.exporters.laudo import (
    KeyFigure,
    LaudoDocument,
    ScopeItem,
    TrialHeadline,
    render_laudo,
)
from app.exporters.laudo_theme import format_br
from app.models.issued_report import SUBJECT_PROJECT, IssuedReport
from app.models.user import User
from app.repositories.issued_report_repository import IssuedReportRepository
from app.schemas.assembly import AssemblyOut, AssemblyTrialOut, PartTrialOut
from app.schemas.laudo import IssuedReportOut, LaudoInputs
from app.services.assembly_report_service import QUANTITIES, AssemblyReportService
from app.services.assembly_service import AssemblyService
from app.services.laudo_service import (
    engineer_of,
    freeze,
    require_signatory,
    versions_out,
)

#: Parts named on the summary page, the ones that fail first; the annex has them all.
MAX_PART_LIGHTS = 12

#: A part's trial status as a lamp. Whatever could not be tried is "não avaliado".
_LIGHTS = {"passa": "ok", "falha": "fail"}
_ORDER = {"fail": 0, "na": 1, "ok": 2}


class ProjectLaudoService:
    """Owner only: a project of someone else is the same 404 a missing one is."""

    def __init__(self, db: Session, project_id: int, user: User) -> None:
        self.db = db
        self.project_id = project_id
        self.user = user
        self.assemblies = AssemblyService(db, project_id, user.id, user=user)
        self.reports = AssemblyReportService(db, project_id, user)
        self.issued = IssuedReportRepository(db)

    def document(
        self, assembly_id: int, inputs: LaudoInputs, *, version: int | None = None
    ) -> LaudoDocument:
        project = self.assemblies.get_assembly(assembly_id)
        trial = self.assemblies.trial(assembly_id)
        lights = self._lights(trial)
        return LaudoDocument(
            study_name=project.name,
            description=project.description or "",
            client_name=inputs.client_name,
            client_project=inputs.client_project,
            engineer=engineer_of(inputs),
            trial=TrialHeadline(
                verdict=trial.verdict_label,
                summary=trial.summary,
                status="ok" if trial.solved else "fail" if trial.failed_count else "warn",
            ),
            key_figures=self._key_figures(project),
            why=self._open_points(trial),
            traffic_light=render_traffic_light(
                TrafficLightFigure(
                    title="Ensaio das peças",
                    lights=lights,
                    description=(
                        "Lista das peças do projeto, cada uma com o resultado escrito: atende, "
                        "não atende ou não avaliado."
                    ),
                )
            ),
            lights=lights,
            scope=self._scope(project, trial),
            annex=self.reports.report(assembly_id, today=inputs.issue_date or date.today()).sheets,
            version=version,
        )

    @staticmethod
    def _key_figures(project: AssemblyOut) -> list[KeyFigure]:
        cards = [
            KeyFigure(label="Peças", value=str(project.part_count), tone="brand"),
        ]
        for _field, key, label in QUANTITIES:
            total = getattr(project.totals, key)
            known = total.value is not None
            cards.append(
                KeyFigure(
                    label=label,
                    value=format_br(total.value) if known else "sem total",
                    unit=total.unit if known else "",
                    hint=(
                        ""
                        if known
                        else f"Falta dado em {len(total.missing_parts)} "
                        f"{'peça' if len(total.missing_parts) == 1 else 'peças'}."
                    ),
                )
            )
        return cards

    @staticmethod
    def _lights(trial: AssemblyTrialOut) -> list[Light]:
        lights = sorted(
            (
                Light(
                    label=part.name,
                    status=_LIGHTS.get(part.status, "na"),
                    detail=(
                        f"{part.material_name}: {part.status_label}"
                        if part.material_name
                        else part.status_label
                    ),
                )
                for part in trial.parts
            ),
            key=lambda light: _ORDER[light.status],
        )
        if len(lights) <= MAX_PART_LIGHTS:
            return lights
        shown, folded = lights[: MAX_PART_LIGHTS - 1], lights[MAX_PART_LIGHTS - 1 :]
        # The folded line carries the worst of what it folds, never a better word.
        return [
            *shown,
            Light(
                label=f"Mais {len(folded)} peças",
                status=folded[0].status,
                detail="todas estão no anexo técnico",
            ),
        ]

    @staticmethod
    def _open_points(trial: AssemblyTrialOut) -> list[str]:
        """What stands between the project and "solucionado", part by part."""

        def line(part: PartTrialOut) -> str:
            failed = [r.label for r in part.requirements if r.verdict == "falha"]
            if failed:
                return f"{part.name}: não atende {', '.join(failed)}."
            return f"{part.name}: {part.reason or part.status_label}"

        open_parts = [part for part in trial.parts if part.status != "passa"]
        lines = [line(part) for part in open_parts[:MAX_PART_LIGHTS]]
        rest = len(open_parts) - len(lines)
        if rest > 0:
            lines.append(f"Mais {rest} {'peça' if rest == 1 else 'peças'} no anexo técnico.")
        return lines

    @staticmethod
    def _scope(project: AssemblyOut, trial: AssemblyTrialOut) -> list[ScopeItem]:
        tried = trial.passed_count + trial.failed_count
        items = [
            ScopeItem(
                label="Ensaio das peças",
                status="ok" if tried == trial.part_count else "warn" if tried else "na",
                detail=f"{tried} de {trial.part_count} peças ensaiadas",
            )
        ]
        for _field, key, label in QUANTITIES:
            total = getattr(project.totals, key)
            items.append(
                ScopeItem(
                    label=label,
                    status=(
                        "ok" if total.value is not None else "warn" if total.known_parts else "na"
                    ),
                )
            )
        return items

    def preview_html(self, assembly_id: int, inputs: LaudoInputs) -> tuple[str, str]:
        doc = self.document(assembly_id, inputs)
        return f"Laudo do projeto — {doc.study_name}", render_laudo(doc, draft=True)

    def issue(self, assembly_id: int, inputs: LaudoInputs) -> IssuedReport:
        require_signatory(inputs)
        if self.assemblies.get_assembly(assembly_id).part_count == 0:
            raise ValidationError("O projeto ainda não tem peças. Adicione uma antes de emitir.")
        version = self.issued.next_version(
            self.project_id, assembly_id=assembly_id, subject_kind=SUBJECT_PROJECT
        )
        return freeze(
            self.db,
            self.document(assembly_id, inputs, version=version),
            inputs,
            project_id=self.project_id,
            issued_by_id=self.user.id,
            version=version,
            subject_kind=SUBJECT_PROJECT,
            assembly_id=assembly_id,
        )

    def versions(self, assembly_id: int) -> list[IssuedReportOut]:
        self.assemblies.get_assembly(assembly_id)
        return versions_out(
            self.db, self.project_id, self.issued.list_for_assembly(self.project_id, assembly_id)
        )

    def version(self, assembly_id: int, version: int) -> IssuedReport:
        self.assemblies.get_assembly(assembly_id)
        report = self.issued.get_assembly_version(self.project_id, assembly_id, version)
        if report is None:
            raise NotFoundError(f"Versão {version} do laudo não encontrada.")
        return report
