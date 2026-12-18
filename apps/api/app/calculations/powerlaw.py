"""Power-law (monomial) analysis of performance-index expressions.

Ashby's method exploits a geometric fact: on a log-log property map, the locus
of materials sharing the same value of an index ``M = C · X^a · Y^b`` is a
**straight line**. Sliding that line (keeping its slope) until it isolates the
top-left/top-right region is how a designer reads the map. This module derives
that line's geometry **deterministically**, from the expression itself — the
slope is never assumed, typed in by hand, or produced by an AI layer.

Two steps:

1. :func:`as_monomial` re-walks the AST already validated by
   :mod:`app.calculations.expressions` and, when the expression is a pure
   power-law monomial, returns its coefficient and one exponent per variable.
   Sums, differences and ``abs()`` over variables are *not* monomials and are
   rejected — an index containing them simply has no straight-line contour.
2. :func:`index_line` combines those exponents with the two plotted properties
   to produce the contour geometry (slope in log-log space, plus a solver for
   the iso-index level lines).

Sign convention: with the x axis carrying exponent ``a`` and the y axis exponent
``b``, ``log M = log C + a·log X + b·log Y``, so along a constant-M contour

    log Y = (log M - log C)/b - (a/b)·log X

i.e. the log-log slope is ``-a/b``. For ``E^(1/2)/ρ`` plotted as E (y) against
ρ (x) this gives ``-(-1)/(1/2) = 2``, the classic light-stiff-beam line.
"""

from __future__ import annotations

import ast
import math
from dataclasses import dataclass
from typing import Literal

from app.calculations.expressions import CONSTANTS, FUNCTIONS, ExpressionError, parse

# Exponents below this magnitude are treated as exactly zero, so that
# ``E / E`` or ``E**1 * E**-1`` do not leave a phantom variable behind.
_EXPONENT_EPSILON = 1e-12


@dataclass(frozen=True)
class Monomial:
    """An expression rewritten as ``coefficient · Π variable^exponent``."""

    coefficient: float
    exponents: dict[str, float]

    @property
    def variables(self) -> set[str]:
        return set(self.exponents)


Orientation = Literal["oblique", "vertical"]
Side = Literal["above", "below", "right", "left"]


@dataclass(frozen=True)
class IndexLine:
    """Geometry of the iso-index contour on a two-property map.

    ``orientation`` is ``"vertical"`` when the index does not depend on the y
    axis at all (the contour is then a vertical line at a fixed x); otherwise it
    is ``"oblique"`` and ``slope`` is the log-log slope (0 for a horizontal
    line, when the index does not depend on the x axis).
    """

    orientation: Orientation
    slope: float | None
    coefficient: float
    x_exponent: float
    y_exponent: float

    def y_for_x(self, level: float, x: float) -> float | None:
        """Return y such that the index equals ``level`` at abscissa ``x``.

        Returns ``None`` when the point is not representable (non-positive
        base under a fractional root, division by zero, overflow) — an
        undrawable point is reported as absent, never clamped to an invented
        coordinate.
        """
        if self.orientation != "oblique" or x <= 0:
            return None
        try:
            base = level / (self.coefficient * x**self.x_exponent)
            value = base ** (1.0 / self.y_exponent)
        except (ZeroDivisionError, OverflowError, ValueError):
            return None
        if isinstance(value, complex) or not math.isfinite(value) or value <= 0:
            return None
        return float(value)

    def level_at(self, x: float, y: float) -> float | None:
        """Return the index value ``M`` of the contour that passes through ``(x, y)``.

        The inverse of :meth:`y_for_x`: a reader drags the line to a point of the
        map and the level is read off the expression itself (D-211). ``None`` when
        the point is not in the positive quadrant or the arithmetic fails — never
        a clamped or invented level.
        """
        if x <= 0 or y <= 0:
            return None
        try:
            value = self.coefficient * x**self.x_exponent * y**self.y_exponent
        except (ZeroDivisionError, OverflowError, ValueError):
            return None
        if isinstance(value, complex) or not math.isfinite(value):
            return None
        return float(value)

    def better_side(self, goal: str) -> Side | None:
        """Which side of the contour holds the favourable materials for ``goal``.

        On the positive quadrant the index ``c·x^a·y^b`` grows with ``y`` exactly
        when ``c·b > 0`` (and with ``x`` when ``c·a > 0``), so the side is read
        off the exponents — no point of the map is needed, and the answer holds
        for every level. Maximising keeps the side the index grows towards;
        minimising, the other one. ``None`` when the goal is neither.
        """
        if goal not in ("maximize", "minimize"):
            return None
        if self.orientation == "vertical":
            grows_positive = self.coefficient * self.x_exponent > 0
            forward, backward = "right", "left"
        else:
            grows_positive = self.coefficient * self.y_exponent > 0
            forward, backward = "above", "below"
        towards_growth = forward if grows_positive else backward
        if goal == "maximize":
            return towards_growth  # type: ignore[return-value]
        return backward if towards_growth == forward else forward  # type: ignore[return-value]

    def x_for_level(self, level: float) -> float | None:
        """Return the abscissa of a vertical contour at ``level``."""
        if self.orientation != "vertical":
            return None
        try:
            value = (level / self.coefficient) ** (1.0 / self.x_exponent)
        except (ZeroDivisionError, OverflowError, ValueError):
            return None
        if isinstance(value, complex) or not math.isfinite(value) or value <= 0:
            return None
        return float(value)


#: How many positions the "move the index line" slider offers (D-211).
LEVEL_STEP_COUNT = 41


def _three_figures(value: float) -> float:
    """``value`` to three significant figures — a level a reader can type back."""
    if value == 0 or not math.isfinite(value):
        return value
    return float(f"{value:.3g}")


def level_steps(values: list[float], count: int = LEVEL_STEP_COUNT) -> list[float]:
    """Candidate index levels between the smallest and largest defined value.

    The positions of the slider that moves an index line (D-211): the client
    only picks one of them and never interpolates a level itself (ADR 0004).
    Geometric spacing when every value is positive — on a log map equal steps
    of ``log M`` are equal shifts of the line —, arithmetic otherwise. A single
    value is widened by half a decade each way so the line still has somewhere
    to go. Rounded to three significant figures and deduplicated, ascending.
    """
    finite = sorted(v for v in values if math.isfinite(v))
    if not finite or count < 2:
        return []
    low, high = finite[0], finite[-1]
    geometric = low > 0
    if low == high:
        if not geometric:
            return [_three_figures(low)]
        low, high = low / 10**0.5, high * 10**0.5
    if geometric:
        ratio = (high / low) ** (1.0 / (count - 1))
        raw = [low * ratio**i for i in range(count)]
    else:
        step = (high - low) / (count - 1)
        raw = [low + step * i for i in range(count)]
    steps: list[float] = []
    for value in raw:
        rounded = _three_figures(value)
        if not steps or rounded > steps[-1]:
            steps.append(rounded)
    return steps


def median_level(values: list[float]) -> float | None:
    """The middle defined index value — where a fresh movable line starts.

    A material's own value (the lower middle for an even count), so the line
    first passes through something the catalogue states, not through an
    average nobody measured.
    """
    finite = sorted(v for v in values if math.isfinite(v))
    if not finite:
        return None
    return finite[(len(finite) - 1) // 2]


def nearest_step(steps: list[float], level: float) -> int | None:
    """Index of the slider position nearest to ``level``.

    Measured in ``log M`` when everything is positive (the spacing the steps
    were built with), in ``M`` otherwise.
    """
    if not steps:
        return None
    if level > 0 and steps[0] > 0:
        target = math.log(level)
        return min(range(len(steps)), key=lambda i: abs(math.log(steps[i]) - target))
    return min(range(len(steps)), key=lambda i: abs(steps[i] - level))


def segment_handle(segment: list[list[float]], log: bool) -> list[float] | None:
    """The middle of a drawn index segment, in the map's own scale.

    Where the drag handle sits: the geometric mean of the endpoints on a log
    map (the visual middle there), the arithmetic mean on a linear one.
    """
    if len(segment) != 2:
        return None
    (x0, y0), (x1, y1) = segment
    if log:
        if min(x0, y0, x1, y1) <= 0:
            return None
        return [math.sqrt(x0 * x1), math.sqrt(y0 * y1)]
    return [(x0 + x1) / 2, (y0 + y1) / 2]


#: How long the "melhor para cá" arrow is, as a share of the plotted extent along
#: it (D-292). Long enough to read as a direction, short enough to stay near the
#: handle it starts from.
ARROW_SHARE = 0.12


def better_arrow(
    handle: list[float] | None,
    side: str | None,
    span: tuple[float, float] | None,
    log: bool,
) -> list[list[float]] | None:
    """The "melhor para cá" arrow: from the handle towards the favourable side.

    The arrow is straight along one axis: up for ``above``, down for ``below``,
    right for ``right`` and left for ``left``. Moving that way from any point of
    the line crosses into the favourable side, so the arrow is true for an
    oblique line too, whatever the aspect of the figure (D-292). Its length is
    :data:`ARROW_SHARE` of ``span`` (the plotted extent along the arrow's axis,
    in the map's reading units), measured in the map's own scale: decades on a
    log map. ``None`` when there is no handle, no side or nothing to measure.
    """
    if handle is None or side is None or span is None or len(handle) != 2:
        return None
    axis = 1 if side in ("above", "below") else 0
    sign = 1.0 if side in ("above", "right") else -1.0
    low, high = span
    start = handle[axis]
    if log:
        if start <= 0 or low <= 0 or high <= 0:
            return None
        decades = math.log10(high) - math.log10(low)
        step = ARROW_SHARE * decades if decades > 0 else 0.1
        end = start * 10 ** (sign * step)
    else:
        extent = high - low
        step = ARROW_SHARE * extent if extent > 0 else (abs(start) * 0.1 or 1.0)
        end = start + sign * step
    head = list(handle)
    head[axis] = end
    return [list(handle), head]


def as_monomial(expression: str) -> Monomial:
    """Rewrite ``expression`` as a power-law monomial.

    Raises:
        ExpressionError: if the expression is unsafe (delegated to
            :func:`app.calculations.expressions.parse`) or is not a monomial —
            for instance ``E + rho``, ``abs(E)`` or ``E ** rho``.
    """
    return _walk(parse(expression).body)


def index_line(expression: str, x_variable: str, y_variable: str) -> IndexLine:
    """Derive the iso-index contour geometry for a map of ``y`` against ``x``.

    Raises:
        ExpressionError: if the expression is not a monomial, references a
            property other than the two plotted ones (the contour would then
            depend on a hidden third axis), is identically zero, or depends on
            neither axis.
    """
    monomial = as_monomial(expression)

    extra = sorted(monomial.variables - {x_variable, y_variable})
    if extra:
        raise ExpressionError(
            "A linha de índice exige que o índice dependa apenas dos dois eixos; "
            f"também depende de: {', '.join(extra)}."
        )
    if monomial.coefficient == 0.0:
        raise ExpressionError("Índice identicamente nulo: não há linha de índice.")

    x_exponent = monomial.exponents.get(x_variable, 0.0)
    y_exponent = monomial.exponents.get(y_variable, 0.0)
    if x_exponent == 0.0 and y_exponent == 0.0:
        raise ExpressionError(
            "O índice não depende de nenhum dos eixos escolhidos: não há linha de índice."
        )

    if y_exponent == 0.0:
        return IndexLine(
            orientation="vertical",
            slope=None,
            coefficient=monomial.coefficient,
            x_exponent=x_exponent,
            y_exponent=y_exponent,
        )
    return IndexLine(
        orientation="oblique",
        slope=-x_exponent / y_exponent,
        coefficient=monomial.coefficient,
        x_exponent=x_exponent,
        y_exponent=y_exponent,
    )


# --- AST walk --------------------------------------------------------------


def _constant(value: float) -> Monomial:
    return Monomial(coefficient=value, exponents={})


def _scale(monomial: Monomial, factor: float) -> Monomial:
    return Monomial(coefficient=monomial.coefficient * factor, exponents=dict(monomial.exponents))


def _combine(left: Monomial, right: Monomial, sign: float) -> Monomial:
    """Multiply (``sign=+1``) or divide (``sign=-1``) two monomials."""
    if sign > 0:
        coefficient = left.coefficient * right.coefficient
    else:
        if right.coefficient == 0.0:
            raise ExpressionError("Divisão por zero na análise de lei de potência.")
        coefficient = left.coefficient / right.coefficient

    exponents = dict(left.exponents)
    for name, exponent in right.exponents.items():
        exponents[name] = exponents.get(name, 0.0) + sign * exponent
    return Monomial(coefficient=coefficient, exponents=_prune(exponents))


def _power(base: Monomial, exponent: Monomial) -> Monomial:
    if exponent.exponents:
        raise ExpressionError(
            "Expoente variável: a expressão não é uma lei de potência com expoentes fixos."
        )
    k = exponent.coefficient
    if base.coefficient < 0 and not float(k).is_integer():
        raise ExpressionError(
            "Base negativa com expoente fracionário na análise de lei de potência."
        )
    if base.coefficient == 0.0 and k <= 0:
        raise ExpressionError("Zero elevado a expoente não positivo.")
    try:
        coefficient = base.coefficient**k
    except (OverflowError, ZeroDivisionError, ValueError) as exc:
        raise ExpressionError(f"Potência inválida na análise de lei de potência: {exc}") from exc
    return Monomial(
        coefficient=float(coefficient),
        exponents=_prune({name: e * k for name, e in base.exponents.items()}),
    )


def _prune(exponents: dict[str, float]) -> dict[str, float]:
    """Drop exponents that cancelled out, so the variable set stays honest."""
    return {name: e for name, e in exponents.items() if abs(e) > _EXPONENT_EPSILON}


def _walk(node: ast.AST) -> Monomial:
    if isinstance(node, ast.Constant):
        return _constant(float(node.value))

    if isinstance(node, ast.Name):
        if node.id in CONSTANTS:
            return _constant(CONSTANTS[node.id])
        return Monomial(coefficient=1.0, exponents={node.id: 1.0})

    if isinstance(node, ast.UnaryOp):
        operand = _walk(node.operand)
        return operand if isinstance(node.op, ast.UAdd) else _scale(operand, -1.0)

    if isinstance(node, ast.BinOp):
        left = _walk(node.left)
        right = _walk(node.right)
        if isinstance(node.op, ast.Mult):
            return _combine(left, right, 1.0)
        if isinstance(node.op, ast.Div):
            return _combine(left, right, -1.0)
        if isinstance(node.op, ast.Pow):
            return _power(left, right)
        # Add / Sub: only foldable when neither side carries a variable.
        if left.exponents or right.exponents:
            raise ExpressionError(
                "Somas e subtrações de propriedades não formam uma lei de potência, "
                "portanto não têm linha de índice reta em escala logarítmica."
            )
        delta = right.coefficient if isinstance(node.op, ast.Add) else -right.coefficient
        return _constant(left.coefficient + delta)

    if isinstance(node, ast.Call):
        name = node.func.id  # type: ignore[union-attr]  # validated by expressions._check
        arguments = [_walk(arg) for arg in node.args]
        if name == "sqrt":
            return _power(arguments[0], _constant(0.5))
        if name == "cbrt":
            return _power(arguments[0], _constant(1.0 / 3.0))
        if name == "sq":
            return _power(arguments[0], _constant(2.0))
        if name == "inv":
            return _power(arguments[0], _constant(-1.0))
        if name == "pow":
            return _power(arguments[0], arguments[1])
        # abs, min, max, ln, log10, exp: a power law only while no property is
        # inside — over constants they fold to a number like any other.
        if any(argument.exponents for argument in arguments):
            raise ExpressionError(
                f"{name}() sobre propriedades impede a análise de lei de potência."
            )
        try:
            value = FUNCTIONS[name].implementation(*(a.coefficient for a in arguments))
        except (ValueError, OverflowError, ZeroDivisionError) as exc:
            raise ExpressionError(f"{name}() fora do domínio: {exc}") from exc
        return _constant(float(value))

    raise ExpressionError(  # pragma: no cover - parse() already whitelists nodes
        f"Construção não suportada na análise de lei de potência: {type(node).__name__}."
    )
