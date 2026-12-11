/**
 * Texts of the "Sugestão da IA" panel (D-229): the button every tool screen
 * carries and the cards it opens. Kept apart from `i18n.ts`, like
 * `i18n-plan.ts`, so the lanes that edit that file do not collide here.
 */
export const suggestText = {
  button: "Sugestão da IA",
  panelTitle: "Sugestão da IA",
  panelSubtitle:
    "Próximos passos para esta tela. Nada é aplicado sozinho: cada botão só age quando você clica, e todo número vem do servidor.",
  /** Why the button is off while the layer is off. */
  off: "A IA está desligada neste servidor; a tela funciona sem ela.",
  /** A calculator screen whose request is not complete yet: the reason the result card gives is not repeated. */
  needsBrief: "Complete os dados da tela para pedir sugestões.",
  /** Admin: the server needs the name of what is being written. */
  needsName: "Escreva o nome primeiro: a sugestão parte dele.",
  /** Beside the button, before the first ask: the quota is spent only on a click. */
  idleHint: "Só consulta a IA quando você clica.",
  loading: "Pedindo sugestões à IA…",
  refresh: "Atualizar sugestões",
  collapse: "Recolher",
  errorTitle: "Não foi possível pedir sugestões",
  errorFallback: "A IA não respondeu agora.",
  rateLimitedTitle: "Limite de uso da IA",
  retry: "Tentar de novo",
  empty: "Nenhuma sugestão para esta tela agora.",
  stale: "A tela mudou depois desta resposta. Peça de novo para sugestões do que você vê agora.",
  askAgain: "Pedir de novo",
  degradedTitle: "Sugestões das regras locais",
  degradedFallback:
    "A IA não pôde responder agora; estas sugestões vêm das regras do próprio sistema, sem o modelo.",
  cached: "Resposta guardada há pouco; não gastou a sua cota.",
  simulated: "Provedor simulado",
  rejected: (n: number) =>
    n === 1 ? "O servidor descartou 1 ação por não passar na conferência." : `O servidor descartou ${n} ações por não passarem na conferência.`,
  rejectedTitle: "Ações descartadas",
  actionsLabel: (title: string) => `Ações de «${title}»`,
  applied: (label: string) => `Aplicado: ${label}`,
  appliedMark: "aplicado",
  listLabel: "Sugestões da IA",
  /**
   * D-234: a number the model chose itself, inside the range the calculator takes
   * (the third origin of D-224). It is applied only after the person confirms.
   */
  confirmTitle: "Aplicar a sugestão da IA?",
  confirmMessage: (label: string) =>
    `A IA propôs «${label}». Esse número não vem de um cálculo, de um cenário nem do que você escreveu: é uma sugestão a revisar. Ao aplicar, o servidor refaz a conta com ele e você pode voltar ao valor anterior.`,
  confirmAction: "Aplicar e revisar",
  reviewMark: "revise antes de usar",
} as const;

/**
 * D-266: the conversation bubble and its panel. Kept beside the suggestion texts
 * because the panel replaces the "Sugestão da IA" button on every tool screen.
 */
export const agentText = {
  bubble: "Abrir o assistente",
  bubbleHint:
    "Arraste para qualquer altura da borda esquerda ou direita. Com o teclado: setas para cima e para baixo sobem e descem; para os lados trocam de borda.",
  moved: (side: string, height: string) => `Assistente na borda ${side}, ${height}.`,
  sides: { left: "esquerda", right: "direita" },
  bands: { top: "em cima", middle: "no meio", bottom: "embaixo" },
  title: "Assistente",
  logLabel: "Conversa com o assistente",
  you: "Você",
  agent: "Assistente",
  intro:
    "Descreva o que precisa selecionar, com ou sem números. O app monta o estudo pelas regras e só consulta a IA quando elas não bastam. Todo número vem do servidor.",
  noModel:
    "A IA está desligada neste servidor: as respostas vêm só das regras do app, e pedidos que elas não entendem ficam sem resposta.",
  logNotice:
    "Pedidos que o assistente não entender são guardados sem o seu nome, para melhorar o assistente. O texto de um pedido que usa a IA vai ao provedor de IA.",
  examplesLabel: "Perguntas de exemplo",
  inputLabel: "Escreva o seu pedido",
  placeholder: "Ex.: viga leve e rígida, até 80 °C, ao ar livre",
  inputHint: "Ctrl + Enter envia.",
  send: "Enviar",
  sending: "Respondendo…",
  cancel: "Cancelar",
  clear: "Limpar conversa",
  suggestScreen: "Sugerir para esta tela",
  suggestBlocked: (reason: string) => `Sugerir para esta tela: ${reason}`,
  adjustmentsLabel: "Ajustes prontos",
  notThis: "Não é isso",
  notThisHint: "Pede a mesma coisa à IA, sem as regras.",
  openInSelection: "Abrir na Seleção",
  rulesBadge: "Pelas regras",
  modelBadge: "Pela IA",
  busyTitle: "O servidor está ocupado",
  busyRetrying: (attempt: number, max: number) =>
    `O servidor está ocupado; tentando de novo (${attempt} de ${max})…`,
  busyGaveUp: "O servidor continua ocupado. O seu texto foi mantido; tente de novo em instantes.",
  errorTitle: "Não foi possível responder",
  errorFallback: "O assistente não respondeu agora.",
  retry: "Tentar de novo",
  suggestGone:
    "Esta sugestão era da tela anterior. Peça de novo nesta tela para aplicar uma ação.",
  emptySuggestions: "Nenhuma sugestão para esta tela agora.",
} as const;
