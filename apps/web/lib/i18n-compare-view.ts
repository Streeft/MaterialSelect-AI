/**
 * Texts of the comparator's newer reading aids (D-214): the best of each
 * property, "só diferenças", the radar's advice for a crowded selection and the
 * empty state's suggestions. Kept apart from `i18n.ts`, like `i18n-compare-link.ts`,
 * so the parallel lanes that edit that file do not collide with this one.
 */
export const compareViewText = {
  /** D-229: the "Sugestão da IA" button of this screen. */
  ai: {
    needMaterials: "Escolha ao menos um material para pedir sugestões.",
  },
  best: "Melhor",
  /** Why that one is the best: the property's own declared direction, in words. */
  bestHint: (direction: string) => `Melhor valor entre os comparados (${direction.toLowerCase()})`,
  onlyDifferences: {
    label: "Só diferenças",
    hint: "Esconde as propriedades iguais em todos os materiais ou sem valor em todos.",
    hidden: (n: number) =>
      n === 1 ? "1 propriedade escondida" : `${n} propriedades escondidas`,
    equalIn: (names: string) => `Iguais em todos os materiais: ${names}.`,
    absentIn: (names: string) => `Sem valor em nenhum material: ${names}.`,
    nothingLeft:
      "Nenhuma propriedade separa estes materiais. Todas são iguais ou sem valor. Desligue o filtro para vê-las.",
  },
  radar: {
    crowdedTitle: (n: number) => `Radar com ${n} materiais fica ilegível`,
    crowdedBody:
      "Os polígonos se sobrepõem e a legenda não cabe. Coordenadas paralelas e heatmap mostram todos sem sobrepor. Nenhum material foi removido.",
    goParallel: "Ver em coordenadas paralelas",
    goHeatmap: "Ver em heatmap",
    goTable: "Ver a tabela",
    drawAnyway: "Desenhar o radar mesmo assim",
  },
  empty: {
    title: "Escolha 2 ou mais materiais para comparar",
    body: "Veja os materiais lado a lado, com o melhor de cada propriedade marcado. Use um atalho ou busque pelo nome na barra abaixo.",
    needMore: "Falta pelo menos mais um material. A comparação precisa de 2 ou mais.",
    favorites: "Seus favoritos",
    recents: "Vistos recentemente",
    loading: "Buscando seus favoritos e os materiais que você viu…",
    compareAll: (n: number, what: string) => `Comparar ${what} (${n})`,
    whatFavorites: "os favoritos",
    whatRecents: "os últimos vistos",
    addOne: (name: string) => `Adicionar ${name} à comparação`,
    nothingYet:
      "Você ainda não favoritou nem abriu nenhum material. Abra uma ficha no catálogo e use a estrela, ou busque pelo nome abaixo.",
    browse: "Abrir o catálogo",
    // D-221: classic pairs, found in the catalogue by name — never invented.
    classics: "Pares clássicos",
    classicsHint: "Buscados no catálogo pelo nome. Só aparece o par que existe nele.",
    comparePair: (label: string, a: string, b: string) => `${label}: comparar ${a} com ${b}`,
    // D-250: o atalho "último estudo executado" lê a última execução guardada
    // no histórico (D-245) — nada é executado de novo, os postos são os dela.
    lastStudy: "Do seu último estudo executado",
    lastStudyHint: (n: number, when: string) =>
      `Os ${n} primeiros candidatos da execução guardada em ${when}, na ordem do resultado.`,
    compareStudyTop: (name: string) => `Comparar o top do estudo ${name}`,
    lastStudyLoading: "Procurando a sua última execução guardada…",
    lastStudyGone: (n: number) =>
      n === 1
        ? "1 candidato daquela execução não está mais no catálogo e ficou de fora."
        : `${n.toLocaleString("pt-BR")} candidatos daquela execução não estão mais no catálogo e ficaram de fora.`,
    studyTooFew: (name: string) =>
      `A última execução do estudo ${name} deixou menos de 2 candidatos. Abra o estudo na Seleção e afrouxe um limite.`,
    noRunTitle: "Nenhuma execução guardada ainda",
    noRunBody:
      "Na Seleção, abra um estudo em “Meus estudos”, veja os resultados e use “Guardar no histórico”. A execução guardada mais recente aparece aqui.",
    openSelection: "Abrir a Seleção",
  },
  // D-221: one bar for what is compared, instead of two step cards.
  bar: {
    label: "O que comparar",
    materials: "Materiais",
    properties: "Propriedades",
    addProperty: "Buscar e adicionar propriedade",
    addPropertyHint: "Digite parte do nome. A escolha entra ao lado.",
    chosenProperties: "Propriedades escolhidas",
    removeProperty: "Tirar da comparação",
    noProperties: "Nenhuma propriedade escolhida.",
    noPropertyFound: "Nenhuma propriedade com esse nome.",
  },
} as const;
