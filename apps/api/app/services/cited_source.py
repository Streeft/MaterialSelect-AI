"""The source a hand-written fact cites: one rule for composition, designations and curves.

TM2-f (D-255, D-299): a registered source by its id, or the label of a new (or
existing) one, never both — the schemas refuse both. A demonstration source is
fictitious, so a real record never cites it by choice.
"""

from __future__ import annotations

from typing import Protocol

from app.domain.errors import ValidationError
from app.models.source import Source


class SourceRepository(Protocol):
    def get_source(self, source_id: int) -> Source | None: ...

    def get_or_create_source(self, label: str, is_demo: bool = False) -> Source: ...


def cited_source(
    repo: SourceRepository, *, source_id: int | None, source_label: str | None, is_demo: bool
) -> Source | None:
    """The cited source, or ``None`` when neither the id nor a label was given."""
    if source_id is not None:
        source = repo.get_source(source_id)
        if source is None:
            raise ValidationError(
                "Fonte não encontrada. Escolha outra ou escreva o rótulo de uma nova."
            )
        if source.is_demo and not is_demo:
            raise ValidationError(
                f"A fonte '{source.label}' é de demonstração e não pode ser escolhida "
                "para um registro real."
            )
        return source
    label = (source_label or "").strip()
    return repo.get_or_create_source(label, is_demo=is_demo) if label else None
