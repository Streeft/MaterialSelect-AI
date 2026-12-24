"""Cadernos (D-92): sources, chat, guide and notes of one student's notebooks.

The rules this service exists to keep, in the order a request meets them:

1. **Owner first.** Every notebook is read through ``NotebookRepository``,
   which cannot be built without an owner. Somebody else's notebook is a 404.
2. **Only the selected sources are searched**, and retrieval ranks only the
   passages it is handed (``app.notebooks.retrieval``).
3. **A citation names a passage that was handed over.** The model answers with
   passage numbers; a number outside the list is dropped (D-47).
4. **A figure must be in a passage its paragraph cites** — or in the student's
   own question. The check is ``guardrails.ungrounded_numbers``, the same one
   that guards the explanation of a study. A paragraph that fails it gets one
   retry, told exactly which figures; a paragraph that fails twice is left out
   and the answer says so. Never repaired, never silently dropped.
5. **The daily quota is reserved before the call and handed back on a
   failure.** The reservation is one conditional ``UPDATE`` (the repository's
   ``reserve``), so two questions racing for the last unit cannot both have
   it; a call that fails costs nothing, as before. One question is one
   request, retry included.
"""

from __future__ import annotations

import dataclasses
import hashlib
import logging
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.ai.factory import get_provider
from app.ai.guardrails import numbers_in, ungrounded_numbers
from app.ai.notebook import (
    NotebookDigestContext,
    NotebookQuestion,
    Passage,
    retry_note,
)
from app.ai.provider import AIProvider, AIUnavailableError
from app.config import Settings
from app.config import settings as default_settings
from app.domain.errors import ConflictError, NotFoundError, QuotaExceededError, ValidationError
from app.domain.notebook_templates import NOTEBOOK_TEMPLATES, notebook_template
from app.knowledge.chunking import chunk_text
from app.knowledge.embeddings import EmbeddingClient, EmbeddingUnavailableError, pack_vector
from app.knowledge.lexical import fold
from app.knowledge.readers import ExtractedText, read_upload, storable_text
from app.models.notebook import (
    Notebook,
    NotebookChunk,
    NotebookEmbedding,
    NotebookMessage,
    NotebookNote,
    NotebookSource,
    StudioArtifact,
)
from app.models.user import User
from app.notebooks import app_sources
from app.notebooks.grounding import format_figures, take_citations, ungrounded
from app.notebooks.retrieval import openings, search
from app.repositories.notebook_repository import NotebookRepository
from app.schemas.notebook import (
    SOURCE_DETAIL_KEYS,
    AnswerOut,
    AppSourceIn,
    AskIn,
    BatchArchiveIn,
    ChatOut,
    CitationOut,
    MessageOut,
    NotebookIn,
    NotebookOut,
    NotebookSummaryOut,
    NotebookTemplateOut,
    NotebookUpdate,
    NoteIn,
    NoteOrderIn,
    NoteOut,
    NoteUpdate,
    ParagraphOut,
    SourceDetailOut,
    SourceOut,
    SourceUpdate,
    TextSourceIn,
    UsageOut,
)

logger = logging.getLogger(__name__)

#: Earlier turns sent with a question, so "e o segundo?" can be understood.
_HISTORY_MESSAGES = 6
_HISTORY_CHARS = 1000

PRIVACY_NOTICE = (
    "Não envie material sigiloso ou dados pessoais: no plano gratuito, o provedor "
    "de IA pode usar o conteúdo enviado para melhorar os modelos, e revisores "
    "humanos podem lê-lo."
)
SIMULATED_NOTICE = (
    "Provedor simulado: as respostas citam o começo dos trechos mais relevantes, sem nenhum "
    "serviço externo. Nada sai do app."
)


def _repoint_citations(value: Any, chunk_map: dict[int, int], source_map: dict[int, int]) -> Any:
    """A deep copy of a stored JSON value with every citation pointed at the copy (D-233).

    A citation is any object that has both ``chunk_id`` and ``source_id``. An id with
    no counterpart in the copy (its source was removed from the original) becomes 0.
    """
    if isinstance(value, list):
        return [_repoint_citations(item, chunk_map, source_map) for item in value]
    if isinstance(value, dict):
        out = {key: _repoint_citations(item, chunk_map, source_map) for key, item in value.items()}
        if "chunk_id" in value and "source_id" in value:
            out["chunk_id"] = chunk_map.get(value["chunk_id"], 0)
            out["source_id"] = source_map.get(value["source_id"], 0)
        return out
    return value


class NotebookService:
    def __init__(
        self,
        db: Session,
        user: User,
        settings: Settings = default_settings,
        project_id: int | None = None,
    ) -> None:
        self.db = db
        self.user = user
        self.settings = settings
        self.project_id = project_id
        self.repo = NotebookRepository(db, user.id)

    # --- notebooks ---------------------------------------------------------

    def list_notebooks(self, archived: bool = False) -> list[NotebookSummaryOut]:
        return [
            NotebookSummaryOut(
                id=notebook.id,
                title=notebook.title,
                emoji=notebook.emoji,
                source_count=count,
                archived=notebook.archived_at is not None,
                created_at=notebook.created_at,
                updated_at=notebook.updated_at,
            )
            for notebook, count in self.repo.list_notebooks(archived=archived)
        ]

    def create(self, payload: NotebookIn) -> NotebookOut:
        template = notebook_template(payload.template) if payload.template else None
        sent = payload.model_fields_set
        title = payload.title.strip()
        emoji = payload.emoji
        if template is not None:
            # D-235b: the template names the notebook unless the request did.
            title = title if "title" in sent else template.title
            emoji = emoji if "emoji" in sent else template.emoji
        notebook = self.repo.add(Notebook(title=title, emoji=emoji))
        if template is not None:
            notebook.chat_goal = template.chat_goal
            notebook.chat_instructions = template.chat_instructions
            for position, starter in enumerate(template.notes):
                self.db.add(
                    NotebookNote(
                        notebook_id=notebook.id,
                        title=starter.title,
                        body=starter.body,
                        origin="manual",
                        position=position,
                    )
                )
        self.db.commit()
        return self.get(notebook.id)

    @staticmethod
    def templates() -> list[NotebookTemplateOut]:
        """D-235b: the ready-made notebooks the "Criar caderno" gallery offers."""
        return [
            NotebookTemplateOut(
                id=t.id,  # type: ignore[arg-type]
                title=t.title,
                emoji=t.emoji,
                description=t.description,
                note_titles=[n.title for n in t.notes],
            )
            for t in NOTEBOOK_TEMPLATES
        ]

    def get(self, notebook_id: int) -> NotebookOut:
        notebook = self.notebook(notebook_id)
        ai_enabled, simulated, notice = self._ai_state()
        return NotebookOut(
            id=notebook.id,
            title=notebook.title,
            emoji=notebook.emoji,
            archived=notebook.archived_at is not None,
            created_at=notebook.created_at,
            updated_at=notebook.updated_at,
            chat_goal=notebook.chat_goal,  # type: ignore[arg-type]
            chat_instructions=notebook.chat_instructions,
            response_length=notebook.response_length,  # type: ignore[arg-type]
            summary=AnswerOut.model_validate(notebook.summary) if notebook.summary else None,
            suggested_questions=list(notebook.suggested_questions or []),
            sources=[_source_out(source) for source in notebook.sources],
            notes=[_note_out(note) for note in notebook.notes],
            usage=self.usage(),
            fetch_usage=self.fetch_usage(),
            max_sources=self.settings.notebook_max_sources,
            ai_enabled=ai_enabled,
            ai_simulated=simulated,
            ai_notice=notice,
        )

    def update(self, notebook_id: int, payload: NotebookUpdate) -> NotebookOut:
        notebook = self.notebook(notebook_id)
        if payload.title is not None:
            notebook.title = payload.title.strip()
        if payload.emoji is not None:
            notebook.emoji = payload.emoji
        if payload.chat_goal is not None:
            notebook.chat_goal = payload.chat_goal
        if payload.chat_instructions is not None:
            notebook.chat_instructions = payload.chat_instructions.strip() or None
        if payload.response_length is not None:
            notebook.response_length = payload.response_length
        if payload.archived is not None:
            notebook.archived_at = datetime.now(UTC) if payload.archived else None
        if notebook.chat_goal == "personalizado" and not notebook.chat_instructions:
            raise ValidationError(
                "O objetivo personalizado precisa de instruções: descreva como o chat "
                "deve responder."
            )
        self.db.commit()
        return self.get(notebook_id)

    def duplicate(self, notebook_id: int, with_conversation: bool = False) -> NotebookOut:
        """A copy of the notebook's sources, passages and notes (D-218).

        Nothing is re-read, re-embedded or re-generated: the text and the
        vectors are copied as stored, so a copy costs no daily quota and
        cannot differ from what the original answers on.

        By default the chat and the Studio's artifacts are *not* copied — an
        answer's citations point at the original's passages, and an artifact
        spent a generation. With ``with_conversation`` (D-233) they are, and
        every citation is **re-pointed** at the copy's own source and passage
        (``chunk_id`` / ``source_id``), so deleting the original leaves the copy
        whole. A citation whose source had already left the notebook keeps no id
        of the copy (it becomes 0, which no row has): it stays "source removed"
        instead of borrowing a row that merely shares a number. Only finished
        artifacts are copied, and no generation is spent.
        """
        original = self.notebook(notebook_id)
        title = f"Cópia de {original.title}"[:200]
        copy = self.repo.add(
            Notebook(
                title=title,
                emoji=original.emoji,
                chat_goal=original.chat_goal,
                chat_instructions=original.chat_instructions,
                response_length=original.response_length,
            )
        )
        chunk_map: dict[int, int] = {}
        source_map: dict[int, int] = {}
        for source in original.sources:
            source_map[source.id] = self.repo.copy_source(source, copy, chunk_map).id

        def repoint(value: Any) -> Any:
            return _repoint_citations(value, chunk_map, source_map)

        for note in original.notes:
            self.db.add(
                NotebookNote(
                    notebook_id=copy.id,
                    title=note.title,
                    body=note.body,
                    origin=note.origin,
                    citations=repoint(note.citations) if with_conversation else None,
                    position=note.position,
                )
            )
        if with_conversation:
            for message in self.repo.messages(original.id):
                self.db.add(
                    NotebookMessage(
                        notebook_id=copy.id,
                        role=message.role,
                        content=repoint(message.content),
                        created_at=message.created_at,
                    )
                )
            for artifact in reversed(self.repo.artifacts(original.id)):
                if artifact.status != "pronto":
                    continue
                self.db.add(
                    StudioArtifact(
                        notebook_id=copy.id,
                        tool=artifact.tool,
                        format=artifact.format,
                        template=artifact.template,
                        title=artifact.title,
                        options=repoint(artifact.options),
                        status="pronto",
                        content=repoint(artifact.content),
                        source_ids=[
                            source_map[i] for i in artifact.source_ids or [] if i in source_map
                        ],
                    )
                )
        self.db.commit()
        return self.get(copy.id)

    def batch_archive(self, payload: BatchArchiveIn) -> list[NotebookSummaryOut]:
        """Archive or bring back several notebooks at once (D-233).

        All or nothing: if any id is not the owner's (a stranger's or a missing
        one, the same 404 — D-62), nothing changes. A notebook already in the
        wanted state is left as it is, so its first archive time is kept.
        """
        found = {notebook.id: notebook for notebook in self.repo.owned(payload.ids)}
        missing = [i for i in payload.ids if i not in found]
        if missing:
            raise NotFoundError("Caderno não encontrado. Ele pode ter sido apagado.")
        now = datetime.now(UTC)
        for notebook_id in payload.ids:
            notebook = found[notebook_id]
            if payload.archived and notebook.archived_at is None:
                notebook.archived_at = now
            elif not payload.archived and notebook.archived_at is not None:
                notebook.archived_at = None
        self.db.commit()
        return [
            NotebookSummaryOut(
                id=found[i].id,
                title=found[i].title,
                emoji=found[i].emoji,
                source_count=len(found[i].sources),
                archived=found[i].archived_at is not None,
                created_at=found[i].created_at,
                updated_at=found[i].updated_at,
            )
            for i in payload.ids
        ]

    def delete(self, notebook_id: int) -> None:
        self._discard(self.notebook(notebook_id))
        self.db.commit()

    def _discard(self, notebook: Notebook, running: list[StudioArtifact] | None = None) -> None:
        """Remove one notebook with everything in it, without committing.

        A generation still running holds a reserved unit, and its job will
        find no artifact to finish or fail: hand the unit back here, as
        deleting the artifact alone does — through the same guarded delete,
        so a job failing at this very moment cannot refund it a second time.
        ``running`` is the owner's list of those, when the caller already has it
        (a batch reads it once, not once per notebook).
        """
        for artifact in self.repo.running() if running is None else running:
            if artifact.notebook_id != notebook.id:
                continue
            day = created_day(artifact.created_at)
            if self.repo.delete_running(artifact.id):
                self.repo.release(day, "artifacts")
        self.repo.delete(notebook)

    #: Notebooks one "Esvaziar o arquivo" request deletes at most (D-249). The call used to be one
    #: transaction over the whole archive; with thousands of notebooks that is minutes of work in
    #: one request, and a failure at the end undid all of it. Each request now is one bounded
    #: transaction and the screen repeats it, showing the progress.
    EMPTY_ARCHIVE_BATCH = 50
    EMPTY_ARCHIVE_MAX_BATCH = 200

    def empty_archive(self, expected: int, limit: int | None = None) -> tuple[int, int]:
        """Delete for good a batch of the owner's archived notebooks: ``(deleted, remaining)``.

        ``expected`` is the number the person saw and confirmed — at the start, and for each
        following batch the ``remaining`` the previous one answered. If the archive holds another
        number now (another tab archived or brought one back), the call is refused and nothing is
        deleted: a notebook the person never saw in the confirmation is not theirs to have
        destroyed by it, and a run that finds the archive changed stops where it is.

        One batch is one transaction — all or nothing — of at most ``limit`` notebooks (default
        ``EMPTY_ARCHIVE_BATCH``, never above ``EMPTY_ARCHIVE_MAX_BATCH``), oldest first, so a run
        that stops half way has deleted whole notebooks and nothing else. Only the caller's own
        archived notebooks are ever reached: the ids come from a query scoped to the owner, and an
        active notebook is not one.
        """
        ids = self.repo.archived_ids()
        if len(ids) != expected:
            raise ConflictError(
                f"O arquivo mudou: a confirmação era de {expected} e agora há {len(ids)}. "
                "Recarregue a lista e confirme de novo."
            )
        size = min(limit or self.EMPTY_ARCHIVE_BATCH, self.EMPTY_ARCHIVE_MAX_BATCH)
        chosen = ids[:size]
        running = self.repo.running() if chosen else []
        for notebook_id in chosen:
            self._discard(self.notebook(notebook_id), running)
        self.db.commit()
        return len(chosen), len(ids) - len(chosen)

    def notebook(self, notebook_id: int) -> Notebook:
        notebook = self.repo.get(notebook_id)
        if notebook is None:
            raise NotFoundError("Caderno não encontrado. Ele pode ter sido apagado.")
        return notebook

    def _touch(self, notebook: Notebook) -> None:
        notebook.updated_at = datetime.now(UTC)

    # --- sources -----------------------------------------------------------

    def add_upload(self, notebook_id: int, filename: str, data: bytes) -> SourceOut:
        notebook = self.notebook(notebook_id)
        self.check_room(notebook)
        extracted = read_upload(filename, data, max_pages=self.settings.notebook_max_pages)
        paged = filename.lower().endswith(".pdf")
        title = filename.rsplit(".", 1)[0].strip() or filename
        return self.ingest(notebook, "arquivo", title[:300], filename[:500], extracted, paged)

    def add_text(self, notebook_id: int, payload: TextSourceIn) -> SourceOut:
        notebook = self.notebook(notebook_id)
        self.check_room(notebook)
        extracted = ExtractedText(pages=[payload.text])
        return self.ingest(notebook, "texto", payload.title.strip(), None, extracted, False)

    def add_app_source(self, notebook_id: int, payload: AppSourceIn) -> SourceOut:
        """A datasheet or a saved study, written out as text.

        Read through the same services the screens use, with this user as the
        viewer — so a private record of somebody else is a 404 here exactly as
        it is on its datasheet (D-62), and a study outside this user's project
        does not exist.
        """
        notebook = self.notebook(notebook_id)
        self.check_room(notebook)
        if payload.kind == "ficha":
            from app.services.material_service import MaterialService

            detail = MaterialService(self.db, self.user).get_material_detail(payload.record_id)
            text = app_sources.material_text(detail)
            title = f"Ficha: {detail.name}"
            origin = f"material:{detail.id}"
        else:
            from app.services.selection_service import SelectionService

            if self.project_id is None:
                raise NotFoundError("Estudo não encontrado. Ele pode ter sido apagado.")
            selection = SelectionService(self.db, self.project_id, self.user)
            study = selection.get_study(payload.record_id)
            model = selection.repo.get_study(payload.record_id, self.project_id)
            pipeline = selection.describe_pipeline(model)  # type: ignore[arg-type]
            result = selection.run_study(payload.record_id)
            text = app_sources.study_text(study, pipeline, result)
            title = f"Estudo: {study.name}"
            origin = f"estudo:{study.id}"
        return self.ingest(
            notebook, payload.kind, title[:300], origin, ExtractedText(pages=[text]), False
        )

    def check_room(self, notebook: Notebook) -> None:
        if len(notebook.sources) >= self.settings.notebook_max_sources:
            raise ValidationError(
                f"O caderno já tem {len(notebook.sources)} fontes, o limite. Remova uma "
                "antes de adicionar outra."
            )

    def ingest(
        self,
        notebook: Notebook,
        kind: str,
        title: str,
        origin: str | None,
        extracted: ExtractedText,
        paged: bool,
        meta: dict | None = None,
    ) -> SourceOut:
        """Cut ``extracted`` into passages and store it as a ready source.

        ``meta`` is where an external source came from and on what terms
        (D-97), built by the backend from what the fetch returned — stored as
        given, shown through ``_source_out`` and copied into every citation of
        its passages. ``None`` for the kinds that have nothing to attribute.

        Every string stored here passes :func:`storable_text` first — the
        readers already clean what they extract, but a pasted text, a file
        name or a fetched title reaches this method from elsewhere, and one
        U+0000 would make PostgreSQL refuse the source (SQLite stores it).
        """
        extracted = ExtractedText(pages=[storable_text(page) for page in extracted.pages])
        title = storable_text(title)
        origin = storable_text(origin) if origin is not None else None
        meta = _storable_meta(meta) if meta else meta
        if extracted.is_empty:
            raise ValidationError(
                "Nenhum texto foi extraído deste arquivo. Se é um PDF digitalizado (imagem), "
                "não há texto para ler: cole o conteúdo como texto."
            )
        pages, truncated = _truncate(extracted.pages, self.settings.notebook_max_source_chars)
        content = "\n\n".join(page.strip() for page in pages if page.strip())
        checksum = hashlib.sha256(content.encode("utf-8")).hexdigest()
        existing = self.repo.source_checksum_exists(notebook.id, checksum)
        if existing is not None:
            raise ConflictError(f"Esta fonte já está no caderno: {existing.title}")

        chunks = chunk_text(ExtractedText(pages=pages))[
            : self.settings.knowledge_max_chunks_per_document
        ]
        source = NotebookSource(
            notebook_id=notebook.id,
            kind=kind,
            title=title,
            origin=origin,
            status="pronto",
            checksum=checksum,
            char_count=len(content),
            page_count=len(pages) if paged else None,
            selected=True,
            truncated=truncated,
            content=content,
            meta=meta or None,
        )
        self.db.add(source)
        self.db.flush()
        rows = [
            NotebookChunk(
                source_id=source.id,
                ordinal=chunk.ordinal,
                # A page is only a locator when the format has pages; a DOCX or
                # a pasted text is one flow, and "p. 1" on every passage would
                # be a locator that locates nothing.
                page_start=chunk.page_start if paged else None,
                page_end=chunk.page_end if paged else None,
                heading=chunk.heading[:300] if chunk.heading else None,
                text=chunk.text,
                search_text=fold(chunk.text),
                char_start=chunk.char_start,
                char_end=chunk.char_end,
            )
            for chunk in chunks
        ]
        self.db.add_all(rows)
        self.db.flush()
        self._embed(rows)

        # The guide describes the sources it was written from; with a new one
        # it is stale, and a stale guide is worse than none.
        notebook.summary = None
        notebook.suggested_questions = None
        self._touch(notebook)
        self.db.commit()
        self.db.refresh(source)
        return _source_out(source)

    def _embed(self, rows: list[NotebookChunk]) -> None:
        """Vectors for semantic search, when a real provider and an embedding
        endpoint are configured. A failure costs the vectors, never the source:
        lexical search still works (D-47)."""
        if not rows or self._simulated():
            return
        client = EmbeddingClient(self.settings)
        if not client.configured:
            return
        batch = max(1, self.settings.knowledge_embedding_batch)
        try:
            for start in range(0, len(rows), batch):
                part = rows[start : start + batch]
                vectors = client.embed([row.text for row in part])
                for row, vector in zip(part, vectors, strict=True):
                    self.db.add(
                        NotebookEmbedding(
                            chunk_id=row.id,
                            model=client.model,
                            dimensions=len(vector),
                            vector=pack_vector(vector),
                        )
                    )
        except (EmbeddingUnavailableError, ValidationError) as exc:
            logger.warning("Embeddings do caderno indisponíveis, seguindo só com léxica: %s", exc)

    def get_source(self, notebook_id: int, source_id: int) -> SourceDetailOut:
        source = self._source(notebook_id, source_id)
        return SourceDetailOut(**_source_out(source).model_dump(), content=source.content)

    def update_source(self, notebook_id: int, source_id: int, payload: SourceUpdate) -> SourceOut:
        source = self._source(notebook_id, source_id)
        if payload.title is not None:
            source.title = payload.title.strip()
        if payload.selected is not None:
            source.selected = payload.selected
        self.db.commit()
        return _source_out(source)

    def select_all(self, notebook_id: int, selected: bool) -> list[SourceOut]:
        notebook = self.notebook(notebook_id)
        for source in notebook.sources:
            source.selected = selected
        self.db.commit()
        return [_source_out(source) for source in notebook.sources]

    def delete_source(self, notebook_id: int, source_id: int) -> None:
        source = self._source(notebook_id, source_id)
        notebook = self.notebook(notebook_id)
        self.repo.delete_source(source)
        notebook.summary = None
        notebook.suggested_questions = None
        self._touch(notebook)
        self.db.commit()

    def _source(self, notebook_id: int, source_id: int) -> NotebookSource:
        source = self.repo.get_source(notebook_id, source_id)
        if source is None:
            raise NotFoundError("Fonte não encontrada. Ela pode ter sido apagada.")
        return source

    # --- chat --------------------------------------------------------------

    def messages(self, notebook_id: int) -> list[MessageOut]:
        self.notebook(notebook_id)
        return [_message_out(message) for message in self.repo.messages(notebook_id)]

    def clear_messages(self, notebook_id: int) -> None:
        self.notebook(notebook_id)
        self.repo.clear_messages(notebook_id)
        self.db.commit()

    def ask(self, notebook_id: int, payload: AskIn) -> ChatOut:
        notebook = self.notebook(notebook_id)
        question = payload.question.strip()
        if not question:
            raise ValidationError("Escreva uma pergunta.")
        chunks = self.repo.selected_chunks(notebook_id)
        if not chunks:
            raise ValidationError(
                "Nenhuma fonte marcada. Adicione uma fonte ou marque ao menos uma na lista."
            )
        provider = self._provider()
        with self.reserved_request():
            asked, answered = self._answer(notebook, question, chunks, provider)
        return ChatOut(
            question=_message_out(asked), answer=_message_out(answered), usage=self.usage()
        )

    def _answer(
        self, notebook: Notebook, question: str, chunks: list[NotebookChunk], provider: AIProvider
    ) -> tuple[NotebookMessage, NotebookMessage]:
        notebook_id = notebook.id
        found = search(
            chunks,
            question,
            top_k=self.settings.notebook_context_passages,
            settings=self.settings,
            semantic=not provider.simulated,
        )
        passages = passages_for(found.chunks)
        history = tuple(
            (message.role, _message_text(message)[:_HISTORY_CHARS])
            for message in self.repo.messages(notebook_id, limit=_HISTORY_MESSAGES)
        )
        context = NotebookQuestion(
            question=question,
            passages=passages,
            history=history,
            goal=notebook.chat_goal,
            instructions=notebook.chat_instructions,
            length=notebook.response_length,
            fallback=found.fallback,
        )

        raw = self._call(lambda: provider.answer(context))
        answer = _check(raw, passages, found.chunks, question)
        if answer.withheld:
            note = retry_note(answer.withheld)
            retry = dataclasses.replace(context, retry_note=note)
            raw = self._call(lambda: provider.answer(retry))
            answer = _check(raw, passages, found.chunks, question)
        answer = _finalise(answer).model_copy(
            update={"retrieval_degraded": found.semantic_degraded}
        )

        asked = NotebookMessage(notebook_id=notebook.id, role="user", content={"text": question})
        answered = NotebookMessage(
            notebook_id=notebook.id, role="assistant", content=answer.model_dump()
        )
        self.db.add_all([asked, answered])
        self._touch(notebook)
        self.db.commit()
        return asked, answered

    # --- the notebook guide ------------------------------------------------

    def summarize(self, notebook_id: int) -> NotebookOut:
        notebook = self.notebook(notebook_id)
        chunks = self.repo.selected_chunks(notebook_id)
        if not chunks:
            raise ValidationError("Marque ao menos uma fonte para escrever o guia do caderno.")
        provider = self._provider()
        with self.reserved_request():
            self._write_guide(notebook, chunks, provider)
        return self.get(notebook_id)

    def _write_guide(
        self, notebook: Notebook, chunks: list[NotebookChunk], provider: AIProvider
    ) -> None:
        picked = openings(chunks, self.settings.notebook_context_passages)
        passages = passages_for(picked)
        titles = tuple(dict.fromkeys(chunk.source.title for chunk in picked))
        context = NotebookDigestContext(
            notebook_title=notebook.title, source_titles=titles, passages=passages
        )
        raw = self._call(lambda: provider.digest(context))
        guide = _check(raw, passages, picked, " ".join(titles))
        if guide.withheld:
            retry = dataclasses.replace(context, retry_note=retry_note(guide.withheld))
            raw = self._call(lambda: provider.digest(retry))
            guide = _check(raw, passages, picked, " ".join(titles))

        # A question is prose too: a figure in it has to come from the sources.
        allowed = set().union(*(numbers_in(p.text) for p in passages), numbers_in(" ".join(titles)))
        questions = [
            str(q).strip()
            for q in (raw.get("questions") or [])
            if str(q).strip() and not ungrounded_numbers(str(q), allowed)
        ][:3]

        notebook.summary = _finalise(guide).model_dump()
        notebook.suggested_questions = questions
        self.db.commit()

    # --- notes -------------------------------------------------------------

    def add_note(self, notebook_id: int, payload: NoteIn) -> NoteOut:
        notebook = self.notebook(notebook_id)
        note = NotebookNote(
            notebook_id=notebook.id,
            title=payload.title.strip(),
            body=payload.body,
            origin="manual",
            # D-235b: a new note goes at the end of the student's order.
            position=max((n.position for n in notebook.notes), default=-1) + 1,
        )
        self.db.add(note)
        self._touch(notebook)
        self.db.commit()
        return _note_out(note)

    def update_note(self, notebook_id: int, note_id: int, payload: NoteUpdate) -> NoteOut:
        note = self._note(notebook_id, note_id)
        if payload.title is not None:
            note.title = payload.title.strip()
        if payload.body is not None:
            note.body = payload.body
        self.db.commit()
        return _note_out(note)

    def reorder_notes(self, notebook_id: int, payload: NoteOrderIn) -> list[NoteOut]:
        """D-235b: put the notes in the order the student dragged them into.

        The list must name every note of the notebook once — a partial or
        repeated order would leave two notes claiming one place, or one note
        with none, and the screen could no longer say which comes first.
        """
        notebook = self.notebook(notebook_id)
        current = {note.id: note for note in notebook.notes}
        if len(payload.ids) != len(set(payload.ids)) or set(payload.ids) != set(current):
            raise ValidationError("A nova ordem precisa listar cada nota do caderno uma vez.")
        for position, note_id in enumerate(payload.ids):
            current[note_id].position = position
        self.db.commit()
        self.db.refresh(notebook)
        return [_note_out(note) for note in notebook.notes]

    def delete_note(self, notebook_id: int, note_id: int) -> None:
        note = self._note(notebook_id, note_id)
        self.db.delete(note)
        self.db.commit()

    def save_message_as_note(self, notebook_id: int, message_id: int) -> NoteOut:
        """An answer kept as a note, with its citations copied along."""
        notebook = self.notebook(notebook_id)
        message = self.repo.get_message(notebook_id, message_id)
        if message is None or message.role != "assistant":
            raise NotFoundError("Resposta não encontrada. Ela pode ter sido apagada.")
        answer = AnswerOut.model_validate(message.content)
        question = next(
            (
                m
                for m in reversed(self.repo.messages(notebook_id))
                if m.role == "user" and m.id < message.id
            ),
            None,
        )
        title = (question.content.get("text") if question else None) or "Resposta salva"
        body = "\n\n".join(
            paragraph.text
            + (" " + " ".join(f"[{n}]" for n in paragraph.citations) if paragraph.citations else "")
            for paragraph in answer.paragraphs
        )
        note = NotebookNote(
            notebook_id=notebook.id,
            title=title[:200],
            body=body,
            origin="chat",
            citations=[citation.model_dump() for citation in answer.citations],
        )
        self.db.add(note)
        self._touch(notebook)
        self.db.commit()
        return _note_out(note)

    def _note(self, notebook_id: int, note_id: int) -> NotebookNote:
        note = self.repo.get_note(notebook_id, note_id)
        if note is None:
            raise NotFoundError("Nota não encontrada. Ela pode ter sido apagada.")
        return note

    # --- provider and quota ------------------------------------------------

    def usage(self) -> UsageOut:
        usage = self.repo.usage(_today())
        used = usage.requests if usage is not None else 0
        limit = self.settings.notebook_daily_requests
        return UsageOut(used=used, limit=limit, remaining=max(limit - used, 0))

    def fetch_usage(self) -> UsageOut:
        """Today's requests to outside sources against ``notebook_daily_fetches``
        (D-97) — a quota apart from the AI one: a page fetched costs no model
        call, and a search on the web costs one of each."""
        usage = self.repo.usage(_today())
        used = usage.fetches if usage is not None else 0
        limit = self.settings.notebook_daily_fetches
        return UsageOut(used=used, limit=limit, remaining=max(limit - used, 0))

    def check_fetch_quota(self) -> None:
        """Refuse early, before any other work, once today's fetches are spent.
        Only a first answer: the unit itself is taken by ``reserve_fetch``,
        which is what two concurrent requests cannot both pass."""
        if self.fetch_usage().remaining <= 0:
            raise QuotaExceededError(self._fetches_spent())

    def check_quota(self) -> None:
        """Refuse early once today's questions are spent — the unit itself is
        taken by ``reserve_request``."""
        if self.usage().remaining <= 0:
            raise QuotaExceededError(self._requests_spent())

    def reserve_fetch(self, day: date) -> None:
        """Take one of today's fetches, atomically, or refuse. Committed at
        once: the unit is spent from the moment a request may leave (D-97)."""
        if not self.repo.reserve(day, "fetches", self.settings.notebook_daily_fetches):
            self.db.rollback()
            raise QuotaExceededError(self._fetches_spent())
        self.db.commit()

    def reserve_request(self, day: date) -> None:
        """Take one of today's AI requests, atomically, or refuse; committed."""
        if not self.repo.reserve(day, "requests", self.settings.notebook_daily_requests):
            self.db.rollback()
            raise QuotaExceededError(self._requests_spent())
        self.db.commit()

    @contextmanager
    def reserved_request(self) -> Iterator[None]:
        """One AI request held for the block and handed back if it fails — a
        failed call costs nothing, and a success keeps the unit it reserved."""
        day = _today()
        self.reserve_request(day)
        try:
            yield
        except BaseException:
            self.db.rollback()
            self.repo.release(day, "requests")
            self.db.commit()
            raise

    def _fetches_spent(self) -> str:
        return (
            f"Você usou as {self.settings.notebook_daily_fetches} buscas de fontes externas "
            "de hoje. O limite volta amanhã; colar o texto como fonte continua disponível."
        )

    def _requests_spent(self) -> str:
        return (
            f"Você usou as {self.settings.notebook_daily_requests} perguntas de hoje nos "
            "cadernos. O limite volta amanhã; suas fontes e notas continuam disponíveis."
        )

    def _provider(self) -> AIProvider:
        try:
            return get_provider(self.settings)
        except AIUnavailableError as exc:
            raise ValidationError(str(exc)) from exc

    def _simulated(self) -> bool:
        try:
            return get_provider(self.settings).simulated
        except AIUnavailableError:
            return True

    def _ai_state(self) -> tuple[bool, bool, str]:
        try:
            provider = get_provider(self.settings)
        except AIUnavailableError as exc:
            return False, True, str(exc)
        if provider.simulated:
            return True, True, SIMULATED_NOTICE
        return True, False, PRIVACY_NOTICE

    @staticmethod
    def _call(request: Callable[[], dict]) -> dict:
        """Run a provider call. ``AIUnavailableError`` propagates as it is: the
        app logs the provider's message and answers a 503 with the reader's (D-306)."""
        raw = request()
        if not isinstance(raw, dict):
            raise AIUnavailableError("O provedor de IA respondeu num formato inesperado.")
        return raw


# --- checking an answer ------------------------------------------------------


def passages_for(chunks: list[NotebookChunk]) -> tuple[Passage, ...]:
    return tuple(
        Passage(
            number=position,
            source_title=chunk.source.title,
            heading=chunk.heading,
            page_start=chunk.page_start,
            page_end=chunk.page_end,
            text=chunk.text,
            char_start=chunk.char_start,
            char_end=chunk.char_end,
        )
        for position, chunk in enumerate(chunks, start=1)
    )


def _check(
    raw: dict, passages: tuple[Passage, ...], chunks: list[NotebookChunk], question: str
) -> AnswerOut:
    """Apply rules 3 and 4 of the module docstring to one model answer.

    Citation markers written into the prose are moved to the list; numbers
    outside the passages handed over are dropped. Then every figure a paragraph
    writes is looked for in the passages *that paragraph* cites, plus the
    question (``app.notebooks.grounding``).
    """
    question_numbers = numbers_in(question)
    kept: list[ParagraphOut] = []
    withheld: list[str] = []
    for item in raw.get("paragraphs") or []:
        if not isinstance(item, dict):
            continue
        text, cited = take_citations(
            str(item.get("text") or ""), item.get("citations"), len(passages)
        )
        if not text:
            continue
        invented = ungrounded([text], cited, passages, question_numbers)
        if invented:
            withheld.extend(format_figures(invented))
            continue
        kept.append(ParagraphOut(text=text, citations=cited))

    # Numbered as handed to the model; `_finalise` renumbers for the screen.
    return AnswerOut(
        paragraphs=kept,
        citations=citations_for(passages, chunks),
        not_found=raw.get("not_found") is True,
        withheld=list(dict.fromkeys(withheld)),
    )


def citations_for(passages: tuple[Passage, ...], chunks: list[NotebookChunk]) -> list[CitationOut]:
    """Every passage handed over, as a citation numbered as the model saw it.

    An external source's address and attribution travel with each of its
    passages (D-97): a licence that asks for credit asks for it wherever the
    text is quoted, and a citation outlives its source.
    """
    return [
        CitationOut(
            number=passage.number,
            chunk_id=chunk.id,
            source_id=chunk.source_id,
            source_title=passage.source_title,
            source_url=_meta_text(chunk.source.meta, "url"),
            source_attribution=_meta_text(chunk.source.meta, "attribution"),
            heading=passage.heading,
            page_start=passage.page_start,
            page_end=passage.page_end,
            char_start=passage.char_start,
            char_end=passage.char_end,
            excerpt=passage.text,
        )
        for passage, chunk in zip(passages, chunks, strict=True)
    ]


def _finalise(checked: AnswerOut) -> AnswerOut:
    """Keep only the passages cited, numbered 1, 2, … in reading order."""
    order: dict[int, int] = {}
    for paragraph in checked.paragraphs:
        for number in paragraph.citations:
            order.setdefault(number, len(order) + 1)
    by_number = {citation.number: citation for citation in checked.citations}
    withheld = (
        [
            "Um trecho da resposta foi omitido porque citava números que não aparecem "
            f"nas fontes citadas: {', '.join(checked.withheld)}."
        ]
        if checked.withheld
        else []
    )
    return AnswerOut(
        paragraphs=[
            ParagraphOut(text=p.text, citations=[order[n] for n in p.citations])
            for p in checked.paragraphs
        ],
        citations=[
            by_number[old].model_copy(update={"number": new})
            for old, new in order.items()
            if old in by_number
        ],
        not_found=checked.not_found,
        withheld=withheld,
    )


def _storable_meta(value: Any) -> Any:
    """``meta`` with every string in it storable — a page title quoted in the
    attribution included.

    The column is ``sa.JSON`` (PostgreSQL ``json``, not ``jsonb``), which
    takes an escaped ``\\u0000``; NUL is removed here so the attribution reads
    as the rest of the source does. The case that would actually fail is a
    lone surrogate: :func:`app.db.base.json_serializer` writes with
    ``ensure_ascii=False``, so it reaches the driver raw and cannot be encoded.
    Keys are the backend's own and are left as they are."""
    if isinstance(value, str):
        return storable_text(value)
    if isinstance(value, dict):
        return {key: _storable_meta(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_storable_meta(item) for item in value]
    return value


def _truncate(pages: list[str], limit: int) -> tuple[list[str], bool]:
    kept: list[str] = []
    total = 0
    for page in pages:
        if total + len(page) > limit:
            room = limit - total
            if room > 0:
                cut = page[:room].rsplit(" ", 1)[0]
                kept.append(cut)
            return kept, True
        kept.append(page)
        total += len(page)
    return kept, False


def _today() -> date:
    return datetime.now(UTC).date()


def created_day(moment: datetime) -> date:
    """The UTC day of a stored timestamp — the day a quota unit taken at that
    moment was counted on. SQLite hands timestamps back naive, in UTC."""
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=UTC)
    return moment.astimezone(UTC).date()


def _message_text(message: NotebookMessage) -> str:
    if message.role == "user":
        return str(message.content.get("text") or "")
    paragraphs = message.content.get("paragraphs") or []
    return " ".join(str(p.get("text") or "") for p in paragraphs)


def _message_out(message: NotebookMessage) -> MessageOut:
    if message.role == "user":
        return MessageOut(
            id=message.id,
            role="user",
            created_at=message.created_at,
            text=str(message.content.get("text") or ""),
        )
    return MessageOut(
        id=message.id,
        role="assistant",
        created_at=message.created_at,
        answer=AnswerOut.model_validate(message.content),
    )


def _source_out(source: NotebookSource) -> SourceOut:
    meta = source.meta
    return SourceOut(
        id=source.id,
        kind=source.kind,
        title=source.title,
        origin=source.origin,
        status=source.status,
        error=source.error,
        char_count=source.char_count,
        page_count=source.page_count,
        selected=source.selected,
        truncated=source.truncated,
        created_at=source.created_at,
        url=_meta_text(meta, "url"),
        attribution=_meta_text(meta, "attribution"),
        license=_meta_text(meta, "license"),
        details=_source_details(meta),
    )


def _meta_text(meta: dict | None, key: str) -> str | None:
    """A text field of a source's ``meta``, or ``None`` — never ``""``, which
    the screen would draw as a link or a credit that says nothing."""
    if not isinstance(meta, dict):
        return None
    value = meta.get(key)
    if not isinstance(value, str) or not value.strip():
        return None
    return value.strip()


def _source_details(meta: dict | None) -> dict[str, Any] | None:
    """The curated part of ``meta`` the screen shows (``SOURCE_DETAIL_KEYS``).

    Only keys with a value: an absent year is absent, never ``null`` or ``""``
    the screen could print as a value (D-24). ``None`` when nothing is left.
    """
    if not isinstance(meta, dict):
        return None
    details = {
        key: meta[key]
        for key in SOURCE_DETAIL_KEYS
        if meta.get(key) is not None and meta.get(key) != "" and meta.get(key) != []
    }
    return details or None


def _note_out(note: NotebookNote) -> NoteOut:
    return NoteOut(
        id=note.id,
        title=note.title,
        body=note.body,
        origin=note.origin,
        citations=(
            [CitationOut.model_validate(c) for c in note.citations] if note.citations else None
        ),
        created_at=note.created_at,
        updated_at=note.updated_at,
    )
