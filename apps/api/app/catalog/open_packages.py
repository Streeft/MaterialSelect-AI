"""The open-data bundles that may enter beside the demonstration catalogue (D-308).

The importer refuses to commit while fictitious records exist (D-102). That rule is
about replacing the catalogue: a licensed base covers what the demo covers. The open
bundles do not (crystals computed by DFT, and elements), so clearing the demo first
would leave the app without alloys, polymers or processes.

The exception is by content, not by name: only a bundle whose manifest hash is listed
here was collected from an approved source, checked and tested beside the demo. The
manifest carries the hash of every file, so one changed byte is another bundle.
"""

from __future__ import annotations

#: ``dataset.slug`` → SHA-256 of ``manifest.json``, as collected on 2026-12-24 (D-305)
#: and, for the Materials Project carried by Wikidata, on 2026-12-27 (D-314).
#: The two metal-test bundles are of 2026-12-28 (D-326).
OPEN_PACKAGES: dict[str, str] = {
    "jarvis-dft-3d-v11": "0e4f77e10fdd87eb700ca1390adfd35a5b594f88328c39c764bf42f055ebf049",
    "jarvis-dft-2d-v8": "607c861ff47606d2bb53e3b6fab4564dfa69a6fb36c009e6aa48c4582b2c2bc5",
    "wikidata-materials-project-2026-12-27": (
        "7aa58a3e5902d965f38736539980f01c5b9ad4639ec80faddd2451991b3e47a1"
    ),
    "wikidata-2026-12-24": "3bfd71d02f11feb363cd2efd471b19e36429fd8123ab6f82fbc92974aed14e3a",
    "mendeley-al6061-t651-v2": "1aecebfd9044ac418a19ad9898c358cd068d2a21b41c55f2ecf6b2572ea08d65",
    "zenodo-acos-estruturais-1-0-0": "9d92f1e4d3ae982b381e7ee43df132f0b97b208f8f380636dea4635a60d565d2",
    "mil-hdbk-5j-lote-1": "451154e740df1df0d74a017dfb2da3f3ee22135f52164852d08b5539b45c4a3d",
}


def is_open_package(slug: str, manifest_sha256: str) -> bool:
    return OPEN_PACKAGES.get(slug) == manifest_sha256
