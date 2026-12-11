// Minimal pt-BR dictionary. Structured as a flat map so an English locale can be
// added later without touching call sites (swap the active dictionary).
//
// Linguagem simples (D-139) — mesma palavra para o mesmo conceito em todo o app:
// restrição→limite, ranking→classificação, release→versão, template→modelo,
// trade-offs→equilíbrio entre critérios, backend→servidor, link→endereço,
// heatmap→mapa de calor, zoom→ampliar. Ficam os termos técnicos corretos (módulo de
// Young, Ashby, limite de escoamento, estágio, proveniência). Chaves não mudam.

/**
 * The word an unnamed stage is described by (P0-2).
 *
 * A table and not a ternary: with three kinds a ternary silently maps the third
 * to whichever branch is the fallback, and the stage would be labelled wrong
 * instead of visibly unlabelled.
 */
type StageKindWord = "limit" | "tree" | "process" | "material" | "chart" | "list";

const STAGE_KIND_WORDS: Record<StageKindWord, string> = {
  limit: "limites",
  tree: "classes",
  process: "processos",
  material: "materiais",
  chart: "gráfico",
  list: "lista",
};

function stageKindWord(kind: StageKindWord): string {
  return STAGE_KIND_WORDS[kind];
}

export const ptBR = {
  appName: "MaterialSelect AI",
  tagline: "Apoio à seleção de materiais pela metodologia de Ashby",
  // D-130: o aviso (snackbar) e o "Desfazer" das exclusões.
  snackbar: {
    undo: "Desfazer",
    deleteFailed: "Não foi possível excluir. O item foi mantido.",
    removed: (what: string) => `${what} excluído`,
    study: "Estudo",
    chart: "Gráfico",
    source: "Fonte",
    note: "Nota",
    notebook: "Caderno",
  },
  // D-129: a busca global (Ctrl/Cmd+K ou "/"), a que leva a qualquer tela,
  // material, processo, caderno ou estudo salvo sem passar pelo menu.
  palette: {
    open: "Buscar",
    title: "Buscar no MaterialSelect AI",
    placeholder: "Buscar tela, material, processo, caderno, estudo ou ação…",
    hint: "↑↓ para escolher · Enter para abrir · Esc para fechar · ? atalhos",
    shortcut: "Ctrl K",
    clear: "Limpar busca",
    empty: "Nada encontrado para essa busca.",
    loading: "Buscando…",
    // D-207: a falha da busca não esconde as ações nem as telas, só avisa.
    error: "A busca não respondeu agora. As telas e as ações continuam aqui.",
    groupPages: "Telas",
    groupMaterials: "Materiais",
    groupProcesses: "Processos",
    groupNotebooks: "Cadernos",
    groupStudies: "Estudos salvos",
    // D-207: a paleta também executa ações, não só navega.
    groupActions: "Ações",
    groupRecents: "Recentes",
    goTo: (label: string) => `Ir para ${label}`,
    actionNewSelection: "Nova seleção",
    actionMapEDensity: "Abrir mapa E × ρ",
    actionCompareFavorites: "Comparar favoritos",
    actionToggleTheme: "Alternar tema claro/escuro",
    actionShortcuts: "Ver atalhos de teclado",
    actionPin: "Fixar esta página no menu",
    actionUnpin: "Desafixar esta página do menu",
    noFavorites: "Você ainda não marcou favoritos; eles ficam em Meus registros.",
    results: (n: number) => (n === 1 ? "1 resultado" : `${n} resultados`),
  },
  nav: {
    home: "Início",
    catalog: "Catálogo",
    selection: "Seleção",
    maps: "Mapas",
    compare: "Comparar",
    solver: "Dimensionar",
    cost: "Custo",
    eco: "Eco",
    battery: "Baterias",
    synthesis: "Sintetizar",
    dashboard: "Painel",
    imports: "Importar",
    classes: "Classes",
    properties: "Propriedades",
    sources: "Fontes",
    // P1-4: o segundo universo ganha porta de entrada própria. Estava acessível
    // só de dentro de um estágio de seleção e da ficha de um material — o que
    // faz do universo de processos algo que se usa, nunca algo que se navega.
    processes: "Processos",
    // P1-4: o espaço do usuário. Fica em "Dados" e não em "Estudar" porque é
    // onde os registros moram, não uma ferramenta de decidir com eles.
    myRecords: "Meus registros",
    // D-92: o caderno de estudo com fontes próprias (o NotebookLM do app).
    notebooks: "Cadernos",
    // D-257: projects with parts.
    projects: "Projetos",
    // D-130b: o que cada grandeza significa e como se mede — nunca quanto vale.
    glossary: "Glossário",
    // Eight links in a row said nothing about what belongs with what. The
    // groups are the three things someone does here, in the order they do them.
    groupStudy: "Estudar",
    groupData: "Dados",
    groupAdmin: "Administrar",
    // D-207: o que o menu lembra deste leitor, neste aparelho.
    groupPinned: "Fixados",
    groupRecents: "Recentes",
    pinCurrent: "Fixar esta página",
    unpinCurrent: "Desafixar esta página",
    pin: (label: string) => `Fixar ${label}`,
    unpin: (label: string) => `Desafixar ${label}`,
    pinnedEmpty: "Nada fixado ainda.",
    // D-232b (F6): the starred records, from the account, under "Fixados".
    groupFavorites: "Favoritos",
    favoritesEmpty: "Use a estrela de uma ficha para trazê-la para cá.",
    favoritesAll: "Ver todos os favoritos",
    recentsEmpty: "As páginas que você abrir aparecem aqui.",
  },

  actions: {
    new: "Novo material",
    edit: "Editar",
    save: "Salvar",
    cancel: "Cancelar",
    delete: "Excluir",
    deactivate: "Desativar",
    add: "Adicionar",
    remove: "Remover",
    create: "Criar",
    /** Header of a table column that holds buttons; usually screen-reader only. */
    columnActions: "Ações",
    confirmDeactivate:
      "Desativar este material? Ele sairá do catálogo, mas poderá ser reativado.",
    confirmDelete: "Excluir definitivamente? Esta ação não pode ser desfeita.",
    saving: "Salvando…",
  },
  form: {
    name: "Nome",
    class: "Classe",
    subclass: "Subclasse",
    description: "Descrição",
    keywords: "Palavras-chave (separadas por vírgula)",
    selectClass: "Selecione uma classe",
    selectProperty: "Selecione uma propriedade",
    selectUnit: "Selecione uma unidade",
    identification: "Identificação",
    values: "Valores de propriedade",
    property: "Propriedade",
    kind: "Tipo",
    kindScalar: "Valor único",
    kindInterval: "Intervalo",
    kindMissing: "Ausente",
    value: "Valor",
    valueMin: "Mínimo",
    valueMax: "Máximo",
    valueTypical: "Típico (opcional)",
    unit: "Unidade",
    uncertainty: "Incerteza (opcional)",
    condition: "Condição (opcional)",
    source: "Fonte (opcional)",
    quality: "Qualidade",
    notes: "Observações (opcional)",
    addValue: "Adicionar propriedade",
    noValues: "Nenhuma propriedade adicionada.",
    createTitle: "Novo material",
    editTitle: "Editar material",
    copyTitle: "Cópia própria de material",
    copySuffix: " (cópia)",
    copyNotice:
      "Você está criando um registro seu a partir de um material do catálogo oficial. A cópia não é oficial, não herda a referência do catálogo e é editável; o original não muda.",
    officialReadOnly:
      "Material do catálogo oficial licenciado: somente leitura. Para ajustar, crie uma cópia própria; para corrigir o dado oficial, use uma nova versão do catálogo.",
    makeOwnCopy: "Criar cópia própria",
    required: "Campo obrigatório.",
    genericError:
      "Não foi possível salvar. Verifique os dados e tente novamente.",
  },
  admin: {
    sourcesTitle: "Fontes de dados",
    classesTitle: "Classes de materiais",
    propertiesTitle: "Catálogo de propriedades",
    newClass: "Nova classe",
    newProperty: "Nova propriedade",
    parent: "Classe pai (opcional)",
    noParent: "Nenhuma (classe raiz)",
    materialCount: "Materiais",
    valueCount: "Valores",
    slug: "Slug",
    symbol: "Símbolo",
    category: "Categoria",
    canonicalUnit: "Unidade canônica",
    physicalDimension: "Dimensão física (Pint)",
    acceptedUnits: "Unidades aceitas (separadas por vírgula)",
    isInterval: "Intervalar",
    betterDirection: "Direção desejável",
    allowsLog: "Permite escala log",
    inUse: "em uso",
    /** D-201: confirmation before removing a class or a property from the catalogue. */
    confirmDeleteClass: (name: string) => `Excluir a classe "${name}"?`,
    confirmDeleteProperty: (name: string) => `Excluir a propriedade "${name}"?`,
    confirmDeleteBody: "A exclusão é definitiva e não pode ser desfeita.",
    // D-222: inline validation, said at the field, and the hierarchy of classes.
    errorNameRequired: "Informe o nome.",
    errorClassDuplicate: "Já existe uma classe com este nome.",
    errorPropertyDuplicate: "Já existe uma propriedade com este nome.",
    errorUnitRequired: "Informe a unidade canônica.",
    errorFixFields: "Corrija os campos marcados para continuar.",
    deletedClass: "Classe",
    deletedProperty: "Propriedade",
    parentColumn: "Classe pai",
    rootClass: "raiz",
    subclassOf: (parent: string) => `Subclasse de ${parent}`,
    // D-238: the tables edit in place, the tree folds, and a search narrows both.
    newClassOpen: "Nova classe",
    newPropertyOpen: "Nova propriedade",
    cancelCreate: "Cancelar",
    searchClasses: "Buscar classe",
    searchProperties: "Buscar propriedade",
    searchHint: "Pelo nome; acentos e maiúsculas não contam.",
    classesShown: (shown: number, total: number) =>
      shown === total ? `${total} classes` : `${shown} de ${total} classes`,
    propertiesShown: (shown: number, total: number) =>
      shown === total ? `${total} propriedades` : `${shown} de ${total} propriedades`,
    noClassMatch: (query: string) => `Nenhuma classe com “${query}” no nome.`,
    noPropertyMatch: "Nenhuma propriedade com esse nome nos filtros escolhidos.",
    expandAll: "Expandir tudo",
    collapseAll: "Recolher tudo",
    expandClass: (name: string) => `Mostrar as subclasses de ${name}`,
    collapseClass: (name: string) => `Esconder as subclasses de ${name}`,
    descriptionColumn: "Descrição",
    noDescription: "Sem descrição",
    ancestorOfMatch: "Contém uma classe encontrada",
    categoryFilter: "Categoria",
    anyCategory: "Qualquer",
    treeHint: "A hierarquia das classes, da raiz para baixo. \"Mover para…\" troca a classe pai e leva as subclasses junto; nada mais muda.",
  },
  direction: {
    HIGHER: "Maior é melhor",
    LOWER: "Menor é melhor",
    NEUTRAL: "Neutro",
  },
  importer: {
    title: "Importar materiais",
    subtitle: "Arquivo → Mapeamento → Validação → Conclusão",
    // The stepper numbers the steps itself; a "1." in the label would print twice.
    stepUpload: "Arquivo",
    stepMapping: "Mapeamento",
    stepReport: "Validação",
    stepDone: "Conclusão",
    // Why a step cannot be opened yet. Shown at the moment someone tries.
    blockedMapping: "Envie um arquivo para mapear as colunas.",
    blockedReport: "Valide o mapeamento para ver o relatório.",
    blockedDone: "Importe as linhas válidas para concluir.",
    dropTitle: "Arraste o arquivo para cá ou clique para escolher",
    dropHint: "Selecione um arquivo CSV ou XLSX (até 5 MB).",
    // D-239: the template to start from.
    templateDownload: "Baixar modelo CSV",
    templateHint:
      "Cabeçalhos que o mapeamento reconhece sozinho e uma linha de exemplo, que mostra o formato e é recusada na validação: apague-a e escreva os seus materiais.",
    uploading: "Enviando…",
    sheet: "Aba",
    preview: "Amostra do arquivo",
    rows: (n: number) =>
      `${n} ${n === 1 ? "linha de dados" : "linhas de dados"}`,
    mappingTitle: "Mapeie as colunas",
    mappingHelp:
      "Indique o que cada coluna representa. Colunas ignoradas não serão importadas. Unidades detectadas no cabeçalho ou na célula têm prioridade.",
    columnRole: "Papel",
    columnSource: "Coluna",
    columnTarget: "Destino",
    selectProperty: "Selecione uma propriedade",
    // Each control in the mapping table repeats down the rows, so its accessible
    // name has to say which column it belongs to — otherwise a screen reader
    // hears "Destino" five times with nothing to tell them apart.
    ariaTarget: (column: string) => `Destino da coluna ${column}`,
    ariaProperty: (column: string) => `Propriedade da coluna ${column}`,
    ariaRole: (column: string) => `Papel da coluna ${column}`,
    ariaUnit: (column: string) => `Unidade da coluna ${column}`,
    ignore: "Ignorar",
    targetName: "Nome do material",
    targetClass: "Classe",
    targetSubclass: "Subclasse",
    targetDescription: "Descrição",
    targetKeywords: "Palavras-chave",
    targetProperty: "Propriedade",
    property: "Propriedade",
    unit: "Unidade",
    roleValue: "Valor",
    roleMin: "Mínimo",
    roleMax: "Máximo",
    roleTypical: "Típico",
    defaultClass: "Classe padrão (quando a coluna estiver vazia)",
    noDefaultClass: "Nenhuma",
    sourceLabel: "Fonte dos dados (opcional)",
    sourcePlaceholder: "ex.: Planilha Prof. Fulano 2026",
    errorNoNameColumn: "Indique qual coluna contém o nome do material.",
    errorPropertyWithoutSlug:
      "Há colunas de propriedade sem a propriedade selecionada.",
    errorNoClass: "Mapeie uma coluna de classe ou escolha uma classe padrão.",
    errorTemplateName: "Informe um nome para o modelo.",
    templates: "Modelo de mapeamento",
    applyTemplate: "Aplicar modelo…",
    saveTemplate: "Salvar como modelo",
    templateName: "Nome do modelo",
    validate: "Validar",
    validating: "Validando…",
    reportTitle: "Relatório de validação",
    ok: "Válidos",
    withError: "Com erro",
    duplicates: "Duplicados",
    total: "Total",
    row: "Linha",
    statusOk: "OK",
    statusError: "Erro",
    statusDuplicate: "Duplicado",
    columnDetails: "Detalhes",
    // Not "Erro": the status column already says that, and a second badge with
    // the same word says nothing about what it does to the line.
    issueLabel: "Impede",
    warningLabel: "Aviso",
    rowOk: "Nada a corrigir nesta linha.",
    // A dash in a preview is indistinguishable from a dash that is the data.
    emptyCell: "vazia",
    noName: "sem nome",
    reportHint:
      "Cada linha aparece com o que foi encontrado nela. O que está marcado como “Impede” bloqueia a importação daquela linha; avisos não.",
    commitHint:
      "Apenas as linhas válidas serão importadas. Linhas com erro ou duplicadas serão ignoradas.",
    commit: "Importar linhas válidas",
    committing: "Importando…",
    cancelImport: "Cancelar importação",
    doneTitle: "Importação concluída",
    doneSummary: (n: number, skipped: number) =>
      `${n} ${n === 1 ? "material importado" : "materiais importados"}; ${skipped} ${skipped === 1 ? "linha ignorada" : "linhas ignoradas"}.`,
    goCatalog: "Ver no catálogo",
    newImport: "Nova importação",
    rollback: "Reverter importação",
    rollbackConfirm:
      "Reverter esta importação? Todos os materiais criados por ela serão removidos.",
    historyTitle: "Histórico de importações",
    historyEmpty: "Nenhuma importação realizada.",
    historyLoading: "Carregando o histórico de importações",
    historyError: "Não foi possível carregar o histórico",
    // D-222: back between the steps, the file kept, and the checks before sending.
    back: "Voltar",
    backToFile: "Voltar ao arquivo",
    backToMapping: "Voltar ao mapeamento",
    fileKept: (name: string) => `Arquivo enviado: ${name}. Escolher outro descarta este.`,
    continueWith: "Continuar com este arquivo",
    errorFileType: "Este arquivo não é CSV nem XLSX. Exporte a planilha num desses formatos.",
    errorFileSize: "O arquivo passa de 5 MB. Divida a planilha em partes menores.",
    errorFileEmpty: "O arquivo está vazio.",
    uploadingFile: (name: string) => `Enviando ${name}…`,
    // The cell-by-cell view of the rows that did not pass.
    cellsTitle: "Células com problema",
    cellsHint:
      "Cada linha que não passou aparece como estava no arquivo; a célula marcada é a que o relatório aponta. Célula vazia no arquivo continua vazia, nunca vira zero.",
    cellsOther: "Outros problemas da linha",
    cellsMore: (n: number) => `Mais ${n} ${n === 1 ? "linha com problema" : "linhas com problema"} no relatório acima.`,
    cellProblem: "Problema nesta célula",
    columnFile: "Arquivo",
    columnDate: "Data",
    columnStatus: "Status",
    columnCounts: "Válidos / Erros / Duplicados",
    columnImported: "Importados",
    status: {
      PENDENTE: "Pendente",
      VALIDADO: "Validado",
      IMPORTADO: "Importado",
      CANCELADO: "Cancelado",
      REVERTIDO: "Revertido",
    },
    genericError:
      "Não foi possível concluir a operação. Verifique os dados e tente novamente.",
  },
  selection: {
    // D-269: a candidate's sheet beside the result, and the way back.
    peek: {
      open: (name: string) => `Ver a ficha de ${name}`,
      back: "Voltar ao estudo",
      loading: "Carregando a ficha…",
      error: "Não foi possível abrir a ficha.",
      noProperties: "Este material ainda não tem propriedades cadastradas.",
    },
    title: "Seleção de materiais",
    subtitle:
      "Função → Objetivo → Limites → Resultados (determinístico, sem IA)",
    // The stepper numbers the steps itself; a "1." in the label would print twice.
    stepFunction: "Função",
    stepConstraints: "Limites",
    stepObjective: "Objetivo",
    stepResults: "Resultados",
    // Why a step cannot be opened yet. Shown at the moment someone tries.
    blockedResults: "Execute a seleção para ver os resultados.",
    // D-202: the results pane before any run says one thing — not run yet —
    // instead of pairing "execute" with "no candidates after the limits".
    notRunTitle: "A seleção ainda não foi executada",
    notRunDescription: "Os candidatos e o ranking aparecem aqui depois que você executar a seleção.",
    notRunGoToLimits: "Ir para os limites",
    back: "Voltar",
    advance: "Avançar",
    // D-85: navegação lida da ordem dos passos, e o resumo embaixo de cada um.
    backToHome: "Voltar ao início",
    advancedConstraintsHint:
      "Para estudos com mais de uma etapa: estágios por classe, por processo ou por região de um gráfico, e grupos E/OU entre limites.",
    methodInUse: (label: string) => `Método de classificação: ${label} (em Opções avançadas).`,
    methodFieldHint: "Como os critérios viram uma nota única. Na dúvida, soma ponderada.",
    normalizationHint: "Como cada critério é posto na mesma escala antes de somar.",
    indexBlockTitle: "1. Índice de desempenho",
    criteriaBlockTitle: "2. Critérios e pesos",
    continueToCriteria: "Continuar: critérios e pesos",
    indexLockedReason: "Escolha um índice (ou “Nenhum índice”) e clique em Continuar.",
    noIndexChosen: "Sem índice: a classificação usa só os critérios abaixo.",
    indexChosen: (name: string, maximize: boolean) =>
      `${name} — ${maximize ? "maximizar" : "minimizar"}`,
    criterionHint: "O que entra na nota final. O índice acima também pode ser um critério.",
    directionHint: "Maior é melhor, ou menor é melhor.",
    weightHint: "Quanto este critério pesa na nota.",
    exampleIntro: "Primeira vez? Veja um estudo completo funcionando e depois mude o que quiser.",
    loadExample: "Carregar exemplo: viga leve de bicicleta",
    exampleLoaded:
      "Exemplo carregado: função, índice, critério e três limites. Avance pelos passos ou execute.",
    exampleUndo: "Desfazer",
    draftSaved: "Rascunho salvo neste navegador.",
    draftFound: (when: string) => `Há um rascunho deste assistente, salvo em ${when}.`,
    draftContinue: "Continuar de onde parou",
    draftDiscard: "Descartar",
    exampleUnavailable: (missing: string) =>
      `O exemplo não pôde ser carregado: o catálogo não tem ${missing}. Nada foi alterado.`,
    aiOpen: "Assistente de projeto: descrever em texto (IA)",
    aiClose: "Fechar o assistente de projeto",
    // Uma linha por campo (D-85): o que ele pede, sem virar parágrafo.
    studyNameHint: "Só para você achar o estudo depois. Ex.: Viga de bicicleta.",
    functionTextHint: "O que a peça faz. Ex.: viga em flexão.",
    objectiveTextHint: "O que você quer otimizar. Ex.: mínima massa.",
    freeVariablesHint: "O que o projeto deixa variar, separado por vírgula. Ex.: espessura.",
    myStudies: (n: number) =>
      n === 0 ? "Meus estudos (nenhum salvo)" : n === 1 ? "Meus estudos (1)" : `Meus estudos (${n})`,
    nextStep: (label: string) => `Próximo: ${label}`,
    // D-91: what a phone shows; the full label stays the accessible name.
    nextShort: "Próximo",
    summaryObjective: (index: string | null, criteria: number) =>
      [
        index ? `Índice: ${index}` : null,
        criteria > 0 ? (criteria === 1 ? "1 critério" : `${criteria} critérios`) : null,
      ]
        .filter(Boolean)
        .join(" · "),
    summaryConstraints: (constraints: number, stages: number) =>
      [
        constraints === 1 ? "1 limite" : `${constraints} limites`,
        stages > 1 ? `${stages} estágios` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    summaryResults: (n: number) => (n === 1 ? "1 candidato" : `${n} candidatos`),
    functionTitle: "Descrição do problema",
    studyName: "Nome do estudo",
    functionText: "Função do componente",
    objectiveText: "Objetivo",
    freeVariables: "Variáveis livres (separadas por vírgula)",
    functionHint: "Descreva o que o componente faz e o que se deseja otimizar.",
    constraintsTitle: "Limites",
    constraintsHint:
      "Cada limite elimina candidatos. A contagem restante é recalculada a cada mudança.",
    combinator: "Combinar limites com",
    addConstraint: "Adicionar limite",
    noConstraints: "Nenhum limite — todos os materiais são candidatos.",
    // M6: grupos aninhados de AND/OR. Cada grupo tem seu próprio operador —
    // o rótulo abaixo nomeia esse controle quando ele não é o do grupo-raiz
    // (esse usa `combinator` acima, com o mesmo sentido).
    addGroup: "Adicionar grupo",
    removeGroup: "Remover grupo",
    groupOperatorLabel: "Operador do grupo",
    groupNumber: (n: number) => `Grupo ${n}`,
    emptyGroup: "Grupo vazio — adicione um limite ou um subgrupo.",
    // P0-1: a seleção é uma pilha ordenada de estágios. O padrão continua sendo
    // um único estágio de limites, então quem faz um estudo simples não vê
    // vocabulário novo — os rótulos abaixo só aparecem quando há pilha.
    // P0-3: o universo do resultado. "Universo" é o termo do método, e é o que
    // o relatório também usa — a tela e o documento não podem divergir.
    universeTitle: "Universo do resultado",
    universeHint:
      "O que a seleção devolve. Trocar reinicia os estágios, os critérios e o índice: cada universo tem os seus, e o do outro seria recusado.",
    universeMaterial: "Materiais",
    universeProcess: "Processos",
    // D-84: desde o P0-4 (D-59) processo tem atributo e ranqueia. O que fica de
    // fora é o atributo discreto, que é rótulo e não tem ordem.
    universeProcessNote:
      "Um estudo de processos ranqueia por atributos numéricos (valor ou faixa de capacidade). Atributos discretos são rótulos sem ordem e não entram como critério nem em índice.",
    processIndexNote:
      "Os índices prontos do catálogo são escritos sobre propriedades de material e não se aplicam a processos. Para ranquear por um índice, escreva uma expressão com os atributos numéricos.",
    expressionCheckedOnRun:
      "A expressão é conferida quando você executa a seleção.",
    stagesTitle: "Estágios da seleção",
    stagesHint:
      "Os estágios se aplicam em ordem, e o resultado é a interseção dos habilitados. Desligar um estágio mostra o efeito dele sem apagar o que você escreveu.",
    stageKindLimit: "Limites",
    stageKindTree: "Classes",
    // P0-2: o terceiro tipo. "Processos" e não "Fabricação" porque é o registro
    // que se escolhe, e é como o resto da interface e o relatório o chamam.
    stageKindProcess: "Processos",
    // P0-3: o estágio de travessia num estudo de processos.
    stageKindMaterial: "Materiais",
    // P1-2: o quarto tipo. "Gráfico" e não "Mapa" porque é o gesto que se faz —
    // desenhar no gráfico —, e "Mapa" já nomeia a tela `/app/mapas`.
    stageKindChart: "Gráfico",
    // D-232: o quinto tipo. "Lista" porque é o que ele é — nomeia quem entra,
    // não descreve uma regra —; chega do mapa, do catálogo e do Dimensionar.
    stageKindList: "Lista",
    stageNumber: (n: number, kind: StageKindWord) =>
      `Estágio ${n} (${stageKindWord(kind)})`,
    stageLabel: "Nome do estágio",
    stageLabelPlaceholder: "Opcional — ex.: Só metais leves",
    stageEnabled: "Habilitado",
    stageEnabledHint: "Um estágio desligado não estreita, mas continua salvo.",
    stageAddLimit: "Estágio de limites",
    stageAddTree: "Estágio de classes",
    stageAddProcess: "Estágio de processos",
    stageAddMaterial: "Estágio de materiais",
    stageAddChart: "Estágio de gráfico",
    // D-232: o estágio de lista não tem botão de adicionar: ele nasce de um
    // "Abrir na Seleção" (mapa, catálogo, Dimensionar), que é de onde vêm os ids.
    stageListHint:
      "O estudo fica restrito a estes materiais. A lista diz quem entra; os limites que você acrescentar estreitam a partir dela. Para mudar a lista, volte ao mapa, ao catálogo ou ao Dimensionar.",
    stageListTitle: "Materiais da lista",
    stageListCount: (n: number) => (n === 1 ? "1 material na lista" : `${n} materiais na lista`),
    stageListUnknown: (id: number) => `Material nº ${id} (fora do catálogo que você vê)`,
    stageListRemove: "Tirar da lista",
    stageListEmpty:
      "Nenhum material na lista — este estágio não pode ser executado. Remova-o ou volte ao mapa, ao catálogo ou ao Dimensionar.",
    stageListLoading: "Buscando os nomes dos materiais…",
    stageRemove: "Remover estágio",
    stageDuplicate: (n: number) => `Duplicar o estágio ${n}`,
    stageMoveUp: (n: number) => `Mover o estágio ${n} para cima` ,
    stageMoveDown: (n: number) => `Mover o estágio ${n} para baixo`,
    stageClasses: "Classes selecionadas",
    stageClassesHint: "Segure Ctrl (ou Cmd) para escolher mais de uma.",
    stageIncludeDescendants: "Incluir subclasses",
    stageIncludeDescendantsHint:
      "Marcado, escolher uma classe traz tudo o que está abaixo dela na hierarquia.",
    stageNoClasses:
      "Nenhuma classe escolhida — este estágio não estreita nada.",
    // P0-2. O estágio de processo é a junção entre as duas tabelas: dos
    // processos selecionados para os materiais que eles servem.
    stageProcesses: "Processos selecionados",
    stageProcessClasses: "Famílias de processo",
    stageProcessesHint:
      "Vale qualquer um dos escolhidos. Para exigir dois processos ao mesmo tempo, use dois estágios — a pilha os intersecta.",
    stageIncludeProcessDescendants: "Incluir subfamílias",
    stageIncludeProcessDescendantsHint:
      "Marcado, escolher uma família traz todos os processos abaixo dela.",
    stageNoProcesses:
      "Nenhum processo escolhido — este estágio não estreita nada.",
    // P0-3: o estágio de travessia num estudo de processos.
    stageMaterialClasses: "Classes de material atendidas",
    stageMaterialsHint:
      "Mantém os processos que servem algum material das classes escolhidas. Só pastas: um material não tem identificador de folha aqui.",
    stageNoMaterialClasses:
      "Nenhuma classe de material escolhida — este estágio não estreita nada.",
    stageMaterialWarning:
      "Processo sem material vinculado não passa por este estágio: não se seleciona sobre dado que não se tem.",
    stageProcessWarning:
      "Material sem processo cadastrado não passa por este estágio: não se seleciona sobre dado que não se tem.",
    // P1-2: o estágio de gráfico — a região de um plano como critério.
    stageChartHint:
      "Escolha o plano e desenhe nele: a caixa limita cada eixo, e a linha de índice admite o lado favorável. Sem caixa e sem linha, o estágio ainda exige que o registro possa ser posto neste plano.",
    stageChartAxisX: "Eixo X",
    stageChartAxisY: "Eixo Y",
    stageChartAxisKind: "O eixo é",
    stageChartAxisProperty: "Propriedade",
    stageChartAxisExpression: "Índice",
    stageChartExpression: "Expressão do índice",
    stageChartExpressionPlaceholder: "ex.: sqrt(modulo_young)/densidade",
    stageChartExpressionHint:
      "É aqui que este estágio vai além de um estágio de limites: um limite nomeia uma propriedade cadastrada e não alcança uma combinação delas.",
    stageChartMin: "Mínimo",
    stageChartMax: "Máximo",
    // D-... / ADR 0004: a caixa é lida de um eixo já desenhado em unidade
    // canônica, então não há seletor de unidade — e dizer isso é obrigação,
    // porque o campo de uma restrição, logo acima na mesma tela, tem um.
    stageChartBoundsHint: (unit: string) =>
      `Em ${unit}, a unidade canônica do eixo. Deixe em branco para não limitar esse lado — em branco não é zero.`,
    stageChartBoundsHintPlain:
      "Na unidade canônica do eixo. Deixe em branco para não limitar esse lado — em branco não é zero.",
    stageChartLine: "Linha de índice",
    stageChartLineHint:
      "Admite quem está do lado favorável da linha. A expressão e o nível andam juntos: nível sem expressão não é nível de nada, e expressão sem nível é uma linha sem posição.",
    stageChartLevel: "Nível da linha",
    stageChartGoal: "Lado favorável",
    stageChartGoalMaximize: "Maior é melhor",
    stageChartGoalMinimize: "Menor é melhor",
    stageChartNoAxes:
      "Escolha as duas propriedades (ou escreva as duas expressões) — sem os dois eixos não há plano.",
    stageChartPlottableOnly:
      "Sem caixa e sem linha: este estágio admite todo registro que possa ser desenhado neste plano, e só ele.",
    stageChartWarning:
      "Registro sem um dos dois valores não é desenhado no plano e não passa — mesmo onde a caixa não limita aquele eixo.",
    stageChartInvertedBox: (axis: string) =>
      `O mínimo do eixo ${axis} é maior que o máximo: assim nada passa.`,
    stageChartClearBox: "Limpar caixa",
    stageChartShowMap: "Ver gráfico interativo",
    stageChartHideMap: "Ocultar gráfico interativo",
    stageChartInteractiveHint:
      "Arraste sobre o gráfico para delimitar a região, ou ajuste os campos numéricos de mínimo e máximo.",
    stageChartProcessNoMap:
      "Nenhum mapa é desenhado para o universo de processos: os planos de processo são filtrados numericamente e por expressões.",
    stagePassedAlone: "Admitidos sozinho",
    stageRemaining: "Restantes",
    stageDisabled: "Desligado",
    operatorAnd: "E",
    operatorOr: "OU",
    property: "Propriedade",
    operator: "Operador",
    // Symbols alone name nothing to a screen reader, and "∈ faixa" was a
    // Portuguese string living in a component file.
    operators: {
      gte: "≥ maior ou igual",
      gt: "> maior que",
      lte: "≤ menor ou igual",
      lt: "< menor que",
      between: "∈ dentro da faixa",
      outside: "∉ fora da faixa",
      exists: "tem valor cadastrado",
      not_exists: "não tem valor cadastrado",
      in_class: "∈ pertence à classe",
      not_in_class: "∉ não pertence à classe",
      text_contains: "texto contém",
      // P0-4: set membership over a discrete process attribute. Offered only in
      // a process study — no material property is discrete.
      has_any_label: "∈ tem algum dos rótulos",
      has_no_label: "∉ não tem nenhum dos rótulos",
      // TM2-b (D-105): composição química, só no universo de materiais.
      composition: "composição (alcance da faixa)",
      not_composition: "composição (garantia: NOT)",
      // D-126: nível mínimo aceito numa propriedade ordinal de material.
      level_at_least: "≥ nível mínimo aceito",
    },
    minimumLevel: "Nível mínimo aceito",
    minimumLevelHint: (scale: string) => `Escala, do pior ao melhor: ${scale}.`,
    minimumLevelPickPropertyFirst: "Escolha a propriedade para ver a escala de níveis.",
    selectLevel: "Selecione um nível",
    sentenceLevel: (name: string, level: string) =>
      `${name} é ${level} ou melhor (sem nível cadastrado não passa)`,
    withoutLevelNote: (n: number) => `${n} sem nível cadastrado`,
    ordinalLoadError:
      "Não foi possível carregar as propriedades ordinais; o critério de nível mínimo aceito fica indisponível até recarregar.",
    compositionCondition: "Condição de composição",
    compositionHint:
      "Mesma sintaxe da busca: Cr>=12, C<=0,08, Ni:8-10 ou Fe. Em % em massa.",
    sentenceComposition: (guarantee: boolean, condition: string) =>
      guarantee
        ? `Nenhuma corrida da faixa declarada atende ${condition} (garantia)`
        : `Alguma corrida da faixa declarada atende ${condition} (alcance)`,
    undeterminedNote: (n: number) => `${n} sem o dado de composição`,
    constraintNumber: (n: number) => `Limite ${n}`,
    // D-85: a linha lida como frase, e uma dica por campo na primeira linha.
    operatorSymbols: { gte: "≥", gt: ">", lte: "≤", lt: "<" },
    sentenceLead: "Lê-se:",
    sentenceRange: (name: string, inside: boolean, min: string, max: string) =>
      `${name} ${inside ? "entre" : "fora de"} ${min} e ${max}`,
    sentenceClasses: (inside: boolean, names: string) =>
      `${inside ? "Classe é uma de" : "Classe não é nenhuma de"}: ${names}`,
    sentenceLabels: (name: string, any: boolean, labels: string) =>
      `${name} ${any ? "tem algum de" : "não tem nenhum de"}: ${labels}`,
    sentenceText: (text: string) => `O texto contém “${text}”`,
    propertyHint: "Digite parte do nome para buscar.",
    operatorHint: "Como comparar com o valor.",
    valueHint: "Use vírgula ou ponto. Ex.: 70 ou 2,7.",
    unitHint: "A unidade do valor que você digitou.",
    unitCanonical: (unit: string) => `${unit} (padrão)`,
    selectProperty: "Selecione uma propriedade",
    // P0-4: in a process study the row selects on a process *attribute*, which
    // is a different catalogue — the field is named for what it holds.
    attribute: "Atributo do processo",
    selectAttribute: "Selecione um atributo",
    labels: "Rótulos",
    labelsPickAttributeFirst:
      "Escolha o atributo para ver os rótulos possíveis.",
    selectCriterion: "Selecione um critério",
    autoDirection: "Automática (pela propriedade)",
    value: "Valor",
    valueMin: "Mínimo",
    valueMax: "Máximo",
    unit: "Unidade",
    classes: "Classes",
    text: "Texto",
    remaining: "Candidatos restantes",
    // D-91: the phone's one-line action bar.
    remainingShort: "Restam",
    of: "de",
    counterHint: "Atualizado a cada mudança nos limites.",
    counterPending: "Recalculando…",
    // D-146: o que o leitor de tela fala quando a etapa muda e quando a classificação termina.
    stepTitle: (n: number, total: number, label: string) => `Etapa ${n} de ${total}: ${label}`,
    announceRanked: (n: number) =>
      n === 1 ? "Classificação pronta: 1 candidato." : `Classificação pronta: ${n} candidatos.`,
    announceReady: "Resultado pronto.",
    counterError: "Não foi possível recontar os candidatos.",
    actionBar: "Ações da etapa",
    objectiveTitle: "Índice de desempenho e classificação",
    objectiveHint:
      "Escolha um índice de mérito (opcional) e defina os critérios de classificação com pesos.",
    performanceIndex: "Índice de desempenho",
    noIndex: "Nenhum índice",
    customIndex: "Expressão personalizada",
    expression: "Expressão",
    expressionHint:
      "Monte o índice na calculadora; o servidor confere a fórmula, a dimensão e a unidade. Validar calcula o índice sobre o catálogo.",
    goal: "Objetivo",
    maximize: "Maximizar",
    minimize: "Minimizar",
    dimension: "Dimensão",
    validate: "Validar expressão",
    variablesAvailable: "Variáveis disponíveis",
    rankingTitle: "Critérios de classificação",
    rankingHint:
      "Média ponderada dos critérios. Os pesos somam 1: a tabela abaixo mostra quanto cada um vale na nota.",
    // D-87: o orçamento de pesos, calculado no backend enquanto se digita.
    weights: {
      title: "Pesos dos critérios",
      tableLabel: "Distribuição dos pesos na média ponderada",
      limit: "Limite: 1",
      columnCriterion: "Critério",
      columnWeight: "Peso",
      columnShare: "Participação",
      noCriterion: "Sem critério",
      noWeight: "sem peso",
      noShare: "sem participação",
      totalComplete: (total: string) => `Total ${total} de 1 — fechado.`,
      totalMissing: (total: string, missing: string) =>
        `Total ${total} de 1 — faltam ${missing}.`,
      totalWithBlanks: (total: string) =>
        `Total ${total} de 1 — mas há critério sem peso.`,
      totalExceeds: (total: string, excess: string) =>
        `Total ${total} de 1 — passa do limite em ${excess}.`,
      checking: "Conferindo a soma dos pesos…",
      unavailable:
        "Não foi possível conferir a soma agora. Executar continua liberado: a classificação usa os pesos renormalizados.",
      invalidNumber: "Use um número, como 0,25.",
      issues: {
        missing_key: "Escolha o critério desta linha.",
        missing_weight: "Dê um peso a este critério.",
        zero: "Peso zero tira o critério da nota: remova a linha ou dê um peso.",
        negative: "O peso não pode ser negativo.",
        duplicate_key: "Critério repetido: some os pesos numa linha só.",
        unknown_key: "Este critério não pode ser ranqueado neste estudo.",
        index_missing: "Não há índice escolhido: defina um índice ou troque o critério.",
      },
      suggest: {
        fill_blanks: "Preencher os pesos vazios com o restante",
        spread_remaining: "Distribuir o restante igualmente",
        split_equally: "Dividir igualmente",
        scale_to_limit: "Ajustar ao limite, mantendo a proporção",
      },
      suggestionValues: (values: string) => `Fica: ${values}`,
      undo: "Desfazer",
      applied: "Pesos ajustados.",
      previewTitle: "Prévia da classificação — 5 primeiros",
      previewScore: "Nota",
      previewWholeCatalogue: (n: number) =>
        `Sem limites ainda, a prévia ordena o catálogo inteiro (${n}). Os limites vão reduzir a lista, e as notas podem mudar, porque a normalização é feita sobre quem sobra.`,
      previewConstrained: (candidates: number, initial: number) =>
        `Ordenando os ${candidates} de ${initial} que passam pelos limites atuais.`,
      previewRenormalized:
        "Os pesos ainda não fecham 1: a prévia usa os pesos renormalizados, como a classificação faria.",
      blockedRun: "Os pesos precisam fechar 1 antes de executar.",
      notBlocking: (reason: string) =>
        `${reason} Você pode seguir; o Executar só libera quando a soma fechar 1.`,
      fixWeights: "Corrigir pesos",
    },
    addCriterion: "Adicionar critério",
    useIndexCriterion: "Usar o índice como critério",
    criterion: "Critério",
    direction: "Direção",
    dirMax: "Maior é melhor",
    dirMin: "Menor é melhor",
    weight: "Peso",
    normalization: "Normalização",
    normMinmax: "Min-máx",
    normVector: "Vetorial",
    method: "Método de classificação",
    methodWeightedSum: "Soma ponderada",
    methodTopsis: "TOPSIS",
    methodPromethee: "PROMETHEE II",
    // Por que a normalização some: os dois métodos fixam a própria por
    // dentro (ver o docstring de RankingIn no backend) — mostrá-la como se
    // ainda valesse enganaria quem está montando o estudo.
    methodHint:
      "TOPSIS e PROMETHEE II combinam os critérios de outro jeito e usam normalização própria — a escolha de normalização abaixo só vale para a soma ponderada.",
    run: "Executar seleção",
    running: "Executando…",
    // D-186: o botão dividido. A seta abre o que mais dá para executar.
    runMenu: "Mais opções de execução",
    runLimitsOnly: "Executar só os limites",
    runLimitsOnlyHint: "Mostra quem passa, sem índice nem classificação.",
    // D-186: o funil ao lado do assistente, com a mesma contagem do servidor.
    live: {
      region: "Funil de candidatos",
      title: "Funil de candidatos",
      hint: "Calculado no servidor a cada mudança nos limites.",
      remainOf: (total: number) => `de ${total} continuam`,
      loading: "Contando os candidatos",
      noLimits:
        "Sem limites ainda: o catálogo inteiro continua. Cada limite que você puser aparece aqui, com quantos tira.",
      main: "Etapas do estudo",
    },
    resultsTitle: "Resultados",
    funnel: "Funil de eliminação",
    funnelHint:
      "Cada barra mostra quantos candidatos sobrevivem à etapa, em proporção ao conjunto inicial.",
    initial: "Inicial",
    passed: "Passam",
    eliminated: "eliminados",
    candidates: "Candidatos",
    ranking: "Classificação",
    rank: "#",
    score: "Pontuação",
    indexValue: "Índice",
    indexUndefined: "Índice indefinido",
    contributions: "Contribuições por critério",
    contributionsHint:
      "Quanto cada critério pesou na pontuação. As larguras são a proporção de cada parcela no total.",
    excludedTitle: "Excluídos por dados ausentes",
    excludedHint:
      "Estes materiais não têm valor para todos os critérios e não foram ranqueados.",
    missing: "faltando",
    // D-240: o funil diz quantos; esta lista diz quais, e em que passo caíram.
    whyOutTitle: "Reprovados, um a um",
    whyOutHint:
      "Cada material aparece uma vez, no primeiro passo do funil em que caiu. Quem não tinha o dado está marcado: caiu por falta de valor, não por estar fora do limite.",
    whyOutNone: "Nenhum material foi reprovado: todos passaram pelos limites.",
    whyOutCount: (n: number) => (n === 1 ? "1 material" : `${n} materiais`),
    whyOutMissing: "sem dado",
    whyOutMissingCount: (n: number) => `${n} sem dado`,
    sensitivity: "Análise de sensibilidade",
    sensitivityHint: "Como o 1º colocado muda ao variar os pesos.",
    scenario: "Cenário",
    topMaterial: "1º colocado",
    changed: "mudou",
    unchanged: "estável",
    // The results screen is long; these are the blocks someone jumps between.
    onThisPage: "Nesta página",
    // D-85: o resultado resumido primeiro, o resto em abas.
    resultsTabs: "Seções do resultado",
    tabSummary: "Resumo",
    tabRanking: "Classificação",
    tabExcluded: "Eliminados",
    tabSensitivity: "Sensibilidade",
    tabProvenance: "Origem dos dados",
    top5Title: "Os 5 primeiros",
    winnerEyebrow: "Resultado",
    winnerTitle: (name: string) => `Vencedor: ${name}`,
    winnerTie: (names: string) => `Empate no 1º lugar: ${names}`,
    winnerWeighted: (score: string) => `Maior nota ponderada: ${score} (de 0 a 1).`,
    winnerTopsis: (score: string) => `Mais próximo do ideal pelo TOPSIS: ${score} (de 0 a 1).`,
    winnerPromethee: (score: string) => `Maior fluxo líquido pelo PROMETHEE II: ${score}.`,
    winnerHeaviest: "O que mais pesou na nota:",
    winnerIndexValue: (index: string, value: string) => `${index}: ${value}.`,
    winnerByIndex: (index: string, value: string, maximize: boolean) =>
      `${maximize ? "Maior" : "Menor"} valor de ${index}: ${value}.`,
    winnerPassed: (initial: number, final: number) =>
      `Passou em todos os limites: de ${initial} ${initial === 1 ? "registro" : "registros"}, ${final === 1 ? "sobrou 1" : `sobraram ${final}`}.`,
    winnerNoneTitle: "Nenhum vencedor declarado",
    winnerNone: {
      no_candidates: "Nenhum candidato passou nos limites. Veja na aba Eliminados o que cortou cada um.",
      no_objective:
        "Sem índice nem critério de classificação, a seleção só filtrou: os candidatos estão na aba Classificação, sem ordem.",
      no_defined_index:
        "O índice não pôde ser calculado para nenhum candidato (falta dado). A aba Classificação mostra o motivo de cada um.",
    },
    funnelLine: (initial: number, final: number) =>
      `Funil: ${initial} → ${final}. Detalhes na aba Eliminados.`,
    sensitivityNone:
      "Sem análise de sensibilidade: ela só existe quando há critérios de classificação com peso.",
    provenanceTitle: "Proveniência do resultado",
    provenanceHint:
      "O que gerou exatamente estes números. É o mesmo conteúdo que vai para o relatório exportado.",
    provCombinator: "Combinação dos limites",
    provConstraints: "Etapas de eliminação",
    provIndexExpression: "Expressão do índice",
    provIndexGoal: "Sentido do índice",
    provIndexDimension: "Dimensão do índice",
    provIndexDefined: "Materiais com índice definido",
    provCriteria: "Critérios e pesos",
    provNone: "não usado neste estudo",
    saveStudy: "Salvar estudo",
    saveNeedsName: "Dê um nome ao estudo na etapa Função para poder salvá-lo.",
    // D-269: the export of a result is the saved study's.
    exportNeedsSave: "Para exportar o laudo, salve o estudo (botão “Salvar estudo”, abaixo).",
    saved: "Estudo salvo.",
    savedStudies: "Estudos salvos",
    noStudies: "Nenhum estudo salvo.",
    load: "Abrir",
    delete: "Excluir",
    runSaved: "Executar",
    emptyResults: "Nenhum candidato após os limites.",
    viewOnMap: "Ver candidatos no mapa",
    compareCandidates: "Comparar candidatos",
    // D-270: o estudo segue para as calculadoras com os seus parâmetros na URL.
    continueIn: "Continuar com estes candidatos em",
    continueSolver: "Dimensionar",
    continueCost: "Custo",
    continueEco: "Eco",
    genericError:
      "Não foi possível concluir a operação. Verifique os critérios e tente novamente.",
    validationOk: "Expressão válida.",
    // AHP (Analytic Hierarchy Process): uma forma alternativa de chegar aos
    // pesos dos critérios, por comparação pareada — não um quarto método de
    // ranking (esse continua sendo `method` acima).
    ahp: {
      toggle: "Derivar pesos por comparação pareada (AHP)",
      toggleHint:
        "Em vez de digitar cada peso, compare os critérios dois a dois numa escala de 1 a 9 e deixe o sistema calcular os pesos.",
      title: "Comparação pareada",
      hint: "Para cada par, diga o quanto o critério da linha é mais importante que o da coluna (1 = igualmente importante, 9 = extremamente mais importante). A metade abaixo da diagonal é o recíproco, calculado automaticamente.",
      needsCriteria:
        "Escolha ao menos dois critérios com propriedade definida para usar o AHP.",
      pairLabel: (a: string, b: string) => `${a} em relação a ${b}`,
      computing: "Calculando pesos…",
      consistency: (ratio: string) => `Consistência: ${ratio}`,
      consistencyOk: "ok",
      consistencyBad: "revise os julgamentos",
      // Saaty's fundamental scale: only the odd anchors (1/3/5/7/9) carry a
      // verbal description of their own — 2/4/6/8 are unlabeled compromises
      // between two anchors, so the picker offers these nine points.
      judgmentExtreme: "9 — extremamente mais importante",
      judgmentVeryStrong: "7 — muito fortemente mais importante",
      judgmentStrong: "5 — fortemente mais importante",
      judgmentModerate: "3 — moderadamente mais importante",
      judgmentEqual: "1 — igualmente importante",
      judgmentModerateReverse: "1/3 — moderadamente menos importante",
      judgmentStrongReverse: "1/5 — fortemente menos importante",
      judgmentVeryStrongReverse: "1/7 — muito fortemente menos importante",
      judgmentExtremeReverse: "1/9 — extremamente menos importante",
    },
  },
  // D-252: o painel de "interpretar enunciado" saiu no D-234 (a rota /ai/interpret também);
  // sobraram aqui só os textos da explicação de um estudo e o aviso da busca.
  ai: {
    explain: "Explicar resultado",
    explaining: "Redigindo…",
    explainingWithKnowledge: "Consultando a base de conhecimento…",
    sourcesConsulted: "Fontes consultadas",
    explanationTitle: "Explicação do estudo",
    caveats: "Limites desta leitura",
    explainError: "Não foi possível gerar a explicação.",
    close: "Fechar",
    // D-252: a busca de trechos não conseguiu usar a busca por significado (embeddings
    // fora do ar, cota esgotada ou tempo estourado) e escolheu os trechos só pelas palavras.
    retrievalDegraded:
      "A busca por significado não respondeu desta vez: os trechos de referência foram escolhidos só pelas palavras, e a resposta pode ficar menos precisa.",
  },
  exports: {
    title: "Exportar",
    csv: "CSV",
    xlsx: "XLSX",
    docx: "DOCX",
    pptx: "PPTX",
    html: "HTML para impressão",
    htmlTitle: "Abre em nova aba, pronto para imprimir ou salvar como PDF",
    htmlHint: "Abre em nova aba, para imprimir ou salvar em PDF",
    catalogue: "Exportar catálogo",
    study: "Exportar relatório",
    hint: "O relatório traz o mapa de seleção, restrições, funil, índice, ranking, excluídos por dado ausente, sensibilidade e a proveniência de cada número.",
  },
  // D-104: o cartão de material para CAE, no "Exportar ▾" da ficha.
  cae: {
    menuItem: "Cartão de material para CAE…",
    title: "Cartão de material para CAE",
    description:
      "O arquivo leva só as propriedades cadastradas, convertidas para o sistema de unidades escolhido. O que não está cadastrado é omitido com um comentário — nunca vira zero nem valor padrão.",
    formatLabel: "Formato",
    unitsLabel: "Sistema de unidades",
    unitsHint:
      "O solver não converte unidades: use no modelo o mesmo sistema escolhido aqui.",
    formats: {
      mapdl: "Ansys MAPDL (comandos MP)",
      abaqus: "Abaqus (.inp)",
      nastran: "Nastran (MAT1)",
      lsdyna: "LS-DYNA (*MAT_ELASTIC)",
      matml: "MatML 3.1 (XML aberto)",
    },
    units: {
      "m-kg-s": "SI — m, kg, s, N, Pa, K",
      "mm-t-s": "SI — mm, t, s, N, MPa, K",
      "in-lbf-s": "EUA — in, lbf·s²/in, s, lbf, psi, °F",
    },
    download: "Baixar cartão",
    cancel: "Cancelar",
    refusedTitle: "O cartão não foi gerado",
    errorTitle: "Não foi possível exportar",
    notice:
      "Todo arquivo leva a fonte e a qualidade de cada valor.",
  },
  similar: {
    title: "Materiais semelhantes",
    hint: "Escolha em que aspectos “semelhante” quer dizer. A distância é medida só sobre essas propriedades.",
    basisLabel: "Comparar por",
    basisEmpty: "Escolha ao menos uma propriedade para comparar.",
    search: "Buscar semelhantes",
    loading: "Procurando semelhantes…",
    empty: "Nenhum material pôde ser comparado nesta base.",
    // A distância só é comparável dentro de uma resposta: a escala vem da
    // dispersão daquele conjunto. Dizê-lo evita que o número seja lido como
    // uma medida absoluta.",
    distanceHint:
      "A distância é adimensional e só se compara dentro desta resposta: a escala vem da dispersão deste conjunto.",
    distance: "Distância",
    basisUsed: "Base usada",
    excludedTitle: "Fora desta comparação",
    excludedHint:
      "Sem valor para alguma propriedade da base. Não foram comparados pelo que têm — seria outra pergunta na mesma lista.",
    excludedMissing: "sem",
    degenerateTitle: "Não separaram ninguém",
    degenerateHint:
      "Todos os registros têm o mesmo valor: a propriedade não contribuiu para a distância.",
    linearTitle: "Medidas em escala linear",
    linearHint:
      "Pediam escala logarítmica, mas algum registro tem valor não positivo — e log não existe ali.",
    // Ajustes de proximidade (D-120).
    settingsTitle: "Ajustes de proximidade",
    settingsHint:
      "Peso multiplica a parcela da propriedade na distância. O critério unilateral não penaliza o lado aceito; o outro lado conta inteiro. Registro sem valor continua fora — nunca vale “100%”.",
    weightLabel: (name: string) => `Peso de ${name}`,
    criterionLabel: (name: string) => `Critério de ${name}`,
    weightOption: (weight: string) => `${weight}×`,
    criterionBoth: "Igual (os dois lados contam)",
    criterionAtMost: "100% se igual ou menor",
    criterionAtLeast: "100% se igual ou maior",
    contributionsTitle: "Parcela de cada propriedade",
    satisfiedTag: "100% pelo critério",
    // Tolerância "100% se dentro de ±x%" (D-155).
    toleranceLabel: "Tolerância (± %)",
    toleranceHint:
      "Opcional. Ex.: 10 quer dizer ±10% do valor do material de referência. Quem cai dentro da faixa conta como igual (100%) naquela propriedade. Em branco: sem faixa.",
    toleranceInvalid: "Informe um número maior que 0 e no máximo 100.",
    toleranceTitle: (pct: string) => `Faixa de ±${pct}% em torno da referência`,
    toleranceBand: (low: string, high: string, unit: string) =>
      unit ? `de ${low} a ${high} ${unit}` : `de ${low} a ${high}`,
    toleranceNotApplicable:
      "não se aplica: a escala não tem zero real, e um percentual do valor não quer dizer nada",
    toleranceTableCaption:
      "Quais propriedades de cada material caem dentro da faixa",
    toleranceMaterialHeader: "Material",
    toleranceMatchesHeader: "Na faixa",
    toleranceMatches: (count: number, total: number) => `${count} de ${total}`,
    toleranceInside: "Dentro da faixa",
    toleranceOutside: "Fora da faixa",
    toleranceNoBand: "Sem faixa",
    toleranceSummary: (count: number, total: number) =>
      `Dentro da faixa em ${count} de ${total} propriedades`,
    // Tolerância por propriedade (D-158).
    propertyToleranceLabel: (name: string) => `Tolerância de ${name} (± %)`,
    propertyToleranceHint:
      "Cada propriedade pode ter a sua tolerância, no campo da linha dela: ela vale só para aquela propriedade e passa por cima da geral. Em branco: vale a geral, ou nenhuma faixa se a geral também estiver em branco.",
    propertyToleranceInvalid: (name: string) =>
      `A tolerância de ${name} precisa ser um número maior que 0 e no máximo 100.`,
    toleranceTitlePerProperty: "Faixas por propriedade em torno da referência",
    toleranceBandLabel: (label: string, pct: string) => `${label} (±${pct}%)`,
    toleranceNoneAsked: "Sem tolerância pedida (a diferença conta inteira):",
  },

  solver: {
    title: "Dimensionar",
    subtitle:
      "Escolha o caso de carga, informe os números do projeto e veja quanto a peça pesaria — ou custaria — em cada material.",
    caseStep: "1. O caso de carga",
    caseLabel: "Caso",
    caseHint:
      "Função, limite e objetivo. É essa combinação que determina o índice de desempenho.",
    facetFunction: "Função",
    facetConstraint: "Limite",
    facetObjective: "Objetivo",
    // D-65: o objetivo deixou de ser propriedade do caso e virou escolha de quem
    // lê. A faceta diz os dois, senão afirmaria \"minimizar massa\" numa tela em
    // que o custo está a um seletor de distância.
    facetObjectiveOr: "ou",
    facetFree: "Variável livre",
    facetFixed: "Fixado pelo projeto",
    derivationTitle: "Como o índice sai daí",
    derivationHint:
      "A conta está escrita para poder ser refeita à mão. O índice não é escrito aqui: é lido do catálogo.",
    indexTitle: "Índice que este caso produz",
    // D-65: o mesmo caso responde a dois objetivos porque a troca de ρ por ρ·Cm
    // não mexe no fator estrutural. São duas leituras de uma derivação, e a tela
    // diz isso em vez de oferecer dois casos parecidos.
    costIndexTitle: "E se o objetivo for o custo",
    costIndexHint:
      "Trocando a densidade por densidade × custo por massa, a mesma derivação minimiza o custo de material da peça. A geometria não muda.",
    objectiveLabel: "Objetivo",
    objectiveMass: "Minimizar massa",
    objectiveCost: "Minimizar custo de material",
    objectiveHint:
      "O que a coluna do resultado vai medir. O fator estrutural é o mesmo número nos dois casos — só o índice muda.",
    inputsStep: "2. Os números do projeto",
    inputsHint:
      "Cada valor vai na unidade indicada dentro do campo. Todos precisam ser maiores que zero.",
    supportLabel: "Apoio e carregamento",
    solve: "Dimensionar",
    solving: "Dimensionando…",
    resultStep: "3. O resultado",
    resultEmpty: "Nenhum material pôde ser dimensionado com estes dados.",
    resultIdleTitle: "Nada dimensionado ainda",
    resultIdleHint:
      "Preencha os números do projeto: cada material aparece aqui com a massa (ou o custo) e a seção necessária, e o resultado acompanha o que você digita.",
    blockedVariable: (label: string) => `Informe ${label}, maior que zero.`,
    // D-220: the workbench.
    useExample: "Usar o exemplo",
    exampleHint:
      "Preenche os números do projeto com valores ilustrativos deste caso. Troque-os pelos do seu projeto.",
    methodTitle: "Como se calcula",
    // Fator estrutural: só geometria e carga, igual para todo material do run.
    // Mostrá-lo é o que permite conferir uma massa à mão.
    structuralFactor: "Fator estrutural",
    structuralFactorHint:
      "Só geometria e carga — o mesmo número para todo material desta execução. Resposta = fator estrutural ÷ índice.",
    columnMaterial: "Material",
    columnIndex: "Índice",
    columnObjective: "Massa",
    columnObjectiveCost: "Custo de material",
    columnFree: "Seção necessária",
    // Uma coluna para os dois destinos seguintes do fluxo: o custo e a
    // auditoria ambiental, ambos alimentados pela massa que esta linha acabou
    // de calcular.
    columnNext: "Seguir para",
    excludedTitle: "Fora deste dimensionamento",
    excludedHint:
      "Sem valor para alguma propriedade que o caso exige. Não foram dimensionados por estimativa — ausência não vira zero.",
    unitNote:
      "A unidade de cada resposta é derivada das unidades canônicas, não declarada à mão.",
    // O aviso do custo não é o mesmo aviso: a dimensão sai como massa porque
    // custo por massa é adimensional. Quem lê merece a frase, não a dedução.
    indexRan: "Índice usado nesta execução",
    // D-270: o dimensionamento roda só sobre os materiais escolhidos (bandeja ou
    // candidatos de um estudo). Sem a lista, roda sobre o catálogo inteiro.
    poolTitle: (count: number) =>
      count === 1 ? "Só 1 material neste dimensionamento" : `Só ${count} materiais neste dimensionamento`,
    poolHint:
      "O dimensionamento roda só sobre estes materiais. Tire todos para voltar a dimensionar o catálogo inteiro.",
    poolRemove: (material: string) => `Tirar ${material} do dimensionamento`,
    poolRemoved: (material: string) => `${material} saiu do dimensionamento.`,
    poolMore: (count: number) => `e mais ${count}`,
    poolClear: "Dimensionar o catálogo inteiro",
    poolCleared: "O dimensionamento voltou a rodar sobre o catálogo inteiro.",
    poolUnnamed: (id: number) => `Material nº ${id}`,
    fromStudy: "Veio do resultado da seleção: os candidatos do estudo são os materiais dimensionados.",
    fromStudyCase: "O caso de carga foi escolhido pelo índice do estudo. Informe os números do projeto.",
    fromStudyNoCase:
      "O índice do estudo não é o de nenhum caso de carga do catálogo. Escolha o caso que descreve a peça.",
    // D-216: o esquema do caso e o gráfico do resultado.
    diagram: {
      caption: "Esquema do caso, sem escala: só mostra onde estão o vão, o apoio e a carga.",
      aria: (kind: string, support: string | null) =>
        support ? `Esquema de ${kind}, com apoio ${support}` : `Esquema de ${kind}`,
      kinds: {
        tie: "tirante em tração",
        beam: "viga em flexão",
        plate: "placa em flexão",
        column: "coluna em compressão",
        spring: "mola sob carga",
        shaft: "eixo em torção",
      },
      load: "F",
      torque: "T",
      span: "L",
      width: "b",
    },
    chart: {
      title: "Quanto cada material pesa",
      titleCost: "Quanto cada material custa",
      hint: "Os materiais dimensionados, do melhor ao pior índice. Cada barra é o valor que a tabela traz, sem reescala de dado.",
      figure: "Barras do resultado do dimensionamento",
      columnRank: "Posição",
      columnMaterial: "Material",
      axis: (unit: string) => `Resultado (${unit})`,
      tooltipRank: "Posição",
      tooltipIndex: "Índice",
      tooltipSection: "Seção necessária",
    },
    compareBest: (n: number) => `Comparar os ${n} melhores`,
    // D-232: a Seleção recebe a lista de candidatos como um estágio de lista.
    openCandidatesInSelection: (n: number) => `Abrir os ${n} na Seleção`,
    compareBestHint:
      "Comparar abre os materiais lado a lado. Abrir na Seleção restringe o estudo a eles, e os limites que você acrescentar estreitam a partir da lista.",
    openCandidatesCapped: (max: number) =>
      `A Seleção recebe até ${max} materiais por vez; vão os ${max} primeiros, na ordem do resultado.`,
  },

  cost: {
    title: "Custo da peça",
    subtitle:
      "Quanto custaria fazer esta peça em cada processo que a produz — e quanto disso o lote ainda pode tirar.",
    briefStep: "1. A peça e o lote",
    materialLabel: "Material",
    massLabel: "Massa da peça",
    massHint:
      "A massa acabada. O dimensionamento calcula esta massa para você.",
    // D-220: the mass that came from Dimensionar, and the way there.
    massFromSolver: "Massa calculada no Dimensionar para este material.",
    // D-270: aberto a partir do resultado de uma seleção.
    fromStudy:
      "Veio do resultado da seleção: o primeiro candidato é o material estimado e os seguintes estão na comparação. Informe a massa da peça.",
    massToSolver: "Calcular a massa no Dimensionar",
    unitKg: "kg",
    unitPieces: "peças",
    unitYears: "anos",
    batchLabel: "Peças no lote",
    batchHint: "É o lote que dilui o ferramental — e só ele.",
    assumptionsStep: "2. As premissas da oficina",
    assumptionsHint:
      "Não são fatos do processo: duas fábricas com a mesma prensa amortizam em horizontes diferentes e a mantêm ocupada frações diferentes do ano.",
    writeOffLabel: "Amortização",
    loadFactorLabel: "Fator de carga (0 a 1)",
    loadFactorHint:
      "Fração do tempo disponível em que o equipamento roda de fato.",
    // D-86: recolhidas, mas com cada valor à vista no resumo (D-65).
    assumptionsSummary: (writeOff: string, loadFactor: string) =>
      `Amortização em ${writeOff} anos · fator de carga ${loadFactor}`,
    materialHint: "Digite parte do nome do material.",
    // D-216: até cinco materiais lado a lado, com a mesma peça, lote e premissas.
    compareLabel: "Comparar com outros materiais",
    compareHint: "Até 4 além do primeiro, com a mesma massa, lote e premissas.",
    compareLimit: "Limite de 5 materiais atingido.",
    compareRemove: (name: string) => `Remover ${name} da comparação`,
    compareTitle: "Comparação entre materiais",
    compareCaption:
      "O melhor processo de cada material, como o estimador o classificou. Mesma massa, lote e premissas nos materiais.",
    columnComparedMaterial: "Material comparado",
    columnBestProcess: "Melhor processo",
    columnCompareTotal: "Custo total",
    compareNoProcess: "Sem processo com custo calculado",
    // D-251: the process behind each compared material's curve.
    curveProcessTitle: "Processo de cada curva",
    curveProcessHint:
      "Por padrão a curva é o jeito mais barato em cada lote. Escolha um processo para ver a curva dele, com o ferramental, a taxa e o capital dele.",
    curveProcessCheapest: "Mais barato em cada lote",
    curveProcessLabel: (name: string) => `Processo de ${name}`,
    compareFailed: "Não foi possível estimar",
    blocked: {
      material: "Escolha um material no passo 1.",
      mass: "Informe a massa da peça, maior que zero.",
      batch: "Informe o lote: pelo menos 1 peça.",
      writeOff: "A amortização precisa ser maior que zero (premissas).",
      loadFactor: "O fator de carga vai de 0 a 1, sem incluir o zero (premissas).",
    },
    estimate: "Estimar",
    estimating: "Estimando…",
    resultStep: "3. O custo, termo a termo",
    resultEmpty:
      "Nenhum processo compatível pôde ser precificado com estes dados.",
    resultIdleTitle: "Nada estimado ainda",
    resultIdleHint:
      "Informe a massa da peça e o lote: cada processo compatível aparece aqui com o custo decomposto em material, ferramental, operação e capital, e o resultado acompanha o que você digita.",
    columnProcess: "Processo",
    columnMaterial: "Material",
    columnTooling: "Ferramental",
    columnOverhead: "Operação",
    columnCapital: "Capital",
    columnTotal: "Total",
    // O leitor precisa saber que a soma é conferível e o que cada parcela faz.
    termsHint:
      "Material não se move com o lote — é o piso. Ferramental cai com 1/n. Operação e capital dependem da velocidade, não do lote.",
    uncostedTitle: "Sem estimativa",
    uncostedHint:
      "Faltou dado econômico. Não foram precificados por estimativa — ausência não vira zero, e um ferramental em branco faria o processo parecer o mais barato da lista.",
    fromSolver: "Estimar custo",
  },

  eco: {
    fromSolver: "Auditar",
    // D-270: aberto a partir do resultado de uma seleção.
    fromStudy:
      "Veio do resultado da seleção: os candidatos do estudo já estão escolhidos. Informe a massa da peça e o processo.",
    title: "Auditoria ambiental",
    subtitle:
      "Onde a energia e o CO₂ desta peça realmente vão — material, manufatura, transporte, uso e fim de vida.",
    materialLabel: "Material",
    processLabel: "Processo que faz a peça",
    processHint:
      "Auditar uma peça é auditar fazer a peça: é o processo que diz quanta energia a conformação gasta e quanto material foi preciso comprar.",
    noProcess:
      "Nenhum processo cadastrado faz este material, e sem processo não há auditoria: é o processo que diz quanta energia a conformação gasta e quanto material foi preciso comprar.",
    massLabel: "Massa da peça",
    massHint:
      "A massa acabada. O dimensionamento calcula esta massa para você.",
    recycledLabel: "Teor reciclado (0 a 1)",
    recycledHint:
      "Fração do material comprado que vem de reciclagem. A 0, a figura de reciclagem nem é lida — o que o cálculo precisa depende do enunciado do projeto.",
    transportStep: "2. O transporte",
    transportModeLabel: "Modal",
    transportDistanceLabel: "Distância",
    transportHint:
      "A distância é fato da cadeia de suprimento, não do material: entra como número visível, nunca como constante escondida.",
    useStep: "3. O uso",
    useHint:
      "Os dois modelos não são variantes de um. No estático a massa da peça não entra em lugar nenhum — aliviar a peça não muda esta fase. No móvel ela é fator linear. Os campos do outro modelo são recusados, nunca ignorados.",
    useModelLabel: "Modelo de uso",
    useStatic: "Estático (consome porque funciona)",
    useMobile: "Móvel (consome porque é carregado)",
    powerLabel: "Potência em serviço",
    dutyLabel: "Ciclo de trabalho (0 a 1)",
    dutyHint: "Fração do tempo em que a peça de fato consome.",
    lifeLabel: "Vida em serviço",
    travelLabel: "Distância percorrida na vida",
    intensityLabel: "Intensidade de uso (MJ por kg por km)",
    carbonPerEnergyLabel: "Carbono por energia (kg CO₂/MJ)",
    carbonPerEnergyHint:
      "A rede elétrica para um produto estático, o combustível para um móvel. Sem ela a fase de uso tem energia e não tem carbono — o que é um estado, não um zero.",
    eolLabel: "Fim de vida",
    eolRecycle: "Reciclagem",
    eolLandfill: "Aterro",
    eolIncineration: "Incineração",
    eolHint:
      "Cada rota é paga pelo fator que o próprio material tem cadastrado. Rota sem fator fica indisponível, com o motivo escrito, e nunca vira zero: enterrar uma peça pareceria a coisa mais barata a fazer com ela.",
    eolNoFactor: "sem fator no catálogo",
    noDelta: "Sem diferença: falta o número de um dos lados.",
    // D-121: o produto é uma lista de componentes e de trechos.
    productStep: "1. O produto",
    productHint:
      "Cada componente tem o seu material, processo, massa, teor reciclado e destino. Material, manufatura e fim de vida são somados por componente; transporte e uso leem a massa do produto inteiro.",
    componentLegend: (n: number) => `Componente ${n}`,
    componentNameLabel: "Nome (opcional)",
    componentNameHint: "Ex.: tampa, carcaça, parafusos. Sem nome, vale o do material.",
    unitMassLabel: "Massa de uma unidade (kg)",
    quantityLabel: "Quantidade",
    addComponent: "Adicionar componente",
    removeComponent: (n: number) => `Remover componente ${n}`,
    legsHint:
      "Um trecho por modal: o produto inteiro percorre cada um. A distância é fato da cadeia de suprimento, não do material.",
    legLegend: (n: number) => `Trecho ${n}`,
    addLeg: "Adicionar trecho",
    removeLeg: (n: number) => `Remover trecho ${n}`,
    // D-220: the product and the legs as tables edited in place.
    componentsTable: "Componentes do produto",
    legsTable: "Trechos de transporte",
    colName: "Nome",
    colMaterial: "Material",
    colProcess: "Processo",
    colUnitMass: "Massa de uma unidade",
    colQuantity: "Qtd.",
    colRecycled: "Teor reciclado",
    colRecycledHint: "0 a 1",
    colEol: "Fim de vida",
    colMode: "Modal",
    colDistance: "Distância",
    cellLabel: (column: string, row: string) => `${column}, ${row}`,
    howToFill: "Como preencher",
    componentNamePlaceholder: "Ex.: tampa",
    noProcessShort: "Nenhum processo cadastrado faz este material.",
    unitKg: "kg",
    unitKm: "km",
    unitYears: "anos",
    unitW: "W",
    componentsTitle: "Detalhe por componente",
    legsTitle: "Detalhe por trecho",
    columnComponent: "Componente",
    columnMassBought: "Massa comprada (kg)",
    columnLeg: "Trecho",
    productSummary: (components: number, legs: number) =>
      `${components} ${components === 1 ? "componente" : "componentes"} · ${legs} ${legs === 1 ? "trecho" : "trechos"}`,
    // D-86: os números do uso ficam recolhidos, com cada valor no resumo.",
    materialHint: "Digite parte do nome do material.",
    useSummaryStatic: (life: string, power: string, duty: string, carbon: string) =>
      `Premissas: ${life} anos · ${power} W · ciclo ${duty} · ${carbon} kg CO₂/MJ`,
    useSummaryMobile: (life: string, travel: string, intensity: string, carbon: string) =>
      `Premissas: ${life} anos · ${travel} km · ${intensity} MJ/(kg·km) · ${carbon} kg CO₂/MJ`,
    blocked: {
      process: "Este material não tem processo cadastrado: escolha outro material no passo 1.",
      mode: "Escolha o modal de transporte no passo 2.",
      component: (n: number, reason: string) => `Componente ${n}: ${reason}`,
      leg: (n: number, reason: string) => `Trecho ${n}: ${reason}`,
      quantity: "a quantidade é um inteiro de 1 em diante.",
      mass: "Informe a massa da peça, maior que zero.",
      recycled: "O teor reciclado vai de 0 a 1.",
      duty: "O ciclo de trabalho vai de 0 a 1, sem incluir o zero (premissas).",
      positive: (label: string) => `${label}: informe um valor maior que zero.`,
    },
    modeIndividual: "Individual",
    modeCompare: "Comparar dois materiais",
    compareTitle: "Comparação lado a lado",
    materialA: "Material A",
    materialB: "Material B",
    // D-251: alternatives beyond B, each measured against A.
    alternativeName: (position: number) => `Material ${"ABCD"[position - 1] ?? position}`,
    addAlternative: "Adicionar outra alternativa",
    addAlternativeHint:
      "Até quatro alternativas; a diferença de cada uma é sempre contra o material A.",
    removeAlternative: (name: string) => `Remover ${name}`,
    extrasTitle: "Alternativas além de A e B",
    extraAgainstA: (name: string, material: string) => `${name} — ${material}, contra A`,
    extraTotals: "Totais e diferença contra A",
    extraNoDelta: "sem diferença (um dos totais não foi calculado)",
    lowestEnergy: (names: string) => `Menor energia entre todas: ${names}`,
    lowestCarbon: (names: string) => `Menor carbono entre todas: ${names}`,
    sharedPremises: "Premissas compartilhadas (transporte e uso)",
    deltaEnergy: "Diferença em energia",
    deltaCarbon: "Diferença em carbono",
    winnerEnergy: "Mais eficiente em energia",
    winnerCarbon: "Menor pegada de carbono",
    savingsEnergy: (pct: number) => `Economia de ${pct}% de energia`,
    savingsCarbon: (pct: number) => `Redução de ${pct}% de CO₂`,
    tieEnergy: "Empate em energia",
    tieCarbon: "Empate em carbono",
    compareRun: "Comparar alternativas",
    compareRunning: "Comparando…",
    compareResultStep: "4. Comparativo das fases",
    columnMaterialA: "Material A",
    columnMaterialB: "Material B",
    columnVariation: "Variação (B − A)",
    run: "Auditar",
    running: "Auditando…",
    resultStep: "4. As cinco fases",
    resultIdleTitle: "Nada auditado ainda",
    resultIdleHint:
      "Preencha o produto, o transporte e o uso: as cinco fases aparecem aqui, com a fase que domina a energia e a que domina o carbono, e o resultado acompanha o que você digita.",
    columnPhase: "Fase",
    columnEnergy: "Energia",
    columnCarbon: "Carbono",
    columnDetail: "Como foi calculada",
    totalLabel: "Total",
    // A resposta não é o total: é qual fase domina, porque é nela que esforço
    // de projeto muda alguma coisa.
    dominanceTitle: "Qual fase domina",
    dominanceEnergy: "Em energia",
    dominanceCarbon: "Em carbono",
    dominanceShare: "da soma",
    massBought: "Massa comprada",
    massBoughtHint:
      "Maior que a massa da peça pelo refugo do processo: a fundição fundiu o que não virou peça, e essa energia foi gasta do mesmo jeito.",
    noTotal:
      "Sem total: uma soma sobre quatro das cinco fases não é um total, é uma parcela que parece um.",
  },

  // D-70: a unidade em que o leitor lê.
  units: {
    // D-215: the unit is the control, on the value itself.
    chipLabel: (name: string, unit: string) => `Unidade de ${name}: ${unit}. Trocar a unidade de leitura`,
    chipTitle: (name: string) => `Ler ${name} em`,
    readingNote:
      "Os valores estão na unidade em que cada grandeza se lê. O que a fonte registrou, e a unidade canônica em que o valor é guardado, continuam na proveniência de cada número.",
    canonicalNote: "Unidade canônica:",
    // Uma grandeza sem dimensão não tem unidade para escrever; a palavra diz isso
    // sem usar o traço, que neste app quer dizer "ausente".
    dimensionless: "adimensional",
  },
  battery: {
    title: "Dimensionar bateria",
    subtitle:
      "Dimensionamento determinístico de packs (Ns × Np) e seleção comparativa de químicas eletroquímicas.",
    tabDesign: "Dimensionamento de Pack",
    tabCompare: "Equilíbrio entre químicas",
    tabRagone: "Ragone",
    // D-216: nomes acessíveis das regiões de resultado e da arquitetura Ns × Np.
    architectureAria: (series: number, parallel: number, cells: number) =>
      `Arquitetura do pack: ${series} células em série por ${parallel} ramos em paralelo, ${cells} células no total`,
    designResultAria: "Resultado do dimensionamento do pack",
    compareResultAria: "Resultado da comparação entre químicas",
    ragone: {
      highlightNote: (name: string) => `Química escolhida: ${name}, destacada no gráfico.`,
      highlightBadge: "escolhida",
      title: "Ragone: energia × potência",
      figure: "Gráfico de Ragone",
      description:
        "Energia e potência específicas de cada química, em escala logarítmica. As linhas pontilhadas mostram quanto tempo a célula dura se for descarregada naquela potência (energia = potência × tempo).",
      loading: "Carregando o gráfico de Ragone…",
      error: "Não foi possível carregar o gráfico de Ragone.",
      empty: "Nenhuma química do catálogo tem energia e potência positivas para desenhar.",
      columnChemistry: "Química",
      columnSource: "Fonte",
      tableCaption: "Origem do gráfico de Ragone: valores do catálogo, por química",
      excludedTitle: "Fora do gráfico",
      noSource: "Sem fonte registrada",
      tooltipEnergy: "Energia específica",
      tooltipPower: "Potência específica",
      isoTimeNote: "Linha pontilhada: tempo de descarga",
    },
    archetypesTitle: "Arquétipo de aplicação",
    archetypesHint:
      "Escolha uma aplicação de referência ou configure livremente os requisitos elétricos e mecânicos.",
    customOption: "Personalizado",
    requirementsTitle: "Requisitos de projeto",
    // D-205: a unidade no rótulo, como em Dimensionar ("Comprimento (m)").
    targetVoltage: "Tensão nominal do barramento",
    targetEnergy: "Energia útil requerida",
    targetPower: "Potência de pico requerida",
    dod: "Profundidade de descarga (DoD)",
    cellCapacity: "Capacidade unitária da célula",
    packingFactors: "Fatores de empacotamento",
    massPackingFactor: "Fator mássico (células / pack)",
    volumePackingFactor: "Fator volumétrico (células / pack)",
    costPackingFactor: "Fator de custo das células",
    chemistryTitle: "Química eletroquímica",
    cellSpecs: "Ficha da célula",
    citationLabel: "Citação desta química",
    citationMissing: "Sem citação registrada para esta linha do catálogo.",
    sourceLabel: "Fonte do conjunto (licença registrada)",
    sourceMissing: "Sem fonte registrada.",
    packArchitecture: "Arquitetura elétrica do pack",
    seriesLabel: "Células em série (Ns)",
    parallelLabel: "Ramos em paralelo (Np)",
    totalCellsLabel: "Total de células",
    packVoltageLabel: "Tensão nominal",
    packCapacityLabel: "Capacidade total",
    usableEnergyLabel: "Energia útil",
    grossEnergyLabel: "Energia bruta",
    massBreakdown: "Balanço de massa do pack",
    volumeBreakdown: "Volume e densidade energética",
    cellsMass: "Massa das células",
    overheadMass: "Estrutura, BMS e condutores",
    totalPackMass: "Massa total estimada",
    specificEnergy: "Energia específica do pack",
    energyDensity: "Densidade energética do pack",
    peakPower: "Potência de pico",
    cRate: "Taxa de descarga de pico",
    costBreakdown: "Estimativa de investimento",
    cellCost: "Células",
    overheadCost: "Integração / BMS / Fiação",
    totalCost: "Custo total do pack",
    levelizedCost: "Custo nivelado por ciclo de energia",
    thermalTitle: "Diretrizes térmicas e segurança",
    thermalRunaway: "Início de fuga térmica",
    operatingRange: "Faixa de temperatura de operação",
    summaryTitle: "Análise técnica comparativa",
    podiumTitle: "Destaques de dominância eletroquímica",
    podiumHint:
      "Cada faceta tem o seu vencedor, e eles não coincidem: o menor custo inicial e o menor custo por ciclo são perguntas diferentes, e é a discordância entre elas que decide.",
    podiumMissing: "Sem vencedor para esta faceta nos resultados recebidos.",
    comparisonTableTitle: "Comparativo das químicas para os requisitos",
    // Dinheiro não está em sistema de unidades nenhum (D-65): a moeda é dita
    // em palavras, nunca inferida de um símbolo. O catálogo cota em dólares
    // porque é a moeda da literatura de custo de célula, e a frase diz isso —
    // e diz também que o número não é orçamento.
    currencyNote:
      "Os custos saem do catálogo em dólares dos Estados Unidos (US$), a moeda em que a literatura de custo de célula cota. São ordens de grandeza de comparação entre químicas, não orçamento.",
    lightestBadge: "Mais leve",
    compactBadge: "Mais compacto",
    cheapestBadge: "Menor custo inicial",
    durableBadge: "Maior ciclo de vida",
    levelizedBadge: "Menor custo por ciclo",
    safestBadge: "Mais seguro",
    tableColChem: "Química",
    tableColNsNp: "Ns × Np",
    tableColMass: "Massa do Pack",
    tableColVol: "Volume",
    tableColCost: "Custo Estimado",
    tableColLife: "Ciclos (80% DoD)",
    tableColLevelized: "US$/kWh·ciclo",
    tableColSafety: "Segurança Térmica",
    empty: "O pack aparece aqui assim que os requisitos estiverem completos.",
    loading: "Carregando catálogo eletroquímico…",
    error: "Erro ao processar dimensionamento do pack.",
    // Rótulo térmico ordinal, nunca número (D-69): a tela só traduz.
    safety: {
      BAIXA: "Baixa",
      MODERADA: "Moderada",
      MEDIA: "Média",
      ALTA: "Alta",
      MUITO_ALTA: "Muito alta",
    },
    dodHint: "Fração recomendada: 0,8 a 0,9.",
    cellCapacityHint: "Vazio: formato comercial típico para a escala de energia.",
    massPackingHint: "Massa das células ÷ massa do pack.",
    volumePackingHint: "Volume das células ÷ volume do pack.",
    costPackingHint: "Custo das células ÷ custo do pack.",
    cellVoltage: "Tensão nominal da célula",
    cellSpecificEnergy: "Energia específica da célula",
    cellEnergyDensity: "Densidade energética da célula",
    cellCostPerKwh: "Custo por kWh de célula",
    cellsVolume: "Volume das células",
    volumeOverhead: "Sobrecarga volumétrica",
    totalPackVolume: "Volume total do pack",
    selectedBadge: "Selecionada",
    podiumDetail: {
      mass: (value: string) => `Massa: ${value} kg`,
      volume: (value: string) => `Volume: ${value} L`,
      upfront: (value: string) => `Custo inicial: US$ ${value}`,
      life: (value: string) => `Vida útil: ${value} ciclos`,
      levelized: (value: string) => `Custo nivelado: US$ ${value}/kWh·ciclo`,
      safety: (label: string) => `Estabilidade térmica intrínseca: ${label}`,
    },
    // D-86: premissas recolhidas, com cada valor impresso no resumo (D-69).
    premisesSummary: (capacity: string, mass: string, volume: string, cost: string) =>
      `Premissas do pack: célula ${capacity} · empacotamento — massa ${mass}, volume ${volume}, custo ${cost}`,
    typicalCell: "típica da escala",
    blocked: {
      chemistry: "Escolha uma química.",
      positive: (label: string) => `${label}: informe um valor maior que zero.`,
      fraction: (label: string) => `${label}: vai de 0 a 1, sem incluir o zero.`,
      capacity:
        "Capacidade da célula: deixe em branco ou informe um valor maior que zero (premissas).",
    },
  },
  synthesis: {
    title: "Sintetizar material",
    subtitle:
      "Um compósito, uma espuma ou um painel sanduíche calculados a partir de materiais do catálogo. O registro é seu, fica declarado como sintetizado, e cada valor carrega a lei que o produziu.",
    // O que separa valor calculado de valor inventado, dito antes de qualquer
    // campo: é a frase que justifica a tela inteira existir (princípio 1).
    principle:
      "Nada aqui é inventado: cada número sai de uma lei aplicada a valores catalogados, e a lei vem escrita ao lado dele. Onde não existe lei honesta, a propriedade simplesmente não é sintetizada — e o motivo aparece.",
    kindStep: "1. O tipo de síntese",
    kindLabel: "Tipo",
    kindComposite: "Compósito de dois constituintes",
    kindFoam: "Espuma de um sólido",
    kindPanel: "Painel sanduíche",
    // D-220: one line per kind, under its drawing; the full note is one click away.
    kindLineComposite: "Fibras ou partículas de um material dentro de outro.",
    kindLineFoam: "Um sólido com células de ar, mais leve e menos rígido.",
    kindLinePanel: "Duas faces finas e rígidas sobre um núcleo leve.",
    kindNoteTitle: "Sobre este tipo",
    recipeStep: "2. A receita",
    parentALabel: "Primeiro constituinte",
    parentASolidLabel: "Sólido",
    parentBLabel: "Segundo constituinte",
    fractionLabel: "Fração volumétrica do primeiro (0 a 1)",
    fractionHint:
      "Fração em volume, não em massa. O que é grandeza por unidade de massa — custo, energia incorporada — é convertido para fração mássica usando as duas densidades.",
    densityLabel: "Densidade relativa (0 a 1)",
    densityHint:
      "Densidade da espuma dividida pela do sólido. Em 1 a espuma é o próprio sólido.",
    faceLabel: "Face",
    coreLabel: "Núcleo",
    faceThicknessLabel: "Espessura de cada face",
    coreThicknessLabel: "Espessura do núcleo",
    // A unidade não é pedida de propósito: toda regra do painel lê só a razão
    // entre as duas espessuras, e inventar uma unidade sugeriria que o valor
    // absoluto muda alguma coisa.",
    thicknessHint:
      "As duas na mesma unidade — qual unidade é não importa, porque só a razão entre elas decide. Dobrar as duas não muda nem a densidade nem o módulo do painel.",
    identityStep: "3. A identidade do registro",
    nameLabel: "Nome",
    nameHint: "É como o registro vai aparecer no seu catálogo.",
    classLabel: "Classe",
    classHint:
      "Exigida e não herdada: a ferramenta não sabe se uma espuma de alumínio é metal ou espuma metálica para quem está catalogando, e tudo que lê por classe precisa que alguém tenha decidido.",
    descriptionLabel: "Descrição (opcional)",
    preview: "Ver o que sairia",
    previewing: "Calculando…",
    save: "Gravar registro",
    saving: "Gravando…",
    // D-205: o resultado fica ao lado da receita; numerado, lia-se "2" ao lado de "4".
    previewStep: "O que sairia",
    previewEmpty:
      "Esta receita não produziu valor nenhum com os dados que os pais têm.",
    // Nome provisório da prévia: a API exige nome no corpo, a prévia não
    // grava nada, e o leitor ainda não chegou ao passo em que dá nome.",
    previewName: "Prévia sem nome",
    previewIdleTitle: "Nada calculado ainda",
    previewIdleHint:
      "Monte a receita: cada valor calculado aparece aqui com a lei que o produziu, e o que o registro não vai ter aparece com o motivo. O resultado acompanha o que você digita.",
    columnProperty: "Propriedade",
    columnValue: "Valor",
    columnRule: "Lei",
    columnQuality: "Qualidade",
    // A base da lei é impressa junto do valor porque \"conservação de massa\" e
    // \"ajuste empírico\" não são a mesma afirmação sobre o número.
    skippedTitle: "O que este registro não vai ter",
    skippedHint:
      "Duas razões diferentes convivem aqui: o constituinte não tem o dado, ou esta propriedade não tem lei honesta para este tipo de síntese.",
    savedTitle: "Registro gravado",
    savedHint:
      "Ele é seu, fica declarado como sintetizado e já aparece no catálogo.",
    openRecord: "Abrir a ficha",
    parentsLabel: "Constituintes",
    materialHint: "Digite parte do nome do material.",
    // D-86: um botão desabilitado diz por quê.
    blocked: {
      parentA: "Escolha o primeiro constituinte.",
      parentB: "Escolha um segundo constituinte, diferente do primeiro.",
      fraction: "A fração volumétrica fica entre 0 e 1, sem incluir os extremos.",
      density: "A densidade relativa fica entre 0 e 1, sem incluir os extremos.",
      thickness: "Informe as duas espessuras, maiores que zero.",
      class: "Escolha a classe do registro.",
      name: "Dê um nome ao registro.",
    },
    // D-144: varredura de família — um índice ao longo da receita.
    sweep: {
      title: "Varrer uma família",
      description:
        "Veja como um índice de desempenho anda quando a receita anda: a razão núcleo/face de um painel ou a fração de um compósito. Nada é gravado.",
      unavailable:
        "A varredura vale para o compósito e para o painel sanduíche. Escolha um desses dois tipos acima.",
      indexLabel: "Índice de desempenho",
      indexHint: "Quanto maior (ou menor) o índice, melhor o material para o objetivo dele.",
      indexLoading: "Carregando os índices…",
      indexEmpty: "Nenhum índice de desempenho cadastrado.",
      indexError: "Não foi possível carregar os índices de desempenho.",
      startLabel: "Início",
      stopLabel: "Fim",
      stepsLabel: "Passos",
      stepsHint: "De 2 a 50 pontos.",
      spacingLabel: "Espaçamento",
      spacingLinear: "Linear (passos iguais)",
      spacingLog: "Logarítmico (razões iguais)",
      variableComposite: "Fração volumétrica do primeiro constituinte (entre 0 e 1, sem incluir os extremos)",
      variablePanel: "Razão entre a espessura do núcleo e a de cada face (c/t)",
      run: "Varrer",
      running: "Varrendo…",
      idleTitle: "Nada varrido ainda",
      idleHint:
        "Escolha o índice e a faixa e peça a varredura: a linha mostra o índice em cada passo, e os passos sem índice aparecem com o motivo.",
      emptyTitle: "Nenhum passo teve índice",
      emptyHint: "Veja abaixo por que cada passo ficou de fora.",
      errorTitle: "Não foi possível varrer",
      // 422: o servidor devolve a mensagem do esquema em inglês; a frase fixa
      // diz o que fazer, e o detalhe vem depois, se houver.
      error422: "Algum valor está fora do que a varredura aceita. Confira início, fim e passos.",
      error400: "A varredura foi recusada",
      error404: "Um dos materiais não está mais disponível para você.",
      errorGeneric: "A varredura falhou.",
      blocked: {
        parents: "Escolha dois materiais diferentes na receita acima.",
        index: "Escolha um índice de desempenho.",
        range: "O início precisa ser positivo e menor que o fim.",
        fraction: "Numa fração, o fim fica abaixo de 1.",
        steps: "Use de 2 a 50 passos.",
      },
      parents: "Materiais",
      chart: {
        figure: "Varredura de família",
        title: (index: string) => `${index} ao longo da família`,
        yAxis: (name: string, dimension: string) =>
          dimension && dimension !== "dimensionless" ? `${name} (${dimension})` : name,
        figureLabel: (index: string, variable: string) =>
          `Linha de ${index} contra ${variable}`,
        band: "Faixa Reuss–Voigt: do menor ao maior valor possível do índice, sem média",
        // D-219: a legenda diz o que cada marca do gráfico é.
        legendTitle: "Legenda",
        legendLine: (index: string) => `Linha: ${index} em cada passo calculado`,
        legendPoint: "Ponto: um passo da varredura, com o índice calculado pela API",
        legendBreak: "Linha interrompida: passo sem índice (nunca ligado nem lido como zero)",
        tableCaption: (index: string) => `Origem da varredura: ${index} em cada passo`,
        columnStep: "Passo",
        columnIndex: "Índice",
        columnStatus: "Situação",
        calculated: (quality: string) => `Calculado (${quality})`,
        withoutIndex: (reason: string) => `Sem índice: ${reason}`,
        skippedTitle: "Passos sem índice",
        skippedHint: "O índice não foi calculado nestes passos, e o motivo está escrito.",
        absentTitle: "Propriedades que nenhum passo tem",
        pointLabel: (position: number) => `Passo ${position}`,
      },
    },
  },

  myRecords: {
    title: "Meus registros",
    subtitle:
      "O que você marcou, o que abriu por último e o que cadastrou para si.",
    favorites: "Favoritos",
    favoritesEmpty: "Nenhum registro favoritado ainda.",
    favoritesHint:
      "A estrela na ficha de um material ou processo traz o registro para cá.",
    recents: "Abertos recentemente",
    recentsEmpty: "Nenhum registro aberto ainda nesta conta.",
    recentsHint:
      "Os últimos 20 registros que você abriu, do mais recente ao mais antigo.",
    ownRecords: "Registros próprios",
    // D-232b (F6): the page as a base with views, and the two ways to a record of one's own.
    views: "Visões",
    viewAll: "Todos",
    viewFavorites: "Favoritos",
    viewRecents: "Recentes",
    viewOwn: "Registros próprios",
    newMaterial: "Novo material",
    synthesize: "Sintetizar",
    ownRecordsEmpty: "Você ainda não cadastrou nenhum registro próprio.",
    ownRecordsHint:
      "Um registro próprio é seu: entra nas suas seleções, mapas e documentos, e ninguém mais o enxerga.",
    ownBadge: "Registro próprio",
    // A afirmação que o documento também faz, e pelo mesmo motivo: o valor foi
    // cadastrado por quem o cadastrou, mas não passou pela revisão de fonte e
    // licença do catálogo compartilhado.
    ownNotice:
      "Registros próprios não passaram pela revisão de fonte e licença do catálogo compartilhado.",
    addFavorite: "Favoritar",
    removeFavorite: "Desfavoritar",
    favorited: "Favoritado",
    universeMaterial: "Material",
    universeProcess: "Processo",
    // D-219: filtros, busca e ações em lote.
    search: "Buscar nos seus registros",
    searchHint: "Pelo nome ou pela classe, sem diferenciar acento.",
    filterClass: "Classe",
    filterKind: "Tipo",
    kindMaterial: "Materiais",
    kindProcess: "Processos",
    noMatch: "Nenhum registro bate com a busca e os filtros.",
    count: (n: number) => (n === 1 ? "1 registro" : `${n} registros`),
    selectRow: (name: string) => `Selecionar ${name}`,
    selected: (n: number) => (n === 1 ? "1 selecionado" : `${n} selecionados`),
    clearSelection: "Limpar seleção",
    compareSelected: "Comparar materiais",
    compareNeedTwo: "Selecione ao menos 2 materiais para comparar.",
    unfavoriteSelected: "Desfavoritar selecionados",
    confirmTitle: (n: number) =>
      n === 1 ? "Desfavoritar 1 registro?" : `Desfavoritar ${n} registros?`,
    confirmMessage:
      "Eles saem dos favoritos; os registros em si continuam no catálogo. Dá para desfazer logo depois.",
    unfavorited: (n: number) => (n === 1 ? "1 favorito removido" : `${n} favoritos removidos`),
  },

  // D-92: Cadernos — fontes do aluno, conversa citada, notas e Estúdio.
  // D-258: the tray is what the reader is carrying. Names and commands only; it holds no number.
  tray: {
    title: "Bandeja",
    open: (n: number) => (n === 0 ? "Bandeja, vazia" : n === 1 ? "Bandeja, 1 item" : `Bandeja, ${n} itens`),
    hint: "O que você separou para o trabalho: materiais, fixações e ferramentas. Fica guardado na sua conta.",
    loading: "Carregando a bandeja",
    error: "Não foi possível carregar a bandeja.",
    writeError: "Não foi possível mudar a bandeja.",
    empty: "A bandeja está vazia.",
    emptyHint:
      "Arraste um envelope de uma gaveta do Catálogo, ou use “Levar para a bandeja” numa ficha de material ou de processo.",
    compartments: { material: "Materiais", fixacao: "Fixações", ferramenta: "Ferramentas" },
    compartmentEmpty: {
      material: "Nenhum material separado.",
      fixacao: "Nenhuma fixação separada. Um material vira fixação pelo menu dele.",
      ferramenta: "Nenhum processo nem calculadora.",
    },
    itemMenu: (name: string) => `Ações de ${name} na bandeja`,
    moveTo: (compartment: string) => `Mover para ${compartment}`,
    remove: "Tirar da bandeja",
    removed: (name: string) => `${name} saiu da bandeja.`,
    unavailable: "Não está mais disponível no catálogo.",
    clear: "Esvaziar a bandeja",
    cleared: "Bandeja esvaziada.",
    compare: "Comparar os materiais",
    addTool: "Acrescentar ferramenta",
    addToolEmpty: "Todas as calculadoras já estão na bandeja.",
    take: "Levar para a bandeja",
    takeNamed: (name: string) => `Levar ${name} para a bandeja`,
    takeMany: (n: number) => (n === 1 ? "Levar 1 para a bandeja" : `Levar ${n} para a bandeja`),
    taken: (name: string) => `${name} foi para a bandeja.`,
    takenMany: (n: number) => (n === 1 ? "1 item foi para a bandeja." : `${n} itens foram para a bandeja.`),
    already: (name: string) => `${name} já está na bandeja.`,
    inTray: "Na bandeja",
    show: "Abrir a bandeja",
    dropHere: "Solte aqui para levar à bandeja",
    // On a project page: the tray's materials, at hand over the parts.
    stripTitle: "Da bandeja",
    stripHint: "Arraste um material para uma peça, ou use o menu da peça.",
    useInPart: (material: string) => `Usar ${material}, da bandeja`,
    usedInPart: (material: string, part: string) => `${material} agora é o material de ${part}.`,
    // D-259, the bench: the same strip on the map, the comparison and the calculators.
    takeTo: { map: "Ver no mapa", compare: "Abrir no comparador", cost: "Estimar o custo", eco: "Auditar no Eco" },
    bench: {
      mapHint: "Arraste um material para o mapa, ou use o botão dele, para destacá-lo.",
      mapProcessHint: "O mapa está em processos: os materiais da bandeja valem no mapa de materiais.",
      highlight: "Destacar",
      highlightNamed: (material: string) => `Destacar ${material} no mapa`,
      highlighted: (material: string) => `${material} está em destaque no mapa.`,
      unhighlighted: (material: string) => `${material} saiu do destaque.`,
      compareHint: "Arraste um material para a barra abaixo, ou use o botão dele.",
      compare: "Comparar",
      compareNamed: (material: string) => `Acrescentar ${material} à comparação`,
      compared: (material: string) => `${material} entrou na comparação.`,
      alreadyCompared: "Já está na comparação.",
      compareFull: "A comparação está cheia.",
      costHint: "Arraste um material para o material da peça, ou use os botões dele.",
      costMain: "Estimar",
      costMainNamed: (material: string) => `Estimar o custo de ${material}`,
      costMainDone: (material: string) => `${material} agora é o material da estimativa.`,
      costOther: "Comparar",
      costOtherNamed: (material: string) => `Comparar o custo com ${material}`,
      costOtherDone: (material: string) => `${material} entrou na comparação de custo.`,
      costIsMain: "Já é o material da estimativa.",
      ecoProductHint: "Arraste um material para o produto, ou use o botão dele, para acrescentar um componente.",
      ecoAdd: "Acrescentar",
      ecoAddNamed: (material: string) => `Acrescentar ${material} ao produto`,
      ecoAdded: (material: string) => `${material} entrou no produto como componente.`,
      ecoSidesHint: "Arraste um material para uma alternativa, ou use os botões dele.",
      ecoSideNamed: (material: string, side: string) => `Usar ${material} na alternativa ${side}`,
      ecoSideDone: (material: string, side: string) => `${material} agora é o material da alternativa ${side}.`,
      // D-270: Dimensionar recebe a bandeja.
      solverHint: "Arraste um material para o dimensionamento, ou use o botão dele, para dimensionar só os escolhidos.",
      solverAdd: "Incluir",
      solverAddNamed: (material: string) => `Incluir ${material} no dimensionamento`,
      solverAdded: (material: string) => `${material} entrou no dimensionamento.`,
      solverFull: "A lista do dimensionamento está cheia.",
    },
  },
  // D-257: a project is a thing being designed, as a list of parts. Every number on these screens
  // is the server's; the words here only name them.
  projects: {
    title: "Projetos",
    description:
      "Um projeto é o que você está fazendo, peça por peça: a mesa é o tampo, as pernas e os pregos. Cada peça tem a sua seleção e o seu material.",
    privateNote: "Só você vê os seus projetos.",
    loading: "Carregando os projetos",
    error: "Não foi possível carregar os projetos.",
    empty: "Nenhum projeto ainda",
    emptyHint: "Dê um nome ao que você quer fazer e comece pela primeira peça.",
    newLabel: "Nome do novo projeto",
    newPlaceholder: "Ex.: Mesa de jantar",
    create: "Criar projeto",
    creating: "Criando…",
    createError: "Não foi possível criar o projeto.",
    listLabel: "Seus projetos",
    progress: (chosen: number, total: number) =>
      total === 0
        ? "Sem peças ainda"
        : `${chosen} de ${total} ${total === 1 ? "peça" : "peças"} com material`,
    changed: (date: string) => `Alterado em ${date}`,
    // The project's own page.
    back: "Projetos",
    titleLabel: "Nome do projeto",
    notFound: "Projeto não encontrado",
    notFoundHint: "Ele pode ter sido excluído, ou o endereço está errado.",
    loadingOne: "Carregando o projeto",
    errorOne: "Não foi possível carregar o projeto.",
    saveError: "Não foi possível salvar a mudança.",
    descriptionLabel: "Descrição",
    descriptionPlaceholder: "Para que serve, medidas gerais, o que não pode faltar.",
    delete: "Excluir projeto",
    deleteTitle: (name: string) => `Excluir o projeto ${name}?`,
    deleteBody: "As peças do projeto são excluídas com ele. Os estudos e os materiais continuam onde estão.",
    deleted: (name: string) => `Projeto ${name} excluído.`,
    parts: "Peças",
    partsHint:
      "Cada peça é uma decisão: o que ela é, quantas são, quanto pesa cada uma e de que material é feita. O material vem do catálogo; a massa é você quem informa.",
    partsEmpty: "Nenhuma peça ainda. Comece pela que mais pesa na decisão.",
    partRegion: (name: string) => `Peça ${name}`,
    partName: "Nome da peça",
    partNamePlaceholder: "Ex.: Tampo",
    role: "Papel",
    roles: {
      estrutural: "Estrutural",
      fixacao: "Fixação",
      acabamento: "Acabamento",
      outro: "Outro",
    },
    quantity: "Quantidade",
    unitMass: "Massa de cada uma",
    unitMassHint: "Em quilogramas. Em branco: não informada.",
    material: "Material",
    materialHint: "Escolha no catálogo. Em branco: ainda não escolhido.",
    materialNone: "Sem material escolhido",
    materialGone: "O material escolhido não está mais disponível no catálogo. Escolha outro.",
    materialSheet: (name: string) => `Abrir a ficha de ${name}`,
    clearMaterial: "Tirar o material",
    study: "Estudo de seleção",
    studyHint: "O estudo que decide o material desta peça.",
    studyNone: "Nenhum",
    openStudy: (name: string) => `Abrir o estudo ${name}`,
    newStudy: "Nova seleção para esta peça",
    partMenu: (name: string) => `Ações da peça ${name}`,
    removePart: "Remover a peça",
    partRemoved: (name: string) => `Peça ${name} removida.`,
    partAdded: (name: string) => `Peça ${name} acrescentada.`,
    addPart: "Acrescentar peça",
    adding: "Acrescentando…",
    figures: (name: string) => `Somas da peça ${name}`,
    quantities: {
      mass: "Massa",
      material_cost: "Custo do material",
      embodied_energy: "Energia incorporada",
      carbon: "CO₂ da produção",
    },
    // D-260: the trial. Every verdict and sentence is the server's; these only name the screen.
    trial: {
      title: "Ensaio",
      hint: "Confere o material de cada peça contra os limites do estudo ligado a ela e contra o caso de carga dela.",
      empty: "Acrescente uma peça para poder ensaiar.",
      run: "Ensaiar o projeto",
      again: "Ensaiar de novo",
      running: "Ensaiando o projeto",
      error: "Não foi possível ensaiar o projeto.",
      result: "Resultado do ensaio",
      partsLabel: "Ensaio por peça",
      requirementsOf: (part: string) => `Requisitos de ${part}`,
      with: (material: string) => `com ${material}`,
      against: (study: string) => `contra “${study}”`,
      openStudy: (study: string) => `Abrir o estudo ${study}`,
      announce: (verdict: string, summary: string) => `${verdict}. ${summary}`,
      // D-261: a load case. The two masses are the server's; these only place them in a sentence.
      minimum: (value: string) => `Massa mínima: ${value}`,
      declared: (value: string) => `massa informada: ${value}`,
      minimumUnknown: "Massa mínima: não foi possível calcular",
      declaredUnknown: "massa informada: não informada",
    },
    // D-263: the project's report. The document is the server's; these only name the ways to get it.
    report: {
      open: "Abrir o laudo do projeto",
      hint: "As peças, a soma e o ensaio num documento para imprimir ou enviar. Não é guardado: traz o catálogo como está agora.",
      menu: {
        html: "Laudo do projeto (imprimir)",
        xlsx: "Laudo em planilha (XLSX)",
        csv: "Laudo em CSV",
        docx: "Laudo em Word (DOCX)",
      },
    },
    // D-261: the load a part has to carry, declared on the part.
    load: {
      title: "Caso de carga",
      none: "Nenhum caso de carga declarado.",
      declare: "Declarar caso de carga",
      change: "Alterar",
      remove: "Remover caso de carga",
      removed: (part: string) => `${part} não tem mais caso de carga.`,
      saved: (part: string) => `Caso de carga de ${part} salvo.`,
      formOf: (part: string) => `Caso de carga de ${part}`,
      caseLabel: "Caso",
      caseHint: "Os mesmos casos do Dimensionar. A peça passa no ensaio se a massa informada chega à mínima.",
      support: "Condição de apoio",
      save: "Salvar caso",
      cancel: "Cancelar",
      loading: "Carregando os casos de carga",
      error: "Não foi possível carregar os casos de carga.",
      invalid: (label: string) => `${label} precisa ser um número maior que zero.`,
      unavailable: "Este caso não existe mais no Dimensionar. Escolha outro ou remova.",
      valuesOf: (part: string) => `Medidas do caso de carga de ${part}`,
    },
    totals: "Soma do projeto",
    totalsEmpty: "Acrescente uma peça para ver a soma.",
    noTotal: (n: number, names: string) =>
      n === 1 ? `Sem total: falta dado em ${names}.` : `Sem total: falta dado em ${n} peças (${names}).`,
    partialSum: (value: string, n: number) =>
      n === 1 ? `Soma parcial, de 1 peça: ${value}.` : `Soma parcial, de ${n} peças: ${value}.`,
    noPartial: "Nenhuma peça tem este dado.",
    qualityOf: (label: string) => `Valor do catálogo: ${label.toLowerCase()}`,
  },
  notebooks: {
    title: "Cadernos",
    description:
      "Traga suas fontes — apostilas, artigos, fichas e estudos — e converse com elas. Toda resposta cita o trecho de onde veio.",
    create: "Criar caderno",
    creating: "Criando…",
    // D-235b: ready-made notebooks.
    fromTemplate: "Criar a partir de um modelo",
    templateHint: (description: string, notes: string[]) =>
      notes.length > 0 ? `${description} Já vem com: ${notes.join(", ")}.` : description,
    listLabel: "Seus cadernos",
    emptyTitle: "Nenhum caderno ainda",
    emptyDescription:
      "Crie um caderno e adicione as fontes da sua disciplina para perguntar sobre elas.",
    sourceCount: (n: number) => (n === 1 ? "1 fonte" : `${n} fontes`),
    updated: (date: string) => `atualizado em ${date}`,
    privateNote: "Só você vê os seus cadernos.",
    back: "Todos os cadernos",
    titleLabel: "Título do caderno",
    settings: "Configurar conversa",
    remove: "Excluir caderno",
    cardMenu: (title: string) => `Ações de “${title}”`,
    rename: "Renomear",
    // D-218: duplicar, arquivar, endereço da aba, abrir a fonte no trecho.
    duplicate: "Duplicar",
    open: "Abrir",
    duplicating: "Duplicando…",
    duplicated: (title: string) => `Caderno “${title}” criado como cópia.`,
    archive: "Arquivar",
    unarchive: "Desarquivar",
    archived: (title: string) => `Caderno “${title}” arquivado.`,
    unarchived: (title: string) => `Caderno “${title}” de volta à lista.`,
    archivedBanner:
      "Este caderno está arquivado: sai da lista principal, mas nada foi apagado.",
    // D-235b: o aviso do provedor é um chip no cabeçalho; o texto inteiro abre nele.
    providerSimulated: "Provedor simulado",
    providerExternal: "Provedor externo",
    providerAbout: "Sobre o provedor de IA",
    listViews: "Cadernos mostrados",
    viewActive: "Ativos",
    viewArchived: "Arquivados",
    archivedEmptyTitle: "Nenhum caderno arquivado",
    archivedEmptyDescription:
      "Os cadernos que você arquivar ficam aqui, com as fontes e a conversa de sempre.",
    notebookActions: "Ações do caderno",
    renameTitle: "Renomear caderno",
    saveTitle: "Salvar",
    loadingNotebook: "Carregando o caderno",
    openAtPassage: "Abrir a fonte no trecho",
    openAtPassageLabel: (title: string) => `Abrir “${title}” no trecho citado`,
    resizePanel: (panel: string) => `Redimensionar ${panel}`,
    cancel: "Cancelar",
    panelTabs: "Painéis do caderno",
    panels: { sources: "Fontes", chat: "Conversa", studio: "Estúdio" },
    collapse: (panel: string) => `Recolher ${panel}`,
    expand: (panel: string) => `Expandir ${panel}`,

    // Fontes
    addSources: "Adicionar fontes",
    selectAll: "Selecionar tudo",
    noSources:
      "Nenhuma fonte ainda. Adicione um arquivo, cole um texto ou traga uma ficha do catálogo.",
    sourceKinds: {
      arquivo: "Arquivo",
      texto: "Texto colado",
      ficha: "Ficha de material",
      estudo: "Estudo de seleção",
      site: "Site",
      youtube: "YouTube",
      artigo: "Artigo",
      wikipedia: "Wikipédia",
    } as Record<string, string>,
    sourceSize: (chars: number, pages: number | null) =>
      pages ? `${pages} ${pages === 1 ? "página" : "páginas"}` : `${chars.toLocaleString("pt-BR")} caracteres`,
    truncated: "cortada no limite por fonte",
    useSource: (title: string) => `Usar “${title}” nas respostas`,
    openSource: (title: string) => `Ler a fonte “${title}”`,
    removeSource: (title: string) => `Remover a fonte “${title}”`,
    sourceLimit: (n: number, max: number) => `${n} de ${max} fontes`,
    readerTitle: "Fonte",

    // D-97: fontes externas — link, vídeo e pesquisa.
    link: {
      tab: "Página da web",
      title: "Página da web",
      urlLabel: "Endereço",
      urlHint:
        "O endereço de uma página pública ou de um vídeo do YouTube. O servidor lê a página uma vez e guarda só o texto.",
      urlPlaceholder: "https://…",
      addSite: "Adicionar site",
      adding: "Lendo a página…",
      youtubeDetected: "Vídeo do YouTube: o texto da fonte é a transcrição.",
      pasteTranscript: "Colar a transcrição",
      transcriptLabel: "Transcrição",
      transcriptHint:
        "O YouTube não deixa um servidor buscar a transcrição. No vídeo, abra a descrição, clique em “Mostrar transcrição”, copie o texto e cole aqui — as marcações de tempo são removidas.",
      addVideo: "Adicionar vídeo",
      addingVideo: "Adicionando o vídeo…",
      videoTitle: (title: string) => `Vídeo: “${title}”`,
    },
    search: {
      label: "Pesquisar novas fontes",
      providersLabel: "Onde pesquisar",
      providers: {
        openalex: "Artigos",
        wikipedia: "Wikipédia",
        web: "Web",
      } as Record<string, string>,
      queryLabel: "O que pesquisar",
      queryPlaceholder: {
        openalex: "Ex.: fadiga em ligas de alumínio",
        wikipedia: "Ex.: aço inoxidável",
        web: "Ex.: seleção de materiais para bicicletas",
      } as Record<string, string>,
      submit: "Pesquisar",
      searching: "Pesquisando…",
      providerOff: (provider: string) => `${provider}: desligado`,
      results: "Resultados",
      resultsCount: (n: number) => (n === 1 ? "1 resultado" : `${n} resultados`),
      select: (title: string) => `Adicionar “${title}” ao caderno`,
      add: (n: number) => `Adicionar ${n}`,
      noText: "sem resumo — adicione o endereço aberto",
      noYear: "ano não informado",
      noAuthors: "autoria não informada",
      noTitle: "sem título",
      noSnippet: "sem trecho de prévia",
      searchLink: "endereço da busca do Google",
      alreadyAdded: "já está no caderno",
      openResult: (title: string) => `Abrir “${title}” em outra aba`,
      usage: (used: number, limit: number) => `${used} de ${limit} buscas hoje`,
      itemStatus: {
        adding: "Adicionando…",
        added: "Adicionada",
        failed: "Falhou",
      } as Record<string, string>,
      empty: (q: string) => `Nada encontrado para “${q}”.`,
      webPrivacy:
        "Não pesquise com material sigiloso ou dados pessoais: a busca na web vai ao Google pelo plano gratuito do Gemini, que pode usar o conteúdo enviado para melhorar os modelos, e revisores humanos podem lê-lo.",
      suggestionsLabel: "Sugestões da Pesquisa Google",
    },
    reader: {
      passageNotFound:
        "Não achei este trecho no texto da fonte; ele é mostrado aqui como foi citado.",
      origin: "Origem",
      license: "Licença",
      attribution: "Atribuição",
      noLicense: "licença não informada",
      transcriptOrigin: "Transcrição",
      transcriptOrigins: {
        colada: "Transcrição colada pelo aluno",
        automatica: "Transcrição obtida automaticamente",
      } as Record<string, string>,
      authors: "Autoria",
      year: "Ano",
      venue: "Publicado em",
      noVenue: "publicação não informada",
      openAccess: "Cópia aberta",
      openOpenAccess: (title: string) => `Abrir a cópia aberta de “${title}” em outra aba`,
      doi: "DOI",
      channel: "Canal",
      site: "Site",
      revision: "Revisão",
      fetchedAt: (date: string) => `obtida em ${date}`,
      openOrigin: (title: string) => `Abrir a origem de “${title}” em outra aba`,
    },

    // Adicionar fontes
    addTitle: "Adicionar fontes",
    addDescription: "As fontes ficam só neste caderno, visíveis apenas para você.",
    tabUpload: "Arquivo",
    tabText: "Colar texto",
    tabApp: "Do MaterialSelect",
    dropTitle: "Arraste arquivos para cá",
    dropHint:
      "PDF, DOCX, TXT ou Markdown, até 15 MB cada. Um PDF digitalizado (só imagem) não tem texto para ler.",
    chooseFiles: "Escolher arquivos",
    uploads: "Envios",
    uploading: "Enviando",
    reading: "Lendo o texto",
    uploaded: "Pronto",
    uploadFailed: "Falhou",
    textTitle: "Título",
    textTitleDefault: "Texto colado",
    textBody: "Texto",
    addText: "Adicionar texto",
    appKind: "O que trazer",
    appMaterial: "Ficha de material",
    appStudy: "Estudo salvo",
    appPick: "Registro",
    addApp: "Adicionar ao caderno",
    noStudies: "Você ainda não salvou nenhum estudo de seleção.",
    added: (title: string) => `“${title}” adicionada ao caderno.`,

    // Conversa
    summaryTitle: "Guia do caderno",
    writingSummary: "Lendo as fontes para escrever o guia…",
    writeSummary: "Escrever guia",
    rewriteSummary: "Reescrever guia",
    summaryEmpty: "O guia resume as fontes marcadas e sugere perguntas.",
    suggested: "Perguntas sugeridas",
    askLabel: "Pergunta às fontes",
    askPlaceholder: "Faça uma pergunta às fontes…",
    send: "Enviar",
    thinking: "Lendo as fontes…",
    selectedCount: (n: number) => (n === 1 ? "1 fonte marcada" : `${n} fontes marcadas`),
    accuracy: "A IA pode errar. Confira cada resposta no trecho citado.",
    notFound: "As fontes marcadas não respondem a isso.",
    withheldTitle: "Parte da resposta foi omitida",
    saveNote: "Salvar como nota",
    savedNote: "Resposta salva nas notas.",
    clearChat: "Limpar conversa",
    you: "Você",
    assistant: "Caderno",
    messagesLabel: "Conversa com as fontes",
    citation: (n: number, title: string) => `Trecho ${n}, de “${title}”`,
    pages: (start: number, end: number | null) =>
      end && end !== start ? `páginas ${start}–${end}` : `página ${start}`,
    citationGone: "A fonte deste trecho foi removida do caderno.",
    usage: (used: number, limit: number) => `${used} de ${limit} perguntas hoje`,
    noSelected: "Marque ao menos uma fonte para perguntar.",
    noSourcesYet: "Adicione uma fonte para começar a conversa.",

    // Configurar conversa
    settingsDescription: "Como o caderno responde. As regras de citação valem sempre.",
    goal: "Objetivo da conversa",
    goals: {
      padrao: { title: "Padrão", description: "Respostas diretas e didáticas." },
      guia: {
        title: "Guia de estudo",
        description: "Explica em passos e termina com uma pergunta para você conferir.",
      },
      personalizado: {
        title: "Personalizado",
        description: "Você descreve o estilo: um monitor, uma revisão para a prova…",
      },
    },
    instructions: "Instruções",
    instructionsHint:
      "Ex.: responda como um monitor de Ciência dos Materiais, com exemplos de engenharia.",
    length: "Tamanho da resposta",
    lengths: { curta: "Curta", padrao: "Padrão", longa: "Longa" },
    save: "Salvar",

    // Estúdio
    studioTools: {
      audio: "Resumo em Áudio",
      slides: "Apresentação de slides",
      video: "Resumo em Vídeo",
      mindmap: "Mapa mental",
      report: "Relatórios",
      flashcards: "Cartões didáticos",
      quiz: "Teste",
      infographic: "Infográfico",
      table: "Tabela de dados",
    },
    studio: {
      panelHint: "Gerado das fontes marcadas; cada item cita o trecho de onde veio.",
      create: (label: string) => `Criar: ${label}`,
      createTitle: {
        report: "Criar relatório",
        flashcards: "Criar cartões didáticos",
        quiz: "Criar teste",
        table: "Criar tabela de dados",
        mindmap: "Criar mapa mental",
        audio: "Criar resumo em áudio",
        video: "Criar resumo em vídeo",
        slides: "Criar apresentação de slides",
        infographic: "Criar infográfico",
      } as Record<string, string>,
      format: "Formato",
      template: "Modelo",
      // D-98: a tool whose choices read better under another heading. The audio
      // tool's templates (conversa, resumo, crítica, debate) are what the
      // student thinks of as the format; the infographic's formats are only an
      // orientation. A tool not listed uses `format` / `template`.
      formatLegend: { infographic: "Orientação" } as Record<string, string>,
      templateLegend: { audio: "Formato" } as Record<string, string>,
      editTemplate: (label: string) => `Editar o modelo “${label}”`,
      templateInstructions: "Instruções do modelo",
      templateInstructionsHint:
        "O que você escrever aqui orienta o estilo e a estrutura. As regras de citação e de números valem sempre.",
      customPlaceholder:
        "Ex.: um resumo para a prova, com as definições primeiro e exemplos de engenharia depois.",
      restore: "Restaurar o padrão",
      columns: "Colunas",
      columnsHint: "Sem colunas, a IA escolhe as que organizam o que as fontes trazem.",
      columnLabel: (n: number) => `Coluna ${n}`,
      removeColumn: (name: string) => `Remover a coluna “${name}”`,
      addColumn: "Adicionar coluna",
      count: {
        flashcards: "Número de cartões",
        quiz: "Número de questões",
        audio: "Duração",
        slides: "Número de slides",
        infographic: "Nível de detalhe",
      } as Record<string, string>,
      difficulty: "Nível de dificuldade",
      topic: "Foco (opcional)",
      topicPlaceholder: {
        report: "Ex.: só a parte sobre ligas de alumínio.",
        flashcards: "Ex.: os termos da aula 3 sobre tratamentos térmicos.",
        quiz: "Ex.: propriedades mecânicas dos polímeros.",
        table: "Ex.: uma linha por liga de alumínio citada nas fontes.",
        mindmap: "Ex.: seleção de materiais para estruturas leves.",
        audio: "Ex.: por que o titânio custa tanto mais que o aço.",
        video: "Ex.: como ler um mapa de Ashby, passo a passo.",
        slides: "Ex.: uma aula sobre corrosão em estruturas metálicas.",
        infographic: "Ex.: os números-chave das ligas de alumínio citadas.",
      } as Record<string, string>,
      generate: "Gerar",
      usage: (used: number, limit: number) => `${used} de ${limit} gerações hoje`,
      generated: "Gerados",
      generating: "Gerando…",
      generatingHint: "Pode continuar conversando; aparece aqui quando ficar pronto.",
      failed: "Falhou",
      retry: "Tentar de novo",
      open: (title: string) => `Abrir “${title}”`,
      remove: "Excluir",
      removeItem: (title: string) => `Excluir “${title}”`,
      removeConfirm: (title: string) => `Excluir “${title}”? Isso não pode ser desfeito.`,
      backToStudio: "Voltar ao Estúdio",
      rename: "Renomear",
      renameLabel: "Título",
      saveNote: "Salvar como nota",
      savedNote: "Salvo nas notas.",
      export: "Exportar",
      exportLabels: {
        docx: "DOCX (Word)",
        csv: "CSV",
        xlsx: "XLSX (Excel)",
        svg: "SVG (imagem)",
        pptx: "PPTX (apresentação)",
        txt: "TXT (roteiro)",
      } as Record<string, string>,
      // D-98: the audio script also goes out as DOCX, under a label that says
      // what the file holds; a tool not listed here reads `exportLabels`.
      exportLabelsByTool: {
        audio: { docx: "DOCX (roteiro)" },
      } as Record<string, Record<string, string>>,
      // Made in the browser, not by the API: PNG from the backend's SVG, PDF by
      // printing the deck.
      exportPng: "PNG (imagem)",
      exportPdf: "PDF (imprimir)",
      pngFailed: "Não foi possível gerar a imagem neste navegador. Baixe o SVG.",
      withheldTitle: "Parte do que foi gerado foi omitida",
      meta: (sources: number, date: string) =>
        `${sources === 1 ? "1 fonte" : `${sources} fontes`} · ${date}`,
      items: {
        report: (n: number) => (n === 1 ? "1 seção" : `${n} seções`),
        flashcards: (n: number) => (n === 1 ? "1 cartão" : `${n} cartões`),
        quiz: (n: number) => (n === 1 ? "1 questão" : `${n} questões`),
        table: (n: number) => (n === 1 ? "1 linha" : `${n} linhas`),
        mindmap: (n: number) => (n === 1 ? "1 ramo" : `${n} ramos`),
        audio: (n: number) => (n === 1 ? "1 fala" : `${n} falas`),
        slides: (n: number) => (n === 1 ? "1 slide" : `${n} slides`),
        video: (n: number) => (n === 1 ? "1 cena" : `${n} cenas`),
        // An infographic's count is its highlighted figures, points and steps together.
        infographic: (n: number) => (n === 1 ? "1 item" : `${n} itens`),
      } as Record<string, (n: number) => string>,
      infographicItems: {
        stats: (n: number) => (n === 1 ? "1 dado em destaque" : `${n} dados em destaque`),
        points: (n: number) => (n === 1 ? "1 ponto" : `${n} pontos`),
        steps: (n: number) => (n === 1 ? "1 etapa" : `${n} etapas`),
      },
      // Cartões
      cardPosition: (i: number, n: number) => `Cartão ${i} de ${n}`,
      frontFace: "Frente",
      backFace: "Verso",
      flip: "Virar",
      previous: "Anterior",
      next: "Próximo",
      shuffle: "Embaralhar",
      restart: "Recomeçar",
      cardHint: "Clique no cartão ou em Virar para ver o outro lado.",
      sources: "Fontes:",
      // Teste
      questionPosition: (i: number, n: number) => `Questão ${i} de ${n}`,
      options: "Alternativas",
      hint: "Dica",
      explain: "Explicar",
      correct: "Correta!",
      wrong: (letter: string) => `Não é essa. A correta é a ${letter}).`,
      yourAnswer: "Sua resposta",
      rightAnswer: "Resposta correta",
      nextQuestion: "Próxima",
      previousQuestion: "Anterior",
      finish: "Ver resultado",
      score: (right: number, total: number) => `Você acertou ${right} de ${total}.`,
      retake: "Refazer",
      // Tabela
      absent: "não consta nas fontes",
      withheldCell: "omitida: número fora do trecho citado",
      tableLabel: (title: string) => `Tabela “${title}”`,
      // Mapa mental
      viewMap: "Mapa",
      viewList: "Lista",
      viewLabel: "Como ver o mapa",
      zoomIn: "Aproximar",
      zoomOut: "Afastar",
      askAbout: (label: string) => `Perguntar sobre “${label}” na conversa`,
      askPrompt: (label: string) => `Explique “${label}” com base nas fontes.`,
      mapHint: "Clique num ramo para levar a pergunta à conversa.",
      mapLabel: (title: string) => `Mapa mental “${title}”`,
      // Resumo em áudio (D-98): the browser's own voice reads the script; no
      // audio file exists, so no voice means transcript only, said in words.
      play: "Reproduzir",
      pause: "Pausar",
      resume: "Continuar",
      previousLine: "Fala anterior",
      nextLine: "Próxima fala",
      speed: "Velocidade",
      speedValue: (rate: string) => `${rate}×`,
      linePosition: (i: number, n: number) => `Fala ${i} de ${n}`,
      speaker: (n: number) => `Apresentador(a) ${n}`,
      transcript: "Transcrição",
      playFromLine: "Ouvir a partir desta fala",
      playFromLineLabel: (i: number) => `Ouvir a partir da fala ${i}`,
      speechUnsupported:
        "Este navegador não lê texto em voz alta. A transcrição abaixo traz o roteiro inteiro.",
      speechApproximate:
        "Não há voz em português do Brasil neste aparelho; a leitura usa a voz em português mais próxima e pode soar com outro sotaque.",
      speechNoVoice:
        "Nenhuma voz em português está disponível neste aparelho. A transcrição abaixo traz o roteiro inteiro.",
      // An engine error (iOS refusing a speak outside a gesture, a synthesis
      // failure) pauses the player; the reader is told what to do. Audio and video.
      speechError:
        "O navegador interrompeu a leitura em voz alta. Toque em Continuar para tentar de novo.",
      // Apresentação de slides
      previousSlide: "Slide anterior",
      nextSlide: "Próximo slide",
      slidePosition: (i: number, n: number) => `Slide ${i} de ${n}`,
      showNotes: "Mostrar notas",
      hideNotes: "Ocultar notas",
      speakerNotes: "Notas do apresentador",
      fullscreen: "Tela cheia",
      exitFullscreen: "Sair da tela cheia",
      printDeck: "Imprimir / PDF",
      noCitations: "Nenhum trecho citado.",
      printHint:
        "Na janela de impressão, escolha “Salvar como PDF” para guardar um arquivo. Cada slide sai numa página, com os avisos e as fontes no fim.",
      deckLabel: (title: string) => `Apresentação “${title}”`,
      // Resumo em vídeo
      playVideo: "Reproduzir vídeo",
      scenePosition: (i: number, n: number) => `Cena ${i} de ${n}`,
      caption: "Legenda",
      showTranscript: "Mostrar transcrição",
      hideTranscript: "Ocultar transcrição",
      videoManual:
        "Sem voz disponível neste aparelho, o vídeo não avança sozinho: use Próximo slide e Slide anterior e leia a legenda de cada cena.",
      // Infográfico
      viewAsText: "Ver como texto",
      viewAsImage: "Ver como imagem",
      stats: "Dados em destaque",
      points: "Pontos principais",
      steps: "Etapas",
      infographicLabel: (title: string) => `Infográfico “${title}”`,
      // A stat, a point or a step may be withheld, one or several: the
      // heading names the whole, never one kind or a count.
      infographicWithheldTitle: "Parte do infográfico foi omitida",
      infographicNoDrawing:
        "Este infográfico não tem desenho. O conteúdo está abaixo, como texto, com as fontes de cada item.",
    },
    notes: "Notas",
    addNote: "Adicionar nota",
    noNotes: "Nenhuma nota. Salve uma resposta da conversa ou escreva a sua.",
    noteTitle: "Título",
    noteBody: "Nota",
    // D-235b: "/" in a note, and notes in the student's order.
    slash: {
      fieldHint: "Digite / no começo de uma linha para inserir título, lista, citação, tabela ou o link de uma ficha.",
      menuLabel: "Inserir na nota",
      sheetLabel: "Ficha de material",
      heading: "Título",
      list: "Lista",
      numbered: "Lista numerada",
      quote: "Citação",
      table: "Tabela",
      column: "Coluna",
      divider: "Divisor",
      sheet: "Ficha de material",
      sheetHint: "link para a ficha",
      searching: "Buscando no catálogo…",
      nothing: "Nada com esse nome.",
    },
    notesOrder: "Notas",
    notesOrderHint: "Arraste pela alça ou use Alt + seta para mudar a ordem.",
    notesOrderFailed: "A nova ordem das notas não foi gravada. Tente de novo.",
    noteDefaultTitle: "Nova nota",
    editNote: (title: string) => `Editar a nota “${title}”`,
    removeNote: (title: string) => `Excluir a nota “${title}”`,
    fromChat: "Da conversa",
    fromStudio: "Do Estúdio",
  },

  catalog: {
    // D-193: a subclass filter reached from the panel, shown as a chip.
    subclassFilter: (name: string) => `Subclasse: ${name}`,
    subclassFilterRemove: (name: string) => `Remover o filtro de subclasse ${name}`,
    title: "Catálogo de materiais",
    densityLabel: "Densidade da tabela",
    densityComfortable: "Confortável",
    densityCompact: "Compacta",
    subtitle: "O que existe cadastrado, e com que qualidade de dado.",
    searchPlaceholder: "Buscar por nome, classe, palavra-chave ou designação…",
    searchHint:
      'Aceita operadores: aço AND inox · aço OR alumínio · aço NOT inox · "aço inox" para a frase exata · parênteses para agrupar · alum* e a?o como curingas · comp:, norma: e designacao: (veja “Como buscar”).',
    // D-105: the language, with examples. A query language nobody discovers
    // does not exist (D-55), and the composition rule has to reach the reader
    // before they read a result by it (D-59).
    searchHelpTitle: "Como buscar",
    searchHelpIntro:
      "Termos soltos procuram no nome, na classe, nas palavras-chave e nos códigos de designação. Os campos abaixo fazem perguntas exatas e se combinam com AND, OR, NOT e parênteses.",
    searchHelpExamples: [
      { query: "comp:Cr>=12", meaning: "a faixa de cromo chega a 12 % em massa" },
      { query: "comp:C<=0,08", meaning: "a faixa de carbono alcança 0,08 % ou menos" },
      { query: "comp:Ni:8-10", meaning: "a faixa de níquel cruza 8–10 %" },
      { query: "comp:Fe", meaning: "a composição declara ferro (com teor ou como resto)" },
      { query: "NOT comp:Cr<12", meaning: "toda a faixa de cromo fica em 12 % ou mais" },
      { query: "comp:Cr>=12@laminado", meaning: "só a composição declarada para a condição “laminado”" },
      { query: 'comp:"Ni:8-10@laminado a quente"', meaning: "condição com espaços vai entre aspas" },
      { query: "norma:UNS", meaning: "tem designação UNS (também AISI, SAE, ASTM, EN, ISO, DIN, JIS, GB, ABNT, comercial)" },
      { query: "designacao:S30400", meaning: "tem exatamente este código, em qualquer norma" },
      { query: "designacao:304*", meaning: "códigos que começam com 304" },
      { query: "aço (comp:Cr>=12 OR norma:EN)", meaning: "combinações com texto e parênteses" },
    ] as const,
    // Copy of RULE_TEXT in app/domain/composition.py — the same sentence the
    // search response carries; i18n.test.ts keeps the two equal.
    searchHelpRule:
      "Composição por alcance da faixa: uma faixa atende 'Cr ≥ 12 %' quando o máximo declarado chega a 12 %. Faixa só com máximo começa em 0 %; só com mínimo vai até 100 %. Para exigir que toda a faixa atenda, negue o complemento: NOT comp:Cr<12. Sem o dado — sem composição cadastrada, elemento não declarado, declarado ausente ou declarado como resto, que nunca é calculado — o material não passa, nem sob NOT. Composição por condição (comp:Cr>=12@laminado) lê só aquela condição; sem '@', basta uma condição atender, e NOT exige todas.",
    searchHelpExample: "Consulta",
    searchHelpMeaning: "O que pergunta",
    searchError: "A busca não foi entendida",
    releasesLink: "Mudanças entre versões",
    // D-105: what a composition search says besides its rows.
    compositionReportTitle: "Busca por composição",
    compositionUndetermined: (n: number) =>
      n === 0
        ? "Nenhum material ficou de fora por falta de dado de composição."
        : `${n} ${n === 1 ? "material ficou" : "materiais ficaram"} de fora por falta de dado de composição — não por reprovar na condição.`,
    compositionWithout: (n: number) =>
      `${n} ${n === 1 ? "material visível não tem" : "materiais visíveis não têm"} composição cadastrada.`,
    compositionCondition: (label: string, yes: number, no: number, unknown: number) =>
      `${label}: ${yes} atende${yes === 1 ? "" : "m"}, ${no} não atende${no === 1 ? "" : "m"}, ${unknown} sem dado.`,
    compositionReasons: {
      sem_composicao: "sem composição cadastrada",
      sem_composicao_na_condicao: "sem composição na condição pedida",
      elemento_nao_declarado: "elemento não declarado",
      declarado_ausente: "teor declarado ausente",
      resto_sem_numero: "declarado como resto, sem número",
    },
    designationsLabel: "Designações",
    searchLabel: "Buscar materiais",
    columnName: "Material",
    columnClass: "Classe",
    columnKeywords: "Palavras-chave",
    columnQuality: "Dados",
    // D-256: o arquivo de gavetas do ambiente Oficina.
    cabinet: {
      title: "Arquivo de materiais",
      hint: "Uma gaveta por família. Abra uma para ver os envelopes dos materiais guardados nela.",
      tray: (family: string) => `Gaveta de ${family}`,
      dividers: (family: string) => `Subfamílias de ${family}`,
      allDividers: "Todas",
      divider: (name: string, n: number) => `${name} (${n})`,
      envelopes: (family: string) => `Materiais de ${family}`,
      loading: "Abrindo a gaveta",
      error: "Não foi possível abrir a gaveta.",
      empty: "Gaveta vazia: nenhum material desta família para a busca e os filtros atuais.",
      shown: (shown: number, total: number) =>
        shown === total
          ? total === 1
            ? "1 material na gaveta."
            : `${total} materiais na gaveta.`
          : `Mostrando ${shown} de ${total} materiais da gaveta.`,
      filterList: "Filtrar a lista abaixo",
      openFamily: (family: string) => `Abrir a família ${family}`,
    },
    // D-131: seleção em massa e ordenação da tabela do catálogo.
    sortBy: (column: string) => `Ordenar por ${column}`,
    selectAll: "Selecionar todos os materiais listados",
    selectRow: (name: string) => `Selecionar ${name}`,
    selectedCount: (n: number) => (n === 1 ? "1 material selecionado" : `${n} materiais selecionados`),
    compareSelected: "Comparar selecionados",
    compareNeedsTwo: "Marque pelo menos 2 materiais para comparar.",
    compareTooMany: (max: number) => `O comparador aceita até ${max} materiais por vez.`,
    clearSelection: "Limpar seleção",
    selectionBar: "Ações para os materiais selecionados",
    // D-232: a seleção atravessa páginas, e a barra diz isso em vez de contar só a página.
    selectedAcrossPages: (n: number) => `${n} selecionados em várias páginas`,
    openInSelection: "Abrir na Seleção",
    openInSelectionCapped: (max: number) =>
      `A Seleção recebe até ${max} materiais por vez; vão os ${max} primeiros.`,
    // D-184: lista e detalhe. Em tela larga o nome abre a ficha resumida ao lado,
    // sem sair da lista; Ctrl/Cmd+clique e telas estreitas abrem a página inteira.
    preview: {
      region: "Ficha resumida",
      list: "Lista de materiais",
      openFull: "Abrir ficha completa",
      close: "Fechar a ficha resumida",
      loading: "Carregando a ficha",
      error: "Não foi possível carregar a ficha.",
      noProperties: "Nenhuma propriedade cadastrada para este material.",
      hint: "Escolha um material na lista para ver a ficha aqui.",
      opened: (name: string) => `Ficha de ${name} aberta ao lado da lista.`,
    },
    empty: "Nenhum material encontrado.",
    emptyHint:
      "Ajuste a busca ou os filtros — ou cadastre o primeiro material.",
    emptyFiltered: "Nenhum material atende aos filtros escolhidos.",
    clearFilters: "Limpar filtros",
    loading: "Carregando materiais…",
    error: "Não foi possível carregar os materiais.",
    count: (n: number) => `${n} ${n === 1 ? "material" : "materiais"}`,
    showing: (shown: number, total: number) => `Mostrando ${shown} de ${total}`,
    filters: "Filtros",
    // D-209: o nome do campo no chip ("Subclasse: …").
    subclassLabel: "Subclasse",
    filterClass: "Classe",
    allClasses: "Todas",
    // P1-4: navegar não é filtrar. O seletor estreita a lista desta tela; um
    // cartão de família leva para a página daquela família.
    browseHint:
      "Abra uma família para ver o registro dela, as subclasses e os materiais.",
    filterQuality: "Qualidade do dado",
    // Not \"sem lacunas\": the catalogue only knows about properties that were
    // recorded, so it can say a material has no gap *among the ones cadastradas*
    // and nothing more.
    qualityAny: "Qualquer",
    qualityComplete: "Sem lacunas cadastradas",
    qualityWithGaps: "Com lacunas",
    qualityMeasured: "Tem valor medido",
    qualityReferenced: "Com referência bibliográfica",
    referenceCount: (n: number) =>
      `${n} ${n === 1 ? "com fonte" : "com fontes"}`,
    noReferences: "Sem referências cadastradas",
    // The summary badge on a row/card. Absence is stated, never left blank.
    qualityBreakdown: "Composição dos dados",
    noValues: "Nenhuma propriedade cadastrada",
    // D-217: páginas, chips com contagem, ordem, colunas e o valor ordenado.
    filterDemo: "Demonstração",
    demoOnly: "Só dados de demonstração",
    demoNone: "Sem dados de demonstração",
    orderLabel: "Ordenar por",
    orderRelevance: "Relevância",
    orderName: "Nome",
    orderClass: "Classe",
    orderPropertiesGroup: "Propriedade (sem valor por último)",
    directionAsc: "Crescente",
    directionDesc: "Decrescente",
    directionLabel: "Direção da ordem",
    columnsLabel: "Colunas",
    columnsMenu: "Colunas visíveis da tabela",
    columnDesignations: "Designações",
    columnValue: (property: string) => property,
    valueAbsent: "Ausente",
    valueNotRegistered: "Sem valor",
    pageRange: (from: number, to: number, total: number) =>
      `${from.toLocaleString("pt-BR")}–${to.toLocaleString("pt-BR")} de ${total.toLocaleString("pt-BR")}`,
  },
  // D-127: perfis de profundidade. O nível é visão, nunca filtro de cálculo.
  depth: {
    label: "Nível de profundidade",
    level: (n: number) => `Nível ${n}`,
    levelHint: {
      1: "Introdutório: as grandezas que se ensinam primeiro.",
      2: "Intermediário: acrescenta as grandezas de segunda leitura.",
      3: "Completo: todas as propriedades cadastradas.",
    } as Record<number, string>,
    sheetCount: (level: number, shown: number, total: number) =>
      `O Nível ${level} mostra ${shown} de ${total} ${total === 1 ? "propriedade" : "propriedades"} desta ficha.`,
    optionsCount: (level: number, shown: number, total: number) =>
      `O Nível ${level} oferece ${shown} de ${total} grandezas nos eixos.`,
    notMissing:
      "As demais não estão ausentes: continuam gravadas e entram na seleção, na classificação e nas exportações. Escolha o Nível 3 para vê-las.",
    noneAtLevel: (level: number) =>
      `Nenhuma propriedade desta ficha é do Nível ${level}.`,
  },
  detail: {
    back: "← Voltar ao catálogo",
    loading: "Carregando material…",
    error: "Não foi possível carregar o material.",
    properties: "Propriedades",
    source: "Fonte",
    quality: "Qualidade do dado",
    condition: "Condição de medição",
    original: "Valor original",
    normalized: "Valor normalizado",
    interval: "Faixa",
    typical: "Típico",
    missing: "ausente",
    uncertainty: "incerteza",
    noProperties: "Este material ainda não possui propriedades cadastradas.",
    // P0-2: os processos compatíveis na ficha do material. \"Compatíveis\" e não
    // \"possíveis\" porque é uma compatibilidade declarada no catálogo, não uma
    // conclusão da ferramenta.
    compatibleProcesses: "Processos compatíveis",
    compatibleProcessesHint:
      "Processos cadastrados como aplicáveis a este material, agrupados por família.",
    noProcesses: "Nenhum processo cadastrado para este material.",
    inactive: "Inativo",
    identification: "Identificação",
    keywords: "Palavras-chave",
    position: "Onde este material fica",
    positionHint:
      "Densidade × módulo de Young, os dois eixos do mapa. Este material aparece destacado.",
    openInMaps: "Ver no mapa completo",
    // D-197: no celular, as ações da ficha numa barra flutuante sobre a navegação inferior.
    sheetActions: "Ações da ficha",
    compareThis: "Comparar",
    seeOnMap: "Ver no mapa",
    // The sheet is where §3.2 has to pay off: every number says where it came
    // from, and the legend explains the vocabulary once, no matter how many
    // properties the material has.
    provenanceHint:
      "Clique em um valor para ver a unidade original, a conversão aplicada e a fonte registrada.",
    // D-105 (TM2): composição e designações na ficha.
    composition: "Composição química",
    compositionHint:
      "Teor em % em massa, como a fonte declarou: faixa, só máximo, só mínimo ou valor nominal. O resto é declarado pela fonte, nunca calculado.",
    noComposition: "Composição química não cadastrada",
    noCompositionHint:
      "Sem linha de composição não quer dizer 0 % de nada: este material só não tem a composição registrada.",
    compositionCaption: "Composição química, em % em massa",
    columnElement: "Elemento",
    columnContent: "Teor (% em massa)",
    columnOriginal: "Como a fonte escreveu",
    columnSource: "Fonte",
    columnQuality: "Qualidade",
    contentRange: (min: string, max: string) => `${min} a ${max}`,
    contentMax: (max: string) => `até ${max}`,
    contentMin: (min: string) => `a partir de ${min}`,
    contentNominal: (value: string) => `${value} (nominal)`,
    contentNominalWithin: (range: string, value: string) => `${range} · nominal ${value}`,
    contentBalance: "Resto — declarado pela fonte, não calculado",
    contentAbsent: "Teor não informado pela fonte",
    // TM2-c (D-117): composição por condição e % atômica derivada.
    conditionPicker: "Condição da composição",
    conditionNone: "Sem condição declarada",
    conditionCaption: (label: string | null) =>
      label === null
        ? "Composição química sem condição declarada, em % em massa"
        : `Composição química na condição “${label}”, em % em massa`,
    columnAtomic: "% atômica (derivada)",
    atomicRange: (min: string, max: string) => `${min} a ${max}`,
    atomicBasis: (basis: string) =>
      `% atômica derivada da % em massa com os pesos atômicos padrão (${basis}): cálculo do sistema, não dado da fonte.`,
    atomicAbsentTitle: "% atômica: ausente",
    atomicAbsentReasons: {
      sem_composicao: "sem composição cadastrada",
      resto_declarado: "há elemento declarado como resto",
      declarado_ausente: "há teor declarado ausente",
      sem_massa_atomica: "elemento sem peso atômico padrão",
      soma_incompleta: "a soma declarada não fecha 100 %",
      soma_acima_de_100: "a soma declarada passa de 100 %",
    },
    conversion: (method: string) => `Conversão: ${method}`,
    noOriginal: "Sem número — assim declarado pela fonte",
    designations: "Designações",
    designationsHint:
      "Códigos com que este registro é conhecido, cada um com a fonte que o afirma. Uma designação não declara equivalência com outro material.",
    noDesignations: "Nenhuma designação cadastrada",
    noDesignationsHint: "Sem designação registrada para este material.",
    designationsCaption: "Designações do material",
    columnSystem: "Norma",
    columnCode: "Código",
    columnRegion: "Região",
    noRegion: "Não restrita pela fonte",
    noCitation: "Sem localização na fonte",
    // TM2-a: edição da composição e das designações pela ficha.
    systemNames: {
      UNS: "UNS",
      AISI_SAE: "AISI/SAE",
      ASTM: "ASTM",
      EN: "EN",
      ISO: "ISO",
      DIN: "DIN",
      JIS: "JIS",
      GB: "GB",
      ABNT: "ABNT NBR",
      COMERCIAL: "Nome comercial",
    },
    edit: {
      editComposition: "Editar composição",
      editDesignations: "Editar designações",
      officialReadOnly:
        "Registro do catálogo oficial licenciado: a composição e as designações não são editadas pela ficha.",
      compositionRule:
        "Em % em massa, como a fonte escreveu. Resto e ausente não levam número: o resto nunca é calculado e a ausência nunca vira zero. Toda linha precisa de fonte. Condição (fundido, laminado…) é opcional: linhas com a mesma condição formam uma composição. Toda linha diz a qualidade do dado e a fonte, cadastrada ou nova. “Salvar linha” grava só aquela linha; “Salvar” substitui a composição inteira, de todas as condições.",
      designationRule:
        "Cada código com a fonte que o afirma. Uma designação não declara equivalência com outro material. Salvar substitui todas as designações.",
      rowLabel: (n: number) => `Linha ${n}`,
      element: "Elemento",
      condition: "Condição (opcional)",
      state: "Tipo",
      stateRange: "Faixa ou limite",
      stateBalance: "Resto (declarado)",
      stateAbsent: "Ausente (sem dado)",
      min: "Mínimo",
      max: "Máximo",
      nominal: "Nominal",
      unit: "Unidade",
      source: "Fonte",
      citation: "Onde, na fonte",
      system: "Norma",
      code: "Código",
      region: "Região",
      addElement: "Adicionar elemento",
      addDesignation: "Adicionar designação",
      emptyComposition: "Sem linhas: salvar deixa a composição não cadastrada (não é 0 %).",
      invalidNumber: (element: string) => `${element || "Linha"}: número inválido.`,
      // TM2-f / TM2-g (D-255): qualidade e fonte por linha; gravar uma linha só.
      quality: "Qualidade do dado",
      qualityPick: "Escolha…",
      newSource: "Nova fonte (escrever o rótulo)",
      newSourceLabel: "Rótulo da nova fonte",
      qualityRequired: (element: string) =>
        `${element || "Linha"}: escolha a qualidade do dado (medido, importado ou estimado).`,
      sourceRequired: (element: string) =>
        `${element || "Linha"}: escolha uma fonte cadastrada ou escreva o rótulo de uma nova.`,
      saveRow: (n: number) => `Salvar linha ${n}`,
      removeRowTitle: (n: number) => `Remover a linha ${n} da composição?`,
      removeRowMessage:
        "A linha sai da composição gravada agora, com registro na auditoria. As outras linhas ficam como estão.",
      rowSaved: (n: number) => `Linha ${n} gravada.`,
      rowRemoved: "Linha removida.",
    },
  },
  // D-115 (TM1): equivalência declarada entre designações, na ficha.
  equivalences: {
    title: "Equivalências",
    hint:
      "Correspondências que uma fonte declara entre designações deste material e as de outros. Nada é deduzido por semelhança de nome ou de código.",
    loading: "Carregando equivalências…",
    error: "Não foi possível carregar as equivalências.",
    none: "Nenhuma equivalência declarada",
    noneHint:
      "Nenhuma fonte cadastrada declara equivalência para as designações deste material. Isso não significa que não exista, e códigos iguais ou parecidos em outros materiais não são equivalência.",
    groupCaption: (kind: string) => `Designações ligadas pela fonte, tipo ${kind}`,
    kindLabel: "Tipo declarado",
    sourceLabel: "Fonte",
    licenseLabel: "Licença",
    noLicense: "Licença não registrada",
    citationLabel: "Localização na fonte",
    noCitation: "Sem localização na fonte",
    noteLabel: "Observação da fonte",
    noNote: "Sem observação da fonte",
    columnSystem: "Norma",
    columnCode: "Código",
    columnMaterial: "Material",
    thisMaterial: "este material",
    withdrawn: "retirado do catálogo",
  },
  // D-106 (TM4): curvas do material na ficha.
  curves: {
    title: "Curvas",
    hint:
      "Curvas como a fonte as declarou — tensão–deformação, dependência de temperatura ou de taxa, fadiga e fluência. Nada é interpolado nem reduzido a um valor único.",
    loading: "Carregando curvas…",
    error: "Não foi possível carregar as curvas deste material.",
    curveError: "Não foi possível desenhar esta curva.",
    none: "Nenhuma curva cadastrada para este material",
    noneHint:
      "Sem curva registrada não quer dizer curva nula: este material só não tem curvas cadastradas.",
    kindCounts: "Curvas cadastradas por tipo",
    // TM4-d: escrever a curva pela ficha.
    edit: {
      newCurve: "Nova curva",
      editCurve: "Editar curva",
      deleteCurve: "Excluir curva",
      confirmDelete: "Excluir esta curva? A exclusão fica registrada no histórico.",
      officialReadOnly:
        "Curva do catálogo oficial licenciado: não é editada pela ficha.",
      kindsError: "Não foi possível carregar os tipos de curva.",
      rule:
        "Digite os pontos como a fonte os deu, na unidade dela: nada é reordenado, interpolado ou preenchido. O x tem de crescer ao longo da série (exceto numa trajetória, como um laço de histerese) e cada série precisa de ao menos dois pontos. Toda curva precisa de fonte. Salvar substitui a curva inteira.",
      kind: "Tipo de curva",
      titleField: "Título",
      description: "Descrição",
      source: "Fonte",
      citation: "Onde, na fonte",
      xQuantity: "Grandeza do eixo x",
      xUnit: "Unidade de x",
      xTitle: "Título do eixo x (opcional)",
      yQuantity: "Grandeza do eixo y",
      yUnit: "Unidade de y",
      yTitle: "Título do eixo y (opcional)",
      family: "Família por",
      familyHint: "Uma série por valor deste parâmetro.",
      noFamily: "Nenhuma (série única)",
      pathKind: "Traçado",
      pathKindHint:
        "Trajetória: pontos na ordem digitada; o x pode repetir ou voltar. Não admite faixa nem leitura de valor num x.",
      pathKinds: {
        function: "Função (x crescente)",
        path: "Trajetória (ex.: histerese)",
      } as Record<"function" | "path", string>,
      seriesLabel: (n: number) => `Série ${n}`,
      seriesName: (n: number) => `Nome da série ${n} (opcional)`,
      conditions: "Condições (opcional)",
      parameterValue: (name: string) => `Valor de ${name.toLowerCase()}`,
      parameterUnit: "Unidade",
      points: "Pontos",
      pointsHint:
        "Um ponto por linha: x; y — ou x; y; y mín.; y máx. quando a fonte dá a faixa. Vírgula decimal aceita.",
      addSeries: "Adicionar série",
      badLine: (series: number, line: number) =>
        `Série ${series}, linha ${line}: use "x; y" ou "x; y; y mín.; y máx." com números.`,
      badParameter: (series: number) => `Série ${series}: informe o valor do parâmetro da família.`,
    },
    kindCount: (label: string, n: number) =>
      n === 0 ? `${label}: nenhuma` : `${label}: ${n}`,
    picker: "Curva",
    unitX: (label: string) => `Unidade do eixo x (${label})`,
    unitY: (label: string) => `Unidade do eixo y (${label})`,
    unitParameter: (label: string) => `Unidade do parâmetro da família (${label})`,
    scale: "Escala",
    scales: {
      linear: "Linear",
      "log-x": "Log em x",
      "log-y": "Log em y",
      "log-log": "Log–log",
    } as Record<string, string>,
    figureLabel: (title: string) =>
      `${title}. Figura; a tabela de pontos equivalente abre pelo botão “Tabela”.`,
    tableCaption: (title: string) => `Pontos da curva “${title}”, como a fonte os declarou`,
    columnSeries: "Série",
    columnPoint: "Ponto",
    columnBand: "Faixa declarada",
    columnOriginal: "Como a fonte escreveu",
    noBand: "Sem faixa declarada",
    notDrawn: "Fora da figura nesta escala",
    seriesFallback: (n: number) => `Série ${n}`,
    parameterLegend: (value: string, unit: string, quantity: string) =>
      unit ? `${value} ${unit}` : `${quantity} = ${value}`,
    band: "Faixa mín.–máx. declarada",
    source: (label: string) => `Fonte: ${label}`,
    citation: (text: string) => `Onde, na fonte: ${text}`,
    conditions: (text: string) => `Condições: ${text}`,
    conversion: (axis: string, original: string, method: string) =>
      `Eixo ${axis}: a fonte deu os valores em ${original}; conversão ${method}.`,
    exportCsv: "Pontos (CSV)",
    exportCsvHint: "Com proveniência e unidades",
    exportXlsx: "Pontos (XLSX)",
    exportXlsxHint: "A mesma tabela, como planilha",
    seriesAria: (name: string, n: number) =>
      `${name}: ${n} ${n === 1 ? "ponto" : "pontos"} na figura`,
  },
  // D-108 (TM7): o que mudou entre duas releases do catálogo oficial.
  releases: {
    title: "Mudanças entre versões",
    subtitle:
      "O que entrou, saiu ou mudou de uma versão do catálogo oficial para outra. Os registros são casados pela identidade da fonte, nunca pelo nome.",
    backToCatalog: "Voltar ao catálogo",
    loading: "Carregando as versões…",
    error: "Não foi possível carregar as versões do catálogo.",
    diffLoading: "Comparando as versões…",
    diffError: "Não foi possível comparar estas versões.",
    clearChoice: "Limpar filtros e página",
    noPair: "Não há duas versões para comparar",
    noPairHint:
      "Uma comparação precisa de duas versões do mesmo catálogo. Importe uma nova versão do catálogo oficial para ter o que comparar.",
    noPairUndeclared: (n: number) =>
      `${n} ${n === 1 ? "versão não declara" : "versões não declaram"} a qual catálogo ${n === 1 ? "pertence" : "pertencem"}, e por isso não ${n === 1 ? "é comparável" : "são comparáveis"} com nenhuma outra.`,
    chooseTitle: "Versões comparadas",
    base: "Versão base",
    target: "Versão alvo",
    swap: "Inverter a direção",
    direction: "A comparação vai da base para o alvo; invertida, novo e desativado trocam de lugar.",
    releaseOption: (release: string | null, name: string) =>
      `${release ?? name}`,
    metaCaption: "As duas versões comparadas",
    metaRelease: "Versão",
    metaName: "Catálogo",
    metaLicense: "Licença",
    metaRecords: "Registros de material",
    metaImported: "Importada em",
    metaNotImported: "Não passou pelo importador",
    metaActive: "Situação",
    active: "Ativa",
    inactive: "Desativada",
    summaryTitle: "Resumo",
    summaryAria: "Contagem de registros por situação",
    summaryTotal: (n: number) => `${n} ${n === 1 ? "registro" : "registros"} no total`,
    ruleTitle: "Como a comparação é feita",
    filtersTitle: "Filtros",
    filterStatus: "Situação",
    allStatuses: "Todas as situações",
    filterUniverse: "Tipo de registro",
    allUniverses: "Material, processo e modal",
    universeOption: (name: string, count: number) => `${name} (${count})`,
    filterClass: "Classe",
    allClasses: "Todas as classes",
    classOption: (name: string, count: number) => `${name} (${count})`,
    clearFilters: "Limpar filtros",
    listTitle: (n: number) => `${n} ${n === 1 ? "registro" : "registros"}`,
    listShowing: (shown: number, total: number) => `${shown} de ${total} no total`,
    listCaption: "Registros da comparação entre as duas versões",
    columnStatus: "Situação",
    columnRecord: "Registro",
    columnIdentity: "Identidade na fonte",
    columnClass: "Classe",
    columnChanges: "O que mudou",
    columnAction: "Detalhe",
    open: "Ver detalhe",
    openAria: (name: string) => `Ver o detalhe de ${name}`,
    close: "Fechar o detalhe",
    selected: "Aberto abaixo",
    renamedFrom: (name: string) => `Antes: ${name}`,
    changesCount: (n: number) => `${n} ${n === 1 ? "campo alterado" : "campos alterados"}`,
    onlyInTarget: "Existe só na versão alvo",
    onlyInBase: "Existe só na versão base",
    noChanges: "Nenhum campo mudou",
    empty: "As duas versões não têm registros para comparar",
    emptyHint: "Nenhuma das duas versões traz registros de material.",
    emptyFiltered: "Nenhum registro com estes filtros",
    emptyFilteredHint: "Tire um filtro para ver os registros das duas versões.",
    pageOf: (page: number, count: number) => `Página ${page} de ${count}`,
    previousPage: "Página anterior",
    nextPage: "Próxima página",
    pagination: "Paginação da lista",
    detailTitle: "Detalhe do registro",
    detailLoading: "Carregando o registro…",
    detailError: "Não foi possível carregar este registro.",
    detailNotFound: "Este registro não está em nenhuma das duas versões.",
    detailIdentity: (table: string, id: string) => `${table} · ${id}`,
    detailGruid: (gruid: string) => `GRUID ${gruid}`,
    notInRelease: "Não está nesta versão",
    baseSide: "Na versão base",
    targetSide: "Na versão alvo",
    rawChanged:
      "A linha de origem deste registro mudou na fonte, mas nenhum campo que o catálogo lê mudou.",
    rawChangedWith: "A linha de origem deste registro também mudou na fonte.",
    changesCaption: (name: string) => `Campos alterados em ${name}`,
    columnField: "Campo",
    columnNature: "Natureza da mudança",
    columnBefore: "Antes",
    columnAfter: "Depois",
    columnAsWritten: "Como a fonte escreveu",
    asWritten: (text: string) => `Fonte: ${text}`,
    noChangesInRecord: "Este registro não tem campo alterado.",
    notRegistered: "não cadastrado nesta versão",
    notInformed: "não informado",
    changeSentence: (before: string, after: string) => `Passou de ${before} para ${after}.`,
    writingSentence: (before: string, after: string) =>
      `Mesmo valor físico, escrito de outro modo: ${before} na base e ${after} no alvo.`,
    sourceWritingTag: "Só a escrita da fonte",
    sourceWritingHint: "mesmo valor físico, inclusive a grafia da unidade (kg/m^3 ou kg/m³)",
    kindTags: {
      texto: "Campo do registro",
      ausencia: "Presença do dado",
      forma: "Forma do valor",
      valor: "Mudança de valor",
      escrita_da_fonte: "Só a escrita da fonte",
      metadado: "Condição, incerteza ou rótulos",
    } as Record<string, string>,
    kindHints: {
      texto: "Um campo de texto do registro mudou.",
      ausencia: "O dado passou a existir ou deixou de existir.",
      forma:
        "O valor passou de único para faixa (ou rótulos), ou a faixa declara outros números: um ponto ou limite que só existe de um lado.",
      valor: "O número, convertido para a unidade canônica, é outro.",
      escrita_da_fonte:
        "O número canônico é o mesmo: a fonte só escreveu o valor de outra forma, em outra unidade ou com outra grafia da unidade.",
      metadado:
        "O número é o mesmo; a condição de medição, a incerteza ou os rótulos mudaram.",
    } as Record<string, string>,
    exportMenu: "Exportar",
    exportCsv: "Mudanças (CSV)",
    exportCsvHint: "Com proveniência das duas versões e unidades",
    exportXlsx: "Mudanças (XLSX)",
    exportXlsxHint: "A mesma tabela, como planilha",
    exportScope: "A exportação leva os filtros, não a página.",
  },
  chart: {
    title: "Mapa de propriedades",
    scale: "Escala",
    linear: "Linear",
    log: "Logarítmica",
    excludedNote: (n: number) =>
      `${n} ${n === 1 ? "material foi omitido" : "materiais foram omitidos"} por não ter valor em ambos os eixos.`,
    logNote:
      "Escala logarítmica exige valores positivos; pontos ≤ 0 são omitidos.",
    empty: "Sem pontos suficientes para o gráfico.",
    // Shared by every figure in the application: the map, the comparator and
    // the thumbnail on the material sheet.
    toolbar: "Ações do gráfico",
    // D-95: the comparator's tooltip, under the scores.
    normalizedNote: "Escala normalizada: 1 = melhor entre os comparados.",
    // D-95: the chart-type switch in a figure's corner.
    viewColumns: "Colunas",
    viewBars: "Barras horizontais",
    // D-91: the two formats sit in one \"Exportar\" menu.
    exportMenu: "Exportar",
    exportPng: "PNG",
    exportPngHint: "Imagem, para slides e documentos",
    exportSvg: "SVG",
    exportSvgHint: "Vetor, editável sem perder nitidez",
    // D-213: a figura pronta para relatório ou TCC.
    exportReportPng: "PNG para relatório",
    exportReportPngHint: "Alta resolução (3×), em 3:2, com título, descrição e legenda",
    exportReportSvg: "SVG para relatório",
    exportReportSvgHint: "Vetor em 3:2, com título, descrição e legenda",
    // D-211: a tabela da figura como arquivo, para planilha em pt-BR.
    exportCsv: "CSV",
    exportCsvHint: "Os números da tabela, para planilha",
    exporting: "Exportando…",
    exportError: "Não foi possível exportar a imagem.",
    // The PNG is drawn on a canvas, and a browser can refuse it (tainted
    // canvas, no canvas at all); the SVG needs neither — same sentence as the
    // Studio's `pngFailed`.
    exportPngFailed: "Não foi possível gerar a imagem neste navegador. Baixe o SVG.",
    // A figura é uma tela de vetores: para quem usa leitor de tela ela é
    // silêncio. A alternativa textual de verdade é a tabela que a originou,
    // aberta a partir da própria figura.
    dataTable: "Tabela de dados da figura",
    dataTableHint: "Os mesmos números que a figura desenha, em texto.",
    // D-80: o cartão MSDS troca a figura pela tabela no mesmo lugar, em vez de
    // abrir a tabela embaixo dela. D-91: a troca é uma alternância de duas
    // posições, \"Gráfico | Tabela\", e não mais um link solto.
    view: "Visualização",
    showTable: "Tabela",
    showFigure: "Gráfico",
    figureLabel: (title: string) =>
      `${title}. Figura; a tabela de dados equivalente abre pela alternância “Tabela”.`,
    legend: "Legenda",
    legendToggle:
      "Legenda — clique num item para mostrar ou ocultar a série; Shift e clique isolam a série",
    // D-211: a legenda longa se recolhe e o clique com Shift isola uma série.
    legendCollapse: (n: number) => `Ocultar a legenda (${n} séries)`,
    legendExpand: (n: number) => `Mostrar a legenda (${n} séries)`,
    legendIsolateHint: "Shift e clique isolam uma série; de novo, mostram todas.",
    // D-187: com centenas de séries a legenda rola e ganha atalhos para todas.
    legendScroll: "Legenda rolável; use as setas para percorrer os itens",
    legendHideAll: "Ocultar todos",
    legendShowAll: "Mostrar todos",
    denseReadout: (words: string) => `Em foco: ${words}`,
    denseKeys: "Use as setas para percorrer os materiais; Home e End vão às pontas.",
    otherMaterials: "Demais materiais",
    missingOnAxis: (n: number) => `${n} ${n === 1 ? "ausente" : "ausentes"}`,
    indexLevel: "Linha de índice",
    columnClass: "Classe",
    thisMaterial: "Este material",
    dragMode: "Modo do cursor",
    // D-213: short, so four seats fit a phone's figure card.
    dragModeSelect: "Região",
    dragModeZoom: "Navegar",
    // D-213: o laço escolhe materiais; "Mover linha" arrasta a linha de índice.
    dragModeLasso: "Laço",
    dragModeLine: "Mover linha",
    selectedRegion: "Região selecionada",
    clearBoxSelection: "Limpar seleção",
  },
  map: {
    title: "Mapas de propriedades",
    subtitle:
      "Mapa de Ashby: dois eixos, envelopes por classe e linhas de índice com inclinação calculada no servidor.",
    universeTitle: "Universo",
    universeMaterials: "Materiais",
    universeProcesses: "Processos",
    columnProcess: "Processo",
    processIndexWarning:
      "Índices de mérito de Ashby não se aplicam ao universo de processos.",
    axisX: "Eixo X",
    axisY: "Eixo Y",
    axisTypeProperty: "Propriedade",
    axisTypeIndex: "Índice",
    axisIndexChoose: "Selecione um índice",
    axisIndexHint:
      "Um eixo em índice mostra um valor calculado — do catálogo ou uma expressão sua — em vez de uma propriedade cadastrada.",
    sameExpressionAxis: "Escolha duas expressões diferentes para os eixos.",
    indexAxisConflict:
      "A linha de índice sobreposta exige dois eixos de propriedade; ela some enquanto um eixo for um índice.",
    scale: "Escala",
    linear: "Linear",
    log: "Logarítmica",
    envelope: "Envelope",
    convexHull: "Fecho convexo",
    adjustedEllipse: "Nuvem da classe",
    classes: "Classes",
    allClasses: "Todas as classes",
    options: "Exibição",
    envelopes: "Envelopes por classe",
    intervals: "Intervalos e incertezas",
    labels: "Rótulos dos materiais",
    indexTitle: "Linha de índice",
    indexHint:
      "Em escala logarítmica, um índice do tipo M = X^a · Y^b vira uma reta. A inclinação é derivada da própria expressão.",
    indexNone: "Nenhum índice",
    indexCustom: "Expressão personalizada",
    expression: "Expressão",
    goal: "Objetivo",
    maximize: "Maximizar",
    minimize: "Minimizar",
    slope: "Inclinação (log-log)",
    slopeVertical: "Reta vertical",
    dimension: "Dimensão",
    levelThrough: "Linha passando por",
    levelNone: "Nenhum material",
    levelValue: "Nível M (opcional)",
    levelAdd: "Traçar",
    levelsTitle: "Níveis traçados",
    superior: (n: number) =>
      `${n} ${n === 1 ? "material no lado favorável" : "materiais no lado favorável"}`,
    indexUnavailable: "Linha de índice indisponível",
    // D-95: the tooltip over an index line.
    indexLine: "Linha de índice",
    coverage: (plotted: number, considered: number) =>
      `${plotted} de ${considered} ${considered === 1 ? "material plotado" : "materiais plotados"}`,
    excludedTitle: "Materiais fora do mapa",
    excludedHint:
      "Nenhum material é descartado em silêncio; abaixo o motivo de cada omissão.",
    indexValue: "Índice",
    undefinedIndex: "índice indefinido",
    empty: "Nenhum material pôde ser plotado com estes eixos.",
    loading: "Calculando o mapa…",
    error: "Não foi possível montar o mapa.",
    compareSelected: "Comparar materiais do mapa",
    quality: "Qualidade",
    interval: "Faixa",
    uncertainty: "Incerteza",
    // The control panel, named group by group. Eleven controls in one row said
    // nothing about which of them change the question and which change only the
    // drawing.
    axesHint: "Escolha o que vai em cada eixo. O mapa aparece logo abaixo.",
    customize: "Personalizar o mapa",
    customizeInUse: (items: string[]) => `Em uso: ${items.join(" · ")}.`,
    customizationLabels: {
      universe: "universo de processos",
      scale: "escala linear",
      envelope: "fecho convexo",
      classes: "classes filtradas",
      layers: "camadas alteradas",
      index: "linha de índice",
    },
    groupClasses: "Classes exibidas",
    groupDisplay: "O que desenhar",
    groupIndex: "Linha de índice",
    sameAxis: "Escolha duas propriedades diferentes para os eixos.",
    notesTitle: "Observações sobre este mapa",
    levelsHint:
      "Cada nível traçado vira uma reta paralela; o lado favorável é contado abaixo.",
    figure: "Mapa de Ashby",
    guide: "guia",
    share: "Compartilhar",
    shareTooltip: "Copia o endereço da página com os filtros atuais",
    save: "Salvar",
    saveTooltip: "Salva a configuração atual do mapa com um nome",
    savedCharts: "Meus mapas salvos",
    savedChartsEmptyState: "Nenhum mapa salvo ainda",
    chartName: "Nome do mapa",
    chartNamePlaceholder: "Ex: Ligas leves e rígidas",
    cancel: "Cancelar",
    ok: "OK",
    selectedRegionTitle: "Região selecionada no mapa",
    selectedRegionBounds: (xRange: string, yRange: string) =>
      `X: ${xRange} · Y: ${yRange}`,
    selectedCount: (n: number) =>
      `${n} ${n === 1 ? "material na região" : "materiais na região"}`,
    useInSelection: "Criar estágio na Seleção",
    clearSelection: "Limpar seleção",
    // D-213: painéis, mapas clássicos, seleção que vira filtro, pontos e linha móvel.
    axesTitle: "Eixos e universo",
    groupScaleEnvelope: "Escala e envelope",
    presetsTitle: "Mapas clássicos de Ashby",
    presetsHint:
      "Um clique troca os eixos, a escala e a linha de índice. Só a pergunta vem pronta: os pontos são os do catálogo.",
    presetsError: "Não foi possível carregar os mapas clássicos.",
    presetUnavailable: (names: string) => `O catálogo não define: ${names}.`,
    presetApplied: (name: string) => `Mapa clássico aplicado: ${name}.`,
    // D-229: the answers to a click on an AI suggestion.
    axesApplied: "Eixos do mapa trocados pela sugestão da IA.",
    indexApplied: "Índice do mapa trocado pela sugestão da IA.",
    aiMaterialsOnly: "As sugestões valem para o mapa de materiais.",
    customizeAlwaysHint:
      "Escala, envelope, camadas, classes e linha de índice. Aqui um eixo também pode virar um índice.",
    selectionTitle: "Seleção no mapa",
    selectionEmpty:
      "Desenhe uma caixa ou um laço no mapa, ou marque pontos na lista abaixo dele, para comparar ou levar à Seleção.",
    selectionCount: (n: number) =>
      `${n} ${n === 1 ? "registro selecionado" : "registros selecionados"}`,
    selectionOutside: (n: number) =>
      `${n} ${n === 1 ? "está fora" : "estão fora"} do mapa atual.`,
    selectionKindBox: "Região retangular",
    selectionKindPicked: "Escolhidos no laço ou na lista",
    compareSelection: "Comparar",
    openInSelection: "Abrir na Seleção",
    // D-232: o laço e a lista agora também vão para a Seleção, como lista de
    // materiais; a região retangular continua virando um estágio de gráfico.
    openInSelectionNeedsBox:
      "Num mapa de processos a Seleção recebe só uma região retangular: desenhe uma caixa para criar o estágio.",
    openInSelectionListHint:
      "Abre a Seleção restrita a estes materiais; os limites que você acrescentar estreitam a partir deles.",
    openInSelectionCapped: (max: number) =>
      `A Seleção recebe até ${max} materiais por vez; vão os ${max} primeiros.`,
    showOnlySelection: "Mostrar só estes no mapa",
    restrictedNotice: (n: number) =>
      `Mapa restrito a ${n} ${n === 1 ? "registro" : "registros"}.`,
    showAll: "Mostrar todos",
    pointsTitle: "Pontos no mapa",
    pointsHint:
      "Setas para percorrer, Espaço para marcar. O ponto em foco é destacado no mapa e anunciado.",
    pointsCaption: (n: number) => `Pontos visíveis no mapa (${n})`,
    pointsEmpty: "Nenhum ponto visível: todas as classes estão ocultas na legenda.",
    pointSelect: (name: string) => `Marcar ${name}`,
    columnSelected: "Marcado",
    pointAnnounce: (name: string, className: string, x: string, y: string) =>
      `${name}, ${className}. ${x}; ${y}.`,
    lineTitle: "Linha de índice móvel",
    lineHint:
      "Arraste a linha no mapa (cursor “Mover linha”) ou use o controle; o servidor recalcula a linha e os dois lados.",
    lineAdd: "Pôr uma linha móvel",
    lineRemove: "Remover a linha móvel",
    lineSlider: "Nível M da linha móvel",
    lineValue: (value: string) => `M = ${value}`,
    lineBetter: (n: number) =>
      `${n} ${n === 1 ? "material no lado favorável" : "materiais no lado favorável"}`,
    lineWorse: (n: number) => `${n} do outro lado`,
    lineUndefined: (n: number) =>
      `${n} ${n === 1 ? "sem índice definido" : "sem índice definido"}`,
    lineUseBetter: "Selecionar os do lado favorável",
    lineLoading: "Recalculando a linha…",
    lineError: "Não foi possível mover a linha.",
    lineLegend: (value: string) => `M = ${value} (móvel)`,
    // D-269: find a point by its name.
    searchLabel: (record: string) => `Achar ${record.toLowerCase()} no mapa`,
    searchMaterial: "Material",
    searchHint: "Digite parte do nome; o escolhido fica destacado no mapa.",
    searchPlaceholder: "Ex.: alumínio",
    searchNoMatch: (query: string) => `Nenhum ponto deste mapa se chama “${query}”.`,
    // D-221: the inspector, the bottom sheet and the saved views.
    inspectorTitle: "Inspetor do mapa",
    inspectorOpen: "Controles do mapa",
    inspectorClose: "Fechar os controles",
    inspectorParts: { appearance: "Aparência", classes: "Classes", index: "Linha de índice" },
    classesShown: (n: number) => (n === 1 ? "1 classe" : `${n} classes`),
    viewsLabel: "Visões salvas",
    viewOpen: (name: string) => `Abrir a visão ${name}`,
    viewMenu: (name: string) => `Ações da visão ${name}`,
    pinHome: "Fixar no Início",
    unpinHome: "Tirar do Início",
    pinned: (name: string) => `${name} fixada no Início.`,
    unpinned: (name: string) => `${name} saiu do Início.`,
  },
  dashboard: {
    title: "Painel do catálogo",
    subtitle:
      "Quanto do catálogo está preenchido, com que qualidade, e como cada propriedade se distribui entre as classes.",
    loading: "Carregando o painel…",
    error: "Não foi possível carregar o painel.",
    empty: "Nenhum material cadastrado ainda.",
    materials: "Materiais ativos",
    classes: "Classes",
    properties: "Propriedades",
    overallCoverage: "Cobertura geral",
    coverageOf: (filled: number, slots: number) =>
      `${filled} de ${slots} pares preenchidos`,
    // A classe sem nenhum par material×propriedade não tem percentual: escrito,
    // nunca \"0%\" (D-24).
    noSlots: "sem pares",
    ofSlots: (slots: number) => `de ${slots} ${slots === 1 ? "par" : "pares"}`,
    coverageEmpty: "Sem pares material×propriedade para cobrir.",
    // A composição por qualidade.
    qualityMixTitle: "Composição por qualidade do dado",
    qualityMixHint: "Todo par material×propriedade do catálogo, num só lugar.",
    qualityMixFigure: "Composição por qualidade do dado",
    columnBucket: "Estado",
    columnCount: "Quantidade",
    columnShare: "Participação",
    // A cobertura por classe.
    classCoverageTitle: "Cobertura por classe",
    classCoverageHint:
      "Percentual de pares preenchidos, por classe de material.",
    classCoverageFigure: "Cobertura por classe",
    columnClass: "Classe",
    columnMaterials: "Materiais",
    columnCoverage: "Cobertura",
    filled: "Preenchido",
    declaredMissing: "Declarado ausente",
    notRecorded: "Não registrado",
    // As lacunas.
    gapsTitle: "Propriedades menos preenchidas",
    gapsHint:
      "As propriedades com menor cobertura no catálogo — por onde começar a preencher.",
    gapsEmpty: "Nenhuma propriedade cadastrada ainda.",
    // A distribuição por propriedade.
    distributionTitle: "Distribuição por propriedade",
    distributionSubtitle:
      "Mínimo, quartis, mediana e máximo de cada classe, calculados no servidor (ADR 0004).",
    property: "Propriedade",
    scale: "Escala",
    linear: "Linear",
    log: "Logarítmica",
    logDisabled:
      "Esta propriedade admite valores não positivos; a escala log não se aplica.",
    distributionEmpty:
      "Nenhuma classe tem valores registrados para esta propriedade.",
    distributionFigure: (name: string) => `Distribuição — ${name}`,
    classesWithoutData: "Classes sem dados desta propriedade",
    columnCountBox: "Materiais",
    columnMin: "Mínimo",
    columnQ1: "Q1",
    columnMedian: "Mediana",
    columnQ3: "Q3",
    columnMax: "Máximo",
  },
  compare: {
    // P2: a referência é parâmetro da pergunta, nunca estado no servidor.
    reference: "Referência",
    setReference: "Definir como referência",
    clearReference: "Limpar referência",
    isReference: "Esta é a referência",
    differenceHeader: "Dif. %",
    // Cada ausência tem razão própria, e todas parecem célula em branco (D-24).
    difference: {
      sem_referencia: "Sem referência escolhida",
      referencia: "Referência",
      valor_ausente: "Este material não tem o valor",
      referencia_ausente: "A referência não tem o valor",
      referencia_zero: "A referência vale zero: não há razão",
      escala_sem_zero:
        "Escala sem zero verdadeiro: percentual não significa nada",
    },
    // D-128: limiar de destaque e propriedades computadas.
    threshold: {
      label: "Destacar diferenças acima de (%)",
      hint: "Dispersão = (maior − menor) ÷ maior valor em módulo. Ex.: 10.",
      apply: "Destacar",
      clear: "Remover destaque",
      invalid: "Informe um número maior que 0 e até 1000 (use ponto ou vírgula).",
      summaryNone: (pct: string) =>
        `Nenhuma propriedade difere mais que ${pct}% entre os materiais.`,
      summaryTitle: (pct: string, n: number) =>
        `${n} propriedade(s) diferem mais que ${pct}% entre os materiais:`,
      summaryItem: (name: string, spread: string) => `${name} (${spread}%)`,
      above: "Acima do limiar",
      below: "Dentro do limiar",
      cellAbove: "acima do limiar",
      headerSpread: (spread: string) => `Dispersão ${spread}%`,
      unavailable: "Sem dispersão",
      spread: {
        escala_sem_zero: "Escala sem zero verdadeiro: percentual não significa nada",
        valores_insuficientes: "Menos de dois materiais têm o valor: não há dispersão",
        base_zero: "Todos os valores são zero: não há base para o percentual",
      },
      notChecked: (names: string) => `Sem dispersão calculada: ${names}.`,
    },
    computed: {
      title: "Propriedades computadas",
      description:
        "Índices calculados no servidor a partir de propriedades cadastradas, em unidade canônica composta. Faltando algum insumo, o valor fica ausente com o motivo.",
      pick: "Índices do catálogo",
      none: "Nenhum índice escolhido.",
      noneAvailable: "Não há índices cadastrados.",
      loading: "Calculando índices…",
      error: "Não foi possível calcular os índices.",
      columnMaterial: "Material",
      undefinedLabel: "Indefinido",
      summary: (defined: number, undef: number) =>
        `${defined} com valor, ${undef} sem valor`,
      expression: "Expressão",
      dimension: "Dimensão",
      tableRegion: (n: number, p: number) =>
        `Tabela de propriedades computadas, ${n} materiais por ${p} índices`,
      // D-153: a coluna calculada se diz calculada, com texto e ícone.
      badge: "Calculada",
      badgeTitle: "Valor derivado pelo servidor, não medido nem importado",
      note:
        "Cada número desta tabela é calculado: a expressão aplicada aos valores cadastrados de cada material, em unidade canônica composta. Não é medido nem importado. Faltando um insumo, o material fica sem valor, com o motivo escrito.",
      inputs: (names: string) => `Insumos: ${names}`,
      spreadNote:
        "A dispersão só é dada quando a expressão não soma nem subtrai e todos os insumos têm zero verdadeiro.",
      custom: {
        title: "Índice digitado",
        label: "Expressão",
        placeholder: "modulo_young / densidade",
        hint: "Use os nomes das propriedades, números, + - * / ** e as funções sqrt, cbrt e abs. O servidor valida e calcula; esta tela só mostra o resultado.",
        add: "Adicionar à tabela",
        examples: "Exemplos",
        useExample: (expression: string) => `Usar o exemplo ${expression}`,
        variables: (n: number) => `Variáveis disponíveis (${n})`,
        variablesLoading: "Carregando as variáveis…",
        variablesNone: "Nenhuma propriedade cadastrada.",
        listLabel: "Expressões digitadas",
        remove: "Remover expressão",
        empty: "Digite uma expressão para adicioná-la.",
        duplicate: "Esta expressão já está na tabela.",
        limit: (max: number) => `No máximo ${max} índices por comparação.`,
        genericError: "Não foi possível validar a expressão. Tente de novo.",
      },
    },
    title: "Comparador de materiais",
    subtitle:
      "Tabela, barras, radar, coordenadas paralelas e mapa de calor sobre valores normalizados no servidor.",
    materials: "Materiais",
    properties: "Propriedades",
    pickMaterials: "Selecione de 1 a 12 materiais.",
    pickProperties: "Selecione de 1 a 12 propriedades.",
    normalization: "Normalização",
    normMinmax: "Min-máx",
    normVector: "Vetorial",
    viewTable: "Tabela",
    viewBars: "Barras",
    viewRadar: "Radar",
    viewParallel: "Coordenadas paralelas",
    viewHeatmap: "Heatmap",
    columnMaterial: "Material",
    normalizedScale:
      "Escala normalizada (0 a 1; 1 = melhor entre os comparados)",
    neutralScale: "posição relativa, sem direção preferida",
    missing: "ausente",
    incomplete: "dados incompletos",
    clear: "Limpar seleção",
    loading: "Comparando…",
    error: "Não foi possível montar a comparação.",
    notesTitle: "Observações sobre os dados",
    original: "Valor original",
    canonical: "Valor normalizado (unidade canônica)",
    radarNeedsThree: "O radar precisa de ao menos três propriedades.",
    // A escala sequencial do heatmap (D-80): a rampa da seção, do pior ao melhor.
    heatLow: "0 (pior)",
    heatHigh: "1 (melhor)",
    radarSkipsMissing:
      "Materiais sem valor em alguma propriedade não são traçados no radar; veja a tabela.",
    // D-86: três passos, e só os escolhidos à vista.
    stepMaterials: "1. Materiais",
    stepProperties: "2. Propriedades",
    stepView: "3. Como ver",
    addMaterial: "Buscar e adicionar material",
    addMaterialHint: "Digite parte do nome ou da classe; cada escolha entra na lista abaixo.",
    chosenMaterials: "Materiais escolhidos",
    noneChosen: "Nenhum material escolhido ainda.",
    removeMaterial: "Remover da comparação",
    lockedUntilMaterial: "Escolha ao menos um material na barra acima.",
    lockedUntilProperty: "Escolha ao menos uma propriedade na barra acima.",
    selectedCount: (chosen: number, max: number) => `${chosen} de ${max}`,
    materialsCount: (n: number) => (n === 1 ? "1 material" : `${n} materiais`),
    limitReached: "Limite atingido. Desmarque um item para escolher outro.",
    noMaterialsFound: "Nenhum material corresponde ao filtro.",
    figure: "Comparação de materiais",
    // D-187: nenhuma figura recusa a seleção; com muitos materiais ela muda de
    // forma (linhas finas, rolagem, destaque ao passar o mouse), e diz isso aqui.
    wideHint: (n: number) =>
      n > 12
        ? `${n} materiais: a tabela rola nos dois sentidos, com o cabeçalho e a coluna do material fixos. As figuras desenham todos.`
        : null,
    denseFigure: (n: number) =>
      `${n} materiais, todos desenhados: as linhas ficam finas e translúcidas, a figura e a legenda rolam, e o material sob o mouse ou o foco aparece em destaque.`,
    rowsShown: (shown: number, total: number) => `Mostrando ${shown} de ${total} materiais na tabela.`,
    showMoreRows: (n: number) => `Mostrar mais ${n}`,
    showAllRows: "Mostrar todos",
    scrollRegion: "Figura com muitos materiais; role para ver todos",
    legendRegion: "Legenda dos materiais, rolável",
    tableRegion: (n: number, p: number) => `Tabela de comparação, ${n} materiais por ${p} propriedades`,
  },
  categories: {
    FISICA: "Física",
    MECANICA: "Mecânica",
    TERMICA: "Térmica",
    ELETRICA: "Elétrica",
    AMBIENTAL: "Ambiental",
    ECONOMICA: "Econômica",
  },
  // D-265: o selo que volta à tela (reverte o item 4 da D-138); os arquivos
  // exportados continuam sem aviso.
  demoData: {
    badge: "Dado de demonstração",
    hint: "Valores fictícios do catálogo de demonstração. Não use para decidir um projeto real.",
  },
  quality: {
    MEDIDO: "Medido",
    IMPORTADO: "Importado",
    ESTIMADO: "Estimado",
    // Not a value of the backend's DataQuality enum: absence is the *lack* of a
    // value, not a fourth kind of one. It is named here because the interface
    // has to show it, and showing it as an empty cell is what the project's
    // third principle forbids.
    AUSENTE: "Ausente",
    // A quinta coisa que o painel precisa nomear e o resto da interface não:
    // nenhuma linha existe para este par material×propriedade. Diferente de
    // AUSENTE, que é uma declaração — alguém procurou e não achou.
    NAO_REGISTRADO: "Não registrado",
  },
  qualityHint: {
    MEDIDO: "Medido diretamente, com a condição de ensaio registrada.",
    IMPORTADO: "Veio de um conjunto de dados externo, com a fonte registrada.",
    ESTIMADO: "Inferido, não medido. Confira antes de decidir com base nele.",
    AUSENTE: "Nenhum valor cadastrado. O sistema não preenche a lacuna.",
    NAO_REGISTRADO: "Nenhum registro para este par — ninguém preencheu ainda.",
  },

  // D-169: atalhos para ir de uma tela a outra sem tirar a mão do teclado.
  shortcuts: {
    title: "Atalhos de teclado",
    intro: "Aperte g e, em seguida, a letra da tela. Os atalhos não funcionam enquanto você digita num campo.",
    search: "Buscar",
    help: "Abrir esta lista",
    // D-207: os atalhos da paleta de comandos.
    paletteTitle: "Na paleta de comandos",
    paletteMove: "Escolher resultado",
    paletteRun: "Abrir ou executar",
    paletteClose: "Fechar",
    enable: "Atalhos de uma tecla",
    enableHint: "Desligue se uma tecla solta atrapalha (por exemplo, ao usar ditado por voz). A lista continua abrindo com ?.",
  },

  // D-168: sem conexão. Os cálculos moram no servidor, então o app diz isso em vez
  // de "Algo não funcionou", e aponta para as fichas já abertas (D-152).
  offline: {
    banner: "Sem conexão.",
    detail: "Buscas e cálculos precisam do servidor; o que já estava na tela pode estar desatualizado.",
    savedSheets: "Ver fichas já abertas",
    errorTitle: "Sem conexão",
    errorDescription:
      "Esta tela precisa do servidor. Quando a conexão voltar, tente de novo; as fichas já abertas continuam disponíveis para leitura.",
  },

  // D-206: as peças do sistema de design da F1 (vitrine em /app/estilo).
  ds: {
    dragHandle: (name: string) => `Mover ${name}`,
    dragHint: "Arraste, ou use Alt + seta para cima ou para baixo",
    moved: (name: string, position: number, total: number) =>
      `${name} na posição ${position} de ${total}.`,
    hideBlock: (name: string) => `Ocultar ${name}`,
    showBlock: (name: string) => `Mostrar ${name}`,
    hiddenBlock: "Oculto",
    filters: "Filtros",
    addFilter: "Filtro",
    addFilterMenu: "Adicionar filtro",
    clearFilters: "Limpar",
    anyValue: "Qualquer",
    filterChip: (field: string, value: string) => `${field}: ${value}`,
    removeFilter: (field: string) => `Remover o filtro ${field}`,
    // D-250: um filtro de várias escolhas — a primeira e quantas mais.
    filterChipMany: (field: string, first: string, more: number) =>
      `${field}: ${first} + ${more.toLocaleString("pt-BR")}`,
    manyHint: "Marque uma ou mais; vale qualquer uma delas.",
    // D-217: quantos materiais a opção deixaria, os outros filtros aplicados.
    optionCount: (label: string, count: number) =>
      `${label}, ${count.toLocaleString("pt-BR")} ${count === 1 ? "resultado" : "resultados"}`,
    pagination: "Paginação",
    previousPage: "Página anterior",
    nextPage: "Próxima página",
    pageOf: (page: number, pages: number) =>
      `Página ${page.toLocaleString("pt-BR")} de ${pages.toLocaleString("pt-BR")}`,
    noMoreFilters: "Todos os filtros já estão na barra.",
    moreActions: "Mais ações",
    titleLabel: "Título",
    outline: "Nesta página",
    // D-220: InlineTable.
    rowActions: (row: string) => `Ações de ${row}`,
    duplicateRow: "Duplicar",
    removeRow: "Remover",
    rowRemoved: (row: string) => `${row} removido.`,
    undo: "Desfazer",
    expandSection: (title: string) => `Mostrar ${title}`,
    collapseSection: (title: string) => `Recolher ${title}`,
    templates: "Comece por um modelo",
    sidePeekOpen: "Abrir página",
    close: "Fechar",
    workbenchInputs: "Entradas",
    workbenchResult: "Resultado",
    workbenchMethod: "Como se calcula",
    searchOpen: "Buscar",
    // D-209: visões salvas (abas de uma base).
    views: "Visões",
    allView: "Todos",
    newView: "Visão",
    newViewMenu: "Nova visão",
    kindTable: "Tabela",
    kindGallery: "Galeria",
    kindList: "Lista",
    renameView: "Renomear",
    deleteView: "Excluir",
    viewActions: (name: string) => `Ações da visão ${name}`,
    renameTitle: "Renomear visão",
    nameLabel: "Nome",
    save: "Salvar",
    cancel: "Cancelar",
    saveChanges: "Salvar na visão",
    viewChanged: "Filtros mudaram",
    viewWhat: (name: string) => `Visão “${name}”`,
    viewsError: "Não foi possível carregar as visões salvas.",
    viewCreated: (name: string) => `Visão “${name}” criada.`,
    viewSaved: (name: string) => `Visão “${name}” atualizada.`,
  },

  ui: {
    // D-264: a result row keeps its secondary figures folded.
    showDetails: "Detalhes",
    hideDetails: "Fechar",
    showDetailsOf: (name: string) => `Detalhes de ${name}`,
    hideDetailsOf: (name: string) => `Fechar os detalhes de ${name}`,
    detailsColumn: "Detalhes",
    loading: "Carregando…",
    errorTitle: "Algo não funcionou",
    retry: "Tentar novamente",
    close: "Fechar",
    details: "Detalhes",
    skipToContent: "Pular para o conteúdo",
    openMenu: "Abrir menu",
    closeMenu: "Fechar menu",
    mainNav: "Navegação principal",
    collapseSidebar: "Recolher a barra lateral",
    expandSidebar: "Expandir a barra lateral",
    steps: "Etapas",
    views: "Visualizações",
    stepDone: "concluída",
    stepBlocked: "bloqueada",
    // D-85: o vocabulário da tela guiada.
    change: "Alterar",
    advancedOptions: "Opções avançadas",
    comboboxPlaceholder: "Digite para buscar…",
    // D-212: os padrões de página.
    moreActions: "Mais ações",
    pageActions: "Ações da página",
    info: "Mais informações",
    // D-220: a live result being asked about again.
    updating: "Atualizando…",
    paramsPanel: "Parâmetros",
    resultPanel: "Resultado",
    loadingTable: "Carregando a tabela…",
    loadingChart: "Carregando o gráfico…",
    loadingSheet: "Carregando a ficha…",
    copyLink: "Copiar o link desta configuração",
    copyLinkHint: "Quem abrir o link vê os mesmos parâmetros.",
    copyLinkDone: "Link copiado.",
    copyLinkFailed: "O navegador não permitiu copiar. O endereço da barra já é o link: copie-o de lá.",
    comboboxNoMatch: (query: string) =>
      query.trim() ? `Nada encontrado para “${query.trim()}”.` : "Nenhuma opção disponível.",
    theme: {
      label: "Tema",
      light: "Claro",
      dark: "Escuro",
      system: "Sistema",
    },
  },

  // P1-4: a ficha do processo e o registro de família.
  processes: {
    title: "Processos de fabricação",
    subtitle:
      "O segundo universo do método: o que conforma, une e trata um material. Navegue por família ou abra a ficha de um processo.",
    loading: "Carregando processos…",
    error: "Não foi possível carregar os processos.",
    empty: "Nenhum processo cadastrado.",
    familiesTitle: "Famílias",
    // D-209: a base de processos.
    searchLabel: "Buscar processo",
    searchPlaceholder: "Nome do processo",
    filterFamily: "Família",
    filterClass: "Subfamília",
    filterUse: "Uso no catálogo",
    useWith: "Serve materiais",
    useWithout: "Sem material vinculado",
    columnProcess: "Processo",
    columnFamily: "Família",
    columnClass: "Subfamília",
    columnMaterials: "Materiais",
    shownCount: (n: number) => (n === 1 ? "1 processo" : `${n} processos`),
    emptyFiltered: "Nenhum processo com estes filtros.",
    clearFilters: "Limpar filtros",
    countProcesses: (n: number) => (n === 1 ? "1 processo" : `${n} processos`),
    // D-254: a family with many processes is grouped by sub-family, each section folding.
    groupDirect: "Sem subfamília",
    groupMarked: (n: number) => (n === 1 ? "1 marcado" : `${n} marcados`),
    groupsRegion: (family: string) => `Subfamílias de ${family}`,
    groupsOpenAll: "Abrir todas",
    groupsCloseAll: "Recolher todas",
    countDirect: (n: number) =>
      n === 1 ? "1 processo aqui" : `${n} processos aqui`,
    countBelow: (n: number) => `${n} no total, contando as subfamílias`,
    // Ausência escrita (D-24): pasta vazia é um estado, e não um card em branco.
    emptyFolder: "Nenhum processo cadastrado diretamente nesta família.",
    emptyFolderWithChildren:
      "Nenhum processo diretamente aqui — o que esta família guarda está nas subfamílias abaixo.",
    subfamilies: "Subfamílias",
    attributes: "Atributos",
    attributesHint:
      "Cada valor traz o trilho de proveniência inteiro: o que foi informado, em que unidade, como foi convertido e de onde veio.",
    noAttributes: "Nenhum atributo cadastrado para este processo.",
    materialsServed: (n: number) =>
      n === 1
        ? "Serve 1 material do catálogo"
        : `Serve ${n} materiais do catálogo`,
    noMaterialsServed: "Nenhum material do catálogo vinculado a este processo.",
    family: "Família",
    notFound: "Processo não encontrado.",
    familyNotFound: "Família de processo não encontrada.",
    backToProcesses: "Todos os processos",
    // O tipo do valor é o que diz por qual regra ele é comparado (D-59).
    kind: "Tipo de valor",
    kindESCALAR: "Escalar",
    kindENVELOPE: "Envelope de capacidade",
    kindDISCRETO: "Discreto",
    kindEnvelopeHint:
      "Comparado por alcance: a faixa atende um limiar quando o alcança, e não pelo ponto médio.",
    kindDiscretoHint:
      "Pertinência a um vocabulário fechado, sem unidade e sem ordem.",
    // D-219: matriz material × processo, filtros por capacidade e comparação.
    modeLabel: "Modo",
    modeList: "Processos",
    modeMatrix: "Matriz com materiais",
    matrixTitle: "Matriz material × processo",
    matrixHint:
      "Cada célula conta quantos materiais da família o processo atende. Célula vazia: nenhum material daquela família está vinculado ao processo.",
    matrixNone: "nenhum",
    matrixCell: (n: number, family: string) =>
      n === 1 ? `1 material de ${family}` : `${n} materiais de ${family}`,
    matrixError: "Não foi possível carregar a matriz.",
    capabilityTitle: "O que o processo precisa fazer",
    capabilityHint:
      "Mantém o processo cuja faixa alcança o valor (a faixa de 0,1 a 10 kg faz uma peça de 5 kg). Processo sem esse dado cadastrado sai da lista e é contado ao lado.",
    capMass: "Massa da peça",
    capThickness: "Espessura de seção",
    capBatch: "Lote de peças (no máximo)",
    capBatchHint: "Mantém processos que se pagam a partir deste lote ou menos.",
    capUnit: "Unidade",
    capNoTolerance:
      "Tolerância dimensional ainda não é atributo cadastrado dos processos; o filtro só aparece quando houver dado.",
    withoutData: (name: string, n: number) =>
      n === 1
        ? `1 processo sem dado de ${name} ficou de fora.`
        : `${n} processos sem dado de ${name} ficaram de fora.`,
    columnMass: "Massa",
    columnThickness: "Espessura",
    columnBatch: "Lote econômico",
    columnCompare: "Comparar",
    compareRow: (name: string) => `Comparar ${name}`,
    compareTitle: "Comparação lado a lado",
    compareHint: "Até 4 processos. Cada valor mantém a unidade e a qualidade do dado.",
    comparePick: "Marque de 2 a 4 processos para comparar, em qualquer visão.",
    compareLimit: "O limite é de 4 processos por comparação.",
    compareClear: "Limpar comparação",
    compareAttribute: "Atributo",
    compareRemove: (name: string) => `Tirar ${name} da comparação`,
    compareError: "Não foi possível carregar um dos processos.",
    compareCount: (n: number) => (n === 1 ? "1 selecionado" : `${n} selecionados`),
  },

  // D-130b: glossário de propriedades — verbetes conceituais, com fonte e licença.
  glossary: {
    title: "Glossário de propriedades",
    subtitle:
      "O que cada grandeza do catálogo significa e como se mede. Os verbetes são conceituais: não trazem valores típicos de material.",
    loading: "Carregando o glossário…",
    error: "Não foi possível carregar o glossário.",
    empty: "Nenhum verbete cadastrado no glossário.",
    noMatch: (q: string) => `Nenhum verbete corresponde a “${q}”.`,
    filter: "Filtrar por nome",
    filterHint: "Digite parte do nome ou do identificador da propriedade.",
    count: (n: number) => (n === 1 ? "1 verbete" : `${n} verbetes`),
    // Ausência escrita (D-24): slug sem verbete nunca vira vazio nem texto inventado.
    missing: "Sem verbete no glossário",
    missingHint: "Esta propriedade ainda não tem verbete conceitual no glossário.",
    definition: "Definição",
    howMeasured: "Como se mede",
    howMeasuredMissing: "Sem descrição do método de medida neste verbete.",
    reference: "Referência",
    referenceMissing: "Nenhuma norma citada neste verbete.",
    license: "Licença do texto",
    review: "Estado de revisão",
    reviewDraft: "Rascunho — ainda não revisado pelo autor",
    reviewDone: "Revisado pelo autor",
    seeInGlossary: "Ver no glossário",
    hintLabel: (name: string) => `O que é ${name}? Abrir verbete do glossário`,
    hintLoading: "Carregando verbete…",
    hintError: "Não foi possível carregar o verbete.",
    // D-209: o glossário como wiki — índice por letra e verbete aberto ao lado.
    lettersLabel: "Índice por letra",
    // D-219: do verbete para o uso.
    useTitle: "Usar esta propriedade",
    useAsAxis: "Usar como eixo no Mapa",
    useAsConstraint: "Usar como restrição na Seleção",
    filterState: "Estado",
    stateReviewed: "Revisado",
    stateDraft: "Rascunho",
    stateMissing: "Sem verbete",
    openEntry: (name: string) => `Abrir o verbete ${name}`,
    summaryMissing: "Sem resumo: esta propriedade ainda não tem verbete.",
    identifier: "Identificador",
  },

  // D-151: notas de família — o que a família é, por que se comporta assim, onde
  // se usa e o que conferir. Conceituais: nenhum valor de propriedade.
  familyNotes: {
    title: "Glossário de famílias",
    subtitle:
      "O que cada família de materiais é, por que se comporta como se comporta, onde se usa e o que conferir ao escolhê-la. As notas são conceituais: não trazem valores de propriedade.",
    navLabel: "Seções do glossário",
    navProperties: "Propriedades",
    navFamilies: "Famílias",
    loading: "Carregando as notas de família…",
    error: "Não foi possível carregar as notas de família.",
    empty: "Nenhuma família no catálogo e nenhuma nota cadastrada.",
    noMatch: (q: string) => `Nenhuma família corresponde a “${q}”.`,
    filter: "Filtrar por nome",
    filterHint: "Digite parte do nome ou do identificador da família.",
    count: (n: number) => (n === 1 ? "1 família" : `${n.toLocaleString("pt-BR")} famílias`),
    // Ausência escrita (D-24): família sem nota nunca vira vazio nem texto inventado.
    missing: "Sem nota para esta família",
    missingHint: "Esta família ainda não tem nota conceitual no glossário.",
    about: (name: string) => `Sobre a família ${name}`,
    whenToUse: "Quando escolher",
    watchOut: "Cuidados na seleção",
    reference: "Referência",
    referenceMissing: "Nenhuma norma citada nesta nota.",
    license: "Licença do texto",
    review: "Estado de revisão",
    seeAll: "Ver todas as notas de família",
    seeInCatalog: "Ver a família no catálogo",
    inlineLoading: "Carregando a nota da família…",
    inlineError: "Não foi possível carregar a nota da família.",
    retry: "Tentar de novo",
  },

  // P1-4: o registro de família, nos dois universos.
  family: {
    applications: "Onde se usa",
    characteristics: "O que caracteriza",
    // A prosa ausente é o quarto estado do dado, e tem rótulo escrito.
    unwritten: "Ninguém escreveu este texto ainda.",
    inThisFamily: "Nesta família",
    subclasses: "Subclasses",
    // D-205: no topo do catálogo não há classe-mãe; o que se lista são famílias.
    families: "Famílias",
    countMaterials: (n: number) => (n === 1 ? "1 material" : `${n} materiais`),
    countDirect: (n: number) =>
      n === 1 ? "1 material aqui" : `${n} materiais aqui`,
    countBelow: (n: number) => `${n} no total, contando as subclasses`,
    emptyFolder: "Nenhum material cadastrado diretamente nesta classe.",
    emptyFolderWithChildren:
      "Nenhum material diretamente aqui — o que esta classe guarda está nas subclasses abaixo.",
    notFound: "Classe não encontrada.",
    allClasses: "Todo o catálogo",
  },

  provenance: {
    title: "De onde vem este valor",
    trigger: "Ver a proveniência deste valor",
    legendTitle: "Como ler a qualidade do dado",
    original: "Valor original",
    normalized: "Valor normalizado",
    conversion: "Conversão",
    uncertainty: "Incerteza",
    range: "Faixa",
    typical: "Típico",
    condition: "Condição de medição",
    source: "Fonte",
    notes: "Observações",
    unknown: "não informado",
    missingTitle: "Sem valor cadastrado",
    missingBody:
      "Nenhum valor foi medido, importado ou estimado para esta propriedade neste material. O sistema não supõe um.",
  },

  indexCard: {
    title: "Índice de desempenho",
    validity: "Condições de validade",
    assumptionFuncao: "Função",
    assumptionGeometria: "Geometria",
    assumptionObjetivo: "Objetivo",
    assumptionRestricao: "Limite",
    assumptionReferencia: "Referência",
    expression: "Expressão",
    dimension: "Dimensão do resultado",
    goal: "Objetivo",
    maximize: "Maximizar",
    minimize: "Minimizar",
    slope: "Inclinação (log-log)",
    slopeVertical: "Reta vertical",
    slopeUnavailable: "Sem reta de índice nestes eixos",
    noAssumptions: "Este índice não declara hipóteses.",
    noAssumptionsHint:
      "Sem função, geometria, objetivo e limite declarados não é possível verificar se ele se aplica ao seu problema. Ele continua calculável; a responsabilidade pela aplicação é sua.",
    warning:
      "Um índice só vale nas condições em que foi derivado. Confira função, geometria e limite antes de usá-lo.",
    selectLabel: "Escolha o índice de desempenho",
    selected: "Selecionado",
    select: "Selecionar",
    none: "Nenhum índice",
    noneHint: "A classificação usará apenas os critérios de propriedade.",
    custom: "Expressão personalizada",
    customHint: "Você declara a expressão e as hipóteses.",
  },

  // D-196: a tela de Aparência. Tudo fica neste aparelho, como o tema.
  // D-228: the AI diagnosis — what the server has configured and a live test.
  aiDiagnostics: {
    title: "Diagnóstico da IA",
    hint: "Confere o modelo, os embeddings e a busca na web deste servidor. O teste não gasta a sua cota diária de IA.",
    run: "Testar a IA agora",
    running: "Testando…",
    statusLoading: "Lendo a configuração da IA…",
    statusError: "Não foi possível ler a configuração da IA.",
    runError: "O diagnóstico não pôde ser feito.",
    off: "Camada de IA desativada neste servidor.",
    simulated: "Provedor simulado: regras locais, sem rede e sem cota.",
    providerLine: (provider: string, model: string, host: string) =>
      [provider, model, host].filter(Boolean).join(" · "),
    configuredTitle: "Configurado",
    resultTitle: "Resultado do teste",
    configured: "Configurado",
    notConfigured: "Não configurado",
    statusLabel: { ok: "Funcionando", erro: "Com erro", nao_configurado: "Não configurado" },
    latency: (ms: number) => `${ms.toLocaleString("pt-BR")} ms`,
    allOk: "Tudo o que está configurado respondeu.",
    someFailed: "Alguma capacidade configurada falhou; veja abaixo.",
    remaining: (n: number) =>
      n === 1 ? "Você pode rodar mais 1 diagnóstico nesta hora." : `Você pode rodar mais ${n} diagnósticos nesta hora.`,
  },
  appearance: {
    syncIdle: "Cor, contraste, movimento e barra lateral ficam guardados na sua conta.",
    syncSaving: "Guardando na sua conta…",
    syncSaved: "Guardado na sua conta: vale em todos os aparelhos em que você entrar.",
    syncLocal:
      "Não foi possível guardar na sua conta agora. A escolha vale só neste aparelho; a próxima mudança tenta de novo.",
    title: "Aparência",
    description:
      "Cor, contraste, movimento e barra lateral ficam na sua conta e valem em todos os aparelhos em que você entrar. Tema, ambiente e densidade valem só neste aparelho.",
    open: "Aparência",
    themeTitle: "Tema",
    themeHint: "Claro, escuro ou o mesmo do sistema.",
    contrastTitle: "Contraste",
    contrastHint:
      "O padrão já passa de 4,5:1 no texto. Médio e alto escurecem contornos e textos secundários. Sem escolha, segue o \u201caumentar contraste\u201d do sistema.",
    contrast: { standard: "Padrão", medium: "Médio", high: "Alto" },
    colorTitle: "Cor do app",
    colorHint:
      "A cor gera os botões, os chips e o item ativo. As cores de qualidade do dado e as dos gráficos nunca mudam.",
    colorGroup: "Cor do app",
    colors: {
      route: "Uma cor por tela",
      azul: "Azul",
      "verde-azulado": "Verde-azulado",
      verde: "Verde",
      violeta: "Violeta",
      rosa: "Rosa",
      terracota: "Terracota",
    },
    colorChosen: (name: string) => `Cor do app: ${name}.`,
    motionTitle: "Movimento",
    motionHint: "Padrão usa as molas do M3 e segue o \u201creduzir movimento\u201d do sistema. Reduzido desliga as transições aqui.",
    motion: { standard: "Padrão", reduced: "Reduzido" },
    densityTitle: "Densidade das tabelas",
    densityHint: "Vale para todas as tabelas; cada uma ainda pode trocar na hora.",
    density: { comfortable: "Confortável", compact: "Compacta" },
    // D-236b: the rail is dark by default; light only in the light theme.
    railTitle: "Barra lateral",
    railHint: "Escura é o padrão. Clara vale no tema claro; no escuro a barra continua escura.",
    rail: { dark: "Escura", light: "Clara" },
    // D-256: the ambience is a costume. It never changes a number, a colour role or a name.
    ambienceTitle: "Ambiente",
    ambienceHint:
      "Engenharia é o app de sempre. Oficina veste as mesmas telas como um local de trabalho: bancada de madeira, papel, aço na barra lateral e o Catálogo como um arquivo de gavetas. Os números, as cores de qualidade e os gráficos são os mesmos. Vale neste aparelho.",
    ambience: { engenharia: "Engenharia", oficina: "Oficina" },
    ambienceChosen: (name: string) => `Ambiente: ${name}.`,
    previewTitle: "Prévia",
    previewEyebrow: "Início",
    previewHeading: "O que a peça precisa fazer?",
    previewPrimary: "Montar a seleção",
    previewTonal: "Ver exemplo",
    previewActive: "Item ativo do trilho",
    fixedTitle: "Não mudam com a cor nem com o contraste",
    fixedChart: "Paleta dos gráficos (Okabe–Ito)",
  },
  home: {
    // D-221: the maps pinned from Mapas, on this device.
    pinnedTitle: "Mapas fixados",
    pinnedHint: "Fixados em Mapas, neste aparelho. Abrir pede o mapa salvo de novo ao servidor.",
    // D-132: a home que devolve o leitor ao que ele estava fazendo.
    greeting: (name: string) => `Olá, ${name}.`,
    recentTitle: "Vistos recentemente",
    recentHint: "O que você abriu por último, para voltar sem buscar.",
    recentEmpty: "Nada visto ainda.",
    recentEmptyHint: "Os materiais e processos que você abrir aparecem aqui.",
    recentError: "Não foi possível carregar o que você viu recentemente.",
    lead: "Descreva o que quer projetar e receba uma proposta com os melhores materiais do catálogo, cada limite com a sua origem à vista.",
    lead2:
      "Nenhuma propriedade é inventada: todo número na tela veio de um valor cadastrado ou de " +
      "um cálculo determinístico, e a origem de cada um está a um gesto de distância.",
    methodTitle: "O método, em quatro passos",
    methodDisclosure: "Como funciona: o método em quatro passos",
    methodHint:
      "É o percurso de Ashby: descreva a função, diga o que se quer otimizar, elimine com limites e leia o resultado com a proveniência de cada número. O cálculo filtra e só então ordena — a ordem da tela é a de quem pensa o problema.",
    // D-88: chaves por nome, não por posição — a ordem da tela mudou uma vez e
    // \"step2\" passaria a querer dizer outra coisa.
    stepFunction: "Função",
    stepFunctionHint: "O que o componente faz e o que se quer otimizar.",
    stepObjective: "Objetivo",
    stepObjectiveHint: "Um índice de mérito e os critérios de classificação, com os pesos somando 1.",
    stepConstraints: "Limites",
    stepConstraintsHint: "Cada uma elimina candidatos, e o funil mostra quantos.",
    stepResults: "Resultados",
    stepResultsHint: "Classificação, contribuições, excluídos e sensibilidade.",
    start: "Começar um estudo",
    browse: "Explorar o catálogo",
    // D-195: começar escrevendo, como num app do Google. D-225: o texto vai para o
    // assistente de projeto, que monta uma proposta; os números dela dizem de onde
    // vieram e os materiais vêm sempre do catálogo. Sem a IA, volta a ser a função.
    composer: {
      title: "Assistente de projeto",
      label: "Descreva o projeto ou a peça",
      placeholder:
        "Ex.: quero fazer uma roupa de esqui · quero construir um prédio que caiba algumas pessoas · viga leve a 80 °C",
      hint: "Escreva do seu jeito, com ou sem números. Ctrl ou ⌘ + Enter envia.",
      submit: "Montar a proposta",
      suggestionsLabel: "Sugestões para começar",
      suggestions: [
        "Roupa de esqui",
        "Prédio para 50 pessoas",
        "Viga leve e rígida em flexão",
        "Mola que guarde muita energia elástica",
        "Painel isolante térmico e barato",
        "Eixo que resista à fadiga",
      ],
    },
    // D-195: o menu "Novo" (FAB do M3 Expressive).
    newMenu: {
      label: "Novo",
      study: "Estudo de seleção",
      material: "Material próprio",
      notebook: "Caderno",
      notebookError: "Não foi possível criar o caderno. Tente de novo.",
    },
    savedTitle: "Retomar um estudo",
    savedHint:
      "Estudos salvos ficam disponíveis para reabrir e executar de novo.",
    savedEmpty: "Nenhum estudo salvo ainda.",
    savedEmptyHint:
      "O primeiro sai da tela de seleção, no botão “Salvar estudo”.",
    savedError: "Não foi possível carregar os estudos salvos.",
    resume: "Retomar",
    // Counted nouns, both forms. Lowercasing another label to reuse it breaks
    // the moment a label starts with an acronym.
    constraintOne: "limite",
    constraintMany: "limites",
    criterionOne: "critério",
    criterionMany: "critérios",
    // D-232b (F6): the Início as movable blocks, arranged in the account.
    blocks: {
      label: "Blocos do Início",
      hint: "Arraste pela alça ⋮⋮ ou use Alt + seta para mudar a ordem; o olho oculta um bloco. A arrumação fica guardada na sua conta.",
      reset: "Voltar à arrumação padrão",
      empty: (name: string) => `${name}: nada por enquanto.`,
      names: {
        guia: "Primeiros passos",
        retomar: "Continue de onde parou",
        recentes: "Vistos recentemente",
        estudos: "Retomar um estudo",
        atalhos: "O que você quer fazer?",
        novidades: "Novidades do catálogo",
        mapas: "Mapas fixados",
        explorar: "Ou explore os dados",
      },
    },
    exploreTitle: "Ou explore os dados",
    catalogHint: "Materiais, propriedades e a proveniência de cada valor.",
    mapsHint: "Mapa de Ashby com envelopes por classe e linhas de índice.",
    compareHint: "Tabela, barras, radar e mapa de calor sobre valores normalizados.",
    importHint: "Traga uma planilha CSV ou XLSX com validação linha a linha.",
    // D-222: o que o início devolve a quem volta, sem endpoint novo — o rascunho
    // da seleção vive neste navegador, o mapa vem das páginas vistas, o caderno
    // da lista que já existe.
    resumeTitle: "Continue de onde parou",
    resumeHint: "O que ficou aberto neste aparelho e na sua conta.",
    resumeDraft: "Seleção em rascunho",
    resumeDraftFallback: "Estudo sem nome",
    resumeDraftSaved: (when: string) => `Guardado neste navegador em ${when}.`,
    resumeDraftOpen: "Retomar a seleção",
    resumeMap: "Último mapa",
    resumeMapHint: "O mapa de Ashby que você abriu por último.",
    resumeMapOpen: "Abrir o mapa",
    resumeNotebook: "Caderno recente",
    resumeNotebookSources: (n: number) => `${n} ${n === 1 ? "fonte" : "fontes"}`,
    resumeNotebookOpen: "Abrir o caderno",
    // Atalhos: o que se faz, não onde fica. “Ou explore os dados” continua abaixo.
    tasksTitle: "O que você quer fazer?",
    tasks: [
      { href: "/app/selecao", label: "Escolher um material", hint: "Da função da peça ao ranking, com cada limite à vista." },
      { href: "/app/comparar", label: "Comparar candidatos", hint: "Tabela, barras, radar e mapa de calor sobre valores normalizados." },
      { href: "/app/mapas", label: "Ver o mapa de Ashby", hint: "Envelopes por classe e linhas de índice." },
      { href: "/app/dimensionar", label: "Dimensionar uma peça", hint: "Do caso de carga à massa e ao material que a cumpre." },
      { href: "/app/cadernos", label: "Estudar com suas fontes", hint: "Um caderno que responde só com o que você anexou." },
      { href: "/app/importar", label: "Importar uma planilha", hint: "CSV ou XLSX com validação linha a linha." },
    ],
    // Guia de primeiro uso: dispensável, lembrado só neste aparelho.
    guideTitle: "Primeiros passos",
    guideHint: "Três passos para o primeiro estudo. Marque o que já fez; dispense quando quiser.",
    guideDismiss: "Dispensar o guia",
    guideReopen: "Mostrar os primeiros passos",
    guideOpen: "Abrir",
    guideSteps: [
      { id: "funcao", label: "Descreva a função da peça", hint: "Escreva no campo acima ou abra a seleção.", href: "/app/selecao" },
      { id: "mapa", label: "Olhe os candidatos no mapa", hint: "Cada ponto é um material cadastrado.", href: "/app/mapas" },
      { id: "origem", label: "Confira a origem de um valor", hint: "Abra uma ficha e veja de onde veio cada número.", href: "/app/catalogo" },
    ],
    guideProgress: (done: number, total: number) => `${done} de ${total} passos feitos`,
    // Novidades: só o que a tabela de releases já diz; nada é inferido.
    newsTitle: "Novidades do catálogo",
    newsHint: "A versão mais recente do catálogo oficial.",
    newsRelease: (name: string, release: string | null) => (release ? `${name}, versão ${release}` : name),
    newsCount: (n: number) => `${n} ${n === 1 ? "material" : "materiais"}`,
    newsWhen: (when: string) => `Importada em ${when}.`,
    newsOpen: "Ver as mudanças entre versões",
  },

  auth: {
    loginTitle: "Entrar",
    loginSubtitle: "Entre com sua conta Google para usar o MaterialSelect AI.",
    loginButton: "Entrar com Google",
    loginHint:
      "Usamos apenas seu nome, e-mail e foto do Google para identificar sua sessão.",
    // D-222: o que a pessoa precisa saber antes de clicar, e a saída para quem chegou por engano.
    loginAccess: "Não é preciso assinar nem pagar: o acesso é aberto a qualquer conta Google.",
    loginBack: "Voltar à página inicial",
    // D-236b: the brand side of /entrar and /assinatura.
    entryPhrase: "Da função da peça ao material escolhido, com a origem de cada número à vista.",
    entryCredit: "Trabalho de Conclusão de Curso em Engenharia de Materiais — UFRGS.",
    // D-222: a página inicial em uma tela — o que o app faz e o caminho para entrar.
    landingPoints: [
      { title: "Descreva a função", text: "Do que a peça precisa fazer ao índice de mérito, com cada limite à vista." },
      { title: "Compare no mapa", text: "Mapas de Ashby, tabelas e radar sobre os mesmos valores cadastrados." },
      { title: "Confira a origem", text: "Nenhuma propriedade é inventada: cada número traz a fonte ou o cálculo que o gerou." },
    ],
    landingEnter: "Já tem acesso? Entrar",
    // D-236b: the landing explains the method with the app's own screens.
    landing: {
      nav: "Navegação da página inicial",
      navEnter: "Entrar",
      heroQuestion: "O que a peça precisa fazer?",
      heroLead:
        "Descreva a função, diga o que otimizar e elimine com limites. O MaterialSelect AI ordena os materiais do catálogo pelo método de Ashby e mostra de onde veio cada número.",
      methodEyebrow: "O método",
      methodTitle: "Da função ao material, em três passos",
      methodLead: "O percurso de Ashby, o mesmo de uma disciplina de seleção de materiais. As imagens são telas do próprio app, com o catálogo de demonstração.",
      steps: [
        {
          title: "Função",
          text: "Diga o que a peça faz e o que se quer otimizar. O estudo vira um documento, com o índice de mérito escrito como fórmula.",
          image: "/landing/funcao.webp",
          alt: "Estudo “Viga leve de bicicleta” com função, objetivo, três limites e a variável livre preenchidos, e os quatro passos do estudo.",
        },
        {
          title: "Limites",
          text: "Cada limite elimina candidatos à vista: o funil diz quantos restam e quantos cada limite tirou, calculado no servidor.",
          image: "/landing/limites.webp",
          alt: "Passo Limites com o módulo de Young maior ou igual a 70 GPa e o funil de candidatos: de 678 materiais, 241 continuam.",
        },
        {
          title: "Resultado",
          text: "O ranking pelo índice, com o vencedor explicado e a origem de cada valor a um toque. Dali, o mapa e o comparador.",
          image: "/landing/resultado.webp",
          alt: "Resultado com o vencedor, a nota ponderada e a tabela dos cinco primeiros materiais com índice e pontuação.",
        },
      ],
      guaranteesEyebrow: "O que não muda",
      guaranteesTitle: "O que o app garante",
      guarantees: [
        {
          title: "Nenhum número inventado",
          text: "Toda propriedade veio de um valor cadastrado ou de um cálculo determinístico do servidor. A IA interpreta e explica; nunca produz um valor.",
        },
        {
          title: "A origem a um toque",
          text: "Cada valor leva a fonte, a unidade original e a conversão feita, para conferir e citar.",
        },
        {
          title: "Ausência escrita",
          text: "Quando um dado falta, a tela diz que falta: nunca zero, traço ou célula vazia.",
        },
      ],
      footer: "Rodapé",
      footerGlossary: "Glossário",
      footerEnter: "Entrar",
      footerStart: "Começar um estudo",
    },
    // D-198: the API's Google callback never ends in a 500; it redirects here
    // with `?erro=<code>`. One message per code; an unknown code reads as
    // `falha`. The button stays below, so "try again" is one click.
    loginErrorTitle: "Não foi possível entrar",
    loginRetry: "Tente de novo pelo botão abaixo.",
    loginErrors: {
      sessao:
        "O login foi interrompido ou demorou demais. Isso acontece ao cancelar a escolha da conta ou voltar pelo navegador.",
      dominio: "Esta conta Google não pertence ao domínio permitido neste servidor.",
      email: "O e-mail desta conta Google ainda não foi verificado pelo Google.",
      indisponivel:
        "O servidor ou o Google não responderam a tempo. Costuma passar na segunda tentativa.",
      falha: "Ocorreu um erro inesperado no login. Ele foi registrado para correção.",
    },
    checkingSession: "Verificando sessão…",
    checkingSubscription: "Verificando assinatura…",
    redirecting: "Redirecionando…",
    logout: "Sair",
    loggingOut: "Saindo…",
  },

  // D-238: a cell that edits in place (EditableText).
  editable: {
    edit: (what: string, item: string) => `Editar ${what.toLocaleLowerCase("pt-BR")}: ${item}`,
    fieldLabel: (what: string, item: string) => `${what} de ${item}`,
    hint: "Enter salva, Esc cancela.",
    hintMultiline: "Ctrl + Enter ou sair do campo salva, Esc cancela.",
    saved: (what: string, item: string) => `${what} de ${item} salvo.`,
    failed: "Não foi possível salvar. Nada mudou.",
    required: (what: string) => `${what} não pode ficar vazio.`,
    empty: "Sem texto",
  },
  // D-236b: Conta, inside the app — profile, access, today's AI use, Aparência, sair.
  account: {
    title: "Conta",
    description: "Quem está conectado, o que dá acesso à ferramenta e quanto da IA você usou hoje.",
    open: "Conta",
    profileTitle: "Perfil",
    name: "Nome",
    email: "E-mail",
    role: "Papel",
    roleStudent: "Estudante",
    roleStudentHint: "Cria e edita os próprios registros e estudos; o catálogo compartilhado é somente leitura.",
    roleCurator: "Curadoria do catálogo",
    roleCuratorHint: "Pode alterar o catálogo compartilhado: materiais, classes, propriedades e importações.",
    planTitle: "Acesso",
    planOpen: "Acesso aberto: a sua conta Google basta, sem assinatura e sem cobrança.",
    planActive: "Assinatura ativa.",
    planActiveUntil: (date: string) => `Assinatura ativa até ${date}.`,
    usageTitle: "Uso da IA hoje",
    usageHint: "Os limites são por pessoa e por dia, e voltam a zero à meia-noite. Contados pelo servidor.",
    usedOf: (used: number, limit: number) =>
      `${used.toLocaleString("pt-BR")} de ${limit.toLocaleString("pt-BR")}`,
    usageQuestions: "Perguntas aos Cadernos",
    usageQuestionsHint: (aiLimit: number) =>
      `Conversa e guia dos Cadernos. As outras chamadas de IA usam o mesmo contador, até ${aiLimit.toLocaleString("pt-BR")} por dia.`,
    usageArtifacts: "Gerações do Estúdio",
    usageArtifactsHint: "Resumos, relatórios, testes e demais itens do Estúdio. Uma geração que falha não conta.",
    usageFetches: "Buscas e links externos",
    usageFetchesHint: "Páginas, vídeos e buscas na web trazidos para os Cadernos, com sucesso ou não.",
    appearanceHint: "Tema, contraste, cor do app, barra lateral e densidade. Valem neste aparelho.",
    appearanceOpen: "Abrir a Aparência",
  },
  billing: {
    title: "Assinatura",
    // D-222: only said when the server is set to require a subscription; in the
    // open access of D-208 there is nothing to buy and the page says so.
    inactiveSubtitle: "Esta instalação exige uma assinatura ativa para usar o MaterialSelect AI.",
    activeSubtitle: "Sua assinatura está ativa.",
    subscribeButton: "Assinar",
    manageButton: "Gerenciar assinatura",
    redirecting: "Redirecionando…",
    // Fallback for a failure with no `detail` from the backend (network error,
    // response we couldn't parse). The likelier case — Stripe not configured —
    // arrives as an ApiError with its own PT-BR message and is shown as-is.
    checkoutError: "Não foi possível iniciar a assinatura.",
    portalError: "Não foi possível abrir o gerenciamento da assinatura.",
    // D-83: acesso aberto para testes — qualquer login Google usa a ferramenta.
    openSubtitle:
      "Hoje o acesso é aberto: com a sua conta Google você usa a ferramenta, sem assinatura e sem cobrança. Esta página só tem o que fazer se o acesso for fechado.",
    openButton: "Ir para a ferramenta",
    catalogReadOnlyTitle: "Catálogo compartilhado somente leitura",
    catalogReadOnly:
      "Durante o acesso aberto para testes, alterar o catálogo compartilhado — materiais, classes, propriedades e importações — fica com a curadoria. Você pode criar e editar os seus próprios registros e estudos.",
    ownRecordOnly:
      "Durante o acesso aberto para testes, este material será salvo como registro próprio: só você o vê, e ele não entra no catálogo compartilhado.",
  },

  styleGuide: {
    title: "Sistema de design",
    subtitle:
      "Vitrine viva dos tokens e das primitivas. Serve de referência para quem continuar o trabalho e de fonte das figuras da monografia.",
    tokens: "Tokens de cor",
    shape: "Forma e movimento",
    surfaces: "Superfícies, bordas e tinta",
    semantics: "Estados semânticos",
    qualityScale: "Qualidade do dado",
    classPalette: "Paleta categórica de classes",
    classPaletteHint:
      "Okabe–Ito: cada par permanece distinguível sob deuteranopia e protanopia. Em impressão monocromática quem separa as classes é a forma do marcador e o rótulo escrito — nunca a cor sozinha.",
    typography: "Tipografia",
    buttons: "Botões",
    forms: "Formulários",
    feedback: "Carregando, vazio e erro",
    tables: "Tabelas",
    overlays: "Sobreposições",
  },
} as const;

export type Dictionary = typeof ptBR;
