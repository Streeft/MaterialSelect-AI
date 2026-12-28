"""FastAPI dependencies shared across routers: who is logged in, and their
default Project. The single point of truth for "logged in" is a valid
``UserSession`` row — see ``app.repositories.session_repository`` — found by
the SHA-256 of the cookie token (D-223).
"""

from __future__ import annotations

from collections.abc import Callable, Iterator

from fastapi import Depends, Query, Request
from sqlalchemy.orm import Session

from app.config import settings
from app.db.base import get_db
from app.domain.display_units import parse_choices
from app.domain.errors import (
    AuthenticationError,
    CatalogReadOnlyError,
    SubscriptionRequiredError,
)
from app.models.project import Project
from app.models.user import User
from app.repositories.process_visibility import bind_process_viewer
from app.repositories.project_repository import ProjectRepository
from app.repositories.subscription_repository import SubscriptionRepository
from app.services.auth_service import AuthService
from app.services.heavy_request_gate import get_gate
from app.services.rate_limit_service import Bucket, check_rate_limit

# Named ``msai_*`` to avoid colliding with any cookie a proxy or the browser
# itself sets. The session cookie is the only one both the router and this
# dependency need to agree on by name.
SESSION_COOKIE_NAME = "msai_session"
OAUTH_STATE_COOKIE_NAME = "msai_oauth_state"


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """Resolve the logged-in User from the session cookie, or raise 401."""
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        raise AuthenticationError("Não autenticado.")
    session = AuthService(db).current_session(token)
    if session is None:
        raise AuthenticationError("Sessão inválida ou expirada.")
    bind_process_viewer(db, session.user.id)
    return session.user


def get_current_project(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> Project:
    """Resolve the current user's default (and, in v1, only) Project."""
    project = ProjectRepository(db).get_default_for_user(user.id)
    if project is None:
        # Cannot happen outside a corrupted database: AuthService creates the
        # default Project atomically with the User on first login.
        raise AuthenticationError("Usuário sem projeto padrão.")
    return project


def has_active_subscription(user: User, db: Session) -> bool:
    subscription = SubscriptionRepository(db).get_by_user_id(user.id)
    return subscription is not None and subscription.status == "active"


def require_active_subscription(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> None:
    """The product gate (D-46). In open mode (D-83) login alone admits.

    ``get_current_user`` stays a dependency in both modes: opening the tool to
    a class never means opening it to anonymous traffic.
    """
    if settings.access_mode == "open":
        return
    if not has_active_subscription(user, db):
        raise SubscriptionRequiredError(
            "É necessária uma assinatura ativa para usar esta funcionalidade."
        )


def can_edit_shared_catalog(user: User = Depends(get_current_user)) -> bool:
    """Whether this user may write the shared catalogue (``owner_id`` NULL).

    D-208: any authenticated user may, in both access modes. Kept as a
    dependency so routes and tests can still override it.
    """
    return True


def require_catalog_curator(allowed: bool = Depends(can_edit_shared_catalog)) -> None:
    if not allowed:
        raise CatalogReadOnlyError()


def get_unit_choices(
    unidades: str | None = Query(
        default=None,
        description=(
            "Unidade de leitura por propriedade, no formato "
            "'propriedade:unidade,propriedade:unidade'. Omitido, cada grandeza "
            "sai na sua unidade convencional."
        ),
    ),
) -> dict[str, str]:
    """A escolha de leitura desta requisição (D-70).

    Vem na **URL** e não de uma linha de usuário, pela razão que o D-63 já
    fixou para o registro de referência: uma preferência guardada no servidor
    faria a mesma URL desenhar duas tabelas diferentes para duas pessoas, e um
    documento exportado a partir dela deixaria de ser reproduzível pelo próprio
    link.

    Um par malformado é recusado com o formato escrito, em vez de virar
    silenciosamente "leia tudo em canônico": uma URL truncada não pode mudar os
    números sem dizer nada.
    """
    return parse_choices(unidades)


_WRITE_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})


def rate_limit(bucket: Bucket, *, writes_only: bool = False) -> Callable[[Request], None]:
    """A dependency that counts the request in ``bucket`` (D-223).

    ``writes_only`` leaves reads uncounted: opening a notebook fires several
    GETs at once, and those cost nothing worth limiting.
    """

    def _dependency(request: Request) -> None:
        if writes_only and request.method not in _WRITE_METHODS:
            return
        client_ip = request.headers.get("fly-client-ip") or (
            request.client.host if request.client else None
        )
        check_rate_limit(
            bucket,
            session_cookie=request.cookies.get(SESSION_COOKIE_NAME),
            client_ip=client_ip,
        )

    return _dependency


def heavy_request() -> Iterator[None]:
    """Hold a heavy-request slot while the route runs and serialises (D-231).

    Put on the routes that read a large share of the catalogue — the selection
    funnel and run, the maps, the calculators and the AI plan — so a burst of
    them queues instead of adding up past the VM's memory. A full gate answers
    503 with ``Retry-After`` (``ServerBusyError``) after
    ``HEAVY_REQUEST_WAIT_SECONDS``.
    """
    with get_gate().slot():
        yield
