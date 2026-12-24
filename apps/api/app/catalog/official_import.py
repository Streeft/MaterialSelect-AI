"""CLI for validating or committing a canonical official catalogue bundle."""

from __future__ import annotations

import argparse
import json

from app.catalog.bundle import verify_bundle
from app.catalog.importer import OfficialCatalogImporter, plan_promotion, validate_semantics
from app.catalog.open_packages import is_open_package
from app.db.base import SessionLocal


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bundle", required=True, help="Canonical .zip bundle path")
    parser.add_argument(
        "--commit",
        action="store_true",
        help="Commit to DATABASE_URL. Without this flag the command is read-only.",
    )
    parser.add_argument(
        "--sem-banco",
        action="store_true",
        help=(
            "Dry-run without DATABASE_URL: bytes and references only, without the "
            "promotion plan (what the release would retire, D-114)."
        ),
    )
    parser.add_argument(
        "--reviewer-email",
        help="Existing MaterialSelect user who reviewed source/licence; required on commit.",
    )
    parser.add_argument(
        "--manter-demo",
        action="store_true",
        help=(
            "Import beside the demonstration catalogue, deleting nothing. Only for the "
            "open-data bundles listed in app.catalog.open_packages (D-308)."
        ),
    )
    return parser


def main() -> None:
    args = _parser().parse_args()
    bundle = verify_bundle(args.bundle)
    semantic_counts = validate_semantics(bundle)
    summary = {
        "mode": "commit" if args.commit else "dry-run",
        "bundle_sha256": bundle.bundle_sha256,
        "manifest_sha256": bundle.manifest_sha256,
        "dataset": bundle.manifest["dataset"],
        "declared_counts": semantic_counts,
    }

    if not args.commit:
        if not args.sem_banco:
            # D-114: what this release would retire, read from the database and
            # never written. Identities only — the Actions log is public.
            with SessionLocal() as db:
                summary["promotion_plan"] = plan_promotion(db, bundle)
                db.rollback()
        if args.manter_demo:
            summary["open_package"] = is_open_package(
                str(bundle.manifest["dataset"]["slug"]), bundle.manifest_sha256
            )
        print(json.dumps(summary, ensure_ascii=False, indent=2, sort_keys=True))
        if summary.get("open_package") is False:
            raise SystemExit("O pacote coletado não é o que foi conferido (D-308).")
        return

    if not args.reviewer_email:
        raise SystemExit("--reviewer-email é obrigatório com --commit.")

    with SessionLocal() as db:
        result = OfficialCatalogImporter(
            db, bundle, reviewer_email=args.reviewer_email, keep_demo=args.manter_demo
        ).run()
    summary["result"] = result
    print(json.dumps(summary, ensure_ascii=False, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
