"""Collectors of approved open sources into canonical bundles (D-305).

Each collector is two separate steps. ``fetch`` downloads what the approved source
publishes and stores it untouched, with its hash. ``build`` reads only that snapshot and
writes the bundle ``app.catalog.bundle`` verifies: the same snapshot gives the same
records. Nothing here touches the database, and no property value is ever written in this
package: values come from the snapshot (principle 1).

The verdicts live in ``docs/catalogo/fontes.md``. A new source, or another version of one
of these, needs a verdict there first.
"""
