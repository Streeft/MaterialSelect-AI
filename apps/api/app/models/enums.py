"""Enumerations shared across the domain model.

These are stored as strings in the database so they remain human-readable and
portable between SQLite (development) and PostgreSQL (production).
"""

from __future__ import annotations

import enum


class PropertyCategory(str, enum.Enum):
    """Category used to group properties on the material detail sheet."""

    FISICA = "FISICA"
    MECANICA = "MECANICA"
    TERMICA = "TERMICA"
    ELETRICA = "ELETRICA"
    AMBIENTAL = "AMBIENTAL"
    ECONOMICA = "ECONOMICA"


class BetterDirection(str, enum.Enum):
    """Whether a higher or lower value of a property is desirable.

    Used later by ranking / performance-index features to know the optimisation
    direction. ``NEUTRAL`` means neither direction is inherently better.
    """

    HIGHER = "HIGHER"
    LOWER = "LOWER"
    NEUTRAL = "NEUTRAL"


class ProcessAttributeKind(str, enum.Enum):
    """What *shape* of value a process attribute holds (P0-4).

    Load-bearing, unlike ``PropertyDefinition.is_interval``: the selection
    engine compares a value differently depending on this, so it has to be
    readable from the definition alone — the interface builds the editor from
    it before any value exists, and the report has to be able to say which rule
    was applied.

    ``ESCALAR`` is one number, compared exactly as a material property is.

    ``ENVELOPE`` is a *capability range* — "this process shapes parts of 0,1 a
    10 kg". It is not scatter around a true value: every point inside is
    genuinely achievable, so a threshold is satisfied when the range **reaches**
    it, not when its midpoint does. That is the difference from a material's
    interval property, where the range expresses uncertainty about one true
    value and the midpoint is the representative point.

    ``DISCRETO`` is a set of labels from a closed vocabulary — *Shape*,
    *Process characteristics*. Closed and not free text for the same reason a
    class has a slug: "Chapa conformada" and "chapa conformada" would otherwise
    be two different capabilities.
    """

    ESCALAR = "ESCALAR"
    ENVELOPE = "ENVELOPE"
    DISCRETO = "DISCRETO"


class DataQuality(str, enum.Enum):
    """Provenance / confidence level of a stored property value.

    The distinction is required by the methodology: measured data must never be
    silently mixed with estimated or imported data.

    ``CALCULADO`` (D-302) is a value that came out of a simulation or a
    theoretical model (DFT, for one), published by its source as such. It is
    not what the application computes: a derived value inherits the worst
    quality of its inputs.
    """

    MEDIDO = "MEDIDO"
    IMPORTADO = "IMPORTADO"
    CALCULADO = "CALCULADO"
    ESTIMADO = "ESTIMADO"


class DesignationSystem(str, enum.Enum):
    """Which naming system a material designation belongs to (D-105, TM2).

    A closed vocabulary, for the reason D-59 gave the discrete process
    attributes one: ``norma:UNS`` has to be answerable with "no such system"
    rather than with zero results that would read as "no material has a UNS
    number". ``COMERCIAL`` is the trade name a producer gives, which belongs to
    no standards body and says so.
    """

    UNS = "UNS"
    AISI_SAE = "AISI_SAE"
    ASTM = "ASTM"
    EN = "EN"
    ISO = "ISO"
    DIN = "DIN"
    JIS = "JIS"
    GB = "GB"
    ABNT = "ABNT"
    COMERCIAL = "COMERCIAL"


class EquivalenceKind(str, enum.Enum):
    """How closely a source says two designations correspond (D-115, TM1).

    Closed on purpose: the three words are what the sources this feature will be
    fed from actually write, and a free-text degree would let "quase igual" be
    typed where nobody can filter or explain it. The value is the **source's**
    claim, never ours — this application does not grade a correspondence.
    """

    EQUIVALENTE = "EQUIVALENTE"
    APROXIMADA = "APROXIMADA"
    SIMILAR = "SIMILAR"


class CurveKind(str, enum.Enum):
    """What question a material curve answers (D-106, TM4).

    Closed for the reason ``DesignationSystem`` is: each kind pins which axis
    quantities it may carry and which scale it opens in
    (``app.domain.curves.KINDS``), and a free-text kind would let a fatigue
    curve be drawn with a temperature axis without anything objecting.
    """

    TENSAO_DEFORMACAO = "TENSAO_DEFORMACAO"
    TEMPERATURA = "TEMPERATURA"
    TAXA = "TAXA"
    FADIGA = "FADIGA"
    FLUENCIA = "FLUENCIA"


class AuditAction(str, enum.Enum):
    """What happened to an entity, in an ``AuditEvent`` row (M2)."""

    CRIADO = "CRIADO"
    ATUALIZADO = "ATUALIZADO"
    EXCLUIDO = "EXCLUIDO"


class AuditEntityType(str, enum.Enum):
    """Which kind of entity an ``AuditEvent`` describes.

    Scoped to what a person edits by hand through the catalogue/selection
    services. Materials created in bulk by the importer (``ImportService``
    builds ``Material`` rows directly, bypassing ``MaterialService``'s public
    mutation methods) are not covered — the job's own ``ImportJob`` row is
    that flow's audit trail.
    """

    MATERIAL = "material"
    PROCESS = "process"
    MATERIAL_CLASS = "material_class"
    PROPERTY_DEFINITION = "property_definition"
    PERFORMANCE_INDEX = "performance_index"
    SELECTION_STUDY = "selection_study"
    EQUIVALENCE_GROUP = "equivalence_group"
    SOURCE = "source"
    #: A laudo e-mailed to a client (D-242); project-scoped like a study.
    REPORT_DELIVERY = "report_delivery"
    #: An issued laudo (D-243): the signed PDF attached to a version; project-scoped.
    ISSUED_REPORT = "issued_report"
    #: An ordinal property and its scale, edited by hand (D-251). Catalogue-wide, not project-scoped.
    ORDINAL_PROPERTY = "ordinal_property"


class SourceAuthority(str, enum.Enum):
    """How much weight a knowledge-base document's claims carry.

    Ordered from most to least authoritative, so retrieval can prefer A over D
    when two documents disagree. ``NAO_VERIFICADA`` is the honest default for
    anything whose provenance was never established — it is a state, not a
    guess, and the same reasoning that keeps a missing property value NULL
    keeps this from defaulting to something flattering.
    """

    OFICIAL = "OFICIAL"  # A — norma, órgão normativo, fabricante, documentação oficial
    CIENTIFICA = "CIENTIFICA"  # B — artigo revisado por pares, livro-texto de referência
    TECNICA = "TECNICA"  # C — material didático de universidade, sociedade técnica
    SECUNDARIA = "SECUNDARIA"  # D — divulgação, blog técnico, vídeo
    NAO_VERIFICADA = "NAO_VERIFICADA"  # E — procedência não estabelecida


class DocumentKind(str, enum.Enum):
    """What sort of document a knowledge-base entry is."""

    LIVRO = "LIVRO"
    SLIDE = "SLIDE"
    ARTIGO = "ARTIGO"
    FICHA = "FICHA"  # ficha descritiva de material (ex.: Granta EduPack)
    EXERCICIO = "EXERCICIO"
    NORMA = "NORMA"
    VIDEO = "VIDEO"
    LINK = "LINK"
    OUTRO = "OUTRO"


class IngestStatus(str, enum.Enum):
    """Lifecycle of one document in the knowledge base.

    PENDENTE  -> catalogado, texto ainda não extraído;
    EXTRAIDO  -> texto extraído e dividido em trechos;
    FALHOU    -> extração tentada e malsucedida (o motivo fica em ``error``);
    IGNORADO  -> deliberadamente fora da indexação.
    """

    PENDENTE = "PENDENTE"
    EXTRAIDO = "EXTRAIDO"
    FALHOU = "FALHOU"
    IGNORADO = "IGNORADO"


class ImportStatus(str, enum.Enum):
    """Lifecycle of an import job.

    PENDENTE  -> file uploaded, awaiting mapping/validation;
    VALIDADO  -> mapping applied, per-row report produced, nothing written;
    IMPORTADO -> valid rows committed to the catalogue;
    CANCELADO -> abandoned before commit;
    REVERTIDO -> committed materials were rolled back (removed).
    """

    PENDENTE = "PENDENTE"
    VALIDADO = "VALIDADO"
    IMPORTADO = "IMPORTADO"
    CANCELADO = "CANCELADO"
    REVERTIDO = "REVERTIDO"
