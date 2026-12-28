"""``python -m app.catalog.collectors SOURCE {fetch,build}`` (D-305, D-314, D-326).

``SOURCE``: ``jarvis-3d``, ``jarvis-2d``, ``wikidata`` (measured, never calculated),
``wikidata-mp`` (the Materials Project's DFT values that Wikidata carries), ``al6061`` and
``acos`` (measured metal tests) or ``mil-hdbk-5j`` (tables already transcribed, which also
has ``check``, a second reading of the PDF).

``fetch`` needs the network and writes the snapshot in ``--folder``. ``build`` reads the
snapshot, writes the bundle and prints what entered and what was left out. Neither touches
a database: importing a bundle is ``app.catalog.official_import``, and the author's call.
"""

from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

from app.catalog.collectors import jarvis, mil_hdbk, tensile, wikidata

TENSILE = ("al6061", "acos")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "source",
        choices=["jarvis-3d", "jarvis-2d", "wikidata", "wikidata-mp", *TENSILE, "mil-hdbk-5j"],
    )
    parser.add_argument("step", choices=["fetch", "build", "check"])
    parser.add_argument("--folder", required=True, type=Path, help="Pasta da cópia bruta")
    parser.add_argument("--output", type=Path, help="ZIP do pacote (só no build)")
    parser.add_argument(
        "--accessed-on",
        type=date.fromisoformat,
        help="Dia da coleta, AAAA-MM-DD (só no build)",
    )
    args = parser.parse_args()
    item = jarvis.ITEMS.get(args.source.removeprefix("jarvis-"))
    if args.source == "mil-hdbk-5j":
        # Nothing to fetch: the tables are in the repository. The PDF is only for checking.
        if args.step == "fetch":
            raise SystemExit("O MIL-HDBK-5J já está transcrito. Use build ou check.")
        if args.step == "check":
            report = mil_hdbk.check(args.folder / "409615.pdf")
        elif args.output is None or args.accessed_on is None:
            parser.error("build pede --output e --accessed-on")
        else:
            report = mil_hdbk.build(args.output, args.accessed_on.isoformat())
        print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))
        return
    if args.step == "check":
        raise SystemExit("Só o MIL-HDBK-5J tem conferência.")
    if args.step == "fetch" and args.source in TENSILE:
        tensile.fetch(args.folder, args.source)
        return
    if args.step == "fetch":
        jarvis.fetch(item, args.folder) if item else wikidata.fetch(args.folder)
        return
    if args.output is None or args.accessed_on is None:
        parser.error("build pede --output e --accessed-on")
    day = args.accessed_on.isoformat()
    if args.source in TENSILE:
        report = tensile.build(args.folder, args.output, args.source, day)
        print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))
        return
    report = (
        jarvis.build(args.folder, args.output, item, day)
        if item
        else wikidata.build(args.folder, args.output, day, args.source == "wikidata-mp")
    )
    print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
