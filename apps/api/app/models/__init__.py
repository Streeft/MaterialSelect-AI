"""ORM models package.

Importing this package registers every model on the shared declarative
``Base.metadata`` so that Alembic autogenerate and ``create_all`` can see them.
"""

# Registers the session listeners that drop a stored release diff when a row it
# was computed from is written (D-123). Imported here, after every model, so no
# session can write a catalogue row without them.
import app.db.release_diff_invalidation  # noqa: E402, F401, I001
from app.models.agent_request import AgentRequest
from app.models.assembly import Assembly, AssemblyPart
from app.models.audit import AuditEvent
from app.models.battery_chemistry import BatteryChemistry
from app.models.catalog import (
    CatalogDataset,
    CatalogDatasetValue,
    CatalogImportRun,
    CatalogRecordRef,
    CatalogReleaseCount,
    CatalogReleaseDiff,
    CatalogSupplementalValue,
)
from app.models.enums import (
    AuditAction,
    AuditEntityType,
    BetterDirection,
    CurveKind,
    DataQuality,
    DesignationSystem,
    DocumentKind,
    EquivalenceKind,
    ImportStatus,
    IngestStatus,
    ProcessAttributeKind,
    PropertyCategory,
    SourceAuthority,
)
from app.models.equivalence import EquivalenceGroup, EquivalenceMember
from app.models.import_job import ImportJob, ImportMappingTemplate
from app.models.issued_report import IssuedReport
from app.models.issued_report_pdf import IssuedReportPdf
from app.models.knowledge import KnowledgeChunk, KnowledgeDocument, KnowledgeEmbedding
from app.models.material import Material
from app.models.material_class import MaterialClass
from app.models.material_composition import MaterialCompositionEntry
from app.models.material_curve import MaterialCurve, MaterialCurvePoint, MaterialCurveSeries
from app.models.material_designation import MaterialDesignation
from app.models.material_keyword import MaterialKeyword
from app.models.material_property_value import MaterialPropertyValue
from app.models.material_synthesis import MaterialSynthesis
from app.models.my_records import Favorite, RecentRecord
from app.models.notebook import (
    AIUsage,
    Notebook,
    NotebookChunk,
    NotebookEmbedding,
    NotebookMessage,
    NotebookNote,
    NotebookSource,
    StudioArtifact,
)
from app.models.ordinal_property import (
    MaterialOrdinalValue,
    OrdinalPropertyDefinition,
    OrdinalScaleLevel,
)
from app.models.performance_index import PerformanceIndex
from app.models.process import MaterialProcess, Process, ProcessClass
from app.models.process_attribute import (
    ProcessAttributeDefinition,
    ProcessAttributeValue,
)
from app.models.project import Project
from app.models.property_definition import PropertyDefinition
from app.models.report_delivery import ReportDelivery
from app.models.saved_chart import SavedChart
from app.models.saved_view import SavedView
from app.models.selection import (
    ConstraintGroup,
    RankingCriterion,
    SelectionConstraint,
    SelectionStage,
    SelectionRun,
    SelectionStudy,
)
from app.models.source import Source
from app.models.subscription import Subscription
from app.models.transport_mode import TransportMode
from app.models.tray import TrayItem
from app.models.usage_event import UsageEvent
from app.models.user import User, UserSession
from app.models.user_appearance import UserAppearance
from app.models.user_navigation import UserNavigation

__all__ = [
    "AgentRequest",
    "TrayItem",
    "UsageEvent",
    "Assembly",
    "AssemblyPart",
    "AIUsage",
    "Notebook",
    "NotebookChunk",
    "NotebookEmbedding",
    "NotebookMessage",
    "NotebookNote",
    "NotebookSource",
    "StudioArtifact",
    "AuditAction",
    "AuditEntityType",
    "AuditEvent",
    "BetterDirection",
    "CatalogDataset",
    "CatalogDatasetValue",
    "CatalogImportRun",
    "CatalogRecordRef",
    "CatalogReleaseCount",
    "CatalogReleaseDiff",
    "CatalogSupplementalValue",
    "ConstraintGroup",
    "CurveKind",
    "DataQuality",
    "DesignationSystem",
    "EquivalenceGroup",
    "EquivalenceKind",
    "EquivalenceMember",
    "DocumentKind",
    "Favorite",
    "ImportJob",
    "IssuedReport",
    "IssuedReportPdf",
    "ReportDelivery",
    "ImportMappingTemplate",
    "ImportStatus",
    "IngestStatus",
    "KnowledgeChunk",
    "KnowledgeDocument",
    "KnowledgeEmbedding",
    "Material",
    "MaterialClass",
    "MaterialCompositionEntry",
    "MaterialCurve",
    "MaterialCurvePoint",
    "MaterialCurveSeries",
    "MaterialDesignation",
    "MaterialKeyword",
    "MaterialProcess",
    "MaterialPropertyValue",
    "MaterialSynthesis",
    "MaterialOrdinalValue",
    "OrdinalPropertyDefinition",
    "OrdinalScaleLevel",
    "PerformanceIndex",
    "Process",
    "ProcessAttributeDefinition",
    "ProcessAttributeKind",
    "ProcessAttributeValue",
    "ProcessClass",
    "Project",
    "PropertyCategory",
    "PropertyDefinition",
    "RankingCriterion",
    "RecentRecord",
    "SavedChart",
    "SavedView",
    "SelectionConstraint",
    "SelectionStage",
    "SelectionRun",
    "SelectionStudy",
    "Source",
    "SourceAuthority",
    "Subscription",
    "BatteryChemistry",
    "TransportMode",
    "User",
    "UserAppearance",
    "UserNavigation",
    "UserSession",
]
