"""``python -m app.catalog.collectors {jarvis-3d,jarvis-2d,wikidata} {fetch,build}`` (D-305).

``fetch`` needs the network and writes the snapshot in ``--folder``. ``build`` reads the
snapshot, writes the bundle and prints what entered and what was left out. Neither touches
a database: importing a bundle is ``app.catalog.official_import``, and the author's call.
"""

from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

from app.catalog.collectors import jarvis, wikidata


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=["jarvis-3d", "jarvis-2d", "wikidata"])
    parser.add_argument("step", choices=["fetch", "build"])
    parser.add_argument("--folder", required=True, type=Path, help="Pasta da cópia bruta")
    parser.add_argument("--output", type=Path, help="ZIP do pacote (só no build)")
    parser.add_argument(
        "--accessed-on",
        type=date.fromisoformat,
        help="Dia da coleta, AAAA-MM-DD (só no build)",
    )
    args = parser.parse_args()
    item = jarvis.ITEMS.get(args.source.removeprefix("jarvis-"))
    if args.step == "fetch":
        jarvis.fetch(item, args.folder) if item else wikidata.fetch(args.folder)
        return
    if args.output is None or args.accessed_on is None:
        parser.error("build pede --output e --accessed-on")
    day = args.accessed_on.isoformat()
    report = (
        jarvis.build(args.folder, args.output, item, day)
        if item
        else wikidata.build(args.folder, args.output, day)
    )
    print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
