"""What every collector shares: the snapshot, the hash and the bundle (D-305)."""

from __future__ import annotations

import hashlib
import json
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path
from typing import Any

from app.catalog.bundle import verify_bundle
from app.catalog.importer import validate_semantics
from app.db.property_catalog_extended import EXTENDED_PROPERTIES
from app.db.seed import PROPERTIES

#: A generic client name: no person, no e-mail, no project.
USER_AGENT = "materials-catalogue-collector/1.0"
TIMEOUT_SECONDS = 100
ATTEMPTS = 6

_CATALOGUE = {str(spec["slug"]): spec for spec in [*PROPERTIES, *EXTENDED_PROPERTIES]}


class CollectorError(ValueError):
    """The source did not answer what its approval describes. In Portuguese."""


def canonical_json(value: object) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def download(url: str, data: bytes | None = None, accept: str = "application/json") -> bytes:
    if not url.startswith("https://"):
        raise CollectorError(f"Endereço sem https: {url}")
    request = urllib.request.Request(  # noqa: S310 - https checked above
        url, data=data, headers={"User-Agent": USER_AGENT, "Accept": accept}
    )
    for attempt in range(1, ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:  # noqa: S310
                return response.read()
        except urllib.error.HTTPError as exc:
            # The source asked for a pause: wait what it says, and give up in the end.
            if exc.code not in (429, 503) or attempt == ATTEMPTS:
                raise
            asked = str(exc.headers.get("Retry-After") or "")
            time.sleep(min(int(asked), 120) if asked.isdigit() else 10 * attempt)
    raise CollectorError(f"Sem resposta de {url}")


def property_definition(slug: str) -> dict[str, Any]:
    """The catalogue's own definition of a slug, as a bundle row: never redefined here."""
    spec = _CATALOGUE[slug]
    return {key: getattr(value, "value", value) for key, value in spec.items() if value is not None}


def write_bundle(
    output: Path, dataset: dict[str, Any], files: dict[str, list[dict[str, Any]]]
) -> dict[str, int]:
    """Write the ZIP, then read it back through the importer's own checks."""
    members = {
        name: b"".join(canonical_json(row) + b"\n" for row in rows)
        for name, rows in files.items()
        if rows
    }
    manifest = {
        "schema_version": 1,
        "dataset": dataset,
        "files": {
            name: {"sha256": sha256(data), "count": len(files[name])}
            for name, data in members.items()
        },
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        # A fixed date keeps the ZIP identical for the same snapshot.
        for name, data in [("manifest.json", canonical_json(manifest)), *members.items()]:
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, data)
    return validate_semantics(verify_bundle(output))
