// Number/unit formatting helpers for the material sheet.
import { ptBR } from "@/lib/i18n";

/**
 * Format a number for display using pt-BR conventions, switching to compact
 * scientific notation for very large or very small magnitudes (common with SI
 * canonical units such as Pa).
 */
const SUPERSCRIPT: Record<string, string> = {
  "-": "⁻",
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

export function formatNumber(value: number): string {
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e6 || abs < 1e-3) {
    // Scientific notation, e.g. 2,1 × 10¹¹. The exponent is a real superscript
    // (D-80): "10^11" is how a keyboard writes it, not how a reader reads it.
    // D-282: rounded by `toExponential`, which the language defines on the exact value,
    // so Node (the server's HTML) and the browser write the same digits; a mantissa
    // computed by division (2,5749999…) was rounded differently by each one's Intl.
    const [digits = "0", exp = "0"] = value.toExponential(2).split("e");
    const mantissa = Number(digits);
    const power = String(Number(exp))
      .split("")
      .map((char) => SUPERSCRIPT[char] ?? char)
      .join("");
    return `${mantissa.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} × 10${power}`;
  }
  // Same reason: `toFixed` rounds the exact value, and `toLocaleString` then only writes it.
  return Number(value.toFixed(4)).toLocaleString("pt-BR", { maximumFractionDigits: 4 });
}

/**
 * A dimensionless score with a fixed number of decimals, in pt-BR.
 *
 * `toFixed` is the obvious call and the wrong one: it always writes a period,
 * so a comparison table ended up showing "3.900" for the density beside "0.00"
 * for its normalised score — the same glyph meaning thousands in one column and
 * decimals in the next. The count of decimals is fixed on purpose: these are
 * ranked numbers, and a column where 1 and 0,75 have different widths is read
 * as different precisions.
 */
export function formatScore(value: number, decimals = 2): string {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * A percentage already computed by the backend (0–100), in pt-BR.
 *
 * Takes the number as-is rather than dividing by 100 itself: `share()` in
 * `app/calculations/statistics.py` already rounds to one decimal, and a second
 * rounding here could show a figure and its data table disagreeing by 0,1 pp.
 */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

/**
 * A counted noun. Portuguese agrees with the number, and "1 restrições" reads
 * as a bug in the calculation even when the calculation is right. Both forms
 * come from the dictionary; this only picks one.
 */
export function countLabel(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * A timestamp from the API as a pt-BR date.
 *
 * Returns `null` — never a placeholder — when the string is not a date the
 * browser understands: a caller has to decide what an unknown date looks like,
 * and it is never a dash in a column of real ones.
 */
export function formatDate(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** A timestamp from the API as pt-BR date and time; `null` when it is not a date. */
export function formatDateTime(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Render a Pint unit or dimensionality string more readably.
 *
 * Handles both compact units (`kg/m**3`) and the spaced dimensionality strings
 * derived for performance indices (`[length] ** 2.5 / [mass] ** 0.5`). Squares
 * and cubes become superscripts; any other exponent becomes `^n`. Crucially,
 * `** 2.5` must NOT be read as a square — hence the lookahead — and no `**`
 * may survive to be mangled into `··` by the multiplication rule.
 */
export function prettyUnit(unit: string | null): string {
  if (!unit || unit === "dimensionless")
    return unit === "dimensionless" ? "—" : "";
  return (
    unit
      // As duas escalas que o Pint escreve por extenso. Desde o D-70 elas chegam
      // à tela de verdade — °C é a convenção de leitura da temperatura de serviço
      // —, e ninguém nunca viu "degC" numa tabela de materiais. Espelha
      // `pretty_unit` em `app/calculations/units.py`; só o rótulo muda, o método
      // de conversão continua guardando `degC`, que é o que o Pint sabe reler.
      .replace(/\bdegC\b/g, "°C")
      .replace(/\bdegF\b/g, "°F")
      // D-205: the time units the Pint spells out ("1/hour" on a process sheet).
      .replace(/\bhour\b/g, "h")
      .replace(/\bminute\b/g, "min")
      .replace(/\bsecond\b/g, "s")
      // D-238: "percent" read as a word in Admin › Propriedades.
      .replace(/\bpercent\b/g, "%")
      .replace(/\s*\*\*\s*3(?![\d.])/g, "³")
      .replace(/\s*\*\*\s*2(?![\d.])/g, "²")
      .replace(/\s*\*\*\s*/g, "^")
      .replace(/\*/g, "·")
  );
}

/**
 * The dimension of a quantity as a word or a unit, for a line that names it
 * ("Dimensão: …"). `prettyUnit` writes a dash for a dimensionless quantity,
 * which in this app also reads as "missing"; where the dimension is stated on
 * its own, the word is clearer.
 */
export function dimensionName(unit: string | null): string {
  return unit === "dimensionless" ? ptBR.units.dimensionless : prettyUnit(unit);
}

/**
 * The unit written after a value. A dimensionless quantity has none to write:
 * `prettyUnit` gives it a dash, and a dash beside a number reads as "missing"
 * in this app (D-24), as "0,35 —" did on the sheet (D-184).
 */
export function valueUnit(unit: string | null): string {
  return unit === "dimensionless" ? "" : prettyUnit(unit);
}


/**
 * A number as the reader typed it into a field, printed the pt-BR way for a
 * summary line ("Premissas: amortização em 5 anos, fator de carga 0,5"). It is
 * the typed value echoed back, never recomputed: what is not a finite number
 * yet (half-typed, empty) shows as typed, and an empty field shows "…" —
 * never 0 (D-24). One helper for Custo, Eco and Baterias (D-212).
 */
export function formatTyped(raw: string): string {
  const value = Number(raw);
  return raw.trim() !== "" && Number.isFinite(value) ? formatNumber(value) : raw || "…";
}
