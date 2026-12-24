"""Material catalogue endpoints (read + write).

Domain errors raised by the service (NotFound/Validation/Conflict) are mapped to
HTTP status codes by the exception handlers registered in ``app.main``.

Every endpoint requires login (``get_current_user``) but does not scope by
project: the catalogue is shared reference data, not a project's authorial
work (see ``app.dependencies``).
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.dependencies import can_edit_shared_catalog, get_current_user, get_unit_choices
from app.domain.catalog_listing import MAX_PAGE_SIZE
from app.models.user import User
from app.schemas.curve import (
    CurveIn,
    CurveKindSpecOut,
    CurveSummaryOut,
    MaterialCurvesOut,
)
from app.schemas.material import (
    ChartData,
    CompositionEntryIn,
    CompositionReplaceIn,
    DesignationIn,
    DesignationsReplaceIn,
    MaterialBatchDeleteIn,
    MaterialBatchDeleteOut,
    MaterialCreate,
    MaterialDetail,
    MaterialListItem,
    MaterialSearchOut,
    MaterialUpdate,
    PropertyValueIn,
)
from app.schemas.ordinal import MaterialOrdinalValuesOut
from app.schemas.similarity import SimilarOut, SimilarRequest
from app.services.curve_service import CurveService
from app.services.material_service import MaterialService
from app.services.ordinal_service import OrdinalService
from app.services.similarity_service import SimilarityService

router = APIRouter(prefix="/materials", tags=["materials"])


_PAGE_LIMIT = Query(
    default=None,
    ge=1,
    le=MAX_PAGE_SIZE,
    description=f"Tamanho da página (1 a {MAX_PAGE_SIZE}); omitido, vêm todos (D-217)",
)
_PAGE_OFFSET = Query(default=0, ge=0, description="Quantos materiais pular (D-217)")


@router.get("", response_model=list[MaterialListItem])
def list_materials(
    response: Response,
    search: str | None = Query(
        default=None,
        description=(
            "Consulta (D-55): nome, classe, palavra-chave ou código de designação; "
            "aceita comp:, norma: e designacao: (D-105)"
        ),
    ),
    com_referencia: bool = Query(
        default=False,
        description="Filtra apenas materiais que possuem ao menos uma propriedade com referência bibliográfica (TM6).",
    ),
    calculados: bool = Query(
        default=False, description="Inclui os cristais calculados por DFT (D-309)"
    ),
    limit: int | None = _PAGE_LIMIT,
    offset: int = _PAGE_OFFSET,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
) -> list[MaterialListItem]:
    """List active materials, optionally filtered by a search term.

    D-217: a page when ``limit`` is given; ``X-Total-Count`` always says how
    many matched, so a caller can page without changing the body's shape.
    """
    result = MaterialService(db, user, unit_choices).list_materials(
        search,
        com_referencia=com_referencia,
        offset=offset,
        limit=limit,
        include_computed=calculados,
    )
    response.headers["X-Total-Count"] = str(result.total)
    return result.items


@router.get("/busca", response_model=MaterialSearchOut)
def search_materials(
    q: str | None = Query(
        default=None,
        description=(
            "Consulta (D-55, D-105): termos com AND/OR/NOT, aspas, parênteses e curingas; "
            "comp:Cr>=12, comp:Ni:8-10, comp:Fe; norma:UNS; designacao:S30400"
        ),
    ),
    com_referencia: bool = Query(
        default=False,
        description="Filtra apenas materiais que possuem ao menos uma propriedade com referência bibliográfica (TM6).",
    ),
    classe: str | None = Query(
        default=None, max_length=120, description="Slug da classe; inclui as classes abaixo dela"
    ),
    subclasse: str | None = Query(default=None, max_length=200, description="Subclasse exata"),
    qualidade: Literal["complete", "gaps", "measured", "referenced"] | None = Query(
        default=None, description="complete, gaps, measured ou referenced"
    ),
    demo: bool | None = Query(
        default=None, description="Só dados de demonstração (true) ou só os outros (false)"
    ),
    ordenar: str = Query(
        default="relevancia",
        max_length=120,
        description="relevancia, nome, classe ou o slug de uma propriedade (ausentes por último)",
    ),
    direcao: Literal["asc", "desc"] = Query(default="asc"),
    calculados: bool = Query(
        default=False, description="Inclui os cristais calculados por DFT (D-309)"
    ),
    limit: int | None = _PAGE_LIMIT,
    offset: int = _PAGE_OFFSET,
    facetas: bool = Query(default=False, description="Inclui as contagens por filtro (D-217)"),
    resumo: bool = Query(
        default=False,
        description="Inclui densidade, módulo e escoamento de cada material (D-298)",
    ),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
) -> MaterialSearchOut:
    """The catalogue search with what it knows besides the rows.

    Same matching as ``GET /materials?search=``; this one also says, when the
    query asks about composition, which rule ran and how many materials were
    left out for lack of data. D-217 adds the chips, the order, the page and
    the facet counts. Declared before ``/{material_id}``.
    """
    return MaterialService(db, user, unit_choices).search(
        q,
        com_referencia=com_referencia,
        class_slug=classe,
        subclass=subclasse,
        quality=qualidade,
        demo=demo,
        order=ordenar,
        direction=direcao,
        offset=offset,
        limit=limit,
        with_facets=facetas,
        with_key_values=resumo,
        include_computed=calculados,
    )


@router.post("", response_model=MaterialDetail, status_code=status.HTTP_201_CREATED)
def create_material(
    payload: MaterialCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Create a material together with its property values."""
    return MaterialService(db, user, unit_choices, can_edit_shared).create_material(payload)


@router.get("/chart", response_model=ChartData)
def material_chart(
    x: str = Query(description="Slug da propriedade do eixo X"),
    y: str = Query(description="Slug da propriedade do eixo Y"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
) -> ChartData:
    """Return scatter data (normalised values) for two properties.

    Declared before ``/{material_id}`` so the literal path wins over the dynamic
    one.
    """
    return MaterialService(db, user, unit_choices).build_chart(x, y)


@router.get("/curvas-tipos", response_model=list[CurveKindSpecOut])
def curve_kinds(user: User = Depends(get_current_user)) -> list[CurveKindSpecOut]:
    """What each kind of curve admits (axes, parameter, units) — the form's vocabulary.

    Declared before ``/{material_id}`` so the literal path wins.
    """
    return CurveService.kind_specs()


@router.get("/{material_id}", response_model=MaterialDetail)
def get_material(
    material_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
) -> MaterialDetail:
    """Return a material's full sheet, with properties grouped by category."""
    return MaterialService(db, user, unit_choices).get_material_detail(material_id)


@router.post(
    "/{material_id}/curvas", response_model=CurveSummaryOut, status_code=status.HTTP_201_CREATED
)
def create_material_curve(
    material_id: int,
    payload: CurveIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> CurveSummaryOut:
    """Write a curve by hand (TM4-d), validated by the builder the seed and importer use.

    Permission follows the material: the owner of an own record, or a curator on
    the shared catalogue (403); a record of the official catalogue is 409.
    """
    return CurveService(db, user.id, user=user, can_edit_shared=can_edit_shared).create_curve(
        material_id, payload
    )


@router.put("/{material_id}/curvas/{curve_id}", response_model=CurveSummaryOut)
def replace_material_curve(
    material_id: int,
    curve_id: int,
    payload: CurveIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> CurveSummaryOut:
    """Replace a hand-written curve whole (same id); an official curve is 409."""
    return CurveService(db, user.id, user=user, can_edit_shared=can_edit_shared).replace_curve(
        material_id, curve_id, payload
    )


@router.delete("/{material_id}/curvas/{curve_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_material_curve(
    material_id: int,
    curve_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> Response:
    CurveService(db, user.id, user=user, can_edit_shared=can_edit_shared).delete_curve(
        material_id, curve_id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{material_id}/ordinais", response_model=MaterialOrdinalValuesOut)
def list_material_ordinals(
    material_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MaterialOrdinalValuesOut:
    """The material's level on every ordinal property (D-126), "sem dado" written.

    A material this viewer may not see is 404, like its sheet (D-62).
    """
    return OrdinalService(db, user).material_values(material_id)


@router.get("/{material_id}/curvas", response_model=MaterialCurvesOut)
def list_material_curves(
    material_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MaterialCurvesOut:
    """The material's curves (D-106), with a count for every kind — zero included.

    A material with no curve answers 200 with ``total = 0``: "no curve
    registered" is a fact about the record, written on the sheet (D-24). A
    material this viewer may not see is 404, like its sheet (D-62).
    """
    return CurveService(db, user.id).list_curves(material_id)


@router.post("/{material_id}/similares", response_model=SimilarOut)
def similar_materials(
    material_id: int,
    payload: SimilarRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
) -> SimilarOut:
    """Rank the catalogue by distance from this material (P2).

    A POST because the basis is a body, not an identity: "similar in these five
    respects" is a different question from "similar in these two", and putting a
    list of slugs in a query string would make the two share a cache entry.
    """
    return SimilarityService(db, user.id, unit_choices).similar_to(material_id, payload)


@router.patch("/{material_id}", response_model=MaterialDetail)
def update_material(
    material_id: int,
    payload: MaterialUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Apply a partial update to a material's identity fields."""
    return MaterialService(db, user, unit_choices, can_edit_shared).update_material(
        material_id, payload
    )


@router.post(
    "/{material_id}/duplicar",
    response_model=MaterialDetail,
    status_code=status.HTTP_201_CREATED,
)
def duplicate_material(
    material_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
) -> MaterialDetail:
    """Duplicate one of the caller's own records as an editable copy (D-122).

    Needs no catalogue-curator permission: the copy is always a record of the
    caller's own, never a write to the shared catalogue.
    """
    return MaterialService(db, user, unit_choices, can_edit_shared=False).duplicate_material(
        material_id
    )


@router.put("/{material_id}/values", response_model=MaterialDetail)
def replace_values(
    material_id: int,
    values: list[PropertyValueIn],
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Replace all property values of a material with the provided set."""
    return MaterialService(db, user, unit_choices, can_edit_shared).replace_property_values(
        material_id, values
    )


@router.put("/{material_id}/composicao", response_model=MaterialDetail)
def replace_composition(
    material_id: int,
    payload: CompositionReplaceIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Replace the composition (TM2-a, D-105): owner of an own record, or a curator.

    The service refuses the shared catalogue to a non-curator (403), a record
    from the official catalogue (409) and any row the composition rules reject
    (400). The balance is declared, never computed.
    """
    return MaterialService(db, user, unit_choices, can_edit_shared).replace_composition(
        material_id, payload
    )


@router.post(
    "/{material_id}/composicao/linhas",
    response_model=MaterialDetail,
    status_code=status.HTTP_201_CREATED,
)
def add_composition_entry(
    material_id: int,
    payload: CompositionEntryIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Add one composition row (TM2-g, D-255), validated with the whole composition."""
    return MaterialService(db, user, unit_choices, can_edit_shared).add_composition_entry(
        material_id, payload
    )


@router.put("/{material_id}/composicao/linhas/{entry_id}", response_model=MaterialDetail)
def update_composition_entry(
    material_id: int,
    entry_id: int,
    payload: CompositionEntryIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Rewrite one composition row (TM2-g, D-255); the other rows are left as stored."""
    return MaterialService(db, user, unit_choices, can_edit_shared).update_composition_entry(
        material_id, entry_id, payload
    )


@router.delete("/{material_id}/composicao/linhas/{entry_id}", response_model=MaterialDetail)
def delete_composition_entry(
    material_id: int,
    entry_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Remove one composition row (TM2-g, D-255), with audit."""
    return MaterialService(db, user, unit_choices, can_edit_shared).delete_composition_entry(
        material_id, entry_id
    )


@router.post(
    "/{material_id}/designacoes/linhas",
    response_model=MaterialDetail,
    status_code=status.HTTP_201_CREATED,
)
def add_designation(
    material_id: int,
    payload: DesignationIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Add one designation (TM2-g, D-299); the others are left as stored."""
    return MaterialService(db, user, unit_choices, can_edit_shared).add_designation(
        material_id, payload
    )


@router.put("/{material_id}/designacoes/linhas/{designation_id}", response_model=MaterialDetail)
def update_designation(
    material_id: int,
    designation_id: int,
    payload: DesignationIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Rewrite one designation in place (TM2-g, D-299): its declared equivalences stay."""
    return MaterialService(db, user, unit_choices, can_edit_shared).update_designation(
        material_id, designation_id, payload
    )


@router.delete("/{material_id}/designacoes/linhas/{designation_id}", response_model=MaterialDetail)
def delete_designation(
    material_id: int,
    designation_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Remove one designation (TM2-g, D-299), with audit."""
    return MaterialService(db, user, unit_choices, can_edit_shared).delete_designation(
        material_id, designation_id
    )


@router.put("/{material_id}/designacoes", response_model=MaterialDetail)
def replace_designations(
    material_id: int,
    payload: DesignationsReplaceIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> MaterialDetail:
    """Replace the designations (TM2-a, D-105); same permission rule as the composition."""
    return MaterialService(db, user, unit_choices, can_edit_shared).replace_designations(
        material_id, payload
    )


@router.post("/batch-delete", response_model=MaterialBatchDeleteOut)
def delete_own_materials(
    payload: MaterialBatchDeleteIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
) -> MaterialBatchDeleteOut:
    """Withdraw up to 100 of the caller's own records at once, all or none (D-233)."""
    deleted = MaterialService(db, user, unit_choices, can_edit_shared=False).delete_own_batch(
        payload.ids
    )
    return MaterialBatchDeleteOut(deleted=deleted)


@router.delete("/{material_id}", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_material(
    material_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    unit_choices: dict[str, str] = Depends(get_unit_choices),
    can_edit_shared: bool = Depends(can_edit_shared_catalog),
) -> Response:
    """Soft-delete (deactivate) a material."""
    MaterialService(db, user, unit_choices, can_edit_shared).deactivate_material(material_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
