"""Whether an answer rests on demonstration data (D-265).

D-138 took the "Demonstrativo" label off the screen and kept ``is_demo`` as data
only. The TCC usability test then showed that 3 of 7 participants noticed the
values were fictitious, so the label comes back — on the screen only; exported
files still carry no notice (D-138, ``docs/CLAUDE.md`` §1.8).

The flag is computed per answer, not stored, because a user's own records have
no ``is_demo`` of their own to inherit: what makes an answer demonstrative is
which materials and which value sources it used. This module is the one place
that rule lives; every service hands it the flags it read and shows the result.
"""

from __future__ import annotations

from collections.abc import Iterable


def includes_demo(material_flags: Iterable[bool], source_flags: Iterable[bool] = ()) -> bool:
    """True when any material or any value source used is demonstration data.

    A material with no cited source contributes only its own flag; an empty
    answer (nothing used) is not demonstrative.
    """
    return any(material_flags) or any(source_flags)
