"""The transcribed IUPAC table against NIST's own copy of the weights (SRD 144, D-316).

``app.domain.atomic_weights`` was typed by hand from the 2021 abridged table. NIST publishes
the 2013 weights with their uncertainty or interval, which is an independent reading: a typo
of one digit falls outside it. Nothing here is imported into the catalogue.

Source: NIST Atomic Weights and Isotopic Compositions (SRD 144), read on 2026-12-28,
https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl (ascii2, all elements). The weights
are those of J. Meija et al., "Atomic weights of the elements 2013", Pure Appl. Chem. 88 (2016).
"""

from __future__ import annotations

import re
from decimal import Decimal

import pytest

from app.domain.atomic_weights import ATOMIC_WEIGHTS, atomic_weight

#: Symbol -> the weight as NIST writes it: value(uncertainty of the last digits) or [low,high].
NIST_WEIGHTS = {
    "H": "[1.00784,1.00811]",
    "He": "4.002602(2)",
    "Li": "[6.938,6.997]",
    "Be": "9.0121831(5)",
    "B": "[10.806,10.821]",
    "C": "[12.0096,12.0116]",
    "N": "[14.00643,14.00728]",
    "O": "[15.99903,15.99977]",
    "F": "18.998403163(6)",
    "Ne": "20.1797(6)",
    "Na": "22.98976928(2)",
    "Mg": "[24.304,24.307]",
    "Al": "26.9815385(7)",
    "Si": "[28.084,28.086]",
    "P": "30.973761998(5)",
    "S": "[32.059,32.076]",
    "Cl": "[35.446,35.457]",
    "Ar": "39.948(1)",
    "K": "39.0983(1)",
    "Ca": "40.078(4)",
    "Sc": "44.955908(5)",
    "Ti": "47.867(1)",
    "V": "50.9415(1)",
    "Cr": "51.9961(6)",
    "Mn": "54.938044(3)",
    "Fe": "55.845(2)",
    "Co": "58.933194(4)",
    "Ni": "58.6934(4)",
    "Cu": "63.546(3)",
    "Zn": "65.38(2)",
    "Ga": "69.723(1)",
    "Ge": "72.630(8)",
    "As": "74.921595(6)",
    "Se": "78.971(8)",
    "Br": "[79.901,79.907]",
    "Kr": "83.798(2)",
    "Rb": "85.4678(3)",
    "Sr": "87.62(1)",
    "Y": "88.90584(2)",
    "Zr": "91.224(2)",
    "Nb": "92.90637(2)",
    "Mo": "95.95(1)",
    "Ru": "101.07(2)",
    "Rh": "102.90550(2)",
    "Pd": "106.42(1)",
    "Ag": "107.8682(2)",
    "Cd": "112.414(4)",
    "In": "114.818(1)",
    "Sn": "118.710(7)",
    "Sb": "121.760(1)",
    "Te": "127.60(3)",
    "I": "126.90447(3)",
    "Xe": "131.293(6)",
    "Cs": "132.90545196(6)",
    "Ba": "137.327(7)",
    "La": "138.90547(7)",
    "Ce": "140.116(1)",
    "Pr": "140.90766(2)",
    "Nd": "144.242(3)",
    "Sm": "150.36(2)",
    "Eu": "151.964(1)",
    "Gd": "157.25(3)",
    "Tb": "158.92535(2)",
    "Dy": "162.500(1)",
    "Ho": "164.93033(2)",
    "Er": "167.259(3)",
    "Tm": "168.93422(2)",
    "Yb": "173.054(5)",
    "Lu": "174.9668(1)",
    "Hf": "178.49(2)",
    "Ta": "180.94788(2)",
    "W": "183.84(1)",
    "Re": "186.207(1)",
    "Os": "190.23(3)",
    "Ir": "192.217(3)",
    "Pt": "195.084(9)",
    "Au": "196.966569(5)",
    "Hg": "200.592(3)",
    "Tl": "[204.382,204.385]",
    "Pb": "207.2(1)",
    "Bi": "208.98040(1)",
    "Th": "232.0377(4)",
    "Pa": "231.03588(2)",
    "U": "238.02891(3)",
}

#: Elements for which NIST gives no standard weight, or only a mass number in brackets.
NIST_WITHOUT_WEIGHT = (
    "Tc Pm Po At Rn Fr Ra Ac Np Pu Am Cm Bk Cf Es Fm Md "
    "No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og"
).split()


def _range(text: str) -> tuple[Decimal, Decimal]:
    if text.startswith("["):
        low, high = text.strip("[]").split(",")
        return Decimal(low), Decimal(high)
    match = re.fullmatch(r"(\d+(?:\.(\d+))?)(?:\((\d+)\))?", text)
    assert match, text
    value = Decimal(match[1])
    margin = Decimal(match[3] or 0).scaleb(-len(match[2] or ""))
    return value - margin, value + margin


@pytest.mark.parametrize("symbol", NIST_WEIGHTS)
def test_the_table_agrees_with_nist(symbol: str) -> None:
    low, high = _range(NIST_WEIGHTS[symbol])
    ours = Decimal(str(ATOMIC_WEIGHTS[symbol]))
    # The abridged table rounds: half a unit of its last digit is not a disagreement.
    rounding = Decimal(5).scaleb(ours.as_tuple().exponent - 1)
    assert low - rounding <= ours <= high + rounding


def test_both_leave_out_the_same_elements() -> None:
    assert set(ATOMIC_WEIGHTS) == set(NIST_WEIGHTS)
    assert len(NIST_WITHOUT_WEIGHT) == 34
    assert all(atomic_weight(symbol) is None for symbol in NIST_WITHOUT_WEIGHT)
