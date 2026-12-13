/**
 * Texts of the classroom-flow package (D-122): notes, study file, copy to the
 * clipboard, duplicate a record. Kept apart from `i18n.ts` so the parallel
 * lanes that edit that file do not collide with this one.
 */
export const flowText = {
  notes: {
    studyLabel: "Notas do estudo",
    studyHint:
      "Anote por que montou o estudo assim. A nota é salva com ele e vai no arquivo exportado.",
    stageLabel: "Nota deste estágio",
    stageHint: "Por que este critério? Só texto, até 2.000 caracteres.",
    placeholder: "Escreva uma nota…",
    none: "sem nota",
    counter: (used: number, max: number) => `${used} de ${max} caracteres`,
    hasNotes: "com notas",
  },
  file: {
    exportItem: "Estudo (arquivo JSON)",
    exportHint: "Para guardar ou enviar a alguém. Abra de novo em Importar estudo.",
    importButton: "Importar estudo",
    importing: "Importando…",
    importHelp:
      "Só estudos exportados por este app (.json, até 256 KB). O app confere o arquivo e salva como um estudo seu. Nada dele é executado.",
    importDone: (name: string) => `Estudo «${name}» importado. Ele está na lista acima.`,
    tooBig: "O arquivo passa de 256 KB. Não é um estudo exportado.",
    notJson: "Escolha um arquivo .json de estudo exportado.",
    readFailed: "Não foi possível ler o arquivo.",
  },
  copy: {
    button: "Copiar tabela",
    done: "Tabela copiada. Cole em uma planilha.",
    failed: "O navegador não deixou copiar. Selecione a tabela e copie à mão.",
    absent: "Ausente",
    columnRank: "Posição",
    columnName: "Nome",
    columnClass: "Classe",
    columnIndex: "Índice",
    columnScore: "Escore",
    columnReason: "Motivo da ausência",
  },
  duplicate: {
    button: "Duplicar como cópia",
    busy: "Duplicando…",
    done: (name: string) => `Cópia criada: «${name}».`,
    hint: "Cria um registro seu, editável, com os mesmos valores, unidades e fontes.",
    copiedFrom: "Cópia de",
    copiedFromBadge: "cópia",
  },
  materialExport: {
    sheet: "Ficha técnica completa (PDF)",
    sheetHint: "Abre em nova aba, pronta para imprimir ou salvar em PDF",
  },
} as const;
