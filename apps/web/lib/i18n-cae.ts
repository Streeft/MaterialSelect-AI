/**
 * Texts of the CAE dialog's thermal and elastoplastic formats (D-171). Kept
 * apart from `i18n.ts` so the parallel lanes that edit that file do not
 * collide with this one. The five elastic labels stay in `ptBR.cae.formats`.
 */
export const caeText = {
  menuHint: "Ansys MAPDL e Workbench, Abaqus, Nastran, LS-DYNA (elástico, térmico ou elastoplástico) ou MatML",
  formatGroups: {
    elastic: "Elástico",
    thermal: "Térmico",
    plastic: "Elastoplástico (com curva tensão–deformação)",
    family: "Elastoplástico, uma tabela por temperatura",
  },
  formats: {
    "nastran-thermal": "Nastran térmico (MAT4)",
    "lsdyna-thermal": "LS-DYNA térmico (*MAT_THERMAL_ISOTROPIC)",
    "mapdl-plastic": "Ansys MAPDL elastoplástico (TB,PLAS MISO)",
    "abaqus-plastic": "Abaqus elastoplástico (*PLASTIC)",
    "nastran-plastic": "Nastran elastoplástico (MATS1, TABLES1)",
    "lsdyna-plastic": "LS-DYNA elastoplástico (*MAT_PIECEWISE_LINEAR_PLASTICITY)",
    "mapdl-plastic-temp": "Ansys MAPDL por temperatura (TBTEMP, MISO)",
    "abaqus-plastic-temp": "Abaqus por temperatura (*PLASTIC)",
    "nastran-plastic-temp": "Nastran OptiStruct por temperatura (MATT1, TABLEST)",
    "lsdyna-plastic-temp": "LS-DYNA por temperatura (*MAT_106)",
    workbench: "Ansys Workbench (Engineering Data, XML)",
    "workbench-plastic": "Ansys Workbench elastoplástico (XML)",
    "workbench-plastic-temp": "Ansys Workbench por temperatura (XML)",
  },
  fixedUnits: "O arquivo sai sempre no SI e declara as unidades. O Workbench converte para as do projeto.",
  formatNotes: {
    "nastran-plastic-temp": "O Autodesk Nastran não lê este cartão. Ele foi escrito para o OptiStruct.",
    "lsdyna-plastic-temp":
      "O LS-DYNA exige curvas que terminem na mesma deformação. O app corta todas na mais curta e diz isso no arquivo.",
  } as Partial<Record<string, string>>,
  requirements: {
    loading: "Lendo o que este formato exige…",
    error:
      "Não foi possível ler o que este formato exige. Se faltar dado no cadastro, o arquivo não é gerado e o app diz o que falta.",
    some: (names: string) =>
      `Este formato exige: ${names}. Se faltar um deles, o arquivo não é gerado.`,
    none: "Este formato não exige propriedade mínima. Leva as propriedades cadastradas e marca as que faltam como ausentes.",
    plasticExtra:
      "Exige também a curva tensão–deformação e a série escolhidas abaixo. A curva precisa dizer se é de engenharia ou verdadeira e ter a temperatura da série. O material precisa ter a curva do módulo de Young × temperatura. Se faltar algo, o app recusa e diz o que falta.",
    familyExtra:
      "Leva todas as séries da curva escolhida abaixo, uma tabela por temperatura. Cada série precisa ter a temperatura e um ponto do módulo de Young nela. Se uma falhar, o app recusa o arquivo e diz qual.",
    maxPoints: (n: string) =>
      `A tabela plástica aceita até ${n} pontos. Os pontos não são reamostrados nem descartados.`,
  },
  curve: {
    label: "Curva tensão–deformação",
    placeholder: "Escolha a curva",
    hint: "A exportação nunca escolhe a curva por você.",
    loading: "Lendo as curvas do material…",
    errorTitle: "Não foi possível ler as curvas do material",
    noneTitle: "Este material não tem curva tensão–deformação cadastrada",
    noneBody:
      "O cartão elastoplástico exige uma curva tensão–deformação. Sem ela, o arquivo não é gerado. Cadastre ou importe a curva na ficha do material, ou escolha um formato elástico ou térmico.",
    option: (title: string, series: number) =>
      `${title} (${series === 1 ? "1 série" : `${series} séries`})`,
    chooseFirst: "Escolha a curva para baixar o cartão elastoplástico.",
  },
  series: {
    label: "Série da curva",
    placeholder: "Escolha a série",
    hint: "A curva tem mais de uma série. A exportação nunca escolhe a série por você.",
    family: (n: number) => `As ${n} séries da curva vão para o cartão, uma por temperatura.`,
    familySingle:
      "Esta curva tem uma só série. Escolha uma curva com mais temperaturas ou um formato de uma temperatura.",
    single: "A curva tem uma só série. É ela que vai para o cartão.",
    loading: "Lendo as séries da curva…",
    errorTitle: "Não foi possível ler as séries da curva",
    unnamed: (position: number) => `Série ${position + 1}`,
    chooseFirst: "Escolha a série para baixar o cartão elastoplástico.",
  },
} as const;
