/**
 * Texts of the comparator's link (D-163). Kept apart from `i18n.ts` so the
 * parallel lanes that edit that file do not collide with this one.
 */
export const compareLinkText = {
  copy: "Copiar link",
  copyHint:
    "O link leva os materiais, a referência, o limiar, os índices, a escolha de propriedades e a normalização.",
  done: "Link copiado.",
  failed: "O navegador não deixou copiar. Copie o endereço da barra, que já é o link.",
  checking: "Conferindo os índices que vieram no link…",
  unverified: "O app não respondeu. Não foi possível conferir a expressão.",
  refusedTitle: "Índices do link que ficaram de fora",
  refused: (expression: string, reason: string) => `«${expression}»: ${reason}`,
  ignoredTitle: "O que o link trazia e ficou de fora",
  badProperty: (raw: string) => `«${raw}» não é um nome de propriedade válido e foi ignorado.`,
  unknownProperty: (slug: string) =>
    `A propriedade «${slug}» não existe no catálogo e foi ignorada.`,
  tooManyProperties: (extra: number, max: number) =>
    `O link trazia ${extra} ${extra === 1 ? "propriedade" : "propriedades"} além do limite de ${max}. Ficaram as ${max} primeiras.`,
  badNormalization: (raw: string, fallback: string) =>
    `«${raw}» não é uma normalização conhecida. Ficou a padrão (${fallback}).`,
  unknownCatalogue: (slug: string) => `«${slug}» não está no catálogo e foi ignorado.`,
} as const;
