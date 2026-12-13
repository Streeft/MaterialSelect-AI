/**
 * Texts of the catalogue download's own feedback (D-249). Kept apart from `i18n.ts` for the same
 * reason as the Eco export's: the file is edited by parallel lanes.
 */
export const catalogueExportText = {
  running: "Gerando arquivo…",
  saved: (filename: string) => `Arquivo gerado: ${filename}.`,
  truncatedTitle: "O arquivo do catálogo veio cortado",
  truncated: (filename: string) =>
    `A exportação foi interrompida e ${filename} está incompleto. A última linha diz “# ERRO”. Baixe de novo e não use esta cópia.`,
  errorTitle: "Não foi possível exportar o catálogo",
} as const;
