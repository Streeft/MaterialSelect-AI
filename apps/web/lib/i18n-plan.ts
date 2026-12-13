/**
 * Texts of the project assistant (D-224, D-225): the proposal card on the home
 * and in the selection wizard. Kept apart from `i18n.ts`, like
 * `i18n-compare-link.ts`, so the lanes that edit that file do not collide here.
 */
export const planText = {
  title: "Assistente de projeto",
  /** Shown while a request is on its way; the three phases follow one another. */
  phases: ["Entendendo o pedido…", "Montando a proposta…", "Buscando no catálogo…"],
  working: "O assistente está trabalhando",
  interpreting: "interpretando…",
  proposalTitle: "Proposta para sua revisão",
  proposalFor: (name: string) => `Proposta: ${name}`,
  summaryTitle: "O que entendi",
  assumptionsTitle: "Premissas",
  questionsTitle: "Perguntas em aberto",
  questionsHint: "A proposta sai mesmo sem as respostas. Responda no texto para deixá-la mais precisa.",
  scenariosTitle: "Cenários de uso considerados",
  scenarioSource: (source: string) => `Fonte: ${source}`,
  componentsTitle: "Partes do projeto",
  componentCount: (n: number) => (n === 1 ? "1 parte" : `${n} partes`),
  function: "Função",
  objective: "Objetivo",
  index: "Índice de desempenho",
  ranking: "Ordenação",
  rankingMax: (name: string) => `${name}: quanto maior, melhor`,
  rankingMin: (name: string) => `${name}: quanto menor, melhor`,
  limits: "Limites",
  noLimits: "Sem limite numérico. A ordem usa só o índice e exige que os dados existam.",
  limitSource: (source: string) => `Fonte: ${source}`,
  materials: "Melhores materiais do catálogo",
  materialRank: (rank: number) => `${rank}º`,
  funnel: (final: number, initial: number) =>
    `${final.toLocaleString("pt-BR")} de ${initial.toLocaleString("pt-BR")} materiais passam nos limites.`,
  noMaterials: "Nenhum material do catálogo atende aos limites aplicados.",
  noMaterialsHint:
    "Abra na Seleção para afrouxar um limite ou trocar o índice. Nenhum valor foi inventado.",
  runError: "Esta parte não pôde ser executada.",
  origin: {
    user: "Você",
    scenario: (name: string) => `Cenário: ${name}`,
    scenarioUnknown: "Cenário",
    suggestion: "Sugestão da IA, revise",
    index: "Do índice",
  },
  originHint: {
    user: "Número do seu texto.",
    scenario: "Faixa da tabela de cenários de uso.",
    suggestion:
      "Faixa proposta pela IA e conferida com o catálogo. Só entra na seleção se você confirmar.",
    index: "O índice precisa destes dados. Não há número aqui.",
  },
  // D-251: the person types over a limit of the proposal.
  editLimit: "Editar",
  editLimitNamed: (name: string) => `Editar o limite de ${name}`,
  editHint:
    "Seu número passa a valer, com origem “Você”. O app guarda de onde veio o primeiro e refaz a seleção.",
  editValue: (name: string) => `${name}: novo valor`,
  editMin: (name: string) => `${name}: de`,
  editMax: (name: string) => `${name}: até`,
  editApply: "Usar este valor",
  editCancel: "Cancelar",
  editInvalid: "Informe um número válido. Na faixa, o início fica abaixo do fim.",
  editWas: {
    user: "número do seu texto",
    scenario: (name: string) => `faixa do cenário ${name}`,
    scenarioUnknown: "faixa de um cenário",
    suggestion: "sugestão da IA",
    index: "do índice",
  },
  suggestionNotApplied: "Não aplicada até você confirmar",
  suggestionApplied: "Confirmada por você",
  suggestionConfirmTitle: "Usar esta sugestão da IA?",
  suggestionConfirmMessage: (label: string) =>
    `“${label}” é uma faixa proposta pela IA. Não veio do seu texto nem de uma fonte. O app conferiu unidade e faixa com o catálogo, mas só você sabe se ela serve. Confirmar refaz a seleção com ela.`,
  suggestionConfirm: "Confirmar e refazer",
  suggestionRerunning: "Refazendo a seleção…",
  suggestionRerunError: "Não foi possível refazer a seleção com essa escolha.",
  rejectedTitle: (n: number) => (n === 1 ? "1 sugestão recusada" : `${n} sugestões recusadas`),
  rejectedHint:
    "Nada daqui foi aplicado. O app recusa o que não existe no catálogo. Recusa também todo número que não venha do seu texto, de um cenário ou de uma faixa conferida.",
  degradedTitle: "Proposta montada sem a IA",
  degradedDefault: "A IA não respondeu. O app montou a proposta sem ela.",
  cached: "Resposta guardada de uma consulta recente com o mesmo texto.",
  simulated: "Provedor simulado",
  openInSelection: "Abrir na Seleção",
  openInSelectionNamed: (name: string) => `Abrir na Seleção: ${name}`,
  compare: "Comparar estes materiais",
  compareNamed: (name: string) => `Comparar estes materiais: ${name}`,
  adjust: "Ajustar o pedido",
  replaceDraftTitle: "Substituir o rascunho da Seleção?",
  replaceDraftMessage:
    "Há um rascunho de estudo neste aparelho, ainda não salvo. Abrir esta parte na Seleção substitui o rascunho.",
  replaceDraftConfirm: "Substituir e abrir",
  draftFailed:
    "Não foi possível guardar o rascunho neste aparelho. A Seleção abre só com a função escrita.",
  // Home
  homeSubmitting: "Montando…",
  homeOff:
    "A IA está desligada aqui. O texto vira a função de um estudo, e você escolhe os limites e o índice nos passos.",
  retry: "Tentar de novo",
  errorTitle: "Não foi possível montar a proposta",
  // Selection
  panelTitle: "Assistente de projeto (opcional)",
  panelSubtitle:
    "Descreva o problema, com ou sem números. A IA propõe função, objetivo, índice e limites. Cada número mostra de onde veio, e nada é aplicado sem você confirmar.",
  panelOff: "A IA está desligada. O app funciona inteiro sem ela.",
  statementLabel: "Descreva o problema em português",
  statementPlaceholder:
    "Ex.: viga leve e rígida que não pode fletir muito, usada a até 80 °C, ao ar livre.",
  statementHint: (min: number) =>
    `A proposta aparece quando você para de digitar (a partir de ${min} caracteres). Ou use Interpretar.`,
  interpret: "Interpretar",
  apply: "Aplicar ao estudo",
  stale: "O texto mudou depois desta proposta. Espere a nova ou clique em Interpretar.",
  applied: "Aplicado ao estudo. Revise os limites e o índice antes de executar.",
  applyHint: "Preenche função, objetivo, índice e limites. Sugestões da IA só entram se você marcou.",
  badges: {
    optional: "Opcional",
    review: "Nada é aplicado sem sua revisão",
  },
} as const;
