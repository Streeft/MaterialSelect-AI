/**
 * Texts of the selection wizard's D-210 additions: progress, what blocks
 * "Executar", ready-made studies, the per-material explanation and the run
 * comparison. Kept apart from `i18n.ts` so parallel lanes that edit that file
 * do not collide with this one.
 */
export const wizardText = {
  // D-221: the study as a document — its name is the title, the problem its properties.
  doc: {
    untitled: "Estudo sem título",
    functionProp: "Função",
    objectiveProp: "Objetivo",
    variablesProp: "Variáveis livres",
    universeProp: "Universo",
    limitsProp: "Limites",
    notDescribed: "Ainda não descrita",
    notDescribedMasc: "Ainda não descrito",
    noLimits: "Nenhum limite ainda",
    noVariables: "Nenhuma",
    editIn: (step: string) => `Editar em ${step}`,
  },
  progress: {
    title: "Progresso do estudo",
    count: (done: number, total: number) =>
      `${done} de ${total} ${total === 1 ? "passo pronto" : "passos prontos"}`,
    next: (label: string) => `Continuar: ${label}`,
    ready: "Tudo pronto",
    goRun: "Último passo",
    segment: (label: string, done: boolean) => `${label}: ${done ? "pronto" : "a fazer"}`,
  },
  shortcut: {
    run: "Ctrl + Enter executa",
    steps: "Alt + Shift + ← / → troca de passo",
  },
  blockers: {
    title: "Ainda falta:",
    goToField: "Ir ao campo",
    indexExpressionMissing:
      "Escreva a expressão do índice personalizado, ou escolha outro índice.",
  },
  templates: {
    title: "Modelos prontos",
    hint:
      "Problemas clássicos de Ashby: função, objetivo, limites e índice. Os números dos materiais vêm do catálogo, não do modelo.",
    use: "Usar este modelo",
    useAria: (name: string) => `Usar este modelo: ${name}`,
    index: "Índice",
    constraint: "Limite de projeto",
    freeVariables: "Variável livre",
    missing: (slugs: string) => `Indisponível: o catálogo não tem ${slugs}.`,
    loading: "Carregando os modelos",
    loadError: "Não foi possível carregar os modelos prontos.",
    applied: (name: string) =>
      `Modelo aplicado: ${name}. Os limites só exigem os dados do índice. Ajuste o que quiser.`,
    goToConstraints: "Ver os limites",
    undo: "Desfazer",
  },
  explain: {
    tab: "Por material",
    title: "Por que cada material",
    hint:
      "Cada explicação usa o resultado desta execução: limites, índice, ranking e sensibilidade.",
    toggle: (name: string) => `Por que ${name}?`,
    showAll: (count: number) => `Mostrar todos (${count})`,
    selectAria: (name: string) => `Selecionar ${name}`,
    selected: (count: number) =>
      count === 0
        ? "Nenhum material selecionado"
        : `${count} ${count === 1 ? "material selecionado" : "materiais selecionados"}`,
    openMap: "Abrir no mapa",
    compareSelected: "Comparar selecionados",
    compareNeedsTwo: "Marque ao menos dois materiais para comparar.",
    mapNeedsOne: "Marque ao menos um material para abrir no mapa.",
    processNoMap: "Mapa e comparação valem para materiais. Este estudo é de processos.",
    noLimits: "Sem limites, o catálogo inteiro continua no estudo.",
    passedLimits: (labels: string) => `Passou em todos os limites: ${labels}.`,
    passedStages: (labels: string) => `Passou nos estágios: ${labels}.`,
    indexValue: (name: string, value: string) => `Índice ${name}: ${value}.`,
    indexUndefined: (name: string, reason: string) => `Índice ${name} indefinido: ${reason}.`,
    indexUndefinedNoReason: (name: string) => `Índice ${name} indefinido para este material.`,
    ranked: (rank: number, total: number, score: string) =>
      `Posição ${rank} de ${total} no ranking, nota ${score}.`,
    heaviest: (parts: string) => `O que mais pesou na nota: ${parts}.`,
    winner: "É o vencedor desta execução.",
    sensitivityTop: (scenarios: string) => `Continua em 1º lugar nos cenários: ${scenarios}.`,
    excluded: (labels: string) =>
      `Passou nos limites, mas ficou fora do ranking por falta de: ${labels}.`,
    excludedTitle: "Ficaram fora do ranking",
    eliminatedNote:
      "Quem caiu num limite entra só na contagem do funil. O app não lista os eliminados um a um.",
    empty: "Nenhum candidato passou nos limites. Nada a explicar.",
  },
  runs: {
    title: "Execução anterior × atual",
    hint:
      "Compara o ranking desta execução com o da anterior do mesmo estudo, nesta sessão.",
    loading: "Comparando as execuções",
    error: "Não foi possível comparar as execuções.",
    winnerChanged: (before: string, after: string) => `O vencedor mudou: ${before} → ${after}.`,
    winnerSame: (names: string) => `O vencedor continua: ${names}.`,
    noWinner: "ninguém",
    summary: (entered: number, left: number, moved: number) =>
      `${entered} entraram, ${left} saíram, ${moved} mudaram de posição.`,
    columnMaterial: "Material",
    columnBefore: "Antes",
    columnAfter: "Agora",
    columnChange: "Mudança",
    change: {
      up: (n: number) => `subiu ${n}`,
      down: (n: number) => `caiu ${n}`,
      same: "igual",
      entered: "entrou",
      left: "saiu",
      unranked: "sem posição",
    },
    onlyChanges: "Mostrar só o que mudou",
    nothingChanged: "Nada mudou entre as duas execuções.",
    unavailableNote:
      "Esta comparação é só da sessão. Para comparar dias diferentes, guarde as execuções do estudo salvo no histórico.",
  },
  // D-245: um estudo salvo guarda as execuções que a pessoa escolhe, no servidor.
  history: {
    title: "Histórico do estudo",
    hint: (name: string) =>
      `Guarde esta execução de «${name}» para comparar depois, por exemplo antes e depois de uma revisão do catálogo. Cada versão guarda o resultado do dia e o estudo como estava.`,
    labelField: "Nome da versão (opcional)",
    labelPlaceholder: "por exemplo, antes da revisão",
    keep: "Guardar no histórico",
    keeping: "Guardando…",
    kept: (version: string) => `Execução guardada no histórico: ${version}.`,
    keepFailed: "Não foi possível guardar a execução.",
    loading: "Carregando o histórico",
    loadFailed: "Não foi possível carregar o histórico.",
    empty: "Nenhuma execução guardada ainda.",
    listLabel: "Execuções guardadas",
    columnVersion: "Versão",
    columnCandidates: "Candidatos",
    columnWinner: "Vencedor",
    candidates: (final: string, initial: string) => `${final} de ${initial}`,
    actions: "Ações",
    noWinner: "ninguém",
    unnamed: (date: string) => `Execução de ${date}`,
    remove: (version: string) => `Apagar ${version}`,
    removed: "Execução",
    compareTitle: "Comparar duas versões",
    compareHint: "Escolha duas execuções guardadas. A comparação usa o que cada uma guardou, sem calcular de novo.",
    before: "Antes",
    after: "Depois",
    needTwo: "Guarde pelo menos duas execuções para comparar.",
    sameRun: "Escolha duas execuções diferentes.",
  },
} as const;
