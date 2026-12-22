/**
 * Texts of the sheet's three newest blocks (D-157): the ordinal section, the
 * reading of a curve value and the direction of a trajectory. Kept apart from
 * `i18n.ts` — like `i18n-flow.ts` — so the parallel lanes that edit that file
 * do not collide with this one.
 *
 * `pathReason` is the backend's `PATH_AMBIGUOUS`, word for word; a test in
 * `i18n.test.ts` keeps the two copies equal.
 */
export const fichaText = {
  // D-215: the process and family pages in the sheets' mould.
  doc: {
    familyOutline: "Seções da família",
    familyOutlineTitle: "Nesta família",
    processesLabel: "Processos",
    materialsLabel: "Materiais",
    subfamiliesLabel: "Subfamílias",
  },
  ordinals: {
    title: "Propriedades ordinais",
    hint:
      "Nível deste material em cada escala do catálogo, do pior ao melhor. Nenhum nível é estimado, e a escala não vira número.",
    loading: "Carregando as propriedades ordinais…",
    error: "Não foi possível carregar as propriedades ordinais deste material.",
    none: "Nenhuma propriedade ordinal definida no catálogo",
    noneHint:
      "Sem escala cadastrada não quer dizer nível baixo. O catálogo ainda não define nenhuma propriedade ordinal.",
    scaleLabel: (name: string) => `Escala de ${name}, do pior ao melhor`,
    levelLabel: "Nível deste material",
    thisLevel: "nível deste material",
    absentHint: "A fonte não traz nível para este material. Isso não é o pior nível da escala.",
    noDataHint:
      "Nenhum nível foi cadastrado para este material. Isso não é o pior nível da escala.",
    source: (label: string) => `Fonte: ${label}`,
    noSource: "Fonte não informada",
    condition: (text: string) => `Condição: ${text}`,
    note: (text: string) => `Nota: ${text}`,
    demo: "Dado de demonstração",
  },
  curveValue: {
    title: "Ler um valor da curva",
    hint: (xLabel: string) =>
      `Informe o valor de ${xLabel.toLowerCase()} e a unidade. O app mostra só o ponto que a fonte declarou exatamente ali.`,
    fieldAt: (xLabel: string) => `Valor de ${xLabel.toLowerCase()}`,
    fieldUnit: "Unidade",
    submit: "Ler valor",
    reading: "Lendo…",
    invalidNumber: "Digite um número. A vírgula decimal é aceita.",
    error: "Não foi possível ler o valor nesta curva.",
    resultCaption: (title: string, at: string) => `Valor da curva “${title}” em ${at}`,
    columnSeries: "Série",
    columnValue: (label: string, unit: string) => (unit ? `${label} (${unit})` : label),
    foundCount: (found: number, total: number, at: string) =>
      `${found} de ${total} ${total === 1 ? "série tem" : "séries têm"} ponto declarado em ${at}.`,
    announce: (found: number, total: number, at: string) =>
      `Leitura em ${at}: ${found} de ${total} ${total === 1 ? "série" : "séries"} com ponto declarado.`,
    exportLabel: "Exportar leitura",
    exportCsv: "Leitura (CSV)",
    exportCsvHint: "O valor, a regra e a fonte em texto",
    exportXlsx: "Leitura (Excel)",
    exportXlsxHint: "Os mesmos dados em planilha",
    quality: "Qualidade do dado",
    ruleLabel: "Regra da leitura",
    pathTitle: "Leitura de valor indisponível nesta trajetória",
    pathReason:
      "Esta curva é uma trajetória, como um laço de histerese: o mesmo x pode ter mais de um y, conforme o trecho do caminho. Por isso o app não lê um valor num x, nem interpola nem escolhe um. Veja a tabela de pontos, na ordem da fonte.",
    // D-175: o valor lido vai no endereço; o que chega no link e não vale é dito.
    linkInvalidAt: (raw: string) =>
      `O valor «${raw}» que veio no link não é um número e foi ignorado. Digite um número. A vírgula decimal é aceita.`,
    linkInvalidUnit: (raw: string) =>
      `A unidade «${raw}» que veio no link não é aceita neste eixo, e o valor não foi lido. Escolha a unidade e leia de novo.`,
  },
  path: {
    /** The footer line that explains the arrows, the start and the end. */
    direction:
      "Sentido do caminho: do primeiro ao último ponto de cada série, na ordem declarada pela fonte. As setas mostram o sentido. O anel marca o início e o losango, o fim.",
    figureLabel: (title: string) =>
      `${title}. Trajetória, percorrida do primeiro ao último ponto de cada série. O botão “Tabela” abre a tabela de pontos.`,
    seriesOrder: "percorrida do primeiro ao último ponto",
    columnOrder: "Ordem no caminho",
  },
  /** D-214: the sheet's frame: outline, summary strip, folded sections. */
  layout: {
    outlineLabel: "Seções da ficha",
    outlineTitle: "Nesta ficha",
    quickLabel: "Resumo da ficha",
    processesSummary: (n: number) => (n === 1 ? "1 processo compatível" : `${n} processos compatíveis`),
    processesNone: "Nenhum processo cadastrado para este material",
    goToProcesses: "Ver processos",
    similarSummary: "Materiais parecidos pelas propriedades que você escolher",
    goToSimilar: "Buscar materiais parecidos",
    mapHint:
      "O gráfico só carrega quando você abre esta seção. O mapa completo tem todos os materiais e os outros eixos.",
    foldedHint: "Seção fechada. Abra para ver o conteúdo.",
  },
} as const;
