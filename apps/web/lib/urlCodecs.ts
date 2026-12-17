/**
 * The pure half of `lib/urlState.ts` (D-212): how a screen's inputs travel in the query string,
 * and reading or writing them. No React here, so a server component reads the same address the
 * same way (D-283: the catalogue page asks the API for the page the address names).
 */

/** How one value travels as one query parameter. */
export interface UrlCodec<T> {
  /** `undefined` for a malformed value: the default applies. */
  parse(raw: string): T | undefined;
  serialize(value: T): string;
}

/** One field of a screen's state: the parameter, how it is coded, its default. */
export interface UrlParam<T> {
  param: string;
  codec: UrlCodec<T>;
  defaultValue: T;
}

export type UrlSpec<S> = { [K in keyof S]: UrlParam<S[K]> };
export type UrlPatch<S> = Partial<S> | ((current: S) => Partial<S>);

// ---------------------------------------------------------------------------
// Codecs

/** Free text, kept as typed (a number field keeps "0,5" or "1." mid-typing). */
export const textCodec: UrlCodec<string> = {
  parse: (raw) => raw,
  serialize: (value) => value,
};

/** One of a closed list: anything else in the URL is ignored. */
export function enumCodec<T extends string>(allowed: readonly T[]): UrlCodec<T> {
  return {
    parse: (raw) => ((allowed as readonly string[]).includes(raw) ? (raw as T) : undefined),
    serialize: (value) => value,
  };
}

/** "1"/"0". */
export const boolCodec: UrlCodec<boolean> = {
  parse: (raw) => (raw === "1" ? true : raw === "0" ? false : undefined),
  serialize: (value) => (value ? "1" : "0"),
};

/**
 * Base64url-encoded JSON, for a value with structure (the map's whole state,
 * a set of named inputs). btoa operates on UTF-16 code units, so the JSON is
 * passed through encodeURIComponent/unescape first (a "±" survives), and the
 * base64url alphabet (- and _) keeps it safe unescaped in a query string.
 */
export function encodeUrlJson(value: unknown): string {
  const base64 = btoa(unescape(encodeURIComponent(JSON.stringify(value))));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Inverse of `encodeUrlJson`; `undefined` on any malformed input. */
export function decodeUrlJson(param: string): unknown {
  try {
    const base64 = param.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(escape(atob(base64))));
  } catch {
    return undefined;
  }
}

/** JSON with a shape check: what fails `guard` is dropped, never repaired. */
export function jsonCodec<T>(guard: (value: unknown) => value is T): UrlCodec<T> {
  return {
    parse: (raw) => {
      const decoded = decodeUrlJson(raw);
      return guard(decoded) ? decoded : undefined;
    },
    serialize: (value) => encodeUrlJson(value),
  };
}

/** A flat `{ name: text }` record, as a form of named inputs is. */
export function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((v) => typeof v === "string")
  );
}

// ---------------------------------------------------------------------------
// Pure reading and writing (exported for tests and for links built elsewhere)

/** The state a query string describes, field by field, defaults filling the gaps. */
export function readUrlState<S>(spec: UrlSpec<S>, search: string): S {
  const params = new URLSearchParams(search);
  const out = {} as S;
  for (const key of Object.keys(spec) as (keyof S)[]) {
    const field = spec[key];
    const raw = params.get(field.param);
    const parsed = raw === null ? undefined : field.codec.parse(raw);
    out[key] = parsed === undefined ? field.defaultValue : parsed;
  }
  return out;
}

/**
 * The query string after writing `values`: every other parameter is kept, and
 * a field equal to its default is removed rather than spelled out.
 */
export function writeUrlState<S>(spec: UrlSpec<S>, search: string, values: Partial<S>): string {
  const params = new URLSearchParams(search);
  for (const key of Object.keys(values) as (keyof S)[]) {
    const field = spec[key];
    if (!field) continue;
    const value = values[key] as S[keyof S];
    const text = field.codec.serialize(value);
    if (text === field.codec.serialize(field.defaultValue)) params.delete(field.param);
    else params.set(field.param, text);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
