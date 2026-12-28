# Registro de sessões

Uma seção por sessão de trabalho, **da mais recente para a mais antiga**. O
arquivo respondia a "o que mudou na última sessão" enquanto houve uma só; com
quatro, guardar apenas a última apagaria justamente o que explica por que o
código está como está.

As sessões 1 e 2 foram escritas ao vivo. A seção da **sessão 2 foi reconstruída
depois**, a partir do `git log` e do `DECISIONS.md` — está marcada como tal, e é
por isso que ela tem menos detalhe de processo que as outras.

| Sessão | Quando | O que | Backend | Frontend |
|---|---|---|---|---|
| [119](#sessão-119--211026--nível-de-profundidade-nos-seletores-de-estágios-comparador-e-find-similar-d-162) | 21/10/2026 | `optionsAtLevel` nos critérios dos estágios, nas colunas do comparador e na base do Find Similar, sem tirar o já escolhido | sem mudança | 1364 → 1374 |
| [120](#sessão-120--211026--csvxlsx-do-diff-entre-versões-com-paginação-d-162) | 21/10/2026 | CSV/XLSX do diff entre versões com `?pagina=`/`?por_pagina=` (uma página dos registros e só as alterações deles; título e resumo dizem a página; totais do diff inteiro) (D-162) | 5041 → 5054 | sem mudança |
| [118](#sessão-118--211026--copiar-tabela-no-comparador-no-funil-e-na-ficha-d-161) | 21/10/2026 | "Copiar tabela" (TSV) no comparador, no funil e nas propriedades da ficha, com ausência escrita | sem mudança | 1364 → 1373 |
| [119](#sessão-119--211026--exportação-de-curva-na-unidade-do-parâmetro-tm4-e) | 21/10/2026 | CSV/XLSX da curva aceitam `?unidade_parametro=` (mesma conversão e recusas da tela; cabeçalho com a unidade lida) | 5041 → 5049 | sem mudança |
| [118](#sessão-118--211026--nota-do-estudo-nos-relatórios-e-no-laudo-d-161) | 21/10/2026 | Seção "Notas do autor" (estudo e estágios) nos relatórios e no laudo, nos cinco formatos, cada um com o seu escape; ausência escrita; PPTX quebra tabela pela altura impressa (D-161) | 5041 → 5061 | sem mudança |
| [117](#sessão-117--211026--comparador-o-link-leva-limiar-e-índices-d-160) | 21/10/2026 | Comparador: o endereço leva materiais, referência, limiar e índices (catálogo e digitados, estes conferidos pelo servidor ao abrir) e "Copiar link" | sem mudança | 1360 → 1383 |
| [115](#sessão-115--211026--tolerância-por-propriedade-no-find-similar-d-158) | 21/10/2026 | Find Similar: tolerância por propriedade (`tolerances` slug → %, sobrepõe a global só ali; 422 em pt-BR; campo por linha no painel, `sim_tolerancia_prop` na URL, percentual em cada faixa e na tabela) | 5041 → 5062 | 1364 → 1371 |
| [112](#sessão-112--211026--estouro-de-tempo-intermitente-nos-testes-do-frontend) | 21/10/2026 | Testes do frontend que estouravam os 5 s sob carga: consultas `*ByShadow*` resolvidas no DOM comum (metade do tempo do assistente de Seleção) e folga de tempo só nos seis arquivos mais pesados | sem mudança | 1325 → 1325 |
| [114](#sessão-114--211026--ficha-propriedades-ordinais-leitura-de-valor-da-curva-e-sentido-da-trajetória-d-157) | 21/10/2026 | Ficha: seção de propriedades ordinais (escala e nível como cadastrados, ausência escrita), "Ler um valor da curva" (o servidor responde, a tela escreve) e sentido do caminho na trajetória (setas, anel no início, losango no fim) | — | +35 |
| [113](#sessão-113--211026--resíduos-tm7-e-f-g-do-diff-entre-versões-testados-pela-api) | 21/10/2026 | Resíduos TM7-e/f/g do diff entre versões: já resolvidos (D-109, D-114); `is_active` fica fora por decisão; testes de API dos três casos e docs corrigidas | 5038 → 5041 | sem mudança |
| [110](#sessão-110--201026--tolerância-100-se-dentro-de-x-no-find-similar-d-155) | 20/10/2026 | Find Similar: tolerância "100% se dentro de ±x%" (faixa sobre o canônico, pontas incluídas, só em escala de razão; marcas e tabela no painel; `sim_tolerancia` na URL) | 5009 → 5032 | 1295 → 1302 |
| [108](#sessão-108--201026--comparador-índice-digitado-e-coluna-calculada-d-153) | 20/10/2026 | Comparador: campo para digitar um índice (validado pelo servidor antes de entrar, mensagem escrita sob o campo) e coluna calculada com selo "Calculada", ícone, nota, dispersão e destaque de limiar próprios; mensagens de sintaxe do avaliador em pt-BR; sem migração | +6 | +19 |
| [106](#sessão-106--191026--notas-de-família-de-materiais-d-151) | 19/10/2026 | Notas de família (*Science Notes*): `families.json` conceitual e sem algarismo, `GET /api/familias/notas`, `FamilyNote` na ficha e página `/app/glossario/familias` (D-151) | 4965 → 5009 | 1258 → 1269 |
| [105](#sessão-105--191026--linguagem-simples-nos-textos-do-backend-d-150) | 19/10/2026 | Linguagem simples nos textos que a API devolve: release→versão, ranking→classificação, restrição→limite, backend→servidor | 4955 → 4955 | 1230 → 1230 |
| [99](#sessão-99--171026--varredura-de-família-do-synthesizer-backend-d-144) | 17/10/2026 | Varredura de família do Synthesizer (backend): `POST /api/sintetizar/varredura`, índice ao longo de c/t do painel ou da fração do compósito, grade por índice (teto 50), `skipped` com motivo, sem gravar (D-144) | 4955 | — |
| [95](#sessão-95--171026--linguagem-simples-na-interface-d-140) | 17/10/2026 | Linguagem simples: restrição→limite, ranking→classificação, release→versão, template→modelo, backend→servidor, link→endereço; chaves, rotas e slugs intactos | — | `lib/i18n.ts`, `marketing/content.ts`, `msds.tsx` |
| [93](#sessão-93--171026--sai-o-aviso-de-dado-demonstrativo-e-de-limite-de-uso-d-138) | 17/10/2026 | Retirada dos avisos de dado demonstrativo e de limite de uso (tela, exportações, IA, landing) e linguagem simples; regras e docs (D-138) | — | — |
| [86](#sessão-86--161026--home-saudação-e-vistos-recentemente-d-132) | 16/10/2026 | Home: saudação pelo primeiro nome (só se a conta tem nome) e prateleira *Vistos recentemente* (até 6, mesma consulta de Meus registros, estados escritos); quarto item do Material 3; sem backend | — | +7 |
| [85](#sessão-85--151026--tabela-do-catálogo-ordenar-e-selecionar-em-massa-d-131) | 15/10/2026 | Tabela do catálogo com cabeçalho ordenável (`aria-sort`, só rótulo) e seleção em massa com barra *Comparar selecionados*; segundo item do Material 3 (Data tables/Lists); sem backend | — | +12 |
| [84](#sessão-84--151026--busca-global-e-aviso-com-desfazer-padrões-do-material-3-d-129-d-130) | 15/10/2026 | Busca global no topo (Ctrl/Cmd+K ou `/`, só navega) e aviso com Desfazer nas exclusões (commit adiado no cliente), ambos a partir das páginas Search, Snackbar e Lists de `m3.material.io`; esqueletos de carregamento; sem migração, sem backend | — | +17 |
| [84](#sessão-84--151026--glossário-de-propriedades-d-129) | 15/10/2026 | Glossário de propriedades: 15 verbetes conceituais e autorais (`app/glossary/entries.json`, sem migração) com fonte, licença e estado `rascunho` escrito; `GET /api/glossario`; dica "?" na ficha e na Seleção guiada; página `/app/glossario` | +29 | +9 |
| [83](#sessão-83--151026--comparador-limiar-de-destaque-e-propriedades-computadas-d-128) | 15/10/2026 | Comparador: limiar de destaque por dispersão (base: maior valor em módulo; na URL) e seção de propriedades computadas pelo avaliador de índices; sem migração | +18 | +17 |
| [82](#sessão-82--151026--perfis-de-profundidade-l1l2l3-com-visão-de-ficha-d-127) | 15/10/2026 | Perfis de profundidade L1/L2/L3: `min_level` por slug no código (padrão seguro: todos), `GET /api/properties/niveis`, seletor de nível na ficha e nos eixos do mapa com "mostra X de Y" escrito, nível na URL, canário "nível não altera ranking"; sem migração (D-127) | +17 | +8 |
| [81](#sessão-81--151026--propriedade-ordinal-de-material-e-nível-mínimo-aceito-d-126) | 15/10/2026 | Propriedade ordinal de material (escala ordenada, nível por material com proveniência, ausência escrita) e o critério "nível mínimo aceito" no estágio de limites (ausente nunca passa; `without_level` no funil e no laudo), demo fictício, contrato do bundle (migração `860cc669ff6a`) | +35 | +7 |
| [80](#sessão-80--141026--ficha-técnica-do-material-em-pdf-para-todo-registro-visível-d-125) | 14/10/2026 | Ficha técnica completa em PDF: diagnóstico do 404 em produção (API não implantada após o #135), visibilidade coberta (demo, próprio, compartilhado, oficial; inexistente/alheio = 404 escrito) e 404 de rota em pt-BR | 4799 | 929 |
| [79](#sessão-79--141026--propriedades-do-cartão-cae-no-catálogo-tm5-a-d-124) | 14/10/2026 | Propriedades do cartão CAE (TM5-a): definições de ν, α e cp no seed de referência; valores fictícios só nos 75 materiais demo | 4781 | 924 |
| [78](#sessão-78--141026--desempenho-do-diff-entre-releases-tm7-d-d-123) | 14/10/2026 | Desempenho do diff entre releases (TM7-d): unidade interpretada uma vez, atalho do valor idêntico e diff guardado no import (migração `2fe7eecc5981`) | +12 | 0 |
| [77](#sessão-77--141026--fluxo-de-sala-de-aula-notas-arquivo-de-estudo-copiar-tabela-e-duplicar-registro-d-122) | 14/10/2026 | Fluxo de sala de aula (relatório de lacunas do EduPack, #19 a #21): notas por estágio e por estudo, estudo como JSON versionado (exportar/importar, estrito, 256 KB, nunca executa o arquivo), "Copiar tabela" em TSV e duplicar registro próprio (`copied_from_id`; migração `d4f041be7fd4`) | +46 | +30 |
| [75](#sessão-75--141026--ajustes-de-proximidade-do-find-similar-d-120) | 14/10/2026 | Ajustes de proximidade do Find Similar: peso por propriedade e critério unilateral ("100% se igual ou menor/maior"), média ponderada, `satisfied` e parcelas por propriedade, ajustes na URL | +23 | +11 |
| [76](#sessão-76--141026--eco-audit-de-produto-d-121) | 14/10/2026 | Eco Audit de produto: lista de componentes (material, processo, massa × quantidade, reciclado, rota cada um), vários trechos de transporte, sete rotas de fim de vida pagas pelo fator do próprio material (rota sem fator indisponível com a razão), `GET /api/eco/rotas-fim-de-vida`, detalhe por componente e por trecho; sem migração (D-121) | 4672 → 4711 | 891 → 894 |
| [73](#sessão-73--131026--curvas-com-histerese-tm4-c-d-118) | 13/10/2026 | Curvas com histerese (TM4-c): `path_kind` função/trajetória (migração `8bc0982d66b8`), trajetória na ordem declarada e sem faixa, 422 escrito na leitura de valor e no cartão plástico, diff/CSV/bundle e seletor "Traçado" no formulário (D-118) | 4627 → 4649 | 879 → 880 |
| [74](#sessão-74--091026--curva-plástica-nos-cartões-cae-tm5-b-d-119) | 09/10/2026 | Curva plástica nos cartões CAE (TM5-b): `abaqus-plastic`, `mapdl-plastic`, `nastran-plastic`, `lsdyna-plastic`; curva declara engenharia/verdadeira e tipo de módulo (migração `81adb0b92f72`); E do mesmo material na temperatura da série por ponto exato; 422 para tudo que exigiria presumir (D-119) | 4295 → 4386 (+91) | — |
| [72](#sessão-72--131026--composição-por-condição-e--atômica-derivada-tm2-c-d-117) | 13/10/2026 | Composição por condição e % atômica derivada (TM2-c): `condition_label` na chave da composição (migração `703bbf25ce90`), `comp:…@condição` na busca e no estágio, seletor de condição na ficha, % atômica pela tabela IUPAC 2021 com ausência escrita quando a composição não fecha em 100 % | 4428 → 4500 | 863 → 872 |
| [70](#sessão-70--081026--equivalência-declarada-entre-designações-tm1-d-115) | 08/10/2026 | Equivalência declarada entre designações (TM1): grupo com tipo (equivalente, aproximada, similar) e fonte obrigatória, membros ligados a designações, escrita só do curador, seção "Equivalências" na ficha, 5 grupos demo (migração `129a7dbbd361`) | 4277 | 851 |
| [71](#sessão-71--131026--material-oficial-somente-leitura-em-toda-rota-de-escrita-tm7-b-d-116) | 13/10/2026 | Material oficial é somente leitura em toda rota de escrita (valores, dados gerais, desativação, composição, designações, curvas) por uma só guarda; canário que enumera as rotas; botão Editar desabilitado com a razão e "Criar cópia própria" (D-116) | +11 | +2 |
| [69](#sessão-69--081026--promover-uma-release-do-catálogo-oficial-tm7-a--tm4-g-d-114) | 08/10/2026 | Promover uma release do catálogo oficial (TM7-a + TM4-g): o import da release nova de uma linha desativa a anterior na mesma transação, sem apagar nada; processo e modal reaproveitados pela identidade externa (fim da colisão de slug); curva antiga preservada no material inativo; rollback total em qualquer falha; dry-run com `promotion_plan` (D-114) | 4317 → 4327 | 847 (inalterado) |
| [68](#sessão-68--081026--comparador-largo-tm3-d-113) | 08/10/2026 | Comparador largo (TM3) e folga do eixo em °C/°F (TM4-h): teto 60 x 20, tabela fixa, figuras com teto escrito | +4 | +3 |
| [67](#sessão-67--081026--composição-nas-exportações-e-cartões-térmicos-cae-tm2-d-tm5-d-d-112) | 08/10/2026 | Composição e designações nas planilhas, relatórios e cartões CAE (TM2-d) e cartões térmicos Nastran `MAT4` e LS-DYNA `*MAT_THERMAL_ISOTROPIC` (TM5-d); recusa 422 sem condutividade/calor específico | 4294 (+42) | — |
| [66](#sessão-66--081026--composição-na-seleção-e-edição-à-mão-de-composição-designações-e-curvas-tm2-b-tm2-a-tm4-d-d-111) | 08/10/2026 | Composição como critério de estágio `limit` (`composition`/`not_composition`, três valores, funil com a contagem dos indecididos, laudo com a regra) e edição à mão de composição, designações e curvas (API + formulários na ficha, construtores do seed, auditoria, permissão do material, 409 para o oficial) (D-111) | 4252 → 4318 | 846 → 858 |
| [65](#sessão-65--081026--curvas-grandezas-unidade-do-parâmetro-e-valor-no-ponto-declarado-tm4-d-110) | 08/10/2026 | Curvas (TM4-b/e/f): teste de fonte única das grandezas de eixo contra o `CHECK` migrado, unidade de leitura do parâmetro da família e leitura de valor só no ponto declarado (sem interpolação) | 4252 → 4279 | 846 → 847 |
| [64](#sessão-64--081026--o-diff-entre-releases-cobre-processos-modais-composição-e-curvas-d-109) | 08/10/2026 | O diff entre releases cobre processos, modais, atributos de processo, composição e curvas (TM7-c); `is_active` (TM7-e), faixa de um lado só (TM7-f) e grafia da unidade/`ValidationError` (TM7-g) (D-109) | 4252 → 4274 | 846 → 847 |
| [63](#sessão-63--081026--o-que-mudou-entre-releases-do-catálogo-tm7-d-108) | 08/10/2026 | O que mudou entre releases do catálogo oficial (TM7): `lineage` e `is_demo` na release (migração `73a9b5da72b2`), diff derivado casado pela identidade externa e comparado no canônico (valor, presença, forma, só a escrita da fonte), API e CSV/XLSX, página `/app/catalogo/releases`, duas releases demo | 4196 → 4252 | 815 → 846 |
| [62](#sessão-62--081026--demo-completo-designação-composição-e-curva-para-os-75-materiais-demo-d-107) | 08/10/2026 | Demo completo: designação, composição química e curva fictícias para os 75 materiais demo (156 / 380 / 117), curvas derivadas das propriedades de cada material, em `seed_extended` (`semear_demo`), idempotente e coberta por `clear_demo`; relatório `python -m app.db.demo_coverage` (D-107) | 4164 → 4196 | 815 (inalterado) |
| [61](#sessão-61--071026--curvas-de-material-tm4-d-106) | 07/10/2026 | Curvas de material (TM4): `MaterialCurve`/série/ponto com `CHECK`s de finitude, construtor puro que recusa x fora de ordem, geometria e unidade de leitura no backend, CSV/XLSX, importador do D-102, demo fictício e `clear_demo`; na ficha, a seção Curvas com gráfico SVG próprio, tabela de pontos e "Exportar ▾" (D-106) | 4079 → 4164 | 797 → 815 |
| [60](#sessão-60--071026--busca-por-composição-química-e-por-designação-tm2-d-105) | 07/10/2026 | Busca por composição química e por designação (TM2): `MaterialDesignation` e `MaterialCompositionEntry` com `CHECK`s, `comp:`/`norma:`/`designacao:` na linguagem do D-55, composição por alcance em três valores (ausência não passa e é contada), `GET /api/materials/busca`, seções na ficha, ajuda no catálogo, contrato do bundle e demo fictício (D-105) | 3938 → 4079 | 783 → 797 |
| [59](#sessão-59--071026--o-cartão-de-material-para-cae-tm5-d-104) | 07/10/2026 | O cartão de material para CAE (TM5): MAPDL, MatML 3.1, Abaqus, Nastran `MAT1` e LS-DYNA `*MAT_ELASTIC`, a partir da documentação pública; três sistemas de unidades consistentes pelo Pint; ausente omitido, nunca 0; recusa 422 quando falta o mínimo do formato; "Exportar ▾" na ficha (D-104) | 3864 → 3938 | 778 → 783 |
| [58](#sessão-58--071026--portão-de-licença-das-fontes-abertas-reconciliado-com-o-d-102) | 07/10/2026 | Só documentação: o rascunho F0 do portão de licença, escrito antes do PR #106, reconciliado com o D-102 — vira D-103 (rascunho) e `docs/20-catalogo-fontes-abertas.md`; `catalogo/fontes.md` reescrito para fontes abertas (nenhuma APROVADA, C0 pendente), bases comerciais recusadas para extração em massa, Total Materia como inspiração (TM1–TM7) e o Granta como trilha do D-102 com a autorização pendente de arquivo | 3864 (inalterado) | 778 (inalterado) |
| [56](#sessão-56--071026--fundação-do-catálogo-oficial-licenciado-d-102) | 07/10/2026 | Fundação do catálogo oficial licenciado: zero-demo fail-closed, seed de referência separado, identidade externa/release, bundle com hashes, import transacional, preservação suplementar, inventário/Exporters/ProductConfig e extração Access em lote (D-102, PR #106) | 3857 → 3864 | 778 (inalterado) |
| [53](#sessão-53--061026--o-log-público-da-execução-37415600025-foi-apagado) | 06/10/2026 | Só documentação: o dono apagou, pela interface do Actions, o log público da execução 37415600025 (texto de livro licenciado no traceback); o TODO A7, item 4, foi para "Débitos já quitados", e os textos que o davam como publicado foram corrigidos (D-101) | 3854 (inalterado) | 778 (inalterado) |
| [52](#sessão-52--061026--segunda-rodada-do-pr-100-um-pdf-por-vez-e-um-relógio-para-o-upload) | 06/10/2026 | A segunda revisão do PR #100 achou que os limites de memória do upload eram por leitura (três uploads de 8 KB simultâneos: +624 MB) e que a CPU não tinha limite (uma forma redesenhada não decodifica nada): um PDF por vez no processo (três simultâneos: 247 MB), relógio a cada parse e 30 s por upload, pypdf fixado em `<6.20` com autoverificação que recusa todo PDF se os medidores não forem alcançados, a lista de remoção recusa os erros sem dois-pontos e o `Cérebro/` na frente, e nenhuma recusa cita a linha (D-101, segunda rodada) | 3825 → 3854 | 762 (inalterado) |
| [51](#sessão-51--061026--a-revisão-do-pr-100-o-orçamento-é-cobrado-a-cada-decodificação) | 06/10/2026 | A revisão do PR #100 achou que o orçamento do upload não segurava uma página só (160 formas de 3,9 MB num PDF de 0,66 MB: 639 MB de pico) e que um prefixo mal escrito em `removidos.txt` passava em silêncio: o orçamento passou a ser cobrado a cada decodificação (76 MB de pico no mesmo arquivo), o upload limita o que o pypdf lê de uma vez (formas aninhadas), a lista de remoção falha fechada em todos os leitores, a regra das páginas de fora ficou proporcional, as recusas ficaram em português, a releitura forçada ganhou nota e rótulo próprios e os ≈600 MB viraram ≈528 MB (D-101, atualização da revisão do PR #100) | 3781 → 3825 | 762 (inalterado) |
| [50](#sessão-50--061026--os-dois-ashby-em-português-fica-o-de-2012) | 06/10/2026 | Dos dois scans do Ashby em português fica o de 2012 (4ª ed., provavelmente o mais novo, não confirmado): o sem data e a cópia byte a byte dele na raiz saem do git, do manifesto e do RAG pela lista de remoção, pelos caminhos e pelo conteúdo, em linhas `mantido-no-historico:` que a limpeza do histórico não lê (D-101, atualização dos dois Ashby) | 3770 → 3781 | 762 (inalterado) |
| [49](#sessão-49--061026--a-revisão-do-pr-98-o-teto-era-por-fluxo-não-por-documento) | 06/10/2026 | A revisão do PR #98 achou que o teto de 500 MB era por fluxo e a memória somava as páginas, que um livro lido pela metade passava em silêncio e nunca era relido, e que o upload dos Cadernos tinha a mesma soma: o pypdf solta as cópias entre páginas, o Cérebro lê com 200 MB por fluxo, orçamento por documento e falha acima de 20% das páginas de fora, a linha virou `::warning::` com a classe do erro, o `status` ganhou rótulo próprio e `ingerir` ganhou `forcar`; o upload lê com 4 MB por fluxo, 32 MB por arquivo e páginas contadas antes (endurecimento de segurança; D-101, atualização da revisão do PR #98) | 3743 → 3770 | 762 (inalterado) |
| [48](#sessão-48--061026--phasebars-no-eco-audit-e-reordenação-de-estágios-por-arraste-opções-1-e-2) | 06/10/2026 | Barras de energia e carbono por fase no Eco Audit, individual e comparativo (`PhaseBars`, Opção 1), e reordenação dos estágios da Seleção por arraste, com os botões ↑/↓ mantidos para teclado (`reorderStages`, Opção 2); veio pelo PR #101 em `main`, registrada aqui no merge com o ramo do PR #100 | 3743 (inalterado) | 762 → 778 |
| [47](#sessão-47--061026--o-teto-de-descompressão-do-pypdf-e-os-dois-ashby) | 06/10/2026 | A segunda `ingerir` saiu com 1 por dois Ashby barrados pelo teto de 75 MB por fluxo do pypdf: o Cérebro lê com teto de 500 MB, no `ContextVar` do pypdf (piso 6.18), e pula a página que não decodifica dizendo quantas; o upload dos Cadernos mantém o padrão e falha na primeira página ilegível (D-101, atualização do teto de descompressão) | 3725 → 3743 | 762 (inalterado) |
| [46](#sessão-46--061026--o-nul-do-pypdf-e-a-ingestão-que-não-para-num-documento) | 06/10/2026 | A primeira `ingerir` em produção morreu com `PostgreSQL text fields cannot contain NUL (0x00) bytes`: o NUL sai na fonte (`storable_text()` nos leitores, no fatiador e nas fontes dos Cadernos), e um documento que o banco recusa volta ao *savepoint* e sai `falhou` sem parar a execução; erro de banco num CLI imprime só a classe, e o log daquela execução, com texto do livro, espera o dono apagá-lo (D-101, atualização de 06/10) | 3699 → 3725 | 762 (inalterado) |
| [45](#sessão-45--300926-a-051026--o-cérebro-entra-em-produção) | 30/09 a 05/10/2026 | O Cérebro entra em produção pelo GitHub Actions: workflow `conhecimento.yml` (ingestão que baixa do LFS só o que o banco não tem, vetores de 768 dimensões com a sobra noturna da cota gratuita, retrato), ingestão segura contra ponteiro LFS, cópias e versão ilegível, busca sobre índice em memória e a identidade de vetor em `/api/health` (D-101); no merge com `main`, a ingestão direcionada da sessão 39 (`--file`, `--force`) sob as mesmas garantias e a entrada `arquivos` de `ingerir`; na revisão final, o `embed` respeita a lista de remoção | 3338 → 3552 no ramo; 3395 → 3624 com o merge; 3660 com a revisão final; 3699 com o merge do PR #94 | 753 (inalterado no ramo); 762 com o merge do PR #94 |
| [44](#sessão-44--021026--lote-quádruplo-de-melhorias-seleção-busca-dimensionador-e-eco-audit-opções-1-a-4) | 02/10/2026 | Lote quádruplo de melhorias: duplicação de estágio (P0-1), busca ponderada e destaque (P1-1), seções circulares no solver (P2) e comparação lado a lado no Eco Audit (P3) | 3395 → 3407 | 753 → 762 |
| [43](#sessão-43--021026--deslocamentos-astronômicos-positivos-e-calc-dominante-no-extrator-html-opção-1) | 02/10/2026 | Descarte de caixas com deslocamento positivo astronômico e avaliação afim de operando negativo dominante em `calc()` no extrator de HTML (D-97/D-99, Opção 1) | 3382 → 3395 | 753 (inalterado) |
| [42](#sessão-42--021026--herança-de-css-visibility-e-resgate-por-visibilityvisible-no-extrator-html-opção-1) | 02/10/2026 | Herança estrita de CSS `visibility` e resgate de elementos filhos via `visibility:visible` no extrator de HTML dos Cadernos (D-97/D-99, Opção 1) | 3376 → 3382 | 753 (inalterado) |
| [41](#sessão-41--011026--correção-de-guardrails-de-ia-e-exportação-nativa-pptx-b2) | 01/10/2026 | Correção de guardrails de IA (números em trechos do RAG e separador de milhar) e exportador PPTX nativo do Report com endpoints e interface (B2, Opção A) | 3362 → 3376 | 752 → 753 |
| [40](#sessão-40--011026--localizador-de-citação-do-markdown--links-sem-p-1-1-d-100) | 01/10/2026 | Localizador de citação do Markdown sem `p. 1-1`, formatação de páginas únicas `p. X` e sincronização frontend/backend (D-100, Opção 1) | 3356 → 3362 | 751 → 752 |
| [39](#sessão-39--011026--indexação-direcionada-do-linksmd-e-expurgo-do-material-de-curso-a7) | 01/10/2026 | Indexação direcionada de arquivos no RAG (`Links.md`), ação `conhecimento_indexar_links` no Actions e fechamento do item A7 (D-100) | 3347 → 3356 | 751 (inalterado) |
| [38](#sessão-38--300926--concorrência-das-cotas-em-postgresql-na-ci-opção-b) | 30/09/2026 | Concorrência multithread das cotas dos Cadernos exercitada contra PostgreSQL 16 na CI (D-97/D-99, Opção B) | 3343 → 3347 | 751 (inalterado) |
| [37](#sessão-37--300926--linha-de-tabela-com-pipes-não-é-mais-heading-d-97) | 30/09/2026 | Linha de tabela com pipes não é mais tratada como heading pelo fatiador (chunking.py, D-97) | 3338 → 3343 | 751 (inalterado) |
| [36](#sessão-36--300926--o-material-de-curso-sai-do-histórico) | 30/09/2026 | O material de curso sai do banco de produção e do histórico do git (D-100): `main` `873dd53` → `b7dd105`, árvore idêntica, verificação a 0; pendências do autor registradas | 3338 (inalterado) | 751 (inalterado) |
| [35](#sessão-35--290926--o-material-de-curso-sai-do-cérebro) | 29/09/2026 | O material de curso da ENG02016 sai do Cérebro: 71 arquivos fora do repositório, a lista de remoção como fonte única, a ferramenta que apaga do banco com simulação primeiro — por caminho ou por conteúdo —, o `Links.md` indexado e o guia de limpeza do histórico (D-100) | 3270 → 3338 | 751 (inalterado) |
| [34](#sessão-34--290926--cadernos-o-lote-de-pendências-das-fases-3-e-4) | 29/09/2026 | Cadernos: nove pendências das fases 3 e 4 (velocidade no vídeo, um rasterizador só, corte da nota, cor das marcas, duplicata da OpenAlex, troca de provedor, atribuição na conversa, nós ocultos por CSS inline, cota atômica) e as três rodadas de correção da revisão final (D-99) | 2979 → 3270 | 735 → 751 |
| [33](#sessão-33--280926-a-290926--cadernos-fase-4-o-estúdio-visual-e-sonoro) | 28 e 29/09/2026 | Cadernos, fase 4: resumo em áudio e em vídeo pela voz do navegador, apresentação de slides com PPTX e infográfico com layout do backend; o dado em destaque sem isenção e a unidade com maiúsculas (D-98) | 2651 → 2979 | 608 → 735 |
| [32](#sessão-32--250926-a-280926--cadernos-fase-3-fontes-externas) | 25 a 28/09/2026 | Cadernos, fase 3: site, YouTube com transcrição colada, OpenAlex, Wikipédia e busca na web pelo Gemini. Tudo por um portão anti-SSRF, com a origem e a licença coladas à citação e custo zero (D-97) | 1966 → 2651 | 563 → 608 |
| [31](#sessão-31--250926--auditoria-do-pr-78-curva-custo--lote-do-antigravity) | 25/09/2026 | Auditoria do PR #78 (curva custo × lote, execução agêntica externa): comportamento correto, cobertura de teste devolvida e o registro que faltava, escrito (D-96) | 1963 → 1966 | 563 (inalterado) |
| [30](#sessão-30--250926--o-estúdio-de-texto-dos-cadernos) | 25/09/2026 | Cadernos, fase 2: o Estúdio de texto — relatório, cartões, teste, tabela e mapa mental, gerados em segundo plano e conferidos item a item (D-94) | 1917 → 1966 | 536 → 554 |
| [29](#sessão-29--250926--cadernos-o-notebooklm-dentro-do-app-e-o-gemini-gratuito) | 25/09/2026 | Cadernos, fase 1: fontes privadas, conversa citada com número conferido, guia, notas e cota, na tela de três painéis do NotebookLM (D-92); o Gemini gratuito como IA oficial, por configuração (D-93) | 1856 → 1906 | 505 → 536 (com os 6 do D-91, mesclado de main) |
| [28](#sessão-28--240926-a-280926--turma-de-terça-processos-no-objetivo-ux-guiada-pesos-com-limite-e-a-ia) | 24 a 28/09/2026 | Preparação para a turma: processos no Objetivo, Seleção guiada, superfícies enxutas, pesos com limite 1, Objetivo antes de Restrições e a IA do laudo (D-84 a D-89) | 1785 → 1856 | 431 → 505 |
| [27](#sessão-27--240926--o-portão-vira-um-modo-acesso-aberto-para-uma-turma-d-83) | 24/09/2026 | Acesso aberto para estudantes com qualquer conta Google, catálogo compartilhado protegido, e o workflow que abre e fecha (D-83) | 1755 → 1785 | 422 → 427 |
| [26](#sessão-26--21092026-a-22092026--a-auditoria-de-produção-o-seed-desconectado-d-71-e-a-exclusão-de-demo-por-um-flag-d-72) | 21 e 22/09/2026 | Auditoria ao vivo da produção; o defeito do seed desconectado (D-71) achado e corrigido; mecanismo de exclusão de dado demo por `is_demo` (D-72) e a regra escrita para qualquer agente/IDE | 1727 → 1741 | 368 (inalterado) |
| [25](#sessão-25--210926--a-unidade-de-leitura-fecha-a-matriz) | 21/09/2026 | Unidade de leitura por propriedade (D-70) — ler não é guardar. **Matriz a 32 de 32 (100%)** | 1683 → 1727 | 356 → 368 |
| [24](#sessão-24--160926--p4-o-battery-designer-e-a-reconciliação-do-pr-56) | 16/09/2026 | P4 Battery Designer (D-69) — a álgebra do pack é argumento, a química é dado medido. **Fecha a última linha em zero da matriz**; reconcilia o PR #56 | 1656 → 1683 | 349 → 356 |
| [23](#sessão-23--160926--p3-os-sandwich-panels-fecham-a-faixa) | 16/09/2026 | P3 Sandwich Panels (D-68) — o painel passa do limite de Voigt, e é assim que se sabe que não é mistura. **Fecha a faixa P3** | 1629 → 1656 | 345 → 349 |
| [22](#sessão-22--150926-a-160926--p3-o-synthesizer) | 15 e 16/09/2026 | P3 Synthesizer: registro derivado com a derivação a tiracolo (D-67) — a regra é da propriedade, não da receita | 1561 → 1629 | 334 → 345 |
| [21](#sessão-21--150926--p3-o-eco-audit) | 15/09/2026 | P3 Eco Audit: cinco fases, dois modelos de uso, pódio recusável (D-66) | 1505 → 1561 | 321 → 334 |
| [20](#sessão-20--150926--p3-o-custo-da-peça-e-o-custo-como-objetivo) | 15/09/2026 | P3 Part Cost Estimator + objetivo custo nos casos de carga (D-65) | 1432 → 1505 | 308 → 321 |
| [19](#sessão-19--150926--p2-restante-o-solver-e-o-index-finder) | 15/09/2026 | P2 restante (Engineering Solver e Performance Index Finder, D-64) — fecha a faixa P2 | 1341 → 1432 | 299 → 308 |
| [18](#sessão-18--140926--p2-o-fim-do-fluxo-do-manual) | 14/09/2026 | P2 (Find Similar, registro de referência e diferença percentual, D-63) | 1297 → 1341 | 286 → 299 |
| [17](#sessão-17--140926--p1-4-o-catálogo-ganha-dono-e-o-usuário-ganha-espaço) | 14/09/2026 | P1-4 (`My Records`: registro próprio, favoritos e recentes, D-62) — fecha a faixa P1 | 1234 → 1297 | 277 → 286 |
| [16](#sessão-16--130926-a-140926--p1-3-a-taxonomia-vira-registro-e-o-segundo-universo-se-navega) | 13 e 14/09/2026 | P1-3 (browse: registro de família, árvore navegável, trilha e a ficha do processo, D-61) | 1209 → 1234 | 253 → 277 |
| [15](#sessão-15--110926-a-130926--p1-2-o-gráfico-passa-a-reprovar) | 11 e 13/09/2026 | P1-2 (Chart Stage: a região de um plano como critério, D-60) — o único nível 1 da matriz de maturidade | 1141 → 1209 | 232 → 253 |
| [14](#sessão-14--100926-a-110926--p0-4-processo-passa-a-ter-atributo-e-o-exercício-11-fecha) | 10 e 11/09/2026 | P0-4 (atributos de processo com proveniência, envelope de capacidade e discreto, D-59) — o quarto e último gargalo P0 | 1076 → 1141 | 225 → 232 |
| [13](#sessão-13--090926-a-100926--p0-1-p0-2-e-p0-3-a-plataforma-de-seleção-ganha-pilha-segundo-universo-e-escolha-de-resultado) | 09 e 10/09/2026 | P0-1 (pilha de estágios, D-56), P0-2 (universo de processos, D-57) e P0-3 (universo do resultado, D-58), a partir da análise de lacunas contra os manuais do EduPack | 884 → 1076 | 197 → 225 |
| [12](#sessão-12--080926--a-ferramenta-no-ar-e-a-camada-de-ia-ligada-em-produção) | 08/09/2026 | Deploy em produção (Vercel + Fly + Neon, D-52), caminho de implantação sem terminal e a camada de IA ligada de verdade | 872 → 884 | 197 (inalterado) |
| [11](#sessão-11--010926-a-020926--m5-topsis-promethee-ii-ahp-e-m6-restrições-aninhadas-entregues-via-sdd) | 01 e 02/09/2026 | M5 (TOPSIS, PROMETHEE II, AHP) e M6 (restrições aninhadas), dez tarefas mais uma rodada de correção da revisão final de branch, via SDD | 831 → 872 | 165 → 179 |
| [10](#sessão-10--270826-a-310826--backlog-b1b10-entregue-por-inteiro-via-sdd) | 27 a 31/08/2026 | Backlog B1–B10 (dez tarefas de baixa prioridade) entregue por inteiro, dirigido por subagentes | 795 → 831 | 162 → 165 |
| [9](#sessão-9--260826-a-270826--rag-sobre-o-cérebro-d-47-e-a-pr-26-fechada-e-remesclada) | 26 e 27/08/2026 | RAG sobre o Cérebro (D-47, 18 tarefas via SDD), PR #26 investigada/fechada e depois remesclada pelo autor | 713 → 795 | 157 → 162 |
| [8](#sessão-8--240826-a-250826--reconciliação-de-branches-m9-e-o-checkout-do-stripe-testado-ao-vivo) | 24 e 25/08/2026 | Reconciliação de branches, M9 (portão de assinatura, D-46) e checkout do Stripe testado ao vivo | 639 → 713 | 148 → 157 |
| [7](#sessão-7--210826--triagem-de-licenciamento-m1) | 21/08/2026 | Triagem de licenciamento (M1) | 632 → 639 | 148 (inalterado) |
| [6](#sessão-6--210826--estudo-de-caso-didático-a2) | 21/08/2026 | Estudo de caso didático (A2) | 630 → 632 | 148 (inalterado) |
| [5](#sessão-5--210826--auditoria-m2-e-a-instalação-do-ambiente-de-assistente) | 21/08/2026 | Fase 7: auditoria de alterações (M2) | 617 → 630 | 148 (inalterado) |
| [4](#sessão-4--110826-a-120826--fase-9-e-a-varredura-que-a-fechou) | 11 e 12/08/2026 | Fase 9 (seis frentes) e a varredura de fechamento | 436 → 591 | 123 → 141 |
| [3](#sessão-3--110826--os-provedores-reais-da-camada-de-ia) | 11/08/2026 | Fase 6: provedores reais de IA | 391 → 436 | 123 |
| [2](#sessão-2--050826-a-100826--fase-7-parcial-ci-obrigatória-e-fase-8) | 05/08 a 10/08/2026 | Fase 7 (relatório HTML), CI obrigatória, Fase 8 (redesign) | 362 → 391 | 44 → 123 |
| [1](#sessão-1--300726-a-040826--fases-5-a-7) | 30/07 a 04/08/2026 | Fases 5, 6 e 7 (exportação) | 169 → 362 | 13 → 44 |

As sessões entre a 11 e a 12 — o patch de design "Prisma" (D-49, D-50), o
upgrade de segurança S1 e a rodada de desempenho — **não têm seção própria
aqui**. O registro delas ficou em `TODO.md` ("Débitos já quitados") e em
`DECISIONS.md`.

---

## Sessão 289 — 28/12/26 — MIL-HDBK-5J, primeiro lote (D-327)

Cinco tabelas de chapas transcritas, com 39 materiais. Duas leituras automáticas do PDF confirmam todos os números.

## Sessão 288 — 28/12/26 — Ensaios medidos de fontes abertas (D-326)

O autor aprovou CORR-DATA, alumínio 6061-T651 e aços estruturais, e o download do MIL-HDBK-5J. A capa do manual está arquivada. Dois
pacotes novos: 37 materiais e 60 figuras de tração medidas. O CORR-DATA espera uma tela própria.

## Sessão 287 — 28/12/26 — Mais quatro processos em 3D (D-325)

- Animações de extrusão, laminação, solda MIG e impressão 3D por filamento, nas fichas dos processos que elas mostram.
- Mesmo `DidacticFigure` da D-315. Roteiro novo: `scripts/ilustracoes-3d/processes_more.py`.

## Sessão 286 — 28/12/26 — Fontes candidatas

Três fontes abertas com licença lida na página oficial esperam o veredito do autor: corrosão por ambiente (NIST), curvas do
alumínio 6061-T651 e ensaios de aços estruturais. Para tolerância por processo, nenhuma serve. Detalhe em `catalogo/fontes.md`, §4.8.

## Sessão 285 — 28/12/26 — `jsdom` 29 (D-324)

O audit do npm fica sem alertas. Uma regra no `vitest.setup.ts` faz os testes lerem o texto escondido como o navegador.

## Sessão 284 — 28/12/26 — Desenho das famílias (D-323)

Cinco desenhos próprios mostram como cada família é por dentro, na página da família e no glossário.

## Sessão 283 — 28/12/26 — Fixados e recentes na conta (D-322)

O que se fixa ou visita num aparelho aparece no outro. Tabela `user_navigation` e `GET/PUT /api/me/navigation`, com a cópia do
aparelho como a que o menu desenha. Migração `d322a1b2c3d4`.

## Sessão 282 — 28/12/26 — Início mais rápido (D-321)

`/api/my-records` deixou de ler o catálogo inteiro, e toda tela esperava por ela. O casco mostra "Abrindo…" em vez de página em
branco, e "Sugeridos" chega completo do servidor. Sem migração.

## Sessão 281 — 28/12/26 — Processo próprio (D-320)

Dá para criar um processo, duplicar qualquer um e editar ou excluir o que é seu. Só o dono vê, e o filtro vale para todas as telas de
uma vez. Os processos próprios aparecem em "Meus registros". Migração `d320a1b2c3d4`.

CI: o E2E passou a rodar em três partes. O servidor de teste enchia a memória, reiniciava e derrubava telas ao acaso.

## Sessão 280 — 28/12/26 — A API volta mais rápido (D-319)

- A máquina ociosa passa a ser suspensa em vez de desligada. O custo é o mesmo, e a API volta já carregada.
- O login aceita até 30 s de diferença de relógio, que a volta da suspensão pode causar.
- Pede o Deploy da API. O tempo do primeiro acesso será medido depois dele.

## Sessão 279 — 28/12/26 — Quatro processos em 3D (D-318)

- Animações de fundição em areia, forjamento em matriz fechada, injeção e torneamento, nas fichas dos processos que elas mostram.
- Mesmo `DidacticFigure` da D-315, sem componente novo. Roteiros em `scripts/ilustracoes-3d/`.

## Sessão 278 — 28/12/26 — Tema perdido na abertura (D-317)

- Em 6% das aberturas a página pública era remontada sem o tema escolhido. Os scripts de aparência saíram do `<head>`: 0 erros em 152.
- "Entrar com Google" não busca mais a rota da API como se fosse uma tela.
- O erro do `sw.js` era do navegador embutido, não do site.

## Sessão 277 — 28/12/26 — SRD 144 conferido, sem importação (D-316)

- A fonte só tem peso atômico e isótopos: nenhum material novo a importar.
- `test_atomic_weights.py` compara a tabela da IUPAC do app com a do NIST: 84 elementos, nenhuma divergência.

## Sessão 276 — 27/12/26 — Ilustrações 3D (D-315)

- Cristais em Metais e Cerâmicas, ensaio de tração em dois verbetes e painel aberto no Sintetizar, todos com "Ilustração, fora de escala".
- `DidacticFigure`: vídeo do tema, só enquanto está na tela, com botão de pausar e imagem parada para movimento reduzido.
- Roteiros do Blender em `scripts/ilustracoes-3d/`.

## Sessão 275 — 27/12/26 — Materials Project pela Wikidata (D-314)

- Coletor `wikidata-mp`: 293 materiais e 1125 valores, todos `CALCULADO`, testados num banco temporário ao lado do pacote medido.
- A Wikidata repete o número de um cristal em outros da mesma fórmula. Esses ficaram fora.
- O pacote está em `open_packages.py` pelo hash. Importado em produção em 27/12/2026, com o banco copiado antes.
- **Correção:** o filtro da D-309 só conhecia o JARVIS. Agora os cristais do Materials Project também ficam fora até alguém pedir.

## Sessão 274 — 27/12/26 — O nome lido traz o texto da tela (D-313)

**O que mudou.** O axe-core 4.14 passou a cobrar que o texto visível de um botão esteja no nome lido pelo leitor de tela. O E2E do PR 341
falhou por isso. Conta, glossário, origem do valor, comparação, laudo, escalas e dois gráficos do Painel foram corrigidos. A regra ficou ligada.

---

## Sessão 273 — 27/12/26 — O nível no menu, e telas mais enxutas (D-312)

**O que mudou.** O menu avisa quais ferramentas estão acima do nível escolhido. A coluna "Dados" do Catálogo cabe em uma ou duas linhas, e a
caixa de capacidade dos Processos ficou mais baixa. "Duplicar processo" (FL-e) não entrou: é um processo próprio inteiro, descrito no TODO.

---

## Sessão 272 — 27/12/26 — Alertas de segurança das bibliotecas

**O que mudou.** `zod` 3 → 4, `@hookform/resolvers` 3 → 7, `katex` 0.16 → 0.19 e `@lhci/cli` 0.15 → 0.18. Os alertas do `npm audit` caem de 28
para 2, os dois no `jsdom`, que só roda nos testes. A tela não muda.

---

## Sessão 271 — 26/12/26 — Fontes aprovadas, textos revisados e arquivos CAE conferidos (D-311)

**O que mudou.** O autor aprovou Materials Project, SRD 144, MIL-HDBK-5J e conjuntos CC BY-SA. Os 63 verbetes do glossário e as cinco
notas de família aparecem como revisados. Nada foi importado.

**Simulação.** Os arquivos Workbench, LS-DYNA, Nastran e MatML foram lidos por programas abertos, dois deles da própria Ansys. Nenhum
solver rodou.

**Mapas.** A correção da D-300 aparece em produção: até 64 ms no p75 por dia, em 9 medidas.

---

## Sessão 270 — 26/12/26 — O app no estilo de um espaço de dados (D-310)

**O que mudou.** Menu claro com "Novo" no topo, um só azul, Início com uma caixa e uma lista com abas, e o Catálogo com as famílias em
árvore ao lado da tabela. As tabelas começam compactas.

**Saiu.** Os blocos separados do Início e o "Personalizar" dele. O painel continua com o seu.

**Atenção.** Quem já tinha salvado uma aparência na conta mantém a antiga. Para ver a nova, basta escolher menu Claro e cor Azul em
Aparência.

---

## Sessão 269 — 26/12/26 — JARVIS em produção e e-mail fora do log público

**O que mudou.** O JARVIS foi importado em produção em 26/12/2026: 1881 cristais 3D (12101 valores) e 1103 cristais 2D (3200 valores).
A demonstração (678 materiais) e a Wikidata (101) não mudaram. Os cristais seguem o filtro da D-309.

**Cópia do banco.** O plano do Neon só guarda um snapshot manual, e ele já era o de antes da Wikidata. A cópia de antes do JARVIS é o
branch `antes-import-jarvis-2026-12-26` do Neon.

**Tempo.** A importação levou 83 minutos, porque grava linha a linha. Cada pacote é uma transação só.

**Log público.** O repositório é público, e o log mostrava o e-mail digitado em Administração do banco. O passo "Esconder o e-mail no log"
agora mascara o campo antes de ele aparecer. Os logs antigos não mudam.

---

## Sessão 268 — 24/12/26 — Filtro dos cristais calculados (D-309) e Wikidata em produção

**O que mudou.** Os cristais do JARVIS ficam fora de listas, mapas, seleções e painel até alguém pedir. As telas dizem quantos ficaram de
fora. A Wikidata foi importada em produção em 24/12/2026: 101 itens e 234 valores, com snapshot do banco antes. O JARVIS ainda não foi
importado. Sem migração. Pede o Deploy da API.

**Testes.** `test_computed_crystals.py` (20 casos) e `ComputedCrystalsNote.test.tsx` (3 casos). Conferido no navegador com o JARVIS num banco local.

**Depois do merge.** O teste E2E da bandeja trocava de página antes de o servidor salvar o segundo item e falhou uma vez na `main`.
Agora ele espera a gravação (`e2e/tray.ts`). Só teste, sem mudança no app.

---

## Sessão 267 — 24/12/26 — Dados abertos ao lado da demonstração (D-308)

**O que mudou.** O importador aceita os três pacotes da D-305 sem apagar o catálogo de demonstração, conferidos por hash. Quatro ações
novas em Administração do banco. Nada foi importado em produção nesta sessão. Sem migração.

**Testes.** `test_open_packages.py` (4 casos). Os três pacotes entraram num banco local com a demonstração completa.

---

## Sessão 266 — 24/12/26 — Falha da IA com frase para quem lê (D-306) e nome MaterialSelect (D-307)

**O que mudou.** Quando a IA falha, nenhuma tela mostra mais a mensagem do provedor. Cota esgotada e pedido recusado têm frase
própria. O app passa a se chamar "MaterialSelect", sem "AI", em telas, arquivos e e-mails. A checklist pós-deploy fechou. O workflow do Cérebro fica desativado, por decisão do autor. Sem migração. Pede o Deploy da API.

**Testes.** Casos ajustados em `test_ai_api.py`, `test_ai_agent.py`, `test_ai_plan.py` e `test_ai_suggest.py`, e um novo em `test_ai_openai_compat.py`.

---

## Sessão 265 — 24/12/26 — Dados abertos, CAE por temperatura, Workbench e % atômica (D-305)

**O que mudou.** Coletores do JARVIS-DFT e da Wikidata, com três pacotes prontos para importar. Cartões por temperatura para Nastran e
LS-DYNA e o XML do Workbench. Busca com `at%`. Word e PowerPoint da versão emitida do laudo de projeto. Parecidos abre como
estudo. Sem migração. Pede o Deploy da API.

**Corrigido.** `TABLES1` do `nastran-plastic` começava os pares no campo errado. O importador recusava propriedade adimensional.

**Conferido em produção.** Dos 15 itens da checklist pós-deploy, dez fecharam. Os outros cinco têm no TODO o que falta.

**Testes.** `test_open_data_collectors.py` (novo) e casos novos nos testes de CAE, composição, busca e laudo.

---

## Sessão 264 — 23/12/26 — Laudo do projeto emitido e versionado (D-304)

**O que mudou.** O projeto com peças ganha a tela de laudo: pré-visualizar, emitir, ver versões, enviar e anexar o PDF
assinado. A capa abre com o resultado do ensaio. Tem migração (`d304c5d6e7f8`), aditiva. Pede o Deploy da API.

**Avaliado e não feito.** Cartões com várias temperaturas em Nastran e LS-DYNA, e busca em % atômica: motivos no TODO.

**Testes.** `test_project_laudo.py`, `ProjectLaudoScreen.test.tsx` e `e2e/laudo-projeto.spec.ts` (novos).

---

## Sessão 263 — 23/12/26 — Comparação guardada com nome (D-303)

**O que mudou.** O Comparar guarda a comparação na conta, com nome: abrir, atualizar, renomear e excluir. Sem migração.
Pede o Deploy da API.

**Testes.** `test_saved_comparisons.py`, `comparar-guardadas.test.tsx` e `e2e/comparacao-guardada.spec.ts` (novos).

---

## Sessão 262 — 23/12/26 — "Calculado" como qualidade de dado (D-302)

**O que mudou.** Valor que veio de simulação tem marca própria, contada à parte no catálogo, no Painel e nas planilhas. O
bundle do catálogo declara isso no `dataset.json`. Sem migração. Pede o Deploy da API.

**Testes.** `test_calculated_quality.py` (novo).

---

## Sessão 261 — 23/12/26 — Evidências de licença das fontes abertas (D-103, C0)

**O que mudou.** As páginas de licença da Wikidata e dos itens JARVIS-DFT 3D e 2D foram lidas e arquivadas, e o autor
aprovou as duas fontes. O JARVIS só pode ser coletado depois de decidir como marcar o dado calculado. Nenhum dado foi coletado. O Materials Project recusa acesso automático e
espera a leitura do autor.

**Testes.** Só documentação.

---

## Sessão 260 — 22/12/26 — A checagem de sessão que falha mostra o erro (D-301)

**O que mudou.** Com a API fora do alcance, a tela mostra o erro com "Tentar de novo". Antes, ficava em "Verificando sessão…"
e repetia o pedido sem parar.

**Testes.** `gateLoop.test.tsx` (novo): sessão e assinatura. Frontend: 2986 em 272 arquivos.

---

## Sessão 259 — 22/12/26 — Mapas responde ao clique na hora (D-300)

**O que mudou.** O gráfico de Mapas deixou de ser redesenhado a cada render da página. O controle tocado pinta primeiro e a
figura vem em seguida. Na medição local com 75 materiais, a pior interação caiu de 728 para 88 ms (mediana). Com a CPU 4
vezes mais lenta, de 5144 para 568 ms.

**Testes.** `ashbyRedraw.test.tsx` (novo): mouse no ponto e render da página não redesenham a figura. Os testes de caixa e
laço passam a esperar o aviso, que agora chega depois da pintura. Frontend: 2984 em 271 arquivos.

**Arquivos.** `AshbyMap.tsx`, `mapas/page.tsx`, `mapas/PointList.tsx`, `lib/useStableCallback.ts`.

---

## Sessão 258 — 22/12/26 — Pendências das outras telas (D-299)

Ficha: designações com fonte por linha e "Salvar linha"; curvas com fonte, qualidade e medida; leitura de curva em arquivo; %
atômica nas exportações. Cartão CAE com uma tabela por temperatura no MAPDL e no Abaqus. Mudanças entre versões passam a ver
designações, valores suplementares e valores do dataset. "Ordenar por" em Cadernos e Meus registros e progresso ondulado no
envio de arquivos. Quatro correções, entre elas a que apagava equivalências ao salvar designações. Pede o Deploy da API.

---

## Sessão 257 — 22/12/26 — Oficina: as camadas que faltavam (D-298)

Projeto: ordem das peças arrastando ou pelo menu, anotações, esquema em blocos e um clique para o Eco e o Custo. Bandeja: ordem
dentro do painel e destino para os processos. Ambiente guardado na conta, propriedades no envelope, três objetos novos no
trilho, cortiça nos fixados e gavetas em Processos e nas famílias. "Desfazer" devolve o caso de carga da peça. Pede o Deploy da
API (migração aditiva). Também foi lida a medição de uso: 412 eventos, e só o INP de Mapas passa do limite (276 ms no p75).

---

## Sessão 256 — 20/12/26 — Os textos que vêm da API, pelo guia de voz (D-297)

A regra da busca por composição, a regra das mudanças entre versões, as notas dos tipos do Sintetizador e as notas das
cinco famílias passaram pelo guia de voz. A cópia da regra no frontend acompanha. Pede o Deploy da API.

---

## Sessão 255 — 20/12/26 — Os textos dentro dos blocos que abrem com um clique (D-296)

Os textos dentro de `<details>` que a D-294 deixou passaram pelo guia de voz: Início, "Como buscar", "Como preencher" do
Eco, Dimensionar, opções avançadas da Seleção e a ajuda do montador de expressão. Os que vêm do servidor ficam. Só frontend.

---

## Sessão 254 — 20/12/26 — O nível do Mapas diz o que muda, e o rascunho espera o exemplo (D-295)

Dois achados da rodada 1, conferidos em produção. No Mapas, a frase do nível diz que ele muda só as opções de eixo, e um
eixo acima do nível escolhido ganha aviso e o botão "Usar Módulo de Young × Densidade". Na Seleção, o aviso de rascunho
some enquanto um exemplo ou estudo pronto carregado pode ser desfeito. Só frontend.

---

## Sessão 253 — 20/12/26 — O que ficou escrito depois da D-272 vai para o "i" ou encolhe (D-294)

`GuidedBlock` e `Dialog` ganham `info`, um "i" ao lado do título ou da descrição. A frase do ranking da Seleção, seis
descrições de diálogo (curadoria e laudo) e as regras dos editores de composição, designação e curva ficam com o que acontece
à vista e o resto atrás do "i". Só frontend.

---

## Sessão 252 — 18/12/26 — A rodada 2 do teste de usabilidade (D-293)

`docs/11-usabilidade.md` vira instrumento de várias rodadas: registra a rodada 1 (TCC, 7 pessoas), compara com ela e deixa a
rodada 2 pronta para aplicar com 5 pessoas. Mesmas tarefas e mesmo enunciado, mais T8 (lado dos melhores no mapa) e T9
(perceber sozinho o dado de demonstração), o SUS no formulário e a tabela das melhorias que a rodada 1 originou. Os textos
que diziam que nenhuma sessão tinha sido feita foram corrigidos. Só documentação.

---

## Sessão 251 — 18/12/26 — A seta "melhor para cá" no mapa (D-292)

Com a linha de índice traçada, o mapa mostra uma seta da alça para o lado dos melhores, com "melhor para cá" na ponta. A API
manda a seta na escala do mapa (`better_arrow`), e o `AshbyMap` só a desenha. Fecha a etapa 4 do plano de UX. Depois do
merge, Deploy da API.

---

## Sessão 250 — 18/12/26 — Erros do Estúdio, da IA e das fontes externas na voz da tela (D-291)

Última onda da A6. Cadernos, Estúdio, IA da tela, leitura de PDF, busca na web, OpenAlex, Wikipédia e a unidade de leitura
de propriedade passam a falar como a tela: "o app" em vez de "servidor", sem identificador na frase, sem ponto e vírgula e
com o que fazer. Com ela a A6 fecha. Depois do merge, Deploy da API.

---

## Sessão 249 — 17/12/26 — Erros de curvas e composição na voz da tela (D-290)

Quinta onda da A6. As recusas de curvas, composição e busca por campo perdem travessão e ponto e vírgula e dizem o que
fazer. A razão da curva em trajetória e a regra da busca por composição mudam no backend e na cópia da tela juntas.
Depois do merge, Deploy da API.

---

## Sessão 248 — 17/12/26 — Erros dos materiais na voz da tela (D-289)

Quarta onda da A6. As recusas de materiais, propriedades, classes e bandeja perdem o identificador interno, guardam o nome
que a pessoa escreveu e dizem o que fazer. Depois do merge, Deploy da API.

---

## Sessão 247 — 17/12/26 — Erros dos importadores na voz da tela (D-288)

Terceira onda da A6. As recusas de "Importar dados" seguem o guia de voz e dizem o que fazer. As do importador do catálogo
oficial, que só aparecem no log da administração, perdem o ponto e vírgula e guardam os nomes técnicos. Depois do merge,
Deploy da API.

---

## Sessão 246 — 17/12/26 — Erros da Seleção na voz da tela (D-287)

Segunda onda da A6. As recusas da Seleção perdem ponto e vírgula e travessão, trocam "classificação" por "ranking" e
"Selecione" por "Escolha", e passam a dizer o que fazer quando não diziam. O motivo de método continua escrito. Depois do
merge, Deploy da API.

---

## Sessão 245 — 17/12/26 — Arquivos exportados na voz da tela (D-286)

Primeira onda da A6 (etapa 8 do plano de UX). O laudo, o relatório, o Estúdio e o cartão CAE perdem o travessão como
pontuação e as palavras de dentro ("servidor", "determinístico", "proveniência"). Os cabeçalhos de arquivo e as frases sobre
ausência ficam como estão. Depois do merge, Deploy da API.

---

## Sessão 244 — 17/12/26 — Estado em vez de aviso (D-285)

Proposta A4 da etapa 8 do plano de UX. Dezenove frases deixam de repetir "nunca vira zero" e parecidos onde a célula, a
fase ou a lista de excluídos já mostram a ausência. Três campos passam a mostrar a unidade dentro deles. O guia de voz ganha
a regra. Só frontend.

---

## Sessão 243 — 17/12/26 — Neon no plano Free

Para cortar custo, a organização no Neon voltou do plano Launch para o Free: em dezembro o compute ficou ativo quase o tempo
todo (≈389 h em 16 dias). O compute de produção ficou fixo em 0,25 CU para as 100 CU-hora do Free cobrirem o mês. O
repositório ganhou o servidor MCP do Neon (`.mcp.json`, login por OAuth, sem chave) e as skills `neon` e `neon-postgres`.
Registro em [13-deploy.md §1](13-deploy.md) e em `PROJECT_CONTEXT.md`. Sem código, sem testes novos.

---

## Sessão 242 — 17/12/26 — Catálogo que chega pronto (D-283)

Fim da C2, etapa 7 do plano de UX. O catálogo chega com a página de materiais que o endereço pede (busca, filtros, página
e ordem) já no HTML. A leitura do endereço passou a existir uma vez só, em código que o servidor e a tela usam juntos. Só
frontend. Testes: 3 casos novos.

## Sessão 243 — 17/12/26 — Máquina da API desliga ociosa (D-284)

Para cortar o custo do Fly, `fly.toml` passa a `auto_stop_machines = "stop"`, `auto_start_machines = true` e
`min_machines_running = 0`: a máquina desliga sem tráfego e liga na próxima requisição (alguns segundos de arranque, com o
Neon acordando). Revê o sempre-ligado anterior. O sempre-ligado existia para a defesa do TCC, que já aconteceu. Roteiro para apresentação futura em `docs/13-deploy.md`: abrir o site 1–2 min antes ou
voltar `min_machines_running = 1`. Sem código de app.

---

## Sessão 241 — 16/12/26 — Leitura que chega pronta (D-282)

Etapa 7 do plano de UX, proposta C2. Glossário, ficha de material, lista de Processos e ficha de processo chegam com o
conteúdo no HTML, e todas as telas do app deixam de abrir em "Verificando sessão…": o servidor do Next pergunta à API, com
o cookie de sessão de quem lê, e entrega as respostas ao cache das telas. Se a API demora mais de 1,5 s ou recusa, a tela
pergunta no navegador como antes. Navegar dentro do app não passa pelo servidor. O catálogo fica para um passo seguinte.
A bolinha do agente espera a página hidratar, a ficha abre a seção do `#` depois de chegar, e os números em notação
científica são arredondados igual no servidor e no navegador. Só frontend. Testes: 6 casos novos e uma suíte de E2E que
abre todas as telas e falha em erro de hidratação.

---

## Sessão 240 — 16/12/26 — React 19 (D-281)

Etapa 7 do plano de UX, proposta C6. `react`, `react-dom` e os tipos sobem para a 19.3, com uma cópia só do React na árvore
(`npm dedupe`). Uma correção de tipo no `ExpressionBuilder` (`RefObject` que aceita `null`). Nada muda para quem usa. O Next
16 avisava que o React 18 sai no Next 17. Testes: nenhum novo; o portão inteiro passou.

---

## Sessão 239 — 15/12/26 — Rapidez (D-280)

Etapa 6 do plano de UX, propostas C4, C7, C5 e C3. Levar para a bandeja e favoritar mudam a tela no toque e desfazem, com
aviso, se o servidor recusar. O resultado da Seleção pré-carrega, com o navegador ocioso, as listas que a tela de Mapas pede.
A classificação e os eliminados desenham 100 linhas por vez, com "Mostrar mais". No catálogo e na família, a página
anterior fica esmaecida e marcada como ocupada enquanto a próxima chega, em vez de sumir. Só frontend. Testes: 13 casos
novos.

---

## Sessão 238 — 14/12/26 — Medir o uso real (D-279)

Etapa 5 do plano de UX, propostas C1, D2 e D3. Uma tabela nova na API, `usage_event`, guarda eventos sem quem: Web Vitals por
tela, os "i" que ficaram abertos para ser lidos e a resposta a "Conseguiu o que queria?", que entra no fim do resumo do
resultado da Seleção. O navegador junta tudo e manda num `sendBeacon` quando a página fica oculta. Rota pública e estreita,
com balde de taxa próprio; resumo e limpeza pelo `admin-banco.yml`. Migração `d279b4c2e8a1`: Deploy da API depois do merge.
Testes: 23 casos novos no backend e 9 no frontend.

---

## Sessão 237 — 14/12/26 — Próximos passos no resultado (D-278)

Etapa 3 do plano de UX, proposta B3. No resumo do resultado da Seleção, uma faixa numerada "Próximos passos" (Ver no mapa,
Dimensionar, Custo, Eco, Laudo) substitui o botão do mapa e a linha de links soltos. O laudo pede o estudo salvo. O passo
aberto fica marcado neste aparelho, para aqueles candidatos. A proposta B4 já estava atendida (D-85). Testes: três casos
novos em `selection.test.tsx`; o caminho principal no navegador passa pela faixa.

---

## Sessão 236 — 12/12/26 — O mapa primeiro (D-277)

Etapa 4 do plano de UX, proposta B7. A busca "Achar material no mapa" passa para depois da figura, e no celular as
ferramentas da figura cabem em uma linha que rola de lado. Em 390×844 o gráfico sobe de 540 px para 400 px do topo e a área
visível dobra. A indicação de direção ("melhor para cá") fica em `docs/TODO.md`: pede dado novo da API.

---

## Sessão 235 — 12/12/26 — A Seleção começa pelo campo (D-276)

Etapa 3 do plano de UX, proposta B6. Num estudo intocado, o resumo com quatro linhas vazias, a caixa de notas e a barra de
progresso em zero não aparecem; chegam com a primeira resposta. O primeiro campo subiu de 700 px para 380 px do topo no
notebook e passou a caber na primeira tela do celular. Um teste do Vitest ajustado; 28 casos de navegador da Seleção e do
celular passam. B3 e B4 ficam para a sequência.

---

## Sessão 234 — 12/12/26 — Início que mostra conteúdo e menu que começa pelos destinos (D-275)

Etapa 2 do plano de UX, depois das quatro decisões do autor.

- **Início.** A arrumação dos blocos fica atrás do botão "Personalizar"; em repouso não há alça nem olho, e bloco vazio ou
  oculto não aparece. Sai o bloco "Ou explore os dados" (repetia Mapas e Comparar); o Catálogo entra em "O que você quer
  fazer?". "Continuar de onde parou" passa à frente do guia. O guia fecha quando o último passo é marcado.
- **"Novo"** deixa de ser botão flutuante e vira menu no cabeçalho do Início. A bolinha fica sozinha no canto.
- **Menu.** Estudar, Dados e Administrar vêm antes de Fixados, Favoritos e Recentes. Nada foi escondido.
- **Testes.** Dois casos novos em `layoutBlocks.test.tsx` e um em `inicio.test.tsx` (o guia que fecha). `e2e/agente.spec.ts` esperava a bolinha com uma corrida (lia a
  posição no meio da animação); agora espera ela parar.

---

## Sessão 233 — 12/12/26 — Página branca no tema Claro e textos reescritos pelo guia de voz (D-273, D-274)

Dois pedidos do autor. O primeiro: o fundo amarelado do tema Claro cansou; ele quer branco, com os quadros em destaque. O
segundo: os textos do app pareciam escritos por máquina; ele quer menos palavras e frases que qualquer pessoa entenda.

- **Tema (D-273).** `--surface` volta a branco em `globals.css`. O quadro passa a se separar pela borda, que escureceu
  (`--edge` 201 207 217, 1,57:1 no branco), e por uma sombra de duas camadas na cor da tinta. O poço virou um grafite frio,
  usado só dentro de quadros. Acompanham: `themeColor`, `manifest.ts`, `offline.html`, os papéis M3 de fundo e
  `apps/api/app/exporters/laudo_theme.py` (o laudo impresso sai em página branca). Um quadro cinza sobre a página branca foi
  testado em captura de tela e recusado.
- **Textos (D-274).** Guia novo em `docs/23-guia-de-voz.md`. Reescrita dos 19 dicionários `lib/i18n*.ts` e de 142 arquivos
  com texto no código: 736 textos mudaram, de 24.494 para 23.213 palavras, nenhuma chave renomeada. Saem "servidor",
  "canônico", "determinístico", "proveniência", o travessão e quase todo ponto e vírgula; "classificação" vira "ranking".
- **Testes.** `lib/voz.test.ts` (novo, 11 casos) cobra a lista de trocas e o travessão. Cinco testes do Vitest e os de
  navegador que citavam a redação antiga foram ajustados. `verify-globals-contrast.py` passa nas 16 rotas;
  `test_laudo_theme.py` passa.
- **Deploy.** O PR toca `apps/api` (só `laudo_theme.py`): depois do merge, rodar **Deploy da API**.
- **Fica para depois:** as mensagens da API e os textos dos arquivos exportados não passaram pela reescrita (`docs/TODO.md`).

---

## Sessão 232 — 11/12/26 — A explicação atrás do "i", e a bolinha em qualquer altura da borda (D-272)

**O que.** Dois pedidos do autor depois de usar o agente em produção. (1) **Menos texto na tela.** `InfoTip`
(`components/ui/InfoTip.tsx`) é um "i" que mostra a explicação ao passar o ponteiro, no foco e no toque; o texto segue no
documento (`sr-only`, `aria-describedby`). `PageHeader`, `Section`, `CardHeader`, `StepCard`, `CollapsibleSection` e `SidePeek`
ganham `info` (explicação, no "i") e mantêm `description` (dado, escrito). O `hint` de `Input`, `NumberInput`, `Select`,
`Textarea`, `Combobox`, `Field`, `Checkbox` e `RadioGroup` vira o "i" ao lado do rótulo; os mesmos componentes ganham `note`,
uma linha escrita embaixo do campo, para o que não pode sumir (unidade, origem do valor, motivo de bloqueio, limite atingido).
Varredura das telas: 77 `description` de cabeçalho passaram a `info`, cerca de 60 parágrafos de explicação soltos foram
para um "i" ao lado do título ou do controle que explicam, e 13 dicas de campo que eram estado ou dado passaram a `note`.
(2) **Bolinha livre nas bordas.** O lugar deixa de ser um de quatro cantos e passa a `{ side, y }`: borda esquerda ou
direita e a altura como fração de um trilho em CSS (`--agent-y`). Arrastar solta na altura em que parou; ↑/↓ andam um décimo
do trilho e ←/→ trocam de borda; a chave antiga do `localStorage` é convertida.

**Por quê.** O teste de usabilidade apontou excesso de texto, e a bolinha presa aos cantos cobria controles que o autor
queria ver. O que fica sempre escrito, e por quê, está na D-272: erro, aviso, estado vazio, selo de demonstração, "Sugestão
da IA, revise", aviso de privacidade, frase de diálogo de confirmação, legenda de figura e todo dado.

**O que não mudou.** Nenhuma frase foi reescrita ou apagada, e nenhum arquivo de i18n perdeu texto (só `agentText` ganhou as
frases da bolinha e `ptBR.ui.info`). Ficaram escritos, por falta de onde pendurar um "i" sem botão dentro de botão: a primeira
linha de um `GuidedBlock` (Seleção), a `description` dos diálogos e os textos já dentro de um `<details>`. Registrado no
`TODO.md`. O `InspectorSection` dos Mapas, cujo título também é um botão, ganhou `info`: o "i" fica ao lado do botão, não
dentro dele, e leva `axesHint` e `indexHint`.

**Testes.** Vitest: 2890 → 2902 (262 arquivos): `infoTip.test.tsx` novo (10 casos), `bubblePosition.test.ts` reescrito,
`agent.test.tsx` com lado e altura. Playwright: `e2e/agente.spec.ts` troca o caso do canto pelo de qualquer altura das bordas.
Backend sem mudança. Só `apps/web`: nada a implantar.

## Sessão 231 — 11/12/26 — O agente ligado, e o teste de ponta a ponta da bolinha (D-266)

**O que.** Em produção: Deploy da API, `AGENT_ENABLED=true` no Fly, `semear_referencia` (`classes: 5, properties: 51,
indices: 25`) e a primeira `exportar_pedidos_agente`, depois de criado o segredo `AGENT_EXPORT_PASSPHRASE`. No código:
`playwright.config.ts` liga o agente no servidor de E2E, como na produção, e `e2e/agente.spec.ts` é novo, com cinco casos:
a CUJ 1 a partir do Início (regras sem modelo, limite "Você", selo de demonstração, "Não é isso" pela IA com o mesmo texto,
"Abrir na Seleção" já preenchida), a mesma resposta em Mapas, a caixa do Início entregando o pedido à bolinha, pergunta de
exemplo e ajuste pronto, e o canto escolhido pelas setas depois de recarregar. Com a bolinha ligada, o Início entrega o
pedido a ela, e o painel "Sugestão da IA" sai das telas; `assistente-projeto.spec.ts`, `pendencias-d251.spec.ts` e
`sugestao-ia.spec.ts`, que cobrem esses caminhos de quando `AGENT_ENABLED=false` (padrão do código), chamam `withAgentOff` (`e2e/session.ts`), que só muda o
`agent_enabled` que o navegador lê de `/api/ai/status`.

**Por quê.** O `TODO.md` deixava o E2E para quando o agente fosse ligado. As CUJ 2 a 4 não são alcançáveis com o provedor
`mock` (ele sempre devolve um plano e nunca propõe faixa própria) e seguem no pytest e no Vitest; o adendo da D-266 registra.

**Testes.** Cinco casos novos de Playwright; backend e Vitest sem mudança de contagem.

## Sessão 230 — 11/12/26 — A D-269 repetida vira D-271

**O que.** O PR #297 (índices novos, Bloco 7 do agente) registrou a sua decisão como D-269, número que a decisão do
Bloco 2 já usava. A do Bloco 7 passa a D-271 em `DECISIONS.md`, nos comentários do código e dos testes, e nos
documentos que a citam; as referências ao Bloco 2 seguem D-269. Só texto: nenhum comportamento muda.

**Testes.** Sem mudança de contagem.

## Sessão 229 — 10/12/26 — Índices novos (D-271, Bloco 7)

**O que mudou.** *Backend:* 13 índices no seed (placa por resistência, mola leve e compacta, eixo à torção, os gêmeos de
custo, vaso de pressão por escoamento e por vazamento, trocador de calor, distorção térmica e os dois isolamentos); três
casos de carga (`placa-resistencia`, `mola-energia`, `eixo-torcao`); a mola vem do caso de carga com o slug de sempre, o
trocador ganha índice e entram cinco formulações sem caso de carga (19 na galeria); cinco mapas prontos novos e três que
passam a nomear o slug. *Frontend:* esquemas de mola e de eixo no Solver.

**Por quê.** As regras do agente só alcançam o que existe como formulação (D-271, segunda parte da D-267).

**Testes.** Casos numéricos conferidos à mão para os três casos de carga, a regra de alcance (caso de carga ou formulação),
12 enunciados novos em `test_rule_plan_coverage.py`, a ordem da galeria e os esquemas no `LoadCaseDiagram.test.tsx`.

**Implantar.** Toca `apps/api` sem migração: **Deploy da API** e **Administração do banco** → `semear_referencia`.

**Correção do E2E (mesma sessão).** Os contadores do Painel divergiam na CI (mola de `useSpring` instável a 30 fps,
"−443.838,7%" num `StatTile` de 210 px): o passo do quadro agora se divide em sub-passos de até 1/240 s (`stepSpring`),
com `lib/msds/spring.test.ts` (+10). `e2e/mapas.spec.ts` pede o nome exato do mapa pronto, que a placa deixou ambíguo.

---

## Sessão 228 — 10/12/26 — Registro dos pedidos não entendidos e curadoria (D-268, Bloco 6)

**O que mudou.** *Backend:* tabela `agent_request` (migração `d268a7e3c1b0`, sem `user_id` nem conversa) e
`agent_log_service`, que grava só o que o agente não entendeu (o modelo não respondeu e as regras não leram formulação nem
arquétipo, ou empataram) e o "Não é isso" (`rule_rejected`); gravar nunca derruba a resposta. `AGENT_LOG_RETENTION_DAYS`
(180) e dois comandos: `purge_agent_requests` (prazo, ou `--all`) e `export_agent_requests` (CSV com texto normalizado e
escape de planilha, imprime só a contagem). `admin-banco.yml` ganha `limpar_pedidos_agente_vencidos`,
`limpar_pedidos_agente_todos` e `exportar_pedidos_agente` (cifra com `AGENT_EXPORT_PASSPHRASE`, artefato de 1 dia).
*Frontend:* `AgentNotice`, a linha fixa do painel sobre o que é guardado; o painel manda a tela atual (`tool`) com o texto.

**Por quê.** A curadoria das regras precisa ver o que os alunos escrevem e elas não leem, sem virar histórico por aluno
(D-268). "Plano sem índice" não servia de critério: o servidor sempre começa a ordenação por uma formulação pronta.

**Testes.** `test_agent_log.py` (novo) e um caso novo em `agent.test.tsx`. Backend: 6730 em 270 arquivos.

**Implantar.** Toca `apps/api` **com migração**: **Deploy da API** depois do merge (a migração roda no release). Antes da
primeira exportação, criar o segredo `AGENT_EXPORT_PASSPHRASE` no repositório.

---

## Sessão 227 — 10/12/26 — Casos de carga alcançáveis pelo texto (D-267, Bloco 5)

**O que mudou.** *Backend:* `LoadCase` ganha `keywords` e `example` nos dez casos; `study_templates.py` gera uma formulação
por caso (`_from_case`, índice e expressão em `_CASE_INDICES`, igual ao seed), mantendo slug e textos de `viga-leve-rigida` e
`painel-leve-rigido`; `pilar*`, `haste*` e `barra*` saem da viga. `tied_templates` conta empate só entre índices diferentes;
nele `nearest_template` devolve `None`, `confident_rule_plan` não responde e `rule_plan` pergunta "Qual destes casos…?" e deixa
o componente sem índice.

**Por quê.** As regras alcançavam 4 das formulações e escolhiam pela ordem quando o texto servia a duas (D-267).

**Testes.** `test_study_templates.py` (12) e `test_rule_plan_coverage.py` (15 enunciados); expectativas novas em
`test_ai_agent.py`, `test_use_scenarios.py` e `test_selection_wizard_d210.py`. Backend: 6714 em 269 arquivos.

**Correção do E2E.** Os cartões novos da galeria da Seleção trouxeram fórmulas terminadas em "/ ρ", cujo último glifo passa 1 px
da caixa; com `overflow-x: auto` isso vira uma região rolável, e o axe reprovou (`scrollable-region-focusable`) `/app/selecao` e a
Oficina. `MathTex` ganha um respiro lateral cancelado por margem negativa (como o vertical já tinha), e uma fórmula que de fato não
cabe entra na ordem de tabulação; teste novo em `MathTex.test.tsx`, conferido com o axe no navegador.

**Implantar.** Toca `apps/api` sem migração: **Deploy da API** depois do merge.

---

## Sessão 226 — 10/12/26 — A bolinha e o painel de conversa (D-266, Bloco 4)

**O que mudou.** *Frontend:* `components/agent/` — `AgentProvider` (lê `agent_enabled` de `/ai/status` e guarda as telas
registradas), `AgentBubble` (arrastável por ponteiro, setas do teclado, canto mais próximo em `localStorage`), `AgentPanel`
(`SidePeek` + `ChatLog`: exemplos, caixa, "Sugerir para esta tela", aviso sem modelo), `AgentMessage` (quem respondeu, aviso de
cota, frases do servidor, `PlanView` com "Abrir na Seleção", ajustes prontos, "Não é isso", cartões de sugestão) e `useAgent`
(uma chamada por vez, cancelável; 503 repetido duas vezes com `Retry-After`; conversa em `sessionStorage`). `agentTurn` e
`ApiError.retryAfter` em `lib/api.ts`; `SuggestionCards.tsx` extraído do `AISuggestPanel`, que agora registra a tela na bolinha
e some com ela ligada; `useOpenInSelection` comum ao Início e à bolinha; o Início manda o pedido para a bolinha;
`runRequestFor` leva `class_slugs`. CSS `.ds-agent-bubble` só com tokens.

**Por quê.** A rota do Bloco 3 não tinha tela; o teste do TCC pediu uma entrada única por conversa em qualquer tela.

**Testes.** `agent.test.tsx` (13: ligado e desligado, exemplos, envio, "Não é isso", aviso de cota, ajuste, 503 com e sem
sucesso, teclado, arrasto, sugestão por clique, painel antigo com a bolinha desligada, Início, conversa mantida),
`bubblePosition.test.ts` (3), `planMemory.test.ts` (+2), `api.test.ts` (+1). Frontend: 2877 em 259 arquivos.

**Desvios.** As 17 páginas não mudaram (o registro está no `AISuggestPanel`); sem variante compacta do `PlanView`;
`e2e/agente.spec.ts` espera o servidor de E2E com `AGENT_ENABLED` ligado. Só frontend: nada a implantar na API.

---

## Sessão 225 — 09/12/26 — A rota do agente de conversa: regras primeiro, modelo só depois (D-266)

**O que mudou.** *Backend:* `POST /api/ai/agent/turn` (`services/ai_agent.py`), roteado pelo gesto: texto vira plano, plano com
ajuste ou sem texto roda de novo, ferramenta sem texto vira sugestões. `rule_plan.confident_rule_plan` e
`study_templates.match_templates` decidem quando as regras respondem sozinhas; `AIService.agent_plan` pergunta ao modelo só
depois, uma vez, com o cache do plano, e cai nas regras sem modelo, sem cota ou com falha, com o aviso que separa o minuto do
projeto, o dia da turma e o teto do aluno. Quatro ajustes prontos puros (`domain/agent_adjustments.py`), `class_slugs` no
componente do plano (etapa de árvore) e `ChartRepository.class_parents`. A fila (D-231) é tomada só em volta da seleção.
`AGENT_ENABLED` (padrão `false`), `agent_examples` e `agent_adjustments` em `/ai/status`. `scripts/agent_load_test.py`: 30
usuários, três cenários. *Tipos:* `AgentTurnRequest`/`AgentTurnResponse` em `packages/shared-types`. Bloco 3 do desenho.

**Por quê.** No teste do TCC a cota gratuita acabou no meio da aula; a bolinha (Bloco 4) precisa de uma rota que responda à
turma inteira sem gastar cota no que as regras já sabem.

**Como foi conferido.** `ruff`, `black --check` e `pytest` em `apps/api` (6679 coletados em 267 arquivos; novo
`test_ai_agent.py`), com as 2 falhas de ambiente do Windows que já existiam (`test_knowledge_ingest_cli`, `test_page_text`).
`typecheck` e `lint` (0 erros) em `apps/web`; `vitest run`: 2858 em 257, com as 2 falhas do Windows (`CatalogueExportButtons`,
`foundations`) e estouros de tempo com o pytest disputando a máquina, que passaram rodados sozinhos. Carga: nenhuma falha, p95
de 5,2 s (modelo lento), 0,5 s (429 do minuto) e 0,5 s (sem cota). A CI no Linux é o portão.

---

## Sessão 224 — 09/12/26 — Dimensionar recebe a bandeja e os parâmetros do estudo (D-270)

**O que mudou.** *Backend:* `SolveRequest.material_ids` (opcional, de 1 a 200), aplicado no `SolverService` pelo filtro de
visibilidade do `ChartRepository`. *Frontend:* Dimensionar ganha `TrayStrip` ("Incluir", alternador) e soltura no pedido, com a
lista em `?materiais=` e "Dimensionar o catálogo inteiro"; o resumo do resultado da seleção ganha "Continuar com estes
candidatos em Dimensionar · Custo · Eco" (`lib/studyLinks.ts`), e as três telas leem os parâmetros (`?indice=` escolhe o caso
de carga e o objetivo; Eco semeia A e B por `?materiais=`; `?origem=selecao` diz de onde veio). Termina o Bloco 2 do desenho
do agente de conversa.

**Por quê.** O que a D-269 deixou para depois: a redigitação de materiais entre ferramentas, medida no teste do TCC.

**Como foi conferido.** `ruff`, `black --check` e `pytest` em `apps/api` (6642 coletados em 266 arquivos), num Windows com
Python 3.14, com as 2 falhas de ambiente que já existiam (`test_knowledge_ingest_cli`, acento no caminho, e `test_page_text`).
`typecheck`, `lint` (0 erros) e `build` em `apps/web`; `vitest run`: 2858 em 257 arquivos. Na rodada completa, com o pytest
disputando a máquina, sete testes estouraram o tempo e passaram rodados de novo sozinhos; continuam as 2 falhas do Windows
(`CatalogueExportButtons` e `foundations`). A CI no Linux é o portão.

---

## Sessão 223 — 09/12/26 — As correções do teste de usabilidade do TCC (D-269)

**O que mudou.** *Backend:* `IndexLine.better_side` e, em `IndexLineOut`, `better_side` e `better_side_label`;
`IndexResultOut.property_slugs`. *Frontend:* "Ver no mapa" do resultado abre o mapa do índice com a linha traçada
(`mapHrefForStudy`, `?com_linha=1`) e o controle diz o lado dos melhores; `MapSearch` acha um ponto pelo nome; `CandidatePeek`
abre a ficha ao lado do resultado; "Exportar ▾" no resultado, desligado com o motivo até salvar; `nextStepForApiError` no
`ErrorState`; candidatos para a bandeja; guia de primeiros passos reabrível. É o Bloco 2 do desenho do agente de conversa.

**Por quê.** Os problemas medidos no teste do TCC (Tabela 10): linha de índice (2 de 7), exportação, mensagens de erro (2,86 em
5), volta ao estudo, busca no mapa, redigitação e tutorial.

**Como foi conferido.** `ruff`, `black --check` e `pytest` em `apps/api`: 6635 testes coletados em 266 arquivos, com
2 falhas que já existiam e vêm do ambiente local (`test_knowledge_ingest_cli`, por causa do acento no caminho, e
`test_page_text`). `typecheck` e `lint` (0 erros) em `apps/web`; `vitest run`: 2838 testes em 256 arquivos, com 2 falhas que
já existiam e vêm do ambiente local (`CatalogueExportButtons` e `foundations`) e 1 estouro de tempo (`catalogo.test`, que
passa quando roda sozinho).

---

## Sessão 222 — 09/12/26 — O selo "Dado de demonstração" volta à tela (D-265)

**O que mudou.** *Backend:* `app/domain/demo_flag.py` (`includes_demo`) e `DemoFlagRepository`; o campo `includes_demo` na listagem e
na ficha do material, no resultado da seleção, no mapa de propriedades e no plano do assistente; `ValueFacts` ganhou
`demo_sources`. *Frontend:* `DemoDataBadge` em `components/ui`, mostrado no topo do resultado, abaixo do cabeçalho da ficha, na
moldura do mapa (`ChartFrame includesDemo`) e em cada parte do plano; exemplo em `/app/estilo`. Exportações sem mudança. É o
Bloco 1 do desenho `docs/designs/agente-de-conversa.md`, que entra no repositório neste PR.

**Por quê.** No teste do TCC, só 3 de 7 participantes perceberam que o dado era fictício (Tabela 10, severidade alta). A D-265
reverte só o item 4 da D-138.

**Como foi conferido.** Backend: `ruff`, `black --check`, `pytest` inteiro (6625 coletados em 266 arquivos), num Windows com Python
3.14. Duas falhas que não tocam o código deste PR e são do ambiente local: o caminho com acento do Cérebro na mensagem de erro
da ingestão e o teste do `trafilatura` em subprocesso. Frontend: `typecheck`, `lint` (0 erros), `vitest run` (2827 em 255
arquivos). Na rodada completa, oito testes estouraram o tempo porque duas suítes disputavam a máquina, e todos passaram
quando rodados de novo sozinhos. Continuam falhando dois que são do Windows: `Blob.text` no jsdom e um teste de fundações que
compara caminho com `/`. A CI no Linux é o portão.

---

## Sessão 221 — 20/11/26 — Tabelas de resultado mais leves, e o laudo do projeto sem a caixa de avisos (D-264)

**O que mudou.** *Frontend:* `DetailRow` e `DetailTh` em `components/ui/Table.tsx`; Custo (7 → 4 colunas), Dimensionar (6 → 5) e Baterias (8 → 5)
passam a mostrar a resposta e a guardar o resto em "Detalhes", por linha; exemplo em `/app/estilo`. *Backend:* o laudo do projeto sai sem avisos
no topo, e `exporters/html.py` não desenha a moldura quando não há aviso.

**Por quê.** Pedido do autor nos dois casos: tabelas com menos informação à vista, e o laudo abrindo direto nas tabelas.

**Como foi conferido.** Backend: `ruff`, `black --check`, `pytest` inteiro (6616 coletados em 265 arquivos). Frontend: `typecheck`, `lint` (0
erros), `vitest run` (2824 em 254 arquivos). No Chromium, com a API real: Custo com o primeiro processo já aberto e os demais dobrados, a 1280 e a
375 px sem rolagem lateral; `figuras-custo-eco`, `pendencias-d251`, `sugestao-ia` e `ensaio` (com o laudo sem a caixa) passam.

**O que os testes pegaram.** O teste "mostra os quatro termos, não só o total" do Custo falhou com tudo dobrado: daí a primeira linha começar
aberta. Um teste de regra do M3 exige a classe de realce da linha exatamente como estava; a tentativa de excluir a linha de detalhes foi desfeita
(o fundo da célula já a cobre).

---

## Sessão 220 — 20/11/26 — O laudo do projeto, e Projetos e Cadernos no fim do "Estudar" (D-263)

**O que mudou.** *Backend:* `app/services/assembly_report_service.py` (o projeto e o ensaio como um `Report`) e
`GET /api/exports/projetos/{id}/laudo.{fmt}` (HTML, XLSX, CSV, DOCX). *Frontend:* os quatro formatos no menu "Mais ações" do projeto, "Abrir o
laudo do projeto" na seção do ensaio, e a ordem do grupo "Estudar" na barra lateral (Projetos e Cadernos depois de Baterias).

**Por quê.** Fecha a camada 5 da Oficina: faltava o documento. A ordem do menu foi pedido do autor.

**Como foi conferido.** Backend: `ruff`, `black --check`, `pytest` inteiro (6616 coletados em 265 arquivos). Frontend: `typecheck`, `lint` (0
erros), `vitest run` (2822 em 253 arquivos). No Chromium, com a API real: o link da página abre o documento numa aba, com o veredito, os 2100 MJ
do tampo vindos do servidor, o motivo escrito onde falta a massa e o aviso de que não é guardado; `projetos`, `ensaio` e `mobile` passam.

**O que olhar no navegador mostrou.** A tabela de peças com os números tinha 12 colunas e a última saía cortada: virou duas tabelas.

**Ficou de fora, com motivo.** Laudo do projeto emitido e versionado (selo, código, envio): outro trabalho, sem pedido.

---

## Sessão 219 — 20/11/26 — Domínio oficial materialselect.com.br (D-262)

**O que mudou.** Só documentação: README, `docs/13-deploy.md` (nova subseção "Domínio oficial"), `docs/TCC_GUIA.md`, `docs/PROJECT_CONTEXT.md` e os textos do vídeo da banca passam a citar https://materialselect.com.br. O domínio antigo segue ativo por causa dos laudos já emitidos. Sem código de app. Inclui o passo obrigatório `NEXT_PUBLIC_API_URL=https://materialselect.com.br` na Vercel (sintoma `erro=sessao` se ficar no domínio antigo).

## Sessão 218 — 20/11/26 — O ensaio com caso de carga: a massa informada contra a massa mínima do Dimensionar (D-261)

**O que mudou.** *Backend:* `assembly_part.load_case_key` e `load_case_inputs` (migração `ba2af8a23955`), `SolverService.required_mass` (o solver
sobre um material só), `judge_load` em `app/calculations/assembly_trial.py`, e o caso de carga como mais um requisito em `AssemblyService.trial`.
*Frontend:* `components/projects/PartLoadCase.tsx` (declarar, alterar e remover o caso na peça) e a linha das duas massas em `ProjectTrial`.

**Por quê.** Segunda parte da camada 5: limite de propriedade diz se o material serve; o caso de carga diz se a peça, com aquele tamanho, aguenta.

**Como foi conferido.** Backend: `ruff`, `black --check`, `pytest` inteiro (6605 coletados em 264 arquivos), migração subindo, descendo e subindo
de novo, `alembic check` sem diferença. Frontend: `typecheck`, `lint` (0 erros), `vitest run` (2819 em 253 arquivos). No Chromium, com a API real:
um tirante de alumínio de 1 m com rigidez de 10⁶ N/m pede 0,0391 kg (ρ/E × S × L², conferido à mão); com 0,001 kg não passa, com mais massa passa
e o projeto vira "Solucionado", e sem massa informada fica "Sem dado"; axe nos dois estados e 375 px.

**O que a CI pegou.** `E2E (Playwright)` falhou no teste de ensaio da D-260: a opção do campo de material estava "fora da janela". Causa: a lista
do `Combobox` é fixa na janela e abria sempre abaixo do campo; com a peça mais alta, o campo ficou no pé da tela. Corrigido no componente (cabe na
tela ou abre para cima), com `Combobox.placement.test.tsx` e um teste de navegador que falha sem a correção e passa com ela.

**Ficou de fora, com motivo.** O laudo do projeto. Fator de segurança (D-261, alternativas).

---

## Sessão 217 — 20/11/26 — O ensaio: cada peça contra os limites do seu estudo, e o carimbo "Solucionado" (D-260)

**O que mudou.** *Backend:* `app/calculations/assembly_trial.py` (a contagem dos vereditos), `SelectionService.trial_requirements` (o motor da
Seleção julgando um material contra cada requisito de um estudo salvo), `AssemblyService.trial` e `GET /api/assemblies/{id}/trial`. *Frontend:*
`components/projects/ProjectTrial.tsx` e a seção "Ensaio" na página do projeto.

**Por quê.** Camada 5 do rumo da Oficina, primeira parte: o projeto somava, mas não dizia se o material atende ao que se pediu da peça.

**Como foi conferido.** Backend: `ruff`, `black --check`, `pytest` inteiro (6595 coletados em 264 arquivos). Frontend: `typecheck`, `lint` (0
erros), `vitest run` (2812 em 252 arquivos). No Chromium, com a API real, `e2e/ensaio.spec.ts`: um estudo com dois limites, duas peças, o aço não
passa na densidade e o alumínio passa; trocar o material da perna faz o ensaio se refazer e o carimbo virar "Solucionado"; axe nos dois estados e
375 px sem rolagem lateral.

**Ficou de fora, com motivo.** O caso de carga por peça (segundo PR, decisão do autor) e o laudo do projeto.

---

## Sessão 216 — 20/11/26 — A bancada: a faixa "Da bandeja" no mapa, no comparador, no Custo e no Eco (D-259)

**O que mudou.** `components/tray/TrayStrip.tsx` (a faixa e `TrayDropZone`), `useTrayDrop` e `benchDestinations` em `lib/tray.ts`. Mapas destaca
o material (`?destaque=`), Comparar o acrescenta, Custo o estima ou o compara, Eco o põe como componente ou como material de uma alternativa.
No painel da bandeja, o menu de cada material leva às quatro telas. A peça do projeto usa o mesmo gancho de soltar.

**Por quê.** Camada 4 do rumo da Oficina: a bandeja servia a uma tela só.

**Como foi conferido.** `typecheck`, `lint` (0 erros), `vitest run` (2808 em 251 arquivos). No Chromium, com a API real, `e2e/bancada.spec.ts`:
destaca pelo botão e soltando no mapa e tira o destaque; põe dois materiais na comparação (botão e arrasto) e lê o motivo do comando indisponível;
troca o material do Custo e acrescenta outro à comparação; acrescenta um componente no Eco; vai do painel ao mapa pelo menu; e a faixa cabe a
375 px. Axe em cada tela. `e2e/bandeja.spec.ts` continua passando.

**O que os testes mostraram.** O arrasto simulado do Playwright (`dragTo`) não vira arrasto HTML5 sobre a camada do Plotly; o teste do mapa
dispara os eventos do navegador com um `DataTransfer`, como o da zona de soltar da D-258. O destino recebe e responde.

**Ficou de fora, com motivo.** Dimensionar, Sintetizar e Baterias não partem de um material escolhido (D-259, alternativas). Processos da bandeja
ainda não têm destino na bancada.

---

## Sessão 215 — 20/11/26 — A bandeja: `tray_item` na conta, painel no topo, arrastar com comando ao lado e o material levado até a peça (D-258)

**O que mudou.** *Backend:* `TrayItem` (migração `0ad472526206`, um alvo entre material, processo e calculadora, três compartimentos),
`app/domain/tray_tools.py` (lista fechada de calculadoras), `TrayService` e `/api/tray` (ler, pôr um ou vários, mover, tirar, esvaziar; toda escrita
devolve a bandeja). *Frontend:* `lib/tray.ts` (cache único e o formato do arrasto), `components/tray/` (`TrayButton` no topo e no cabeçalho do
celular, `Tray` com o painel e a zona de soltar, `AddToTray` com o comando), arrasto e botão no envelope, no cartão da Galeria e na linha de
Processos, botão nas fichas e na barra dos marcados, e, na página do projeto, a faixa "Da bandeja" com soltar na peça e o item de menu equivalente.

**Por quê.** Camada 3 do rumo da Oficina: é o "pegar e levar" da ideia do autor, e o que dá destino ao arrastar.

**Como foi conferido.** Backend: `ruff`, `black --check`, `pytest` inteiro (6575 passaram, 9 pulados, antes dos últimos ajustes só de frontend;
6584 coletados em 263 arquivos), migração subindo, descendo e subindo de novo num banco limpo, `alembic check` sem diferença. Frontend: `typecheck`,
`lint` (0 erros), `vitest run` (2802 em 250 arquivos). No Chromium, com a API real: `e2e/bandeja.spec.ts` leva dois materiais pela gaveta, recarrega
e os encontra, move o aço para Fixações, acrescenta a calculadora de Custo, passa no axe com o painel aberto, tira e desfaz, arrasta um envelope até
a zona de soltar, solta o alumínio da faixa numa peça e usa o aço pelo menu, lê 2.100 MJ vindos do servidor e repete no telefone a 375 px.

**O que os testes pegaram.** O "Desfazer" no aviso do app ficava atrás do painel modal: passou para dentro do painel. 135 testes antigos quebraram
porque os cartões passaram a exigir o cache de dados: o comando agora simplesmente não é oferecido onde ele não existe.

**Ficou de fora, com motivo.** Levar da bandeja para o mapa, o comparador em modo A/B e para dentro das calculadoras (camada 4). Reordenar os
itens arrastando dentro do painel (a posição já existe no `PATCH`).

---

## Sessão 214 — 19/11/26 — Projeto com peças: `assembly` no backend, somas da fase de material e as telas de Projetos (D-257)

**O que mudou.** *Backend:* `Assembly` e `AssemblyPart` (migração `bcea4470c5b0`), `app/calculations/assembly.py` (massa, custo do material, energia
incorporada e CO₂ por peça; total recusado quando falta dado, com a soma parcial nomeada), `AssemblyService` e `/api/assemblies` (lista, criar, ler,
renomear, excluir; peças com `POST/PATCH/DELETE` que devolvem o projeto inteiro com as somas refeitas). *Frontend:* `/app/projetos` e
`/app/projetos/[id]` (`ProjectWorkspace`), "Projetos" no trilho (grupo Estudar), tipos em `shared-types`, ícone `IconAssembly`.

**Por quê.** Camada 2 do rumo da Oficina (D-256): uma mesa é tampo, pernas e pregos, e cada peça é a sua seleção.

**Como foi conferido.** Backend: `ruff`, `black --check`, `pytest` inteiro (6571 coletados em 262 arquivos; os 21 que falharam na primeira rodada
eram `test_page_text.py` sem o `trafilatura` no ambiente local, e passam com a dependência instalada), `alembic upgrade head`, `downgrade -1`,
`upgrade head` e `alembic check` num banco limpo. Frontend: `typecheck`, `lint` (0 erros), `vitest run` (2776 em 248 arquivos). No Chromium, com a
API real e o catálogo demo: `e2e/projetos.spec.ts` cria o projeto, dá alumínio e 10 kg ao tampo, lê 2.100 MJ e 125 kg de CO₂ vindos do servidor, vê
o total recusado ao acrescentar uma peça vazia, passa no axe, cabe em 375 px, desfaz a remoção de uma peça e exclui o projeto.

**Ficou de fora, com motivo.** Ambiente na conta e propriedades-chave no envelope (PR próprio). Levar o projeto para o Eco e o Custo, reordenar
arrastando, esquema em blocos, ensaio e "Solucionado".

---

## Sessão 213 — 19/11/26 — Ambiente "Oficina", camada 1: escolha em Aparência, texturas, objetos no trilho e o Catálogo como arquivo de gavetas (D-256)

**O que mudou.** Aparência ganhou "Ambiente": Engenharia (padrão) ou Oficina, guardado no aparelho e vestido antes da primeira pintura
(`lib/ambience.ts`). Na Oficina a página é uma bancada de madeira, o painel é papel, o poço é papel milimetrado, o trilho é aço escovado e a tabela lê
como caderno de registro; a textura é ruído SVG do navegador, sem arquivo. Seis destinos do trilho e da barra inferior trocam o ícone pelo objeto da
bancada (`NavIcon`). O Catálogo, na Oficina, mostra um arquivo de gavetas no lugar dos cartões de família: gaveta com etiqueta e puxador, uma aberta
por vez, envelopes dos materiais vindos da mesma busca do servidor, subfamílias como divisórias. Vitrine em `/app/estilo` com a chave de ambiente.
Rumo, regras e roteiro em `docs/22-oficina.md`.

**Por quê.** Pedido do autor: um app menos "quadrado de engenharia", que conte o método como um lugar de trabalho (gaveta → bancada → ensaio →
solucionado). Tema opcional, ilustrado, e o projeto com peças como próxima camada.

**Como foi conferido.** `typecheck`, `lint` (0 erros), `vitest run` (2761 em 246 arquivos; novos: `ambience`, `FileCabinet`, `workshopIcons`,
`WorkshopSpecimens`, um caso em `aparencia`). No Chromium: `e2e/oficina.spec.ts` (axe nos dois temas em quatro telas, gaveta aberta, 375 px sem
rolagem lateral, movimento reduzido sem animação) e capturas dos dois temas e do telefone olhadas uma a uma (uma emenda do ladrilho do veio apareceu
assim e foi corrigida).

**Ficou de fora, com motivo.** Ambiente na conta e propriedades-chave no envelope (pedem backend: camada 2). Arrastar (camada 3, com a bandeja).
Corte de colunas nas tabelas de resultado (camada própria).

---

## Sessão 212 — 19/11/26 — Pendências do TODO, parte 12: vetores antigos dos Cadernos refeitos, qualidade e fonte na composição, edição por linha, G/K/Tm no CAE e no Sintetizador, curvas demo no alongamento, dureza Rockwell (D-255)

**O que mudou.** *Cadernos:* `python -m app.knowledge.notebook_reembed` troca, só o vetor, os embeddings de fonte de caderno de outra identidade
(os 3072 de antes do D-101) pelos de `gemini-embedding-001` a 768 — simulação por padrão, `--apply` em lotes, 429 lido como no `embed`, idempotente;
ações `cadernos_reembedar_simular` e `cadernos_reembedar` no `admin-banco.yml`. *Composição (TM2-f/g):* cada linha diz qualidade e fonte (fonte
cadastrada por `source_id` ou rótulo); regravar mantém as gravadas, linha nova sem elas é 400; `POST/PUT/DELETE …/composicao/linhas` validados com a
composição inteira e auditados; na ficha, "Salvar linha N", remoção com confirmação, "Qualidade do dado" e a lista de fontes (sem as de demonstração
para registro real). *CAE:* G, K e Tm no cartão; G e K derivados de E e ν (isotrópico) só sem linha, marcados e com a pior qualidade; nos *decks* vão como
comentário informativo, no MatML como `PropertyData`. *Sintetizador:* G e K do compósito por Voigt–Reuss; Tm pela fusão do primeiro constituinte
(compósito e painel) ou herdada (espuma); G e K sem regra, com motivo, no painel e na espuma. *Demo:* curvas tensão–deformação reancoradas no
alongamento (só a curva demo ainda como semeada; 575 rompem nele, 91 mantêm a premissa com a razão escrita; segunda execução 0) e dureza Rockwell em três
definições (B, C, M) com verbete, valores só em demo (318 leituras e 1716 ausências declaradas num banco limpo; segunda execução 0).

**Testes novos.** Backend: `test_notebook_reembed` (simulação, troca só do vetor, idempotência, 429 por minuto e por dia, orçamento, 400 um a um,
credencial, workflow), `test_composition_row_edit` (qualidade obrigatória na linha nova, reaproveitamento, fonte por id, demo recusada, linha a linha,
validação do conjunto, 404, auditoria), `test_cae_extended_quantities` (relações isotrópicas, derivação marcada, ausência declarada respeitada, Tm em °F
absoluto, MatML e *decks*), casos novos em `test_synthesis`, `test_demo_curve_reanchor` e `test_seed_demo_rockwell`; arquivos de referência do CAE
regenerados. Frontend: `IdentityEditors` (qualidade mantida, pedida na linha nova, fonte cadastrada, linha salva por id, linha nova, remoção com
confirmação). Sem migração; depois do merge: Deploy da API, `semear_referencia` (ou `semear_demo`, por decisão do autor) e `cadernos_reembedar_simular`
→ `cadernos_reembedar`.

## Sessão 211 — 19/11/26 — Pendências do TODO, parte 11: ordenar e selecionar nas listas fora do catálogo, Processos agrupado por subfamília, `--state-disabled` nos controles, `maplibre-gl` crítico fechado (D-254)

**O que mudou.** *Tabelas:* `useTableSort` (a D-131 era só do catálogo) ordena pelo cabeçalho, com `aria-sort` e teclado, Administrar › Fontes (fonte,
licença, revisão, citações), Processos em Tabela (processo, família, subfamília, materiais) e o histórico do Importar (arquivo, data, situação,
importados); só rótulo e contagem do servidor, e o ausente fica por último nos dois sentidos, nunca como 0. *Celular:* os cartões do catálogo (e a Galeria)
ganham a caixa de seleção (44 px) e a mesma barra da tabela, agora uma só, `SelectionBar`; no telefone dá para marcar e comparar. *Processos:* o cartão de uma
família com mais de 12 processos agrupa por subfamília em seções que dobram (fechadas; abertas com busca ou filtro; "Abrir todas"/"Recolher todas"; "N marcados"
na cabeça). *Movimento:* botão, seta do carrossel, item do FAB, ícone do gráfico e o `ExpressionBuilder` desbotam por `--state-disabled` (0,38). *Segurança:*
`plotly.js` 4.3.0 (traz o `maplibre-gl` 6.11.2, fora da faixa crítica), `next` 16.4.6, `sharp`, `source-map-js`, `vite`/`vitest`; `engines.node` 22.x no
`apps/web`. *Docs:* o roxo `#6750A4` já era histórico marcado (a cor e a semente de hoje no doc 21); o TODO perdeu o que já estava feito (e-mail ligado, CSV
cortado, "Esvaziar o arquivo" repetido).

**Testes novos.** Frontend (vitest): `useTableSort` e `tableSort` (número, ausente por último), `processGroups` (subfamília, nível mais fundo, ordem, raiz),
`processos-agrupar` (seções, abertura com filtro, "marcados", tabela ordenável, axe), Fontes e Importar ordenáveis (aria-sort, número, data, teclado, axe),
`materialCardsSelection` (caixa nos cartões, uma barra, seleção compartilhada com a tabela, galeria, axe) e `disabledState` (varredura dos CSS e `.tsx`). E2E:
`telas-processos` (seções que abrem e recolhem; tabela ordena por nome e por número) e `mobile` (catálogo marca dois cartões e vai ao Comparar; seção de
Processos aberta tem alvos de 44 px). Sem migração, sem seed, sem `apps/api`: nada a disparar depois do merge.

## Sessão 209 — 19/11/26 — Pendências do TODO, parte 10: fila de reenvio do laudo, Word e PowerPoint da versão emitida, aviso de busca léxica, alternativas C e D na sugestão da Eco, i18n da IA limpo, Trafilatura nos Cadernos (D-252)

**O que mudou.** *Laudo:* um envio que falha por motivo **passageiro** (servidor de e-mail fora, tempo esgotado, `4xx`) entra na fila (`na_fila`) e é
tentado de novo por uma thread do processo da API (só com `EMAIL_PROVIDER=smtp`), com espera 5 min × 3ⁿ e no máximo `EMAIL_RETRY_MAX_ATTEMPTS` (5)
tentativas; a lista de envios diz "Na fila", "Tentativa N de M falhou; o servidor tenta de novo em …" e "Falhou após N tentativas", e "Cancelar envio" tira
da fila. A cota por hora é gasta uma vez, ao apertar Enviar; a tentativa que consegue gera o link (o primeiro nunca saiu). Migração `a7c3e19d5b42`.
*Word e PowerPoint da versão emitida:* `…/laudo/versoes/{n}.docx|.pptx`, lidos de volta do HTML congelado (`exporters/laudo_frozen.py`), sem rodar o
estudo; a capa diz "Cópia editável da versão emitida N, código X". Os botões do cabeçalho passam a "…do estudo atual" e cada versão ganha "Word" e
"PowerPoint". *IA:* `retrieval_degraded` (resposta do caderno, plano do assistente, explicação do estudo) e uma linha discreta quando a busca por
significado não veio; a sugestão da Eco conhece C e D (contexto do servidor e parâmetros `material_c.*`/`material_d.*`); `ptBR.ai` perdeu os 31
textos do "Interpretar enunciado"; **Trafilatura** (2.0, Apache-2.0) à frente do extrator de páginas dos Cadernos, sobre a página **já sem os nós ocultos**,
com recaída para o extrator embutido em qualquer falha ou número que a página não tem (`NOTEBOOK_HTML_EXTRACTOR=builtin` desliga).

**Testes novos.** Backend: `test_laudo_frozen` (ida e volta do HTML congelado, seções, anexo, rotas, o catálogo que muda depois, só o dono),
`test_laudo_email_queue` (fila: classificação, espera, teto, token novo, cota, auditoria, cancelar, concessão, portão ocupado, a thread),
`test_migration_fila_reenvio`, `test_retrieval_mode` (Cérebro, Cadernos e as três telas), `test_ai_suggest` (alternativas C e D), `test_page_text`
(Trafilatura: boilerplate, onze maneiras de ocultar, `³`, número inventado, cada recaída, importação preguiçosa) e os ajustes de `test_laudo_email`,
`test_laudo_pdf_link` e `test_ai_api`. Frontend: `LaudoScreen`, `DeliveriesDialog` e `SendLaudoDialog` (fila, cancelar, "Falhou após N", Word e PowerPoint da versão),
`AnswerView`, `PlanView` e `StudyExplanation` (aviso), `ecoBrief` (C e D), `i18n` (chaves de `ptBR.ai`); o E2E do laudo baixa o Word da versão. Depois do merge:
**Deploy da API** (migração pelo `release_command`; a imagem ganha o Trafilatura). Nada a gravar no Fly.

---

## Sessão 209b — 19/11/26 — O que faltava do M3: tipografia enfatizada, menu vertical e lista segmentada (D-252b)

**O que mudou.** Análise completa do `m3.material.io` (índices de Components, Foundations e Styles, e a seção "M3 Expressive
update" de cada componente) com o inventário no doc 21. Frontend: os 15 `text-m3-*-emphasized` (Tailwind e `cn`), aba ativa e
assento escolhido do grupo conectado no peso enfatizado com a largura reservada (`.m3-emph-label`); `.msds-menu` como menu vertical
e `MenuItem selected` (`menuitemradio`); `.m3-list-segmented`, usada na visão Lista de Processos; seção nova em `/app/estilo`
(`M3ExpressiveSpecimens`). Testes novos: vitest `M3ExpressiveSpecimens`, e `m3Tokens`/`overlays` atualizados (os 30 papéis e o
menu vertical). Só frontend: sem migração e sem deploy da API.

---

## Sessão 208 — 19/11/26 — Pendências do TODO, parte 9: Eco com até quatro alternativas, Custo × Lote por processo, proposta do assistente que fica e se edita, escala ordinal à mão, posição dos trechos antigos (D-251)

**O que mudou.** *Eco:* "Adicionar outra alternativa" (C e D), cada uma contra A, com a cascata `C − A` do servidor e o menor total entre todas só
quando nenhum total falta (`extra_materials`/`extras`, `lowest_*`). *Custo:* seletor "Processo de cada curva" por material comparado
(`process_choices`, `chosen_process_id`, `process_options`); a curva do processo escolhido é a dele, e processo sem dado vira motivo escrito.
*Assistente de projeto:* a proposta (e o texto que ela respondeu) fica em `sessionStorage` no Início e no painel da Seleção e some no logout;
"Editar" num limite numérico o devolve como escolha do usuário com a nota "Editado por você: era …". *Admin › Propriedades:* seção "Propriedades
ordinais" para editar a escala à mão (`GET|PUT /api/properties/ordinais/{slug}/escala`), com auditoria e recusa do nível em uso. *Fontes antigas:*
`python -m app.knowledge.chunk_positions` (ações `cadernos_posicao_trechos_simular` e `cadernos_posicao_trechos` no workflow Administração do
banco) grava `char_start`/`char_end` onde o corte refeito tem texto idêntico. "Comparar processos fora da matriz" já era do D-246 e não foi tocado.

**Testes novos.** Backend: `test_eco_waterfall` (C e D contra A, ranking, sem extras igual a A × B, limite de dois, lacuna), `test_part_cost_api`
(processo escolhido, lacuna escrita, validação), `test_ai_plan` (número editado e recusa de unidade), `test_ordinal_scale_edit` (inserir, renomear,
trocar nomes, remover, estudo e cenário que travam, ordem, validação, auditoria, 403, 404), `test_chunk_positions_backfill` (volta exatamente às
posições, simulação, idempotência, texto que não bate, um caderno). Frontend: casos em `eco.test` e `custo.test`, `PlanView.test` (editar,
recusar edição vazia, sem editor para nível), `composer.test` e `AIAssistPanel.test` (a proposta volta sem pedir de novo), `planMemory.test`,
`api.test` (logout esquece), `OrdinalScalesSection.test` (com axe). Sem migração; depois do merge: Deploy da API e, uma vez,
`cadernos_posicao_trechos`.

## Sessão 207 — 19/11/26 — Pendências do TODO, parte 8: o catálogo por versão, várias subclasses e correlação por classe no Painel; "último estudo executado" no Comparar (D-250)

**O que mudou.** *Painel:* bloco "Catálogo por versão" na Visão geral, uma coluna por release importada (valores com número e ausências
declaradas empilhados, parcela com número, variação desde a anterior da mesma linha), lido da tabela nova `catalog_release_count` (migração
`e62aba5c6884`, que preenche as releases já importadas) que a importação oficial e o seed das releases fictícias escrevem; `GET
/api/dashboard/releases`, só com o filtro de demonstração. Filtro de subclasse com **várias** ao mesmo tempo (`?subclasse=A&subclasse=B`, "qualquer
uma"; `FiltersOut.subclasses`; `FilterBar` com campo de várias escolhas). Correlação **por classe** em pequenos múltiplos na aba Propriedades
(`GET /api/dashboard/correlation/by-class`; o cálculo foi para `app/calculations/correlation_matrix.py`, o mesmo da matriz do catálogo).
*Comparar:* o atalho "Do seu último estudo executado" lê a última execução guardada no histórico (`GET /api/selection/runs/latest`), sem executar
de novo; sem execução, estado vazio que explica como guardar uma e leva à Seleção.

**Testes novos.** Backend: `test_dashboard_d250` (várias subclasses, `correlation_cells` com ausência e determinismo, painéis por classe iguais à
matriz filtrada pela classe, histórico por release com a conta à mão, recontagem, `clear_demo`), `test_migration_release_counts` (preenchimento,
descer e subir), casos em `test_selection_run_history` (última execução, candidato que saiu do catálogo, processo, outra pessoa, `ranked_first`)
e em `test_official_catalog_import` (a importação guarda as contagens). Frontend: `dashboardState.test`, casos em `painel.test` (várias
subclasses na URL e na requisição, histórico, correlação por classe, axe em todas as abas), `f1Pieces` (`FilterBar` de várias escolhas, axe),
`comparar-vazio` (reescrito para a D-250, com axe). E2E: `painel-comparar-d250`. Migração `e62aba5c6884`; depois do merge: Deploy da API.

## Sessão 206 — 19/11/26 — Pendências do TODO, parte 7: laudo, fontes, árvore, CSV, barra do Plotly, aparência na conta, arquivo em etapas (D-249)

**O que mudou.** *Laudo:* "Reenviar" com um clique no histórico de envios (`POST /api/exports/envios/{id}/reenviar`, mesmo caminho e mesmo
limite de e-mails por hora do primeiro envio, auditoria sem endereços); `Reply-To` com o e-mail da conta do engenheiro (caixa "Respostas do
cliente chegam em …", `reply_to_engineer`; `EMAIL_REPLY_TO` vira o recuo); o anexo técnico entrou no PowerPoint (apêndice `A1`, `A2`…, até 60
linhas por tabela, com o corte dito no título); memória do `laudo.html` **75,3 → 14,5 MB** por requisição (os candidatos vêm sem os ~50 valores
cada; as linhas da proveniência vêm de `ChartRepository.value_rows`). *Fontes:* criar, apagar (só a que nenhum dado cita; as nove tabelas com
`source_id` contadas) e mesclar (as citações vão ao destino, auditado nas duas; demonstrativa e "terceiros" protegidas) em `/app/admin/fontes`, com
`ConfirmDialog` e Desfazer no apagar. *Árvore de classes:* autoscroll ao arrastar perto da borda. *CSV do catálogo:* buscado pelo app, avisa na
tela quando vem com `# ERRO:` no fim; a API passou a expor `Content-Disposition` (nome do arquivo). *Barra do Plotly:* botões de 44 px em ponteiro
grosso; o `mobile.spec` agora mede a barra. *Aparência:* cor, contraste, movimento e barra lateral na conta (`GET/PUT /api/me/appearance`, tabela
`user_appearance`, migração `13dda33de502`), com a cópia local como primeira pintura e recuo. *Cadernos:* "Esvaziar o arquivo" em lotes de 50, com
andamento, Parar e a contagem confirmada valendo lote a lote.

**Testes novos.** Backend: `test_laudo_email` (Reply-To, `TestResend`), `test_laudo_pdf_link` (anexo do PowerPoint e o corte dito),
`test_laudo_annex_memory`, `test_memory_per_request` (teto 100 → 30 MB), `test_source_admin`, `test_appearance_api`, `test_migration_aparencia`,
`test_cors_exposed_headers`, `test_notebooks_empty_archive` (lotes). Frontend: `DeliveriesDialog`/`SendLaudoDialog`, `fontes/page`,
`autoScroll`, `arrastar`, `CatalogueExportButtons`, `modebarTargets`, `appearanceSync`, `aparencia`, `emptyArchive`, `cadernosTela`. E2E:
`conta-aparencia`, `catalogo-csv`, e casos novos em `laudo`, `curadoria` e `mobile`. Migração `13dda33de502`; depois do merge: Deploy da API.

## Sessão 205 — 19/11/26 — Material 3 Expressive, parte 6: molas como `linear()`, ícones que se mexem, forma que responde (D-248)

**O que mudou.** Frontend apenas (pedido do autor, intensidade "Máximo"). Tokens: as 16 durações do M3, `--m3-ease-emphasized`,
`--state-disabled`, as seis molas expressivas como `linear()` com o tempo de acomodação, e `--motion-*` apontando para elas sob `@supports`
(fallback: as curvas da D-183); `--msds-dur*` viraram apelidos; `SPRING` com os valores Expressive (380/0,8, 800/0,6, 200/0,8). Ícones: `data-gesture`
em todo ícone (72 do app, com a prop obrigatória `gesture` no `Svg`; 34 do `msdsIcon`), sete gestos em CSS (preencher, girar, balançar, saltar,
deslizar, pulsar, desenhar traço) disparados por hover, foco do teclado e toque do controle em volta, inexistentes com movimento reduzido.
Forma: botão, botão de ícone, chip e FAB mudam o raio no hover e ao pressionar; alternância ligada é quadrada; `useShapeMorph` sem raio em linha.
`SlidingIndicator` nas abas, no trilho, na gaveta e na barra inferior: o indicador desliza e estica. Diálogo, menu, popover, snackbar e folha
entram com mola. Troca de tela em *fade through* (só opacidade). `.pressable` e a marca da barra lateral perderam o crescimento no hover.
Vitrine: seção "Movimento" em `/app/estilo`. Achado na conferência a 390 px: a aba escolhida da barra de visões ganhava a área de toque da
D-226 no mesmo `::after` do indicador (faixa atravessando o rótulo); saiu da regra. Revê D-134/D-136; D-141 vale. Testes novos: vitest `iconGestures` (gesto em todo ícone exportado e
nas regras guardadas por movimento reduzido), `slidingIndicator`, `MotionSpecimen` (com axe) e casos em `m3Tokens` e `stateLayer`. Vídeos e
capturas da conferência no navegador ficaram fora do repositório. Sem migração.

## Sessão 204 — 18/11/26 — Pendências do TODO, parte 5: lote no importador e na duplicação, falha conhecida no Cérebro, teto nos provedores Claude (D-247)

**O que mudou.** Backend: importador com definições lidas uma vez por requisição e a fonte uma vez por arquivo; `duplicate_material` em três `flush`;
o login apaga sessões vencidas (`purge_expired`); ponteiro LFS que já falhou com os mesmos bytes não é baixado de novo (`KNOWN_FAILURE`, contado por
`lfs_plan`; `--force` tenta outra vez); o Estúdio guarda uma frase genérica quando a IA falha e manda o detalhe ao log; `claude-api` e `claude-cli`
respeitam tempo, teto de saída e tentativas das chamadas curtas; o 429 dos embeddings diz quando tentar de novo; `name`/`description` perdem
caracteres de controle na entrada; a regex XML tem um só dono (`xml_text`); `pint` sai da partida (RSS 118,5 → 115,3 MB). Docs: o `TODO.md` ganhou uma
única checklist pós-Deploy da API no lugar de oito pendências repetidas, e a duplicata "arquivar em lote pela página do caderno" foi resolvida (só a
lista tem seleção; a página de um caderno não arquiva). Sem migração. Testes novos: `test_batch_writes`, `test_text_input_controls`,
`test_xml_text_shared`, e casos em `test_session_token_hash`, `test_knowledge_lfs_plan`, `test_ai_claude`, `test_knowledge_embeddings`,
`test_units_lazy_registry`, `test_notebook_studio` (reescrito: o detalhe do provedor não vai ao artefato).

---

## Sessão 203 — 19/11/26 — Comparar processos em qualquer visão e atalho de passo na Seleção (D-246)

**O que mudou.** Frontend: a caixa "Comparar" de Processos também na galeria, na lista e na tabela (`CompareCheck`); na Seleção,
Alt + Shift + ← / → troca de passo fora dos campos, com `aria-keyshortcuts` nos botões e a dica ao lado de "Próximo". As outras duas
pendências do pacote (cascata da diferença A × B no Eco e curva inteira por material no Custo) já estavam na D-234; o `TODO.md` foi
corrigido. Testes novos: vitest em `processos` (galeria, tabela e lista, com axe) e em `selecao` (o atalho, fora e dentro de um
campo, e Resultados fechado sem execução). Na CI: a caixa "Comparar" com 44 px e `touch-target` nos links ao lado dela
(`mobile.spec`), e `runAxe` passa a esperar as animações finitas, porque o `laudo.spec` media o contraste com o diálogo ainda
aparecendo. Só frontend: sem migração e sem deploy da API.

---

## Sessão 202 — 18/11/26 — Histórico de execuções do estudo salvo (D-245)

**O que mudou.** Backend: modelo `SelectionRun` e migração `dc672e36c7d8` (tabela `selection_run`); rotas
`/api/selection/studies/{id}/runs` para guardar (executa o estudo salvo e guarda a resposta), listar, ler, apagar e comparar duas
versões (`diff_runs` sobre as entradas guardadas); teto de 50 versões por estudo. Frontend: `RunHistory` nos resultados de um estudo
executado de "Meus estudos" (nome da versão, tabela com Desfazer, Antes/Depois), `RunDiffBody` extraído de `RunComparison`,
`formatDateTime`. Testes novos: pytest `test_selection_run_history`; vitest `RunHistory` e `format`; E2E `historico.spec.ts`. **Com
migração.** **Depois do merge: Deploy da API.**

---

## Sessão 201 — 17/11/26 — Pendências do TODO, parte 4: tela de fontes, arrastar por toque, CSV que diz quando quebrou (D-244)

**O que mudou.** Backend: `PATCH /api/sources/{id}` leva também `label`, `reference`, `license_label` e `license_url` (`edit_registration`; rótulo em branco 400,
repetido 409; auditados), `catalogue_csv_stream` termina com a linha `# ERRO: exportação interrompida…` e `logger.exception` quando falha no meio.
Frontend: `/app/admin/fontes` (lista, busca, licença, revisor, citação, edição só do curador; item "Fontes" em Administrar), `EditSourceDialog` com
o bloco "Cadastro da fonte", `useClassDrag` por eventos de ponteiro (mouse, caneta e dedo; alça maior em toque). Sem migração. Testes novos: pytest
`test_source_edit` (rótulo/licença, em branco, repetido, endereço) e `test_exports_own_records` (falha no meio do CSV); vitest `admin/fontes/page`
(8, com axe), `admin/classes/arrastar` reescrito para ponteiro (11); E2E `curadoria.spec.ts` (fontes; arrastar com a alça nova).

## Sessão 200 — 17/11/26 — Laudo de engenharia repaginado, parte 3: PDF assinado, validade do link, aberturas, Word e PowerPoint (D-243)

**O que mudou.** Backend: `issued_report_pdf` (o PDF que o engenheiro assinou, ao lado da versão: SHA-256, quem e quando; substituir mantém o anterior no
histórico, nada se apaga; `POST /api/exports/laudos/{id}/pdf` com o PDF como corpo, só pelos bytes `%PDF-`, 10 MB impostos durante a leitura, só o dono) e,
em `report_delivery`, `expires_at` (`REPORT_LINK_TTL_DAYS`, 90), `revoked_at`/`revoked_by_id`, `first_opened_at`/`last_opened_at`/`open_count` e
`attached_pdf_sha256` (migração `5e2405bef18d`). O e-mail leva o PDF assinado no lugar do `.html` e diz até quando o link vale; o link público
responde 410 em página em português quando revogado ou vencido, conta aberturas sem IP nem user agent nem pixel e oferece "Baixar PDF assinado"
(faixa acrescentada ao servir; o documento guardado e o hash não mudam); a verificação pública mostra o hash do PDF. `POST /api/exports/envios/{id}/revogar`.
`laudo.docx` e `laudo.pptx` agora saem do `LaudoDocument` do HTML (`laudo_docx.py`, `laudo_pptx.py`), com cartões e semáforo em tabelas coloridas e
gráficos em PNG (`svg_png.py`: `resvg-py` sob demanda, DejaVu Sans embarcada). Frontend: "Baixar Word" e "Baixar PowerPoint" no cabeçalho,
`SignedPdfDialog` (arrastar ou escolher, progresso, erro), `DeliveriesDialog` (validade, aberturas, "Revogar link" com `ConfirmDialog`) e colunas novas
na tabela de versões. Docs: D-243, `10-relatorios.md`, `13-deploy.md`, `.env.example`, `TODO.md`, regra de exportadores. Testes novos: pytest
`test_laudo_pdf_link` e `test_migration_pdf_link`, medição de memória em `test_memory_per_request`; vitest `SignedPdfDialog`, `DeliveriesDialog` e
`LaudoScreen` (com axe); E2E `laudo.spec.ts` sobe o PDF, revoga e baixa o Word e o PowerPoint. **Com migração e com dependência nova (`resvg-py`).**
**Depois do merge: Deploy da API** (a imagem é reconstruída).

---

## Sessão 199 — 17/11/26 — Laudo de engenharia repaginado, parte 2: enviar ao cliente por e-mail (D-242)

**O que mudou.** Backend: `EMAIL_PROVIDER` (`mock` padrão, `smtp` por `smtplib`, sem dependência nova) em
`services/email_service.py`, com erro traduzido sem segredo, TLS obrigatório com credencial e portão de envios simultâneos;
`POST /api/exports/laudos/{id}/enviar` (+ `…/enviar/previa` e `GET …/envios`), só o dono e só laudo emitido; e-mail HTML com estilos
inline e anexo `.html` congelado (`exporters/laudo_email.py`, `recommended_name`); cópia pública só de leitura
`GET /api/laudos/enviados/{token}` (256 bits, só o hash no banco); `report_delivery` (migração `41cab28c3e17`) e auditoria
`report_delivery` por projeto; limite de e-mails por conta e por hora (`RATE_LIMIT_EMAIL_PER_HOUR`); `/api/health` com
`email_provider` e `email_configured`. Frontend: `SendLaudoDialog` (chips, assunto, mensagem, pré-visualização do e-mail, histórico,
aviso do `mock`) e coluna "Envios" na tabela de versões. Docs: `13-deploy.md` §5-nonies (Gmail com senha de app, Brevo/Resend, SPF/DKIM/DMARC,
`fly secrets set`), `10-relatorios.md`, `.env.example`. Testes novos: pytest `test_laudo_email` e `test_migration_envio_laudo`;
vitest `SendLaudoDialog.test.tsx` (com axe), `emailAddress.test.ts` e ajuste de `LaudoScreen.test.tsx`; E2E `laudo.spec.ts` emite e
envia com o provedor `mock`. **Com migração.** **Depois do merge: Deploy da API**; o e-mail sai de verdade só com os segredos do Fly
(`13-deploy.md` §5-nonies).

---

## Sessão 198 — 16/11/26 — Laudo de engenharia repaginado, parte 1: visual em A4 e emissão congelada (D-241)

**O que mudou.** Backend: laudo HTML novo (`app/exporters/laudo.py`) com capa, resumo executivo, comparação (radar e mapa), custo
(estimador do D-234), impacto ambiental (`EcoService.part_footprint`, `audit_part`), fabricação, IA, assinatura e anexo técnico com as
tabelas da D-41; tokens do tema claro em `laudo_theme.py`, lidos por `html.py` e `figures.py`; seis gráficos SVG novos em `figures.py`
(barras horizontais, radar, rosca, cascata, curvas, semáforo); `issued_report` (migração `71dbd3ec108d`), `POST …/laudo/emitir`,
`GET …/laudo/versoes[/{n}.html]`, verificação pública `GET /api/laudos/verificar/{código}` e QR (`segno`). Frontend: tela
`/app/selecao/laudo?estudo=ID` (`LaudoScreen`) com formulário, pré-visualização, emissão com `ConfirmDialog` e versões; "Meus estudos"
leva a ela. Testes novos: pytest `test_laudo`, `test_laudo_figures`, `test_laudo_theme`, `test_migration_laudo_emitido` (quatro do
`test_exports` ajustados à ordem nova); vitest `LaudoScreen.test.tsx` (com axe); E2E `laudo.spec.ts` e `golden-path` atualizado; rota sem
estudo em `e2e/rotas.ts`. **Com migração.** **Depois do merge: Deploy da API.** O e-mail ao cliente fica para a L2.

---

## Sessão 197 — 15/11/26 — Por que cada material caiu, figura para relatório clara e nota editável (D-240)

**O que mudou.** Backend: `RunResultOut.eliminated` (`EliminatedOut`) com o passo do funil que tirou cada registro e se ele estava sem o
dado (`lacks_datum` em `app/domain/filters.py`), montado no mesmo laço do funil; `PATCH /api/selection/studies/{id}`
(`StudyNotesPatch`) muda só a nota, com auditoria; `StudySummaryOut.notes`. Frontend: "Reprovados, um a um" na aba Eliminados
(`EliminatedList`), agrupado pelo motivo; figura para relatório sempre no tema claro (`lightRecolorMap`/`recolorMarkup` em
`lib/figureExport.ts`); nota do estudo editável em "Meus estudos" (`patchStudyNotes`, `EditableText`); comentários sobre o
`role="img"` do Plotly corrigidos (D-226 já o tinha tirado da barra). Testes novos: pytest `test_selection_eliminated` e
`test_study_notes_patch`; vitest em `selection`, `SavedStudiesPanel` e `figureExport`; E2E em `mapas.spec.ts` (relatório claro com a tela
escura, conferido que falha sem a troca). Sem migração nem seed. **Depois do merge: Deploy da API.**

---

## Sessão 196 — 15/11/26 — Modelo CSV do Importar com uma linha de exemplo (D-239)

**O que mudou.** Backend: `app/importers/template.py` e `GET /api/imports/modelo.csv` (`;`, UTF-8 com BOM, cabeçalhos que o
mapeamento reconhece, uma linha de exemplo); a validação recusa a linha de exemplo pelo nome, com o motivo escrito. Frontend: "Baixar
modelo CSV" ao lado da área de envio do Importar (`importTemplateUrl`). Testes novos: pytest `test_import_template` (download, todas
as colunas reconhecidas, linha de exemplo recusada, o mesmo formato importa com outro nome) e vitest em `importar`. Sem migração nem
seed. **Depois do merge: Deploy da API.**

---

## Sessão 195 — 15/11/26 — F9: Classes e Propriedades como tabelas editáveis, árvore que dobra e busca (D-238)

**O que mudou.** Backend: `PATCH /api/classes/{id}` (`MaterialClassPatch`) aplica `parent_id`, `name` e `description`, só os enviados,
sem tocar no slug nem na prosa da família (409 para nome repetido, 422 para corpo vazio ou nome em branco); `move_class` virou
`patch_class`; `pretty_unit("percent")` dá `%`. Frontend: peça `EditableText` (na vitrine); Classes com nome e descrição editáveis na
linha, árvore que dobra, "Expandir/Recolher tudo" e busca que mostra o caminho (`lib/admin/classTree.ts`); Propriedades com busca,
`FilterBar` por categoria, ordem por nome e nome editável; criação atrás de "Nova classe"/"Nova propriedade"; descrição de classe
limitada a 500 no formulário; `prettyUnit("percent")` dá `%`. Testes novos: pytest em `test_class_move` e `test_display_units`;
vitest em `classTree`, `admin/classes`, `admin/propriedades` e `format`. Sem migração nem seed. **Depois do merge: Deploy da API.**

---

## Sessão 193b — 13/11/26 — F8: landing com o método, Entrar dividido, Conta no app e barra lateral clara (D-236b)

**O que mudou.** Backend: `artifact_daily_limit` em `AIUsageOut` (`/dashboard/activity`), lido de `notebook_daily_artifacts`.
Frontend: `StartScreen` com barra, herói, os três passos com capturas reais (`public/landing/`), "O que o app garante" e rodapé;
`EntryFrame` em `/entrar` e `/assinatura`; página `/app/conta` (perfil, acesso, uso da IA de hoje com `<meter>`, Aparência, Sair),
o nome na barra lateral leva a ela e Aparência ganha a trilha "Conta / Aparência"; `Appearance.rail` e a variante clara do trilho
(`data-rail`, só no tema claro, só em `[data-surface="rail"]`, também na navegação inferior); "Carregar exemplo" da Seleção espera o
catálogo. Testes novos: vitest em `conta`, `entradaSemPromessa` (landing e Entrar com axe), `aparencia`, `appearance` e `selecao`;
pytest em `test_dashboard_rich`; E2E `entrada.spec.ts` (landing e Entrar a 375 e 1280 px, axe, capturas carregadas) e `/app/conta`
em `rotas.ts`. Sem migração nem seed. **Depois do merge: Deploy da API.**
## Sessão 194 — 13/11/26 — Fluxos entre telas, parte 19: o CSV do catálogo em fluxo, o registro do pint sob demanda e a limpeza dos guardrails (D-237)

**O que mudou.** Backend: `GET /api/exports/catalogo.csv` vira `StreamingResponse` (`ExportService.catalogue_csv_stream`, lotes de 100,
seções finais em `SpooledTemporaryFile`; `ChartRepository.has_own_materials` para o aviso do topo); `to_csv` passa a ser composto por
`csv_preamble`/`csv_sheet_head`/`csv_rows`, as mesmas peças do fluxo, e `catalogue_report` e o fluxo partilham `_catalogue_entries`.
`app/calculations/units.py` cria o `UnitRegistry` no primeiro uso (`get_registry()`, seguro para threads; `ureg` segue importável) e
`expressions.py` usa `get_registry()`. Removidos `check_property` e `check_chart` de `app/ai/guardrails.py` (sem chamador). Medido: pico do
CSV 33,3 → 13,2 MB; RSS do `import app.main` 116,2 → 114,4 MB. Testes novos: pytest `test_units_lazy_registry` (partida sem registro,
primeiro uso simultâneo, `ureg`), três em `test_exports_own_records` (fluxo igual ao `to_csv` byte a byte com lotes de 2, spool em disco,
nome escapado e aviso de registro próprio; sem aviso quando não há; cabeçalhos sem `Content-Length`) e o teto de 20 MB do CSV em
`test_memory_per_request`; saíram quatro de `test_ai_guardrails`. Sem migração nem seed. **Depois do merge: Deploy da API.**

---

## Sessão 193 — 13/11/26 — Fluxos entre telas, parte 18: editar a fonte, arrastar a classe, esvaziar o arquivo e duas figuras no E2E (D-236)

**O que mudou.** Backend: `PATCH /api/sources/{id}` (curador; `SourcePatch`, `edit_bibliography` em `app/domain/citation.py`, `SourceService`,
auditoria `AuditEntityType.SOURCE`, `SourceOut.abnt`); `MaterialRepository.curve_and_equivalence_sources` e a ficha cita as fontes das curvas
e das equivalências; `DELETE /api/notebooks/archived?expected=N` (`NotebookService.empty_archive`/`_discard`, `NotebookRepository.archived_ids`).
Frontend: `EditSourceDialog` + "Editar fonte" em `SourcesSection` (só com `useCanEditCatalog`); `useClassDrag` e a faixa "Classe raiz" em
`admin/classes` (HTML5 nativo, mesmo `PATCH` do "Mover para…"); "Esvaziar o arquivo" com `ConfirmDialog` na aba de arquivados dos Cadernos;
`.ds-drop` no `globals.css`. E2E: `figuras-custo-eco.spec.ts` (curva por material no Custo, cascata B − A na Eco, com axe), três casos novos em
`curadoria.spec.ts` e `e2e/axe.ts` compartilhado. Testes novos: pytest `test_source_edit` e `test_notebooks_empty_archive` (recusa de
não curador, de ciclo na árvore já era do `test_class_move`, de outro usuário, de contagem diferente) e vitest com axe em `EditSourceDialog`,
`admin/classes` (`arrastar`, com a recusa do servidor), `cadernosTela` e `ficha-fontes`. Sem migração nem seed. **Depois do merge: Deploy da API.**

---

## Sessão 192b — 13/11/26 — F7: Cadernos com modelos, notas em blocos com "/" e Estúdio monocromático (D-235b)

**O que mudou.** Backend: `app/domain/notebook_templates.py` (Disciplina de Materiais, Revisão para prova, Projeto de TCC, Em branco),
`GET /api/notebooks/templates`, `template` no `POST /api/notebooks` (objetivo da conversa e notas de partida), coluna
`notebook_note.position` com a migração `e575ea7c3f24` e `PUT /api/notebooks/{id}/notes/order` (lista inteira, sem repetir); duplicar
copia a posição. Frontend: "Novo caderno" em `SplitButton` com os modelos e a lista vazia com eles como portas; notas do Estúdio em
`Block` com alça e Alt+↑/↓; `SlashTextarea` com "/" (título, listas, citação, tabela, divisória, ficha de material como link);
`ToolTile` monocromático; aviso do provedor como chip no cabeçalho (o `Alert` fica só com a IA desligada). Testes novos: pytest
`test_notebook_templates_notes_order` e vitest em `cadernos`, `estudio` e `SlashTextarea` (com axe). **Depois do merge: Deploy da API
(com migração).**
## Sessão 192 — 13/11/26 — Grupo D (qualidade): numeração, Lighthouse medido, tema escuro no E2E, catálogo exportado em lotes e imports sob demanda (D-235)

**O que mudou.** Numeração: o F6 virou D-232b/Sessão 189b (regra do D-226) e as referências foram atualizadas. `lighthouserc.json` com
limiares medidos (performance 0,9; acessibilidade 0,95; boas práticas 0,9; SEO 0,9; FCP 2000, LCP 3000, TTI 4000, TBT 300 ms; CLS 0,05).
Auditoria do tema escuro e de 1920 px (25 rotas): um defeito de contraste no `/app/estilo` corrigido; passada escura de axe no E2E. O
teste `assistente-projeto.spec.ts` espera o estado da tela de destino em vez dos 5 s do padrão. `catalogue_report` lê os materiais em
lotes de 100 (`list_material_ids`) e `to_xlsx` usa o modo `write_only`: pico de 82,4 → 33,4 MB (CSV) e 93,8 → 22,0 MB (XLSX). `openpyxl`,
`python-docx` e `python-pptx` importados dentro das funções (`app/exporters/emu.py` no lugar de `pptx.util`): RSS na partida 137,0 → 115,8 MB.
Testes novos: duas rotas de exportação no `test_memory_per_request.py` e as 31 rotas no tema escuro do `a11y.spec.ts`; o teste do
`read_xlsx` agora troca `openpyxl.load_workbook`. Sem migração nem seed. **Depois do merge: Deploy da API.**

---

## Sessão 191 — 13/11/26 — Fluxos entre telas, parte 16: a IA marca o número que escolheu, A × B na Eco, curva de custo por material e fim do `/ai/interpret` (D-234)

**O que mudou.** Backend: `set_param` ganha `origin` (`contexto` | `sugestao_ia`) e `NumberRange` (faixa da validação do pedido) em
`app/ai/suggest.py` — um número que o modelo escolheu dentro da faixa fica marcado "(sugestão da IA, revise)", fora dela é recusado com
o motivo; Sintetizar ganha faixas nos quatro parâmetros e a Eco em `part_mass`; o contexto de `eco` aceita `{comparison}` (A × B
recalculado no servidor) e, no produto, `part_mass` vale só para um componente; `build_difference_waterfall` e os campos
`energy_difference_waterfall`/`carbon_difference_waterfall` em `/eco/comparar` (total = totais auditados subtraídos); `POST
/api/custo/curvas` com `cheapest_envelope` (curva de cada material = o processo mais barato em cada lote, quadro log-log comum);
recaída do 429 da busca na web para `WEB_SEARCH_FALLBACK_MODEL` com `quotaId`/limite no log; removidos `POST /api/ai/interpret`,
`AIService.interpret` e os esquemas que só ele usava. Workflow **Provedor de IA**: entrada `modelo_busca_web`. Frontend:
`AISuggestPanel` pede confirmação para `sugestao_ia`; Eco com sugestões na comparação e cascata da diferença
(`PhaseWaterfall variant="difference"`); Custo com `MaterialCostCurvesChart`; saiu `interpretStatement`. Testes novos: pytest
(`test_ai_suggest`, `test_eco_waterfall`, `test_part_cost`, `test_part_cost_api`, `test_integrations_gemini_search`, portão
pesado) e vitest com axe em `AISuggestPanel`, Eco, `ecoBrief`, Custo e Sintetizar; testes que usavam `/ai/interpret` foram
reescritos sobre o provedor ou `/ai/explain`. Sem migração nem seed. **Depois do merge: Deploy da API.**

---

## Sessão 190 — 13/11/26 — Ficha, Admin e Cadernos, parte 15: citar fonte, mover classe, posição do trecho e lotes (D-233)

**O que mudou.** Backend: `source` ganha autores, título, editora, ano, URL e data de acesso (todos nuláveis; o importador oficial lê
as chaves opcionais do manifesto) e a ficha devolve `sources` com o texto ABNT montado em `app/domain/citation.py`, sem "s.d." nem
autor inventado; `PATCH /api/classes/{id}` só com `parent_id` (sem ciclo, sem apagar a prosa); `PATCH /api/properties/{id}` com nome,
descrição e unidade de leitura; `notebook_chunk.char_start/char_end` preenchidos pelo chunker (mapa de normalização) e devolvidos nas
citações; `duplicate?with_conversation=true` (conversa, itens prontos do Estúdio e notas, com as citações reapontadas);
`POST /api/notebooks/batch-archive` e `POST /api/materials/batch-delete`, tudo ou nada; coluna própria
`selection_stage.material_ids`. **Uma migração** (`d461fbef4da2`, autogenerate editada para mover os dados, subida e descida
testadas). Frontend: seção "Fontes desta ficha" com "Citar fonte (ABNT)" (copia o texto do servidor); "Mover para…" na árvore de
classes e "Editar" nas propriedades (diálogos); o leitor marca o trecho por posição (`?trecho=`), com a busca por palavras como
recaída; "Duplicar com conversa"; "Selecionar" e arquivar/desarquivar em lote com confirmação e Desfazer; excluir registros próprios
em lote em "Meus registros" (e a seção deixou de sumir no computador). Testes novos: sete arquivos de pytest, vitest com axe em
cada tela e E2E `curadoria.spec.ts`. **Depois do merge: Deploy da API** (o `release_command` roda `alembic upgrade head`). Sem seed.

## Sessão 189 — 13/11/26 — Fluxos entre telas, parte 14: a Seleção recebe uma lista de materiais (D-232)

**O que mudou.** Backend: sexto tipo de estágio, `list` (`StageIn.material_ids`, 1 a 200; `IdSelection` em `domain/filters.py`; funil
`in_list`; só estudo de materiais; vazio 400, id desconhecido ou invisível 404 citando o número, teto 422); guardado sem migração
como inteiros na coluna JSON `material_class_slugs`; relatório e laudo com os nomes; arquivo de estudo recusa a lista (o arquivo não
leva id de registro). Frontend: `?materiais=` abre a Seleção restrita (estágio de lista + estágio de limites vazio, rascunho,
`lib/selectionList.ts`); "Abrir na Seleção" no laço e nos pontos marcados do Mapa, nos candidatos do Dimensionar e na seleção do
Catálogo, que agora **atravessa páginas** (`?sel=`, "N selecionados em várias páginas", "Limpar seleção"); Comparar vazio ganha
"Comparar o top do estudo …" (executa o estudo salvo mais recente e leva os 5 primeiros); "Último mapa" do Início reabre o
endereço inteiro do mapa (`msai.nav.mapUrl`). Testes novos: `test_selection_list_stage.py`; vitest com axe nas cinco origens e no
cartão do estágio; E2E `mapa-para-selecao.spec.ts`. **Depois do merge: Deploy da API.** Sem migração nem seed.
## Sessão 189b — 13/11/26 — F6: Início em blocos, Favoritos na barra lateral e Meus registros com visões (D-232b)

**O que mudou.** O Início vira blocos móveis e ocultáveis abaixo da caixa de escrever (`components/home/HomeBlocks.tsx`), com a
arrumação na conta: `LayoutBlocks` generaliza o `OverviewBlocks` do Painel e o backend aceita o escopo `inicio` (só layout; sem
migração). Bloco sem conteúdo diz isso numa linha. A barra lateral ganha "Favoritos" (registros com estrela, da conta). "Meus
registros" ganha visões em `?visao=` e o vazio dos registros próprios leva a "Novo material" e "Sintetizar". As sugestões do composer
ficam numa linha rolável no celular. Testes: `test_saved_views_api.py` (+1: Início guarda um layout e nenhuma visão),
`layoutBlocks.test.tsx` (ordem da conta, bloco vazio, Alt+↓ grava no escopo `inicio`), "Favoritos" no `shellNav.test.tsx`, visões e
portas do vazio em `meus-registros.test.tsx`, `?visao=` em `myRecordsFilter.test.ts`. Depois do merge: **Deploy da API**.

## Sessão 188 — 13/11/26 — API: memória e estabilidade em produção (D-231)

**O que mudou.** `fly.toml`: `[[vm]] memory` de `512mb` para `1gb`, depois de quatro mortes por falta de memória (exit 137) em
três minutos na produção. Um worker continua. Nota em `docs/13-deploy.md` (§2, "Memória da VM"). Concorrência do proxy de
40/60 para 5/8, e um portão no app (`heavy_request_gate.py`, `HEAVY_REQUEST_CONCURRENCY=2`, `HEAVY_REQUEST_WAIT_SECONDS=20`)
nas rotas pesadas: a terceira espera e, esgotada a espera, recebe 503 com `Retry-After`. Testes novos:
`test_heavy_request_gate.py`. **Depois do merge: Deploy da API.**

**Parte 13 (consumo na origem e numeração).** Seleção monta o retrato por duas consultas de colunas
(`SelectionRepository.active_material_rows`); `ChartRepository.list_materials` com `selectinload` e o filtro `property_slugs`
(mapa, Dimensionar, Find Similar, rotas de fim de vida); Custo e Eco leem só o material pedido; o catálogo conta proveniência e
referências no banco (`value_facts`, `sort_values`). `MALLOC_ARENA_MAX=2` no `Dockerfile.api`; teto de 50 000 janelas no limite por
minuto. Medido (Postgres local, 678 materiais): pico por requisição de 134–166 MB para 0,5–11 MB nas telas pesadas e de 53 para
7 MB no catálogo; 10 clientes simultâneos, RSS de 1454 para 211 MB; as 41 respostas do roteiro iguais antes e depois. Testes novos:
`test_memory_per_request.py` (falhava em 14 de 17 rotas antes), `test_ai_cache_bounds.py` e o teto em `test_rate_limit.py`.
Numeração: o painel "Sugestão da IA" das oito telas (#251) virou **D-230b/Sessão 187b** pela regra do D-226 (os pares clássicos do
#252 ficam com D-230/187), com as referências do código atualizadas; o corpo da Sessão 187 dos pares, que estava numa "Sessão 186
… (D-229)" duplicada, voltou para o lugar.

## Sessão 187b — 13/11/26 — Painel "Sugestão da IA" nas oito telas restantes (D-230b)

**O que mudou.** Frontend: `AISuggestPanel` ganhou `accepts` (a tela recusa a ação que não sabe aplicar) e o painel foi ligado em
Dimensionar, Custo, Eco, Baterias, Sintetizar, Painel, Meus registros, Admin → Classes e Admin → Propriedades. `set_param` escreve
na URL (`useUrlState`) e a tela recalcula só o que já recalcularia; o campo que mudou recebe um anel breve (`lib/ai/revealField.ts`,
`data-ai-field`, `[data-ai-changed]` em `globals.css`); `fill_text` preenche a descrição do formulário sem gravar (a descrição virou
`Textarea`, e o formulário de propriedades ganhou o campo, que o contrato já aceitava); `compare` e `open_route` são links.
`aiParamPatch` em `eco/ecoBrief.ts`; `i18n-suggest.ts` com `needsBrief`, `individualOnly` e `needsName`; título "Premissas desta
conta" da Eco passou de `h4` para `h3` (axe). Testes novos: um bloco "Sugestão da IA" em `custo`, `eco`, `baterias`,
`dimensionar`, `sintetizar`, `painel`, `meus-registros` e `admin/classes` e `admin/propriedades`; `ecoBrief.test.ts`,
`revealField.test.ts`, `suggest.test.ts` e `AISuggestPanel.test.tsx`; `e2e/sugestao-ia.spec.ts` (Custo e Admin, com o `mock`).

**Para quem retoma.** Só frontend: sem **Deploy da API**, migração ou seed. As 15 telas têm o painel. Pendência para o backend:
`ai_suggest.py` não dá valores alternativos em Sintetizar (ver o D-230b).

**Numeração.** Entrou como Sessão 187/D-230 pelo #251, o mesmo número dos pares clássicos (#252); pela regra do D-226 virou
187b/D-230b no D-231.

## Sessão 187 — 12/11/26 — Pares clássicos do Comparar acham o material certo (D-230)

**O que mudou.** `apps/web/lib/compareClassics.ts`: cada lado de um par tem classe e termos do mais específico ao mais geral; o
termo casa só como palavra inteira e o nome que é ou começa pelo termo vence o que só o menciona (`matchRank`). Corrige "aço" →
argamassa "Traço 1:3", "titânio" → aço inoxidável estabilizado ao titânio, "PP" → compósito NFRP de cânhamo e "vidro" → BMC
Vidro-E. `CompareSuggestions` passa a pedir `class_slug`. Testes: `compareClassics.test.ts` ganhou 6 (os casos errados do catálogo
local e a classificação do nome).

**Para quem retoma.** Só frontend; deploy pela Vercel no merge. Achado ao regravar o vídeo da banca, que usa o par
"Cobre × Alumínio" — esse par resolve para os mesmos dois materiais de antes.

## Sessão 186 — 12/11/26 — Painel "Sugestão da IA" em sete telas (D-229)

**O que mudou.** Frontend: `components/ai/AISuggestPanel.tsx` (+ `useAISuggest.ts`, `lib/ai/suggest.ts`, `lib/i18n-suggest.ts`,
consulta de contêiner `.ai-suggest` em `globals.css`) e o painel ligado em Mapas, Comparar, Catálogo, Ficha do material,
Glossário, Processos (lista e ficha) e Importar, cada tela com o seu `onAction` real; `mapHrefForAxes` em `mapas/mapUrl.ts`;
`i18n.ts` (`ptBR.map`) e `i18n-compare-view.ts` com as frases novas. O botão só consulta a IA ao clicar. Testes novos:
`AISuggestPanel.test.tsx`, `lib/ai/suggest.test.ts`, um bloco "Sugestão da IA" em `mapas.test.tsx`, `comparar-ia.test.tsx`,
`catalogo.test.tsx`, `ficha-layout.test.tsx`, `glossario.test.tsx`, `processos.test.tsx` e `importar.test.tsx`, e
`e2e/sugestao-ia.spec.ts` (Mapas troca os eixos na URL; Catálogo aplica um filtro).

**Para quem retoma.** Só frontend: sem deploy da API, migração ou seed. A IA-2b (Dimensionar, Custo, Eco, Baterias, Sintetizar,
Painel, Meus registros e Admin) reutiliza `AISuggestPanel` (`tool`, `context`, `actions`, `onAction`, `linkFor`,
`disabledReason`).

## Sessão 185 — 12/11/26 — IA gratuita do Google em todas as funções e sugestões em todas as ferramentas (D-228)

**O que mudou.** Backend: `GET /api/ai/status` ampliado (modelo, host, modo JSON, embeddings e as quatro capacidades);
`POST /api/ai/diagnostico` (`app/services/ai_diagnostics.py`, `probe()` nos provedores, contador próprio por hora);
`POST /api/ai/suggest` com 16 ferramentas (`app/ai/suggest.py` — contrato, leitura e guardrails; `app/services/ai_suggest.py` —
contexto validado e enriquecido por ferramenta; `suggest()` no mock e no `ModelProviderBase`); `openai_compat` desce sozinho de
`schema` para `object`/`prompt` quando o servidor recusa o formato e traduz o 429 do Google (`app/ai/google_quota.py`,
`QuotaExhaustedError`); orçamento de tempo na recuperação dos Cadernos (`embed_query` compartilhado). Configuração nova:
`AI_SUGGEST_TIMEOUT_SECONDS`, `AI_SUGGEST_MAX_OUTPUT_TOKENS`, `AI_SUGGEST_CACHE_SECONDS`, `AI_DIAGNOSTIC_PER_HOUR`,
`NOTEBOOK_RETRIEVAL_BUDGET_SECONDS`. Frontend: tipos em `packages/shared-types`, `runAIDiagnostico` e `suggestNextSteps` em
`lib/api.ts`, cartão "Diagnóstico da IA" em Aparência (`AIDiagnosticsCard`). Testes novos: `test_ai_suggest.py`,
`test_ai_diagnostico.py`, `test_ai_gemini.py`, dois em `test_notebook_retrieval.py`, `AIDiagnosticsCard.test.tsx`; dois testes de
`test_ai_openai_compat.py` passaram a fixar a descida automática do modo JSON.

**Para quem retoma.** Depois do merge: **Deploy da API**; sem migração nem seed. Em produção, Aparência → "Testar a IA agora"
(ou `POST /api/ai/diagnostico`). As 15 telas recebem o painel de sugestões nas etapas IA-2a e IA-2b.

## Sessão 184 — 12/11/26 — Banco sem conexões ociosas (D-227)

**O que mudou.** `app/db/base.py`: banco de servidor usa `NullPool` (padrão), `DB_POOL_MODE=queue` volta ao pool de 5 + 5; novo
`db_pool_mode` em `config.py`; `.env.example` (raiz e `apps/api`); nota em `docs/13-deploy.md`. Testes: `test_db_pool_mode.py`
(5; dois precisam do `psycopg` instalado e pulam sem ele) e o teste do pool em `test_auth_callback_resilience.py` passou a pedir `queue`.

**Para quem retoma.** Depois do merge: **Deploy da API**; sem migração nem seed. Conferir no Neon que a computação suspende.
## Sessão 183 — 12/11/26 — Fechamento da revisão das telas (D-226)

**O que mudou.** `e2e/a11y.spec.ts` (axe em toda rota de `e2e/rotas.ts`, a 1280 e 390 px, sem regra desligada) e
`e2e/mobile.spec.ts` (390 px com toque: sem rolagem lateral e alvos de 44 px em 13 páginas e na ficha). Correções que o axe
achou: barra do Plotly dentro de `role="img"` (agora `usePlotlyResize(figureLabel)` põe a imagem só na camada `.main-svg` e o
contêiner é `group`), rolagem vertical invisível nas fórmulas (`MathTex`), região focável e contraste em `/app/estilo`. `globals.css`
ganhou a área de toque de 44 px para todo botão e link fora de texto corrido, e altura mínima para campos, `summary`, abas e
linhas de checkbox em ponteiro grosso. Numeração antiga desambiguada: glossário passou a D-130b, Sessões 84b, 98b e 115b, a cópia
repetida da D-199 saiu; regra no D-226. `TCC_GUIA.md` ganhou a seção 4.6 (Fases 0 a 5 e assistente). Teste novo:
`usePlotlyResize.test.tsx`; `RagoneChart.test.tsx` ajustado ao `group`.

**Para quem retoma.** Sem migração e sem Deploy da API. A auditoria visual antes/depois e as medições do Lighthouse estão no
relatório do scratchpad da sessão (não vai ao repositório); os números do Lighthouse entram no D-226.

---

## Sessão 182 — 12/11/26 — Assistente de projeto com IA, etapa B: interface (D-225)

**O que mudou.** Início: o `HomeComposer` virou o "Assistente de projeto" (`/ai/plan`, `mode: "project"`, Ctrl/⌘+Enter, fases
da espera com skeleton e `aria-live`, erro com "Tentar de novo", volta ao comportamento antigo com a IA desligada, chips
"Roupa de esqui" e "Prédio para 50 pessoas"). Novos `components/ai/PlanView`, `PlanComponentCard` e `ConstraintOriginChip`: a
proposta mostra resumo, premissas, perguntas, cenários com fonte e, por parte, função, objetivo, índice, limites com a origem
(Você / Cenário: nome / Sugestão da IA, revise) e até 5 materiais com link e motivo. Sugestão da IA vem desmarcada; marcar pede
confirmação e chama `/ai/plan/run`. "Abrir na Seleção" grava o `study` no rascunho da Seleção (D-139/D-210) e a Seleção o
continua sem perguntar (`?rascunho=assistente`); "Comparar estes materiais" e "Ajustar o pedido". Seleção: o `AIAssistPanel` usa
`mode: "single"`, interpreta ao digitar (1,5 s, 15 caracteres, `AbortController`) e "Aplicar ao estudo" é a ação `plan` do
reducer. `lib/api.ts`: `planProject(payload, signal)` e `runPlan`. Textos em `lib/i18n-plan.ts`. Princípio 2 aplicado em
`CLAUDE.md`, `docs/CLAUDE.md` e `.claude/rules/backend-ai-exporters.md`. Testes: `PlanView.test.tsx`, `AIAssistPanel.test.tsx`,
`composer.test.tsx` (reescrito), `lib/ai/plan.test.ts`, `lib/selection/planDraft.test.ts`, casos novos em `wizardState.test.ts`
e `selecao.test.tsx`, e `e2e/assistente-projeto.spec.ts` (roupa de esqui, prédio, comparar, Seleção).

**Para quem retoma.** Sem migração e sem Deploy da API próprio. O catálogo do E2E é o seed pequeno: na "roupa de esqui" as três
partes saem sem material (o cartão diz isso, sem inventar); no "prédio", a estrutura e a vedação trazem dois. O `/ai/interpret`
segue na API sem uso na interface.

---

## Sessão 181 — 12/11/26 — Assistente de projeto com IA, etapa A: backend e desenho (D-224)

**O que mudou.** Backend: `POST /api/ai/plan` transforma um pedido em linguagem comum ("quero fazer uma roupa de esqui", "um
prédio que caiba 50 pessoas") numa proposta de projeto (`ProjectPlanOut`): partes, limites com a origem do número (`usuario`,
`cenario:<id>`, `sugestao_ia`, `indice`), fonte e rótulo, e os 5 primeiros materiais do catálogo pela seleção determinística
(`SelectionService.run`), com o motivo e um `StudyIn` pronto para a Seleção. `POST /api/ai/plan/run` roda de novo com as escolhas
da pessoa (sugestão só com `confirmed`; números de cenário relidos da tabela), sem modelo e sem cota. Novos: a tabela curada
`app/domain/use_scenarios.py` (16 cenários), `app/ai/plan.py` (prompt e schema sem `value`/`unit` obrigatórios),
`app/ai/rule_plan.py` (o plano por regras do `mock` e da degradação), `app/services/ai_plan.py` (origens, precedência, execução),
`check_scenario`/`check_level`/`check_suggested_range` em `guardrails.py`, `nearest_template` e palavras-chave nos modelos prontos.
Desempenho: o contexto dos prompts deixou de ler `list_materials` (quatro consultas leves e cache por leitor), o embedding do
Cérebro tem orçamento de 2 s e cai na léxica, o plano chama o modelo com 6000 tokens, 30 s e uma tentativa extra, e o mesmo pedido
reaproveita o plano por 10 min sem gastar cota. `.env.example` da raiz: `AI_TIMEOUT_SECONDS` 20 → 90, como o código. Frontend: só
os tipos em `packages/shared-types` (`ProjectPlan`, `PlanRunRequest`…). Testes: `test_use_scenarios.py` e `test_ai_plan.py`.

**Para quem retoma.** Não há migração. Depois do merge, **Deploy da API**. A Etapa B (Início e Seleção) usa os tipos novos. O texto
revisado do princípio 2 para `CLAUDE.md`, `docs/CLAUDE.md` e `.claude/rules/backend-ai-exporters.md` está no PR, para o autor
aplicar (TODO).

---

## Sessão 180 — 12/11/26 — Segurança, limite por minuto, cache das listas e escritas sem N+1 (D-223)

**O que mudou.** Backend: o token de sessão é guardado como SHA-256 (`app/domain/session_token.py`), e as linhas antigas, com o token
cru, são convertidas no primeiro uso, sem derrubar ninguém. Há um limite por minuto em memória para login, IA, exportações e escritas
dos Cadernos (429 com `Retry-After`). `/docs`, `/redoc` e `/openapi.json` ficam desligados em produção, e há um `GET /api/health/db`
separado do `/api/health`. As listas estáticas ganham `ETag` e `Cache-Control: private` (`app/http_cache.py`). `create_material` e
`replace_property_values` leem definições e fontes uma vez. O `deploy-api.yml` exige a CI verde na `main`. Frontend:
`lib/queryClient.ts` (5 min para as listas estáticas, sem `retry` em 4xx) e `cache: "no-cache"` nessas listas. Testes:
`test_session_token_hash.py`, `test_rate_limit.py`, `test_docs_and_deep_health.py`, `test_http_cache.py`,
`test_material_write_queries.py`, `queryClient.test.ts` e `api.revalidate.test.ts`.

**Para quem retoma.** Não há migração. Depois do merge, só o **Deploy da API**, que agora espera a CI da `main` (até 45 min). Com mais
de uma máquina no Fly, o limite conta por máquina. O importador ainda busca definição e fonte valor a valor (TODO).

---

## Sessão 179 — 12/11/26 — Importar, Admin, Início, Entrar e Assinatura (D-222)

**O que mudou.** Etapa "Importar, Admin, Início, Entrar e Assinatura" (parte 6). Backend: `RowReport.cells` no relatório de validação.
Frontend: grade "Células com problema" no Importar, "Voltar" entre os passos, checagem do arquivo antes de enviar, histórico com
carregando e erro; Admin com validação no campo, exclusão com confirmação e "Desfazer" e classes em árvore; Início com "Continue de onde
parou", guia de primeiros passos, atalhos de tarefa e novidades do catálogo; `/entrar`, `/assinatura` e `/` sem promessa de bloqueio.
Testes: `test_imports_api.py` (células), `importar.test.tsx`, `inicio.test.tsx`, `admin/classes/page.test.tsx`,
`admin/propriedades/page.test.tsx`, `entradaSemPromessa.test.tsx` e o E2E `importar-inicio.spec.ts`.

**Para quem retoma.** Árvore de classes editável espera um `PATCH` de `parent_id` (o `PUT` apagaria `applications` e `characteristics`).
Entrou como D-221/Sessão 178 e passou a D-222/Sessão 179 (a F5 tomou a D-221 na `main`). Depois do merge: **Deploy da API** (sem migração).

---

## Sessão 178 — 12/11/26 — F5: o estudo como documento, o mapa com inspetor e o comparador com pontos de partida (D-221)

**O que mudou.** Seleção: o nome do estudo é o título da página (`PageDoc` com `titlePlaceholder` e `headingLabel`), função,
objetivo, limites e variáveis viram propriedades que levam ao passo, a nota fica sob elas; "Meus estudos" sai do topo para um
`SidePeek` aberto por um botão na cabeça; `Stepper compact` deixa os passos numa linha no celular; os estágios usam `useReorder`.
Mapas: inspetor único (Seleção, Eixos, Aparência, Classes, Linha de índice) com seções que dobram e resumo quando recolhidas,
folha inferior padrão abaixo de `lg`, legenda acima do desenho, modo do cursor só com mouse (no toque arrastar navega), mapas
salvos como chips com "Fixar no Início" (`lib/pinnedMaps.ts`, "Mapas fixados" no Início, `?grafico=`). Comparar: "Pares
clássicos" no estado vazio (`lib/compareClassics.ts`, só os que o catálogo tem, achados pelo nome) e uma barra com materiais e
propriedades por busca, em chips removíveis. A F4 passa de D-218 para D-220 (Sessão 177): a D-218 é a dos Cadernos (#242) e a D-219 a do #243.
Testes: `compareClassics.test.ts`, título vivo e propriedades da Seleção, Alt+↓ no estágio, inspetor e folha dos Mapas, visão
fixada e `?grafico=`, "Mapas fixados" no Início, par clássico no Comparar; os do Comparar e dos Mapas seguem o novo desenho.
Com a `main` do #243 mesclada: frontend 1997 (187 arquivos), backend 5550. Sem backend, sem migração: depois do merge, só a Vercel.

## Sessão 177 — 12/11/26 — F4 por cima das calculadoras da D-216: bancadas ao vivo (D-220)

**O que mudou.** `useLiveResult` (pergunta ao servidor depois de uma pausa, mantém a resposta anterior e diz a que pedido ela
responde), `NumberInput` com `unit` dentro do campo, `InlineTable` (tabela editável com linha nova, duplicar e remover com Desfazer,
empilhada no estreito) e `example` nas variáveis de projeto do backend. Por cima do #240 (D-216): Dimensionar e Custo ao vivo,
"Usar o exemplo", massa que passa ao custo; Eco com componentes e trechos em tabela e os dois modos ao vivo; Sintetizar com
desenho por tipo, prévia ao vivo e o princípio no rodapé; Baterias e premissas do Eco com unidade no campo. Testes:
`components/ui/f4Pieces.test.tsx` (unidade no nome, debounce, resposta anterior durante a próxima, pedido incompleto, tabela com
Desfazer e mínimo de linhas; com axe), `test_solver_api.py` (+2) e os testes das cinco telas e do `eco-ab.spec` sem botão de
calcular. Backend 5539, frontend 1945. Sem migração. Depois do merge: **Deploy da API**.

**Correção da CI (Python 3.12).** O teste da cascata do Eco (D-216) falhou só no 3.12, cujo `sum` de floats é compensado:
a barra "Total", somada passo a passo, divergia do `total_energy` na última casa. A `main` trouxe a correção do próprio #240
(o degrau do total passa a ser o total da auditoria, 9f9dc55f); na mescla ficou essa, e a desta branch saiu.
## Sessão 176 — 12/11/26 — Processos, Glossário, Sintetizar, Painel e Meus registros (D-219)

**O que mudou.** Etapa "Processos, Glossário, Sintetizar, Painel e Meus registros" (parte 4). Backend: `GET /api/processes/matrix`
(`ProcessService.matrix`: matriz família de material × processo e filtros de massa, espessura e lote, com a unidade convertida por
`units.py` e o processo sem dado contado à parte). Frontend: Meus registros com busca, classe e tipo na URL e ações em lote
(comparar, desfavoritar com confirmação e "Desfazer"); Processos com matriz, filtros por capacidade, comparação lado a lado e todo
o estado no endereço; Glossário com debounce, estado na URL e links "Usar como eixo no Mapa" e "Usar como restrição na Seleção"
(`?restricao=` no assistente); Sintetizar com legenda na varredura e "Tentar novamente" nos erros (a prévia ao vivo é a da F4, D-218);
Painel conferido (já estava na URL, com `figure` nomeado e sem `setState` no render), com teste que trava isso. Testes:
`test_process_matrix.py`, `myRecordsFilter.test.ts`, `meus-registros.test.tsx`, `processos.test.tsx`, `glossario.test.tsx`,
`wizardState.test.ts`, `SweepSection.test.tsx`, `sintetizar.test.tsx`, `painel.test.tsx`.

## Sessão 175 — 12/11/26 — Cadernos: endereço por painel, citação que abre a fonte no trecho, duplicar e arquivar (D-218)

**O que mudou.** Etapa "Cadernos" (parte 4). Backend: `notebook.archived_at` (migração `d218a5c0a1b2`), `PATCH` com `archived`,
`GET /api/notebooks?archived=true`, `POST /api/notebooks/{id}/duplicate` (fontes, trechos, vetores e notas copiados como
estão; sem conversa nem itens do Estúdio; sem gastar cota). Frontend: o caderno ganha `?aba=`, `?fonte=` e `?artefato=` (e a
lista `?arquivados=1`) pelo `useUrlState`; "Abrir a fonte no trecho" no chip de citação, com o trecho marcado no leitor
(`locateExcerpt`); cabeçalho em `PageHeader` com primária, secundária e "⋯" (renomear, duplicar, arquivar, excluir); cartão com
Duplicar e Arquivar; filtro Ativos/Arquivados; esqueleto das três colunas. Testes: `test_notebooks.py` (arquivar e voltar,
lista padrão sem os arquivados, duplicar com fontes, trechos e notas, cópia independente do original e que responde com
citação, 404 de estranho), `cadernosTela.test.tsx` (endereço, citação no trecho, trecho não achado, estados, ações, lista,
axe), `locateExcerpt.test.ts` e um E2E que abre o caderno pelo endereço na aba certa, abre a citação no trecho, duplica e
arquiva.

**Para quem retoma.** O endereço é a fonte da verdade da aba, da fonte lida e do item do Estúdio: os testes de tela que
renderizam o caderno precisam limpar `window.location` entre os casos, ou o item aberto de um abre o do seguinte. Depois do
merge: **Deploy da API** e **Administração do banco** (migrar).

---

## Sessão 174 — 12/11/26 — Catálogo em páginas, chips com contagem e busca sem acento (D-217)

**O que mudou.** Etapa 4.1. Backend: `GET /api/materials/busca` com `limit`/`offset`, chips (`classe` com a subárvore,
`subclasse`, `qualidade`, `demo`), `ordenar` (relevância, nome, classe ou uma propriedade, sem valor por último), `direcao` e
`facetas`; resposta com `total`, `offset`, `limit`, `facets` e `sort_value` por item. `GET /api/materials` com
`limit`/`offset` e `X-Total-Count`. Regras em `domain/catalog_listing.py`; dobra de acento em `domain/text_fold.py` e
`repositories/text_sql.py` (`folded()`: `translate` no PostgreSQL, função `ms_fold` no SQLite); relevância da busca do
catálogo em degraus (exato > prefixo > palavra inteira > início de palavra > contém). Frontend: catálogo em páginas de 50
com `Pagination` (novo no kit), chips com contagem e o chip "Demonstração", "Ordenar por" com propriedades e direção, coluna
do valor ordenado (ausência escrita), menu "Colunas", cabeçalhos que ordenam no servidor, estado inteiro no endereço;
`useDatabaseView` com `store` externo; família pela mesma `searchMaterials`, paginada. Testes: `test_catalog_pagination.py`
(página e total, offset além do fim, limite máximo, cabeçalho `X-Total-Count`, "aço" antes de "argamassa", "aco"/"AÇO",
subárvore, subclasse, demo, facetas sem o próprio filtro, ordem por nome/classe/propriedade com ausentes no fim, 400 para
propriedade desconhecida, regras puras), `catalogo.test.tsx` (página de 50 e próxima pela URL, contagem nos chips, demo, ordem
por propriedade com "Sem valor", colunas na URL, abrir por link, axe), `familia.test.tsx` (pede uma página da família,
paginação) e o E2E `e2e/catalogo-paginado.spec.ts`. Fora: seleção que atravessa páginas; "nível" como faceta (é visão, D-127).
Sem migração nem seed. Depois do merge: **Deploy da API**.

## Sessão 173 — 12/11/26 — Padrões no backend e as calculadoras: Eco na URL com cascata, Ragone destacado, Dimensionar com esquema e barras, Custo comparando (D-216)

**O que mudou.** Etapa 4.5. Backend: `GET /api/padroes` (router fino → `DefaultsService`) devolve os números iniciais de
Custo, Eco, Baterias e Dimensionar, lidos das constantes que os próprios pedidos validam (`DEFAULT_*` em `schemas/part_cost`,
`calculations/eco_audit`, `calculations/battery`, `schemas/solver`); os schemas de bateria passam a usar as constantes, e a
divergência 0,65/0,50/0,70 × 0,70/0,60/0,75 se resolve a favor do schema. `EcoAuditResultOut` ganha `energy_waterfall` e
`carbon_waterfall` (`build_waterfall`: degraus `start`/`end`, total e domínio, fase ausente sem mexer no nível e total
`null`), e a comparação ganha `phase_deltas` (B − A por fase, `null` se faltar um lado). Frontend: `useDefaults` e
`DefaultsGate` (esqueleto, erro com nova tentativa), spec do `useUrlState` montado a partir dos padrões nas quatro telas.
Eco: `page.tsx` de 1.431 linhas em `ecoBrief.ts`, `EcoFields.tsx` (`PartFields` único para linhas e cenários, `ScenarioFields`
para A e B), `PremisesPanel.tsx` (premissas sempre à vista, "Restaurar padrões"), `EcoResults.tsx` (com `PremisesSummary` e a
diferença por fase do servidor) e a tela; produto, trechos, cenários A/B e premissas no endereço; `PhaseWaterfall` (cascata
em SVG MSDS com tabela, tooltip e teclado). Baterias: padrões do servidor, `highlightSlug` no Ragone (anel, frase e marca na
tabela), `group`/`region`/`aria-current`/lista no pódio. Dimensionar: `LoadCaseDiagram` (esquema que muda com o apoio),
`SolveResultChart` (barras na ordem do ranking), "Comparar os N melhores". Custo: comparar até 5 materiais (`?comparar=`),
um melhor processo por linha, falha de um não derruba os outros. Testes: `test_defaults_api.py` (cada padrão igual à
constante que o pedido valida, arquétipo real, 401/403), `test_eco_waterfall.py` (degraus encadeados, ausente, crédito,
carbono, domínio, API e `phase_deltas`), `ecoBrief.test.ts`, `eco.test.tsx` (padrões do servidor, restaurar, cascata com
lacuna, produto ida e volta pela URL, cenários A/B, diferença do servidor sem subtração no navegador),
`baterias.test.tsx`/`RagoneChart.test.tsx` (padrões, destaque, aria), `dimensionar.test.tsx` (padrões, esquema, barras,
comparar), `custo.test.tsx` (padrões, erro dos padrões, comparação) e o E2E `e2e/eco-ab.spec.ts`. Fora: candidatos para a
Seleção (sem entrada por lista de ids; vai para o Comparar), cascata das diferenças, curva inteira na comparação do Custo.
Sem migração nem seed. Depois do merge: **Deploy da API**.

## Sessão 172 — 12/11/26 — F3 por cima da ficha da D-214: unidade no valor, sumário que acompanha, processo e famílias no molde (D-215)

**O que mudou.** `UnitChip` (unidade no valor, escolha na URL, conversão no servidor) no lugar do bloco "Ler os valores em outra
unidade" e do `UnitPicker`; `SheetOutline` marca a seção lida; cartão de propriedades empilhado abaixo de 480 px; ficha de processo,
família de material e família de processo em trilha + `PageDoc` + `CollapsibleSection`/`SheetOutline`; novo e editar material com a
cabeça de documento. Branch mesclada sobre a do #238 (D-214), por escolha do autor. Testes: `components/ui/f3Pieces.test.tsx`
(chip, URL, volta à convenção, grandeza de uma unidade, ausente, sumário que marca a seção; com axe), o teste de unidades de
`ficha-layout` reescrito para o chip, e na suíte de larguras `/app/catalogo/metais`, `/app/materiais/novo`, as páginas de processo e
de família de processo e "semelhantes" aberta na ficha. Frontend 1891 (+5 sobre o #238). Sem backend nem migração.

## Sessão 171 — 12/11/26 — Comparar e Ficha: melhor por propriedade, só diferenças, ficha dobrada (D-214)

**O que mudou.** Etapa 3.3. Backend: `CompareAxisOut.best_material_ids` e `all_equal` (regra em `domain/spread.best_ids`:
direção declarada da propriedade, empates incluídos, nada para neutra, para menos de dois valores ou para todos iguais).
Comparar: "Melhor" na célula, "Só diferenças" (esconde e nomeia as colunas iguais ou ausentes em todos), `?visao=` e
`?diferencas=1` no endereço, estado vazio com favoritos e vistos recentemente (`CompareSuggestions`, o mesmo `my-records`),
radar que acima de 12 materiais sugere paralelas, heatmap ou tabela e deixa "desenhar mesmo assim", `TableSkeleton` e
`ChartSkeleton` na espera, e `ComparisonFigures.tsx` (1.187 linhas) dividido em `charts/figures/*` com reexport. Ficha:
`PageHeader` com uma primária e o "⋯", faixa de resumo (processos e parecidos), sumário lateral por consulta de contêiner,
seções em `CollapsibleSection` (parecidos, mapa, equivalências, ordinais e curvas dobrados e só montados ao abrir), gráfico
sob demanda e os seletores de unidade num só `Disclosure`. Testes: `test_compare_threshold_computed.py` (best_ids, eixo com
`best_material_ids`/`all_equal`), `ComparisonView.reading.test.tsx`, `CompareSuggestions.test.tsx`, `compare-link.view.test.ts`,
`comparar-vazio.test.tsx`, `ficha-layout.test.tsx` (dobrado/aberto, sumário, hash, resumo, ações, 404 × falha, axe), a
auditoria axe da ficha com tudo aberto em `routes.a11y.test.tsx`, ajustes em `duplicar`, `familia` e nos testes de 200/600
materiais, e o E2E `e2e/ficha-comparar.spec.ts`. Fora: citação ABNT (a ficha não recebe os campos da fonte) e "top do último
estudo". Sem migração nem seed. Depois do merge: **Deploy da API**.

## Sessão 170 — 12/11/26 — Mapas: seleção que vira filtro, linha móvel, mapas clássicos (D-213)

**O que mudou.** Etapa 3.2 (inspiração: Ansys Granta Selector). `app/app/mapas/page.tsx` virou orquestração com
`AxesPanel`, `CustomizePanel` (sempre aberto a partir de 840 px, recolhível abaixo), `SelectionPanel`, `PointList`,
`IndexLineControl`, `AxisControl` e `axisIndex.ts`; o mapa inteiro, a seleção, a linha móvel e a restrição vão para a URL
(`mapUrl.ts` sobre o `useUrlState`). Seleção por caixa, laço ou teclado vira filtro ("Comparar", "Mostrar só estes no
mapa", "Abrir na Seleção" para a caixa). Backend: `POST /api/charts/index-line` (linha num nível ou por um ponto
arrastado, lados e passos, geometria em `calculations/powerlaw`) e `GET /api/charts/presets` (seis mapas clássicos de
Ashby como dados, `domain/map_presets.py`). `AshbyMap` ganhou laço, anéis de seleção e de foco, a linha móvel com alça e o
modo "Mover linha"; `ChartFrame`/`ChartToolbar` ganharam "PNG/SVG para relatório" (1200 × 800, PNG 3×, descrição e guia
sob o título). Nível 2 preservado (`fillHeight`, `ResizeObserver`, ids memorizados pela string, painéis que não
encolhem). Testes: `test_map_index_line.py` (cálculo, endpoint, presets), `mapas.test.tsx` (laço → URL → Comparar,
restringir e desfazer, caixa → Seleção, lista pelo teclado com anúncio, presets, linha móvel pelos passos, URL que segue
o mapa, painel recolhível no estreito e sempre aberto no largo, axe), `ashbyInteractions.test.tsx` (laço, modos, arrasto,
camadas, exportar para relatório, ponteiro, codecs da URL, figura 3×) e o E2E `e2e/mapas.spec.ts` (mapa clássico, caixa
no Plotly real, Comparar). Sem migração nem seed. Depois do merge: **Deploy da API**.

## Sessão 169 — 12/11/26 — Padrões de página (D-212)

**O que mudou.** Etapa 2.2 (numerada D-209/Sessão 166 até o merge com a `main`, que usou esses números para a F2). `PageHeader` com secundárias, "⋯" e um `primary` por último, e a trilha dentro dele;
`ParamsResultLayout`/`ParamsPanel`/`ResultPanel` em Dimensionar, Custo, Eco, Baterias e Sintetizar; `useUrlState`
(`lib/urlState.ts`) põe na URL Baterias, Dimensionar, Sintetizar e todo o Custo, e o Painel guarda a escala sem `setState`
no render; "Copiar o link desta configuração" no "⋯"; `formatTyped` e `StatTile` únicos; `TableSkeleton`, `ChartSkeleton`
e `SheetSkeleton` nos carregamentos; `lib/msds/msds.tsx` em 45 arquivos com reexport pelo mesmo caminho. Testes:
`lib/urlState.test.tsx` (leitura, escrita, ida e volta, Voltar), `components/ui/pagePatterns.test.tsx` (cabeçalho, menu,
trilha, layout, skeletons, `StatTile`, `formatTyped`, copiar link; com axe), e casos novos de URL e de regiões em
`baterias`, `custo`, `dimensionar`, `sintetizar` e `painel`. Sem backend nem migração.

## Sessão 168 — 12/11/26 — Gráficos uniformes (D-211)

**O que mudou.** Etapa 2.3 (numerada D-206/Sessão 163 até o merge com a `main`, que usou esses números para a F1). O backend passou a calcular o domínio do box-plot (`DistributionOut.domain`), a extensão log-log
da curva de custo (`CostResultOut.domain`, com `curve_domains`), os limites abertos da caixa de seleção do Ashby
(`PropertyMapOut.open_bounds`, linear e log, material e processo) e o vencedor da rodada (`RunResultOut.winner`,
`pick_winner`). `BoxPlotChart`, `CostCurveChart`, `AshbyMap` e `ResultsView` só leem. `ChartFrame` ganhou "CSV" no Exportar,
`ChartLegend` ganhou Shift + clique para isolar e recolher a legenda longa, e `tipValue` padronizou o número do tooltip.
Testes: `test_chart_domains.py` (funções puras e as quatro respostas), `uniformFrame.test.tsx` (isolar, recolher, CSV, axe,
domínio do box-plot), `figureCsv.test.ts`, `seriesVisibility.test.ts`, e a lateral aberta do Ashby em `charts.test.tsx`.
Fixtures de `RunResult` passaram a trazer `winner`. Depois do merge: **Deploy da API**.

## Sessão 167 — 12/11/26 — Seleção em passos (D-210)

**O que mudou.** Etapa 3.1. `app/app/selecao/page.tsx` (~1.900 linhas, ~31 `useState`) virou orquestração: o estudo num
`useReducer` (`wizardState.ts`) e os passos em `steps/` (função, objetivo, limites, resultados, barra de progresso). Backend:
`POST /selection/funnel` (contagens sem candidatos, para o funil ao vivo), `GET /selection/templates` (viga leve e rígida,
mola leve, painel leve e rígido, trocador de calor — só formulação, limites `exists`, nenhum número de material) e
`POST /selection/run-diff` (entrou/saiu/subiu/caiu entre duas execuções). Frontend: barra de progresso clicável, "Executar"
desabilitado diz o que falta e leva ao campo, modelos prontos com Desfazer, aba "Por material" com explicação e "Abrir no
mapa"/"Comparar selecionados", e "Execução anterior × atual" a partir da segunda execução. Comportamento preservado:
`?etapa=`, rascunho (mesmo formato), foco no título, desfazer exclusão. Testes: `test_selection_wizard_d210.py` (funil,
modelos — inclusive cada um rodando pelo pipeline real e o que falta no catálogo —, diferença de execuções e login),
`wizardState.test.ts`, `runReadiness.test.ts`, `lib/selection/explain.test.ts`, `components/selection/wizardParts.test.tsx`
(progresso, modelos, explicação, ações, comparação; com axe), casos novos em `selecao.test.tsx` e o E2E
`e2e/selecao-modelos.spec.ts` (um estudo por modelo até os resultados). Sem migração nem seed. Depois do merge:
**Deploy da API**.

## Sessão 166 — 12/11/26 — F2 da revisão das telas: bases de dados com visões salvas (D-209)

**O que mudou.** Visões salvas na conta: tabela `saved_view` (migração `4947c5b5057d`) e `/api/saved-views` por usuário, com
`config` validado e teto de 20 visões por tela. Catálogo e Processos viram bases: busca, `FilterBar` e abas de visão (Tabela,
Galeria, Lista) com "Salvar na visão", renomear e excluir com Desfazer; a D-50 é revogada em parte (a Tabela continua virando
cartões no celular). O Painel ganha filtros em chips e a visão geral em blocos móveis e ocultáveis, com o layout na conta. O
Glossário vira wiki: índice por letra, filtro por estado e o verbete aberto ao lado pelo hash; no celular a página foi de 54 394 para
7 382 px. Testes: +7 de backend (`test_saved_views_api.py`) e, no frontend, abas e chips do catálogo, filtros de processos, layout do
painel e o glossário como wiki (o verbete aberto e o vindo do endereço, com axe). No meio, a `main` trouxe a D-207/D-208; o merge
renumerou esta fase e passou para papéis os `text-xs`/`text-sm` novos. Suíte: backend 5430 coletados (5424 passam e 6 pulam),
frontend 1735 passam (163 arquivos); E2E inteiro passou antes (47) e depois do merge (48, com a paleta da main). No Chromium a 1440 e a 390 px: abas e Galeria no
catálogo, blocos no painel, glossário com o verbete ao lado. Depois do merge: **Deploy da API** (rota e migração novas).

## Sessão 165 — 12/11/26 — Acesso livre a todos os menus (D-208)

**O que mudou.** Etapa 1.7. `can_edit_shared_catalog` passou a ser verdadeiro para todo usuário logado, também no modo
`open` sem assinatura: voltam Classes, Propriedades e Importar, e a API deixa de responder 403 "somente leitura" nessas
rotas. `/app/estilo` ficou visível a todos (sai `styleGuideAccess.ts`). Mantidas as proteções de material oficial/demo e a
confirmação ao excluir. Testes: em `test_open_access.py`, as asserções "estudante não cura" viraram o contrário (material
compartilhado, classe, propriedade, importação) e a tabela da regra marca `open/sem assinatura` como curador; no frontend,
`acesso.test.tsx` agora afirma a vitrine aberta sem consultar a permissão, `openAccess.test.tsx` e `layout.test.tsx`
ganharam o caso do estudante em acesso aberto vendo Administrar e Importar. Os testes antigos que fixavam a restrição foram
ajustados porque a regra que eles protegiam foi revogada de propósito (D-208).

## Sessão 164 — 11/11/26 — Shell e navegação: paleta de comandos, menu que lembra, migalhas (D-207)

**O que mudou.** PR 2.1 da revisão das telas. Backend: `GET /api/search?q=&limit=` (router → `SearchService` →
`SearchRepository`), só `kind`/`id`/`name`/`class_name`/`slug`, limite por tipo, relevância pura em `app/domain/quick_search.py`
(começa com > palavra inteira > palavra que começa > contém > só na classe), acento e caixa ignorados — "aço" traz os aços antes de
"Argamassa … Traço 1:3". Frontend: a busca global vira **paleta de comandos** (debounce de 150 ms, nada de catálogo inteiro ao
abrir; ações Nova seleção, Abrir mapa E × ρ, Comparar favoritos, Alternar tema, Ver atalhos, Fixar/Desafixar esta página;
Recentes primeiro sem texto); "?" lista também as teclas da paleta; menu lateral com **grupos recolhíveis**, **Fixados** e
**Recentes** em `localStorage` com `try/catch`, página atual sempre à vista; **título da aba** por página (`usePageTitle`,
`DocumentTitle`); **migalhas** na ficha do material e no caderno. Testes: +18 de backend (`test_quick_search.py`: ordem, acento,
limite, carga, dono, login, acesso; e `/api/search` na varredura de isolamento), +27 de frontend (paleta, ações, menu, título da
aba, migalhas, atalhos; axe em cada um) e +1 de E2E (`e2e/paleta.spec.ts`: Ctrl+K, "aço", Enter abre um aço). Na CI, o E2E
pegou dois efeitos do menu novo: a página aberta aparecia em Recentes com um botão "Fixar <título>" que colidia com o rótulo
"Título" do caderno (corrigido na raiz: Recentes não lista a página aberta) e o primeiro link para uma ficha passou a ser o do
menu (seletores de `transicao`/`offline` agora dentro de `<main>`). Suíte: backend
5433 (192 arquivos), frontend 1714 passam (161 arquivos). Sem migração nem seed; depois do merge, **Deploy da API** (rota nova).

## Sessão 163 — 11/11/26 — F1 da revisão das telas: fundações e peças novas (D-206)

**O que mudou.** Alvo de toque de 44 px como token (`--target-min`), aplicado em ponteiro grosso por uma área invisível ao redor de
botão, botão de ícone e chip. `text-xs`/`text-sm` viraram os papéis `text-caption`/`text-body` (397 usos em 94 arquivos); hovers de
borda viraram véu de estado; o botão de ícone parou de crescer no hover. Oito peças novas no sistema de design, todas na vitrine
`/app/estilo`: `useReorder`/`Block`, `FilterBar` (folha inferior no celular), `PropertyList`, `PageDoc`, `EmptyState` com modelos,
`SidePeek`, `Workbench` e a barra do topo no celular (nome da tela e busca como ícone). `foundations.test.ts` (4) guarda as regras;
`f1Pieces.test.tsx` (15, com axe) cobre as peças; dois testes passaram a procurar `text-caption` e o crédito pelo texto. Suíte:
frontend 1706 passam (161 arquivos), backend sem mudança (5415). No Chromium a 1440 e a 390 px: vitrine sem rolagem horizontal,
filtro abre como folha inferior no celular, `SidePeek` à direita, bancada com o resultado ao lado das entradas. Sem backend.

## Sessão 162 — 11/11/26 — F0 da revisão das telas: correções rápidas (D-205)

**O que mudou.** Primeira fase do plano de revisão das telas. Unidade de tempo em símbolo (`1/h`, não `1/hour`) no backend e no
frontend; atributo de processo sem o traço de adimensional ao lado do custo; rótulos das baterias com a unidade; ícone de enviar
apontando para cima; etapa bloqueada do `Stepper` neutra (sem tracejado laranja); "Famílias" no topo do catálogo; "O que sairia"
sem número no Sintetizar; sem "Voltar ao catálogo" duplicado nas releases nem descrição repetida nos vazios de Meus registros;
sobrescrito com o grupo da barra derivado da rota (`groupForPath`) e escondido nas páginas de detalhe com trilha; índice em KaTeX em
Dimensionar; unidade legível em Administrar › Propriedades; "Ctrl K" escondido em tela de toque. +4 casos de backend
(`test_pretty_unit`), +5 de frontend medidos (1682 → 1687 sobre a `main` com #229 a #232: processos, `groupForPath` ×3, sobrescrito em Dimensionar e outros casos novos; `format` e `Stepper` ganharam asserções). Suíte:
backend 5415 (5409 passam e 6 pulam), frontend 1687 passam (159 arquivos); contraste sem falha. D-199 a D-203/Sessões 156 a 160 estão nos PRs #228
a #232 e a D-204/Sessão 161 entrou na `main` com a CI resiliente: ficou D-205/162. Sem migração; depois do merge, **Deploy da API** (`pretty_unit`).

## Sessão 156 — 11/11/26 — Service worker honesto (D-199)

**O que mudou.** `public/sw.js` servia `/offline.html` em qualquer falha de navegação, mesmo online, e usuários ficaram presos em
"Sem conexão". Agora só serve a página com `self.navigator.onLine === false`; online, repassa `Response.error()` e o navegador
mostra o erro real. Falha ao guardar a página na instalação não quebra o registro. Cache sobe para `msai-offline-v3`. +3 de frontend
em `lib/pwa/pwa.test.tsx` (4 testes falhavam antes da correção); `e2e/offline.spec.ts` abre `/offline.html` direto e não muda.
Suíte: frontend 1635 passam. Sem backend nem migração.
## Sessão 161 — 11/11/26 — CI resiliente na instalação do Chromium (D-204)

`ci.yml`, job E2E: a instalação do Chromium do Playwright repete até 4 vezes (15 s, 45 s, 90 s) com `apt-get update`
antes de cada tentativa de dependências, e `~/.cache/ms-playwright` é cacheado pela versão do Playwright. Motivo: DNS
transitório do apt nos PRs #229 a #232. `docs/13-deploy.md` (Falhas comuns) atualizado. Sem mudança de código da app;
contagem de testes inalterada.

---

## Sessão 160 — 11/11/26 — Workflow do Cérebro só manual (D-203)

`conhecimento.yml` perdeu o gatilho `schedule`: fica só `workflow_dispatch`. Comentário no arquivo, `docs/13-deploy.md`
(§5-septies, como rodar à mão e cuidado com cota do Neon/LFS), `.claude/rules/deploy-pos-merge.md`, `README.md` e
`docs/PROJECT_CONTEXT.md` ajustados. Sem mudança de código da app; contagem de testes inalterada.

---

## Sessão 157 — 11/11/26 — Erros humanos e com saída (D-200)

**O que mudou.** Falha de rede e erro de servidor deixam de aparecer como "Failed to fetch" ou "Internal Server Error:
sqlalchemy…". `describeApiError` traduz rede/401/403/404/409/422/429/5xx para PT-BR e é usado em todos os pontos que
mostravam `err.message`/`String(err)`; `ErrorState` aceita `error` e oferece "Tentar de novo". Raiz ganha `error.tsx` e
`not-found.tsx`; a fronteira de `/app` mantém o menu; o `AuthGate` com a API fora mostra o menu e a falha, e
"Redirecionando…" no lugar da página em branco. `catalogo/[slug]` não diz mais "pasta vazia" quando a consulta falha, e a
ficha separa 404 de falha. Sem mudança de backend e sem migração. Frontend 1648 testes (152 arquivos; +16: `errors.test.ts`,
`ErrorState.test.tsx`, dois no `AuthGate`); quatro testes de recusa passaram a lançar erro com `status`, como a API real.

---
## Sessão 159 — 11/11/26 — Pequenos acertos de UI (D-202)

**O que mudou.** Oito defeitos da auditoria visual, só frontend: rótulos da barra inferior do celular de 9 para 12 px (alvos de 48 px,
reserva da barra 4,5 rem); token `--rail-eyebrow` (7,1:1) nos rótulos "Estudar/Dados/Administrar"; menu lateral compacto (linhas de 28 px,
rodapé fixo, lista que rola com barra visível) e gaveta do celular que rola só a lista; `/app/estilo` só para o curador em produção
("Página restrita" para os demais); resultados sem executar mostram só "A seleção ainda não foi executada" com o botão de executar, e o
Stepper deixa de truncar; `<main>` em `/entrar` e `/assinatura`; chaves únicas nas palavras-chave e designações do catálogo; vitrine
`Landing.tsx` (e `FunnelPreview`, `lib/marketing/content.ts`) removida, com os comentários falsos. Testes novos:
`components/layout/acertosUi.test.tsx`, `app/app/estilo/acesso.test.tsx`, `app/paginasPublicas.test.tsx`,
`components/catalog/keysUnicas.test.tsx` e três casos em `selecao.test.tsx` (todos falhavam antes, exceto os de remoção, que checam o estado
final). Também: `useRipple` (`lib/msds/msds.tsx`) passa a limpar os timers de 600 ms ao desmontar; antes um deles disparava depois do teardown do jsdom e o `vitest` saía com código 1 por `window is not defined` mesmo com todos os testes verdes (`lib/msds/ripple.test.tsx`). Sem backend, migração nem seed.
## Sessão 158 — 11/11/26 — Confirmações no diálogo MSDS e exclusões do admin (D-201)

**O que mudou.** `window.confirm` saiu da ficha (desativar), das curvas e do histórico de importação, trocado pelo novo
`ConfirmDialog` (MSDS); estudos salvos perderam o `confirm` porque a exclusão já é desfazível (D-130). `admin/classes` e
`admin/propriedades` pedem confirmação antes de excluir. As rotas de escrita do catálogo já exigiam `require_catalog_curator`:
sem mudança no backend. +5 testes de `ConfirmDialog` (com axe) e +1 da página de classes; frontend 1638 passam. Sem migração.

---

## Sessão 155 — 09/11/26 — Login com Google à prova de falha (D-198)

**O que mudou.** No teste de usabilidade do TCC o callback do Google respondeu "Internal Server Error" em texto puro. Agora toda
falha no callback faz rollback, grava o traceback no log (`flyctl logs`) e redireciona para `/entrar?erro=<código>` (`sessao`,
`dominio`, `email`, `indisponivel`, `falha`), e a página explica em PT-BR com o botão de novo. O engine usa `pool_pre_ping` e
`pool_recycle=300` fora do SQLite; o serviço repete uma vez a conexão com o Google que não abriu e o upsert/sessão diante de
`OperationalError`; `name` cabe na coluna e `avatar_url` longo vira `NULL`; `compare_digest` compara bytes; tratador global de
`Exception` devolve JSON em PT-BR. +18 de backend (`test_auth_callback_resilience.py`; 16 falhavam antes) e três testes de
`test_auth_api.py` passam de 401 para 302; +7 de frontend (`entrar.test.tsx`, que falhava antes). Suíte: backend 5411 (5405 passam e
6 pulam), frontend 1632 passam. O plano pedia D-195/Sessão 152, já ocupadas: ficou D-198/155. Sem migração; depois do merge,
**Deploy da API**.

## Sessão 154 — 03/11/26 — Ficha no celular: folha inferior e barra flutuante (D-197)

**O que mudou.** Abaixo de 600 px o `Popover` vira folha inferior modal do M3 (foco preso, Esc e véu fecham, foco volta ao valor), e a
proveniência leva o nome da propriedade como título. A ficha ganha `SheetActions`, barra flutuante com favoritar, comparar, ver no mapa
e exportar acima da navegação inferior; as cópias do cabeçalho somem no celular. `useWindowClass` tolera o `addListener` antigo. +7 de
frontend (5 da folha, 2 da barra); o teste da proveniência passa a achar a folha pelo nome da propriedade. Suíte: 1625 passam; contraste
sem falha; E2E de larguras, offline e transição passam. No Chromium a 390 px: barra acima da navegação, folha com foco dentro e devolvido
ao fechar, sem rolagem horizontal; a 1440 px o popover continua ancorado e a barra não aparece. Fecha o plano de D-181. Sem backend.

## Sessão 153 — 03/11/26 — Aparência: cor do app, contraste, movimento e densidade (D-196)

**O que mudou.** Tela `/app/aparencia` (ícone de paleta no rodapé da conta) com tema, contraste (padrão, médio, alto), cor do app (uma
por tela ou uma de seis paletas de tela já verificadas), movimento (padrão ou reduzido) e densidade das tabelas, e uma prévia ao lado.
`lib/appearance.ts` guarda no aparelho e um script no `<head>` aplica antes do primeiro quadro. +19 de frontend (14 em
`appearance.test.ts`, 5 na tela); a contagem de links da gaveta passa a incluir Aparência. Suíte: 1618 passam; contraste sem falha; E2E
de larguras (com a rota nova) e de transição passam. No Chromium, claro e escuro: cada amostra com a sua cor, Violeta mantido em outra
rota, contraste alto igualando o texto secundário ao principal e movimento reduzido zerando as transições. Sem backend nem migração.

## Sessão 152 — 03/11/26 — Início que começa escrevendo, e o menu "Novo" (D-195)

**O que mudou.** O Início abre com "O que a peça precisa fazer?": a caixa (`HomeComposer`) leva o texto à função do estudo pela URL
(`?funcao=`), com quatro sugestões em chip. O FAB "Novo" (`NewMenu` sobre o `FabMenu`) cria estudo, material próprio ou caderno. +11 de
frontend (7 em `composer.test.tsx`, 3 em `functionParam.test.ts`, 1 na Seleção); a auditoria de acessibilidade do Início passa a achar o
título novo. Suíte: 1599 passam; contraste sem falha; E2E de larguras passa. No Chromium a 1440 e a 390 px, sem rolagem horizontal e com o FAB
acima da barra inferior; a sugestão vai até o campo de função da Seleção. Sem backend nem migração.

## Sessão 151 — 02/11/26 — Guia do TCC e revisão dos `.md` que ficaram falsos (D-194)

**O que mudou.** Só documentação. Novo `docs/TCC_GUIA.md`, porta de entrada de quem escreve a monografia: o que o app é, método (Ashby e os
princípios), arquitetura com diagrama, mapa das funcionalidades com a D-NN de cada uma, números medidos, dados e limitações (o catálogo de
678 materiais é demonstrativo), como reproduzir, glossário, onde ler mais e mapeamento para os capítulos. Ligado no `README.md`, no
`CLAUDE.md` raiz, no `AGENTS.md`, em `docs/CLAUDE.md` e no cabeçalho de `docs/ESTADO_ATUAL.md`. Revisão dos 77 `.md` versionados; corrigidos
`ARCHITECTURE.md` (Next 16, 42 migrations, módulos, Painel do D-193, rotas), `PROJECT_CONTEXT.md` (uma só linha de contagem e sete linhas
repetidas de CI removidas; limitações de CAE, composição, curvas e IA; 678 demo; cutover não realizado), `README.md` (contagem, §1.12),
`08-visualizacao.md`, `14-plataforma-selecao.md`, `15-dados-demonstrativos.md` e `REGRAS_POR_AREA.md`. Contagens medidas em 02/11/2026 no
commit `e617033`: backend 5393 coletados (190 arquivos), frontend 1588 passaram (144 arquivos), sem teste novo. Sem código, sem migração,
sem seed. Numeração: D-194 e Sessão 151 estavam livres em `origin/main`.

---

## Sessão 150 — 02/11/26 — Painel rico: abas, filtros globais, treemap, histograma, ranking, correlação e minha atividade (D-193)

**O que mudou.** O Painel virou cinco abas sobre filtros globais na URL (classe com descendentes, subclasse, nível, demonstração).
Backend: oito rotas novas em `dashboard_service` (`composition`, `processes`, `sources`, `property/{slug}`, `top`, `correlation`,
`activity`, `export.csv`), as duas antigas aceitando os filtros; `app/calculations/treemap.py` (squarified) e histograma, média e
Spearman em `app/calculations/statistics.py`. Frontend: `CompositionTreemap`, `HistogramChart`, `PropertyStatsTiles`, `TopRanking`,
`CorrelationMatrix`, `ProcessPanels`, `SourceQualityChart`, `ActivityPanel`, `DashboardKpis`; `HorizontalBars` com `onSelect`; o
catálogo lê `?classe=` e `?subclasse=`; tokens `--diverge-pos/neg`. Testes: `test_dashboard_rich.py` (32, contados à mão do seed),
`test_treemap.py` (6), +13 em `test_statistics.py`; `painel.test.tsx` com abas, filtros, links, D-24 e axe nas cinco abas; cinco telas
do painel em `e2e/larguras.spec.ts`. Backend 5393 (+51), frontend 1588 (+8). Tempos medidos no D-193. Numeração: D-192/Sessão 149
eram do #218. Sem migração. Depois do merge: **Deploy da API**.

---

## Sessão 149 — 02/11/26 — Processos: todo o leque do Ashby e vínculo por subclasse (D-192)

**O que mudou.** 131 processos demo novos (144 no total, 20 famílias) em `app/db/process_catalog_ashby.py`, com atributos estimados:
os 12 nos de conformação, os 5 do exercício 11 nos de união e superfície. A tabela `app/db/demo_process_compat.py` dá os processos
plausíveis por classe e subclasse, com regras de nome e restrições; `sync_demo_process_links` acrescenta o que falta e remove só vínculo
demo × demo implausível (vindo da migração por classe), chamado por `seed()` e `seed_extended`. Os 70 do `seed_extended` e os 10 das
releases passam a ter processo num banco limpo. Testes novos em `test_demo_process_compat.py` (catálogo, lista negra, cobertura dos 678
sem banco, sync idempotente, material e processo reais intocados); `test_seed_family_records` deriva o número de galhos de Conformação.
Backend 5342 testes (+35; 5336 passam e 6 pulam). Medido: banco limpo com 13 439 vínculos e segunda rodada zero; banco com os vínculos da migração perde 1 228 implausíveis. Numeração:
D-191/Sessão 148 eram do #216. Sem migração. Depois do merge: **Deploy da API** e `semear_demo`.

## Sessão 148 — 01/11/26 — Calculadora visual de índice com KaTeX e leitura amigável (D-191)

**O que mudou.** A gramática de índice ganhou `ln`, `log10`, `exp`, `pow`, `min`, `max`, `sq`, `inv`, `pi` e `e`, com aridade, domínio
adimensional para as transcendentes e posição em cada recusa. `expression_render.py` gera do AST o LaTeX com nomes, com símbolos e a
leitura em texto; `POST /api/expressions/describe` e `GET /api/expressions/palette` servem a calculadora. `ExpressionBuilder` (cartões
por categoria com busca sem acento, fita com cursor, teclado científico, arrastar nativo com alternativa por clique e teclado, visor KaTeX,
modo Digitar, exemplos e ajuda) entrou no comparador, na Seleção, nos Mapas e no Estágio de gráfico; `ExpressionLabel` tira o slug de
`IndexCard`, Resultados e colunas calculadas. No servidor, eixo de índice sem nome, sobreposição, coluna calculada, "Dados ausentes",
prosa do estágio de gráfico e legenda do mapa no relatório passaram a usar o nome da propriedade. Testes que falham na `main` e passam
aqui: título do eixo de índice, motivo de ausência no `/selection/index` e prosa do relatório. E2E novo `e2e/calculadora.spec.ts`
monta E^(1/2)/ρ por cliques e busca. Contagens em `PROJECT_CONTEXT.md`. Numeração: D-187 a D-190 já usados ou com PRs abertos. Sem
migração; dependência nova: `katex` 0.16.47 (MIT).

## Sessão 147 — 31/10/26 — Telas que se adaptam: aba, mapa no Nível 2 e ficha sem corte (D-190)

**O que mudou.** Três defeitos de tela reproduzidos no Chromium e corrigidos. A linha primária que atravessava a página era o indicador de aba
sem âncora (`.msds-tab` ganhou `position: relative`). O mapa "distorcido" ao trocar para o Nível 2 era o `.svg-container` do Plotly com 0 px:
`Plots.resize` apaga `layout.height` do objeto memorizado e o redesenho seguinte punha `height: 100%` num wrapper sem altura; a altura passou
para o CSS do wrapper (`usePlotlyResize`, também em Ragone e na ficha), com `ResizeObserver`, `fillHeight` no mapa, memo pelas strings da URL e
o painel de controles abaixo da barra de busca. A ficha cortada era "Materiais semelhantes" com trilhas fixas num cartão `overflow: hidden`:
consulta de contêiner e `minmax(0, …)`, e a mesma varredura em mais dez arquivos; a tabela de propriedades foi para `TableScroll`.
`e2e/larguras.spec.ts` mede corte por `overflow: hidden`, indicador de aba e a troca de nível do mapa, e visita ficha, resultados e Nível 2:
3 testes novos falham na `main` e passam aqui; a suíte `larguras` inteira passa (24). +1 de frontend (vitest do indicador): 1542 passam (140
arquivos). Numeração: D-186/Sessão 144 já eram do #212 e D-187 a D-189/Sessões 145 e 146 estão com os PRs paralelos. Sem backend nem migração.

## Sessão 146 — 31/10/26 — Catálogo ampliado: 45 propriedades novas em todo material demo; `semear_demo` aditivo (D-188, D-189)

**O que mudou.** 33 definições numéricas novas (total 48) em `app/db/property_catalog_extended.py`, com nível (4 no L1, 17 no L2, 12
no L3) e verbete no glossário; 12 ordinais demo (nove agentes de durabilidade, inflamabilidade, transparência, biocompatibilidade).
`app/db/seed_demo_extended_props.py` dá valor a todo material demo (678 × 33 pares: 17 741 valores e 4 633 ausências declaradas com
a razão; 8 136 níveis) a partir de 358 perfis de família por nome (`app/db/demo_extended_data.py`), com as grandezas que a física
liga derivadas (G, K, Gc, difusividade, condutividade, choque térmico, custo por litro, CO₂ de processamento, inflamabilidade pelo
LOI). O seed demo ficou **aditivo e idempotente** (D-189, decisão do autor de rodar `semear_demo` em produção): seed + seed_extended
duas vezes num banco limpo com `alembic upgrade head` — a segunda rodada cria zero. O validador dos lotes do D-185 confere só as 15
de sempre (`CORE_SLUGS`), então os JSON não mudaram. Achado e corrigido: o mock de IA mandava "temperatura de serviço" para a
primeira propriedade com "temperatura" no nome (com 48, a fusão ou a mínima de serviço); agora desempata pela especificidade.
Testes que fixavam 15 propriedades passam a 48 com a contagem à mão explicada. +49 testes de backend
(`test_seed_demo_extended_props.py`); suíte 5239 (5233 passam, 6 pulam); 5241 depois do merge com D-187 e D-190. Sem migração; frontend sem mudança. Rules, `docs/13`, `docs/15`, workflow e `CLAUDE.md` curto
atualizados para o `semear_demo` aditivo.

## Sessão 145 — 30/10/26 — Barras, Radar e Paralelas sem limite de materiais (D-187)

**O que mudou.** Saíram os tetos de legibilidade (barras 12, radar 8, paralelas 30) e o teto de 60 do comparador: as três figuras desenham a seleção inteira,
como o mapa de calor. Acima de 30 materiais mudam de forma (SVG enxuto, linhas finas e translúcidas, rolagem, destaque ao passar o mouse ou focar, legenda
rolável com "Ocultar/Mostrar todos"). O teto da API passou de 60 para 5000 (válvula de segurança). Links com ids usam faixas (`1-679`). Tabela em blocos de 100 linhas.
Medido em Chromium headless (200 / 600 materiais x 15 propriedades): barras 174 / 428 ms, radar 191 / 289 ms, paralelas 175 / 350 ms; mapa de calor com
arrasto do mouse de 367 para 18 ms por movimento (grade memorizada). Testes: frontend 1562 (+21), backend +1; a suíte inteira de `app/tests` não foi rodada aqui.

## Sessão 144 — 30/10/26 — Seleção com o funil ao lado e "Executar seleção ▾" (D-186)

**O que mudou.** As etapas de entrada da Seleção ganharam o painel de apoio M3 com o funil de candidatos ao vivo (`LiveFunnel`, mesma prévia do
servidor que o contador já usava); com objetivo, o Executar vira botão dividido com "Executar só os limites". `FunnelRow` passa a ser
compartilhado com `ResultsView`. Achado e corrigido: a seta do `SplitButton` perdia a cor no hover e aberta. Numeração: o #211 deu D-185/Sessão 143 ao
catálogo demo do TCC, e a lista e detalhe fica com D-184/Sessão 142, o número com que entrou no #209. +5 de frontend (3 na Seleção, 2 no `SplitButton`); suíte: 1541
passam; E2E `golden-path` e `larguras` passam. No Chromium a 1440 px o funil fica ao lado sem rolagem horizontal; a 390 px desce para baixo da
etapa. Sem backend nem migração.

## Sessão 143 — 30/10/26 — Catálogo demo ampliado do TCC: 593 materiais fictícios (D-185)

**O pedido.** Integrar ao seed demo os nove lotes validados pelo QA (593 materiais, todos demonstrativos) para a apresentação do
TCC, com as decisões do coordenador: lista separada, fonte e qualidade do demo, subclasses novas convivendo, valores do QA finais.

**O que mudou.** Lotes em `apps/api/app/db/demo_catalog/L0*.json` (no `package-data`); o pacote tem `validate_lot`/`validate_lots`
(regras do QA, puras) e `load_lots` (falha alto). `seed_extended` carrega `TCC_DEMO_MATERIALS` e chama
`seed_demo_catalog_expansion()` no `main()`: materiais pelo escritor dos 70 (que ganhou `specs`), designação e composição pelo escritor
único, curvas com o `curve_hint` do lote (`build_curve_specs(names=…, hints=…)`, leitura das âncoras em lote) e processos só nos ids
novos. A busca do seed por nome (em `seed()` e `seed_extended_materials`) passou a considerar só material `is_demo` sem dono: antes, um
material real com o mesmo nome fazia o demo ser pulado em silêncio, e dois davam `MultipleResultsFound`. `clear_demo` não mudou: já
apaga os 593 por `is_demo`.

**Medido.** Log da primeira execução: 593 materiais, 1249 designações, 3276 linhas de composição, 1779 curvas, 3032 vínculos de
processo; segunda execução, tudo 0. `alembic upgrade head` + `app.db.seed` + `app.db.seed_extended` num banco limpo fora do repo:
`seed_extended` em ~11 s (SQLite) e ~21 s (PostgreSQL 16 local), ~5.400 comandos SQL; `clear_demo` apaga os 678 `is_demo` em ~1,5 s.

**Testes.** +27 de backend (`test_demo_catalog_tcc.py`): os nove lotes passam no validador e cada regra recusa uma cópia mutada;
unicidade de nome e de designação entre lotes e contra o demo atual; carga completa (593 `is_demo`, unidade canônica e conversão
conferidas por `app/calculations/units.py`, ausente com numéricos nulos e nunca 0, escoamento ≤ tração, 3 curvas cada, processos);
idempotência; `clear_demo` sem órfão; forma da curva pelo `curve_hint`; processos só nos novos; e os dois defeitos da busca por nome,
que falham na `main` (demo pulado; `MultipleResultsFound`). Suíte inteira: 5190 coletados (5184 passam, 6 pulam). Sem migração.
**Nada roda em produção**; semear o catálogo ampliado lá é decisão do autor (D-185, "Produção"). Pós-merge: Deploy da API não é
necessário (a API não importa o seed), mas é inócuo pela regra do `deploy-pos-merge`.

---

## Sessão 142 — 30/10/26 — Catálogo em lista e detalhe (D-184)

**O que mudou.** Em bloco largo o nome do material abre a ficha ao lado (`MaterialPreview`, os mesmos cartões de propriedade da página), a tabela
fica compacta, e a barra dos marcados flutua no rodapé (barra de ferramentas M3). Estreito ou com modificador, o link navega como antes. +5 de
frontend (4 no catálogo, 1 em `format.test.ts`); suíte: 1536 passam; contraste sem falha. No Chromium a 1440 px: ficha ao lado sem rolagem
horizontal, barra flutuante centralizada; a 390 px o nome navega. Achado e corrigido: o traço depois de valor adimensional na ficha. Sem backend nem migração.

## Sessão 139 — 30/10/26 — Contagem de testes medida, em uma linha só

Sem decisão nova. `docs/PROJECT_CONTEXT.md` tinha 13 linhas "**Testes: ...**"
empilhadas (cada PR paralelo acrescentou a sua), com números divergentes,
vindas de somas de changelogs. Ficou uma só, com a medição sobre a `main`
(`c1b5f95`): backend 5163 coletados, 5157 passam e 6 pulam; frontend 1497
testes em 136 arquivos. O `README.md` citava 4079 e 797; corrigido. Só
documentação: nenhum código, migração ou seed.

---

## Sessão 136 — 29/10/26 — Vetorial recusa valor negativo; models alinhados às migrações; testes de migração de qualquer diretório (D-178)

**O pedido.** Achados A2 e B6 da auditoria, e um teste que só passava rodado de `apps/api`.

**O que mudou.** `domain/ranking.normalize_column` em VECTOR levanta `ValidationError` (`VECTOR_NEGATIVE_VALUES`) se a coluna tem valor negativo (antes: escore 1,447 e normalizado 1,707). `models/subscription.py` declara `UNIQUE(user_id)` mais o índice não único `ix_subscription_user_id`; `models/battery_chemistry.py` declara `slug` com `unique=True, index=True`: `alembic check` após `upgrade head` não acusa diferença, sem migração. Os 15 testes que montam `Config` do Alembic fixam `script_location` a partir de `__file__`.

**Testes.** +6 de backend (`test_ranking.py`: recusa em MIN e MAX, ranking com índice negativo recusado e min-max em [0, 1], ausente segue excluído; `test_models_match_migrations.py`: `upgrade head` + `alembic check`). Suíte inteira: 5128 (5122 passam, 6 pulam). Sem migração e sem seed. Pós-merge: **Deploy da API**.

## Sessão 123 — 21/10/26 — Nível de profundidade nos seletores de estágios, comparador e Find Similar (D-165)

**O pedido.** Resíduo PD-a do D-127: só a ficha e os eixos do mapa respeitavam o nível.

**O que mudou.** `StageList` recebe `depthLevel` e filtra as propriedades por `optionsAtLevel`, mantendo as que um estágio já nomeia (`usedPropertySlugs`, inclusive grupos aninhados e eixos de gráfico). O comparador filtra os chips de propriedade mantendo os já escolhidos; o Find Similar, a base de busca, mantendo a base atual. Estágios e comparador ganham o `DepthLevelPicker`; o Find Similar usa o da ficha e escreve a contagem. Textos em `lib/i18n-depth-selectors.ts`. O nível segue só na URL e só na apresentação.

**Atenção ao mesclar.** Toca `SimilarPanel.tsx` (lista da base), que o #182 também edita.
## Sessão 122 — 21/10/26 — Copiar tabela no comparador, no funil e na ficha (D-164)

**O pedido.** Resíduo FL-d do D-122: só o ranking tinha "Copiar tabela".

**O que mudou.** `lib/copyTables.ts` monta o TSV de cada tabela com as mesmas funções de formatação da tela (`comparisonTsv`, `funnelTsv`, `sheetTsv`) e reaproveita `toTsv`/`copyText` e o `CopyTableButton` (que ganhou `ariaLabel`, para nomear qual tabela). Ausência vira a palavra "Ausente"; contagem que não se aplica, "Não se aplica"; fonte não registrada, "Sem fonte registrada". Nunca célula vazia nem zero. Textos em `lib/i18n-copy-tables.ts`.

**Resíduos.** Estágios do funil, colunas calculadas e as outras tabelas da ficha.
## Sessão 121 — 21/10/26 — Comparador: o link leva limiar e índices (D-163)

**O pedido.** Resíduo do D-153: o limiar só vivia na URL se fosse digitado nela, e os índices digitados só viviam na página.

**O que mudou.** `lib/compare-link.ts` lê e escreve `materiais`, `referencia`, `limiar`, `calculadas` (slugs) e `indice` (repetido; uma expressão pode ter vírgula). A página escreve o endereço a cada mudança e traz um "Copiar link". Expressão que chega no link passa pelo mesmo validador de `POST /api/selection/index` antes de entrar no pedido (a tabela espera a resposta); recusada, fica de fora com a mensagem do servidor, escrita. Slug de catálogo que não existe mais é dito. Nada vai para o navegador.

**Resíduos.** Propriedades e normalização fora do link; comparação salva com nome exige backend e decisão do autor.
## Sessão 115b — 21/10/26 — Tolerância por propriedade no Find Similar (D-158)

**O que mudou.** Fecha o resíduo do D-155. `SimilarRequest` aceita `tolerances` (slug → percentual, 0 < x ≤ 100, finito), que passa por
cima de `tolerance_pct` só naquela propriedade; propriedade sem nenhuma das duas fica sem faixa. A validação está no schema com mensagem
em pt-BR simples (chave fora da busca, valor fora do intervalo, não número: 422). `domain/nearness.py` ganhou `resolve_tolerances` e
`tolerance_by_property`; faixa, pontas, escala de razão e ausência seguem o D-155. Cada banda volta com o `tolerance_pct` com que foi
desenhada. No painel, campo "Tolerância de X (± %)" em cada linha dos ajustes, com vírgula e erro escrito, `sim_tolerancia_prop` na URL,
percentual em cada faixa e no cabeçalho da tabela de origem, e "Sem tolerância pedida" escrito para quem não tem faixa.

**Por quê.** Sem nenhuma tolerância a resposta e a requisição são as de antes, chave por chave. Ausência continua excluindo antes de qualquer
faixa.

**Testes.** +21 de backend (`test_nearness_tolerance_per_property.py`: nada muda sem as duas, sobreposição só na propriedade, global escrita
por propriedade igual ao D-155, propriedade sem faixa conta inteira, escala sem zero real, ausência, faixa mais larga nunca afasta, ordem da
base, chave fora da busca, valor inválido; `test_similarity_tolerances_api.py`: resposta idêntica com mapa vazio, sobreposição, só por
propriedade, unidade de leitura, 422 em pt-BR para chave, valor e tipo) e +7 de frontend (requisição só com a base, vírgula na URL, erro
escrito sem buscar, faixas com percentual e tabela com axe; leitura e escrita da URL). Sem migração. Pós-merge: **Deploy da API**.

## Sessão 141 — 30/10/26 — Molas expressivas e componentes do M3 Expressive (D-183)

**O que mudou.** Tokens das 12 molas do M3 (conversão oficial para web) e o esquema expressivo nos semânticos `--motion-*`; grupo de botões conectado
(vale para todo `ButtonGroup`); `SplitButton`, `LoadingIndicator` e `FabMenu` em `components/ui`, com espécime em `/app/estilo`. +15 de frontend
(`components/ui/expressive.test.tsx`, com axe no menu aberto); suíte: 1531 passam; verificador de contraste sem falha. Conferido no Chromium com
`getAnimations()`; achado e corrigido o seletor de tema da barra escura. Sem backend nem migração.

## Sessão 140 — 30/10/26 — Rumo do M3 Expressive e base dos layouts adaptativos (D-181, D-182)

**O pedido.** Depois da revisão de design contra o m3.material.io, o autor decidiu: barra escura fica, a pessoa escolhe a cor do app, movimento
expressivo. E pediu para começar pela base dos layouts adaptativos.
**O que mudou.** Breakpoints M3 (`lib/design/breakpoints.ts`), `useWindowClass`, `PaneScaffold` (lista e detalhe, painel de apoio) com container
queries, espécime em `/app/estilo`. Nenhuma tela de uso mudou. +19 de frontend (breakpoints, hook, scaffold com axe) e +2 E2E (`e2e/paineis.spec.ts`).
Suíte de frontend: 1516 passam. Verificador de contraste: 16 rotas, nenhuma abaixo de 4,5:1. Sem backend nem migração.

## Sessão 138 — 29/10/26 — Frontend da auditoria C: respostas obsoletas, estado do mapa, download, tokens e protótipo (D-180)

**O pedido.** Corrigir C1 a C5 da auditoria do frontend.

**O que mudou.** `StageList` (caixa do Chart Stage) descarta a conversão que não é a última ou cujos eixos mudaram; `decodeMapState` valida e descarta campo inválido; `CaeExportDialog` e `EcoExportMenu` usam `downloadBlob` (revogação atrasada); `PhaseBars` e `HighlightText` usam tokens `warning`; `similarSettings` usa `Map` e a Seleção usa `Object.hasOwn` para `?etapa=`.

**Testes.** 3 em `StageList.test.tsx` (promessas controladas: eixo trocado, respostas fora de ordem, limpar antes da resposta), 1 em `url-state.test.tsx`, 1 em cada teste de exportação, 1 de varredura de paleta crua, 1 em `similarSettings.test.ts`, 1 em `selecao.test.tsx`; todos falham sem a correção. Suíte do frontend: 1497 passam. Só frontend; sem migração. Pós-merge: nada a disparar.
Numeração: Sessão 138 e D-180.
## Sessão 135 — 29/10/26 — Upload com limite de descompressão e exportação sem caractere ilegal em XML (D-177)

**O pedido.** Auditoria B, achados B1 (alto) e B3 (médio).

**O que mudou.** `app/domain/zip_guard.py` (novo): entradas, tamanho por parte, total e razão de compressão conferidos antes do parser, pelos tamanhos declarados e pelos bytes contados; chamado em `knowledge/readers._read_docx` (DOCX do Caderno) e `importers/readers.read_xlsx` (XLSX do importador). `app/exporters/xml_text.py` (novo): `xml_legal`/`xml_legal_report`, usados em `cells.safe_text` (antes do apóstrofo), no nome da aba do XLSX e na entrada de `to_docx`, `to_pptx` e `to_html`. Docs: `09-camada-ia.md`, `06-importacao.md`, `10-relatorios.md`, `TODO.md` (resíduos).

**Testes.** +17 de backend em `test_upload_export_hardening.py` (bomba DOCX de <200 KB recusada sem chegar ao python-docx, razão sozinha, XLSX-bomba sem chegar ao openpyxl, DOCX e XLSX legítimos aceitos, entradas/parte/total, cabeçalho mentiroso, não-zip; CSV/XLSX/DOCX/PPTX/HTML com controle, apóstrofo preservado, negativo numérico; as três rotas que davam 500). Na main, 11 dos 17 falham; na branch, todos passam. Suíte inteira medida na branch: 5140 testes de backend (5134 passam e 6 pulam sem `POSTGRES_TEST_URL`). Numeração: Sessão 135 e D-177 (134 e D-176 ficam para outro PR). Só backend; sem migração nem seed. Pós-merge: **Deploy da API**.
## Sessão 134 — 29/10/26 — Importador: commit único, leitura com limite e portão de curador (D-176)

**O pedido.** Achados A1, B2 e B5 da auditoria e o resíduo `var/` que um teste deixava na raiz.

**O que mudou.** `commit` reivindica o job com UPDATE condicional `VALIDADO → IMPORTADO` (`ImportRepository.claim_status`); a segunda chamada recebe 409 e não cria material. Leitores de CSV/XLSX param na primeira linha além do limite (`_collect_rows`), SQLite usa `LIMIT`, teto de 300 colunas e de 100 MB descompactados no XLSX. `POST /import-templates`, `GET /imports` e `GET /imports/{id}/report` exigem curador. Fixture `autouse` põe os uploads dos testes no `tmp_path`; `/var/` no `.gitignore`.
+11 testes de backend em `app/tests/test_import_hardening.py` (7 falham na main). Sem migração nem seed. Pós-merge: **Deploy da API**.
Numeração: Sessão 134 e D-176.
## Sessão 137 — 29/10/26 — Cota diária de IA também fora dos Cadernos (D-179)

**O pedido.** Achado B4 da auditoria: `/ai/interpret`, `/ai/explain` e a narrativa do laudo gastavam a chave gratuita do Gemini sem cota, e um usuário esgotava a cota de todos os Cadernos.

**O que mudou.** `AIService._spending` reserva uma unidade no mesmo `AIUsage.requests` dos Cadernos (`NotebookRepository.reserve`, atômico) antes de chamar o provedor e a devolve se o provedor falhar; teto `AI_DAILY_REQUESTS` (padrão 100) em `config.py` e `apps/api/.env.example`. `mock` não conta. Esgotado: 429 em português simples; o laudo sai sem a narrativa, com a razão na nota (`export_service._narrative`). Nada muda na tela (D-138). `docs/09-camada-ia.md` atualizado.

**Testes.** +7 de backend (`test_ai_quota.py`: dentro da cota passa e conta; no limite 429 sem chamar o provedor; `explain` no mesmo contador; laudo sem narrativa; contadores não vazam entre usuários; `mock` não conta; falha do provedor devolve a unidade). 5 deles falham na main. Contagem medida na branch: 5130 testes de backend coletados, suíte inteira verde (6 pulam sem `POSTGRES_TEST_URL`). Só backend; sem migração nem seed. Pós-merge: **Deploy da API**.

## Sessão 133 — 27/10/26 — O valor lido da curva vai no endereço (D-175)

**O pedido.** Resíduo TM4-b-res do D-157: o valor lido no leitor da ficha não ia para a URL.

**O que mudou.** `MaterialCurves` ganha `curva_valor` e `curva_valor_un` (`CURVE_PARAMS.at`/`atUnit`); `CurveValueReader` recebe `link` (o que o endereço trazia ao abrir) e `onApplied` (o que escrever), passa de `useMutation` a `useQuery` com a leitura como chave, abre com o campo preenchido e a leitura feita, e recusa por escrito valor que não é número ou unidade que o eixo não aceita (nada é lido em outra unidade; o valor sai do endereço). Trocar ou excluir a curva tira o valor. Textos novos em `lib/i18n-ficha.ts` (`linkInvalidAt`, `linkInvalidUnit`).
+13 de frontend (8 em `CurveValueReader.test.tsx`, 5 em `MaterialCurvesValueUrl.test.tsx`, com axe no estado de erro do link). Suíte inteira: 1452 passam (1439 na main com o Eco Audit exportável, mais 13). Só frontend; sem migração. Pós-merge: nada a disparar.
Numeração: Sessão 133 e D-175 (129 a 132 e D-171 a D-174 são de outros PRs).
## Sessão 132 — 27/10/26 — Comparador: o link leva propriedades e normalização (D-174)

**O pedido.** Resíduo CMP-link do D-163: a escolha de propriedades e a normalização não iam no link.

**O que mudou.** `lib/compare-link.ts` ganha `propriedades` e `normalizacao` (`parseProperties`, `parseNormalization`; `compareSearch` e `readCompareLink` as levam e as leem); `comparar/page.tsx` abre com as duas, escreve as propriedades sempre que há material (o padrão depende do catálogo de quem abre) e a normalização só quando não é a padrão, e espera o catálogo de propriedades antes de pedir a tabela. O que não vale (slug sem forma, excesso sobre 20, slug que o catálogo não tem mais, normalização desconhecida) aparece no aviso "O que o link trazia e ficou de fora" e sai do pedido e do endereço. `MAX_COMPARE_PROPERTIES` vai para `lib/compareLimits.ts`. Dica do "Copiar link" atualizada.
+13 de frontend (`compare-link.test.ts`, 7, e `comparar-propriedades.test.tsx`, 6, com axe); suíte inteira: 1452 passam (1439 na main com a Sessão 130 + 13). Só frontend; sem migração. Pós-merge: nada a disparar.
Numeração: Sessão 132 e D-174 (131 e D-173 são do PR de "Copiar tabela"; 129/130 e D-171/D-172 de outras faixas).

## Sessão 130 — 27/10/26 — Eco Audit exportável: por componente, por trecho e com a origem de cada número (D-172)

**O que mudou.** `POST /api/eco/exportar.{csv,xlsx,html,docx,pptx}` reexecuta o briefing no servidor e entrega o `Report` do Eco Audit: *Resumo*, *Fases do produto*, *Componentes*,
*Componentes por fase*, *Trechos de transporte*, *Premissas de uso* e *Proveniência* (fonte, qualidade, licença e `is_demo` de cada dado lido; dado não cadastrado vira linha
`ausente` com a razão). Ausência é a palavra `ausente`, pódio recusado é `recusado`, nenhuma linha leva `None`. Novos: `exporters/eco.py`, `services/eco_provenance.py`,
`ExportService.eco_report`; a rota mora em `routers/eco.py` (o `routers/exports.py` não foi tocado). `eco_audit.py` também não. Na tela, "Exportar ▾" (`MenuButton`) no resultado,
com carregando e erro; exporta o briefing que gerou o resultado exibido; o HTML é salvo, não aberto de um *blob*.

**Por quê.** O Eco Audit não exportava nada; o `TODO.md` pedia o detalhe por componente e por trecho. DOCX e PPTX saíram sem esforço: o `Report` já os cobre.

**Testes (medidos).** Backend 5122 coletados (5116 passam e 6 pulam sem `POSTGRES_TEST_URL`), +19 em `test_eco_export.py`: seções e unidades, os números do arquivo contra `/auditar`,
uma linha por componente e por trecho, proveniência com fonte, qualidade, licença e `is_demo`, ausência escrita nos três formatos, injeção de fórmula (`=`, `@`, `+`) em CSV e
XLSX, nome de material do catálogo hostil, `<script>` escapado no HTML (e `=` literal ali, sem apóstrofo), DOCX e PPTX como pacotes válidos, formato recusado, forma de peça única,
determinismo. Frontend 1439 passam, +7 (`EcoExportMenu.test.tsx`: cinco formatos num menu só, axe aberto e fechado, desabilitado antes de rodar, baixa e salva, carregando que
bloqueia o segundo clique, erro escrito e nova tentativa; `eco.test.tsx`: o menu exporta o briefing que rodou). `ruff`, `black`, `tsc`, `eslint` (0 erros) e `vitest` verdes. Sem migração
e sem seed. Pós-merge: **Deploy da API**.

## Sessão 129 — 27/10/26 — Diálogo CAE: formatos térmicos e elastoplásticos, com curva e série (D-171)

**O que mudou.** O diálogo "Cartão de material para CAE…" passa de 5 para 11 formatos (elástico, térmico, elastoplástico; TM5-b2 e o resíduo do TM5-d). Backend:
`GET /api/exports/cae/formatos` (aditivo, só leitura) devolve por formato chave, rótulo, `plastic`, `required` e `plastic_max_points`, do mesmo registro de onde a recusa
422 lê; o front não copia exigências. Frontend: nos `*-plastic`, o diálogo pede a curva tensão–deformação do material (nunca a primeira por padrão) e, com mais de uma
série, a série (rótulo e parâmetro em pt-BR); sem curva tensão–deformação escreve que o material não tem e não oferece o arquivo; carregando e erro de cada leitura
têm estado escrito e "Tentar novamente"; a 422 do servidor continua aparecendo com a frase dele. Textos em `lib/i18n-cae.ts`.
**Testes (medidos):** backend 5104 (5098 passam, 6 pulam sem PostgreSQL; +1 em `test_cae_export_api.py`); frontend 1448 (+20 em `CaeExportDialog.test.tsx`, com axe nos
estados térmico, elastoplástico, sem curva, carregando e erro). Sem migração nem seed. Pós-merge: **Deploy da API**, sem migração nem seed.
**Achado que não virou código.** O diálogo aberto dentro da ficha lia `listCaeFormats` ao renderizar fechado e quebrava a auditoria de acessibilidade das rotas, que
substitui `@/lib/api`; os leitores são resolvidos só quando a consulta roda. Para rodar a suíte do backend fora de `apps/api`, os testes de migração precisam do diretório
de trabalho em `apps/api` (caminho `alembic` relativo).
## Sessão 131 — 27/10/26 — Copiar tabela nas tabelas que faltavam (D-173)

**O pedido.** Resíduo FL-d-res do D-164: a tabela de estágios do funil, as colunas calculadas do comparador e a composição e as designações da ficha não tinham "Copiar tabela".

**O que mudou.** `stagesTsv`, `computedTsv`, `compositionTsv` e `designationsTsv` em `lib/copyTables.ts`, com os mesmos formatadores das telas; o `CopyTableButton` entra em `ResultsView` (estágios), `ComputedTable`, `CompositionTable` e `DesignationTable`, cada um com `ariaLabel` próprio (`lib/i18n-copy-tables.ts`). Ausência escrita ("Ausente", "Indefinido: motivo", "Sem localização na fonte", "Não restrita pela fonte"), nunca célula vazia nem zero; cabeçalho de coluna calculada começa por "Calculada:".
+7 de frontend (`components/copy-tables-rest.test.tsx`, 6, e um em `selection.test.tsx`, todos com axe onde há tela); suíte inteira: 1446 passam (medida após mesclar a main com a Sessão 130). Só frontend; sem migração. Pós-merge: nada a disparar.
Numeração: Sessão 131 e D-173 (127 a 130 e D-169 a D-172 estavam ocupadas por outros trabalhos).

## Sessão 128 — 27/10/26 — Vistoria das interações: a busca global presa na barra (D-170)

**O que mudou.** Capturas a 375 px (claro e escuro) de início, busca, atalhos, menu, faixa sem conexão, catálogo e ficha acharam um defeito: a busca global abria dentro da
barra de topo (`backdrop-filter` vira bloco de contenção do `fixed`). `SearchDialog` agora vai para o `body`; cada tela da lista leva o ícone da barra lateral.
+2 de frontend (`globalSearch.test.tsx`, ambos falham sem a correção); suíte do layout: 43 passam. Sem backend nem migração.
**Visto e sem defeito:** menu lateral, lista de atalhos, faixa sem conexão, catálogo. **Observação:** texto de exemplo do campo de busca do catálogo cortado a 375 px.
Para rodar o E2E nesta máquina foi preciso um venv da API (o `cryptography` do sistema panica no Python 3.11).

## Sessão 127 — 27/10/26 — Atalhos de teclado e folha de ajuda (D-169)

**O que mudou.** `KeyboardShortcuts` no layout do app: "g" + letra navega, "?" abre a lista, com interruptor para desligar os atalhos de uma tecla (WCAG 2.1.4).
`lib/shortcuts.ts` guarda a tabela e a preferência. +8 de frontend (`components/layout/shortcuts.test.tsx`, com axe na lista); suíte inteira: 1430 passam.
Sem backend nem migração.

## Sessão 126 — 27/10/26 — Estado sem conexão (D-168)

**O que mudou.** Faixa `OfflineBanner` abaixo da busca enquanto o navegador está offline, com o link para as fichas já abertas; `ErrorState` sem título próprio
diz "Sem conexão" em vez de "Algo não funcionou"; hook `useOnline`. +6 de frontend (`components/layout/offline.test.tsx`); suíte inteira: 1419 passam.
Sem backend nem migração; o service worker não mudou.

## Sessão 125 — 27/10/26 — Grandeza adimensional sem traço (D-167)

**O que mudou.** `dimensionName` (palavra "adimensional") na proveniência do índice e na validação da expressão da Seleção; `ComputedSection` deixa de
escrever `[—]` ao lado do nome da coluna. +3 de frontend (2 em `format.test.ts`, 1 em `compare-threshold.test.tsx`, que falha sem a correção).
**Achado que não virou código.** O "0.85" de Baterias é o `<input type="number">` seguindo a localidade do navegador. Sem backend nem migração.

## Sessão 124 — 21/10/26 — Rótulo do eixo das colunas em duas linhas (D-166)

**O que mudou.** `wrapLabel` em `components/charts/figureKit.ts` e `HorizontalBars` (orientação vertical): o rótulo de uma coluna que não cabe
quebra no último espaço que cabe, em vez de ser cortado com reticências. "Não registrado" deixa de sair "Não regist…" no Painel.
`X_LABELS` sobe de 30 para 36 px.

**Testes.** +4 de frontend (`wrapLabel`). Sem backend nem migração.

## Sessão 115 — 21/10/26 — Fichas offline verificadas de ponta a ponta (D-152)

**O que mudou.** Só documentação: o D-152 registra a verificação que faltava (build de produção, service worker ativo, rede derrubada no
Chromium) e uma observação sobre rota já visitada, que sem rede pode abrir o app com "Algo não funcionou" e nenhum dado de material.
Nenhum código mudou, nem o service worker. Sem testes novos, backend ou migração.


## Sessão 112 — 21/10/26 — Estouro de tempo intermitente nos testes do frontend

**O pedido.** Testes de `routes.a11y.test.tsx` e de `selecao` passavam isolados e estouravam os 5 s do vitest quando outro processo pesado (as faixas em paralelo, o pytest) dividia a CPU.

**A causa.** Reproduzida rodando o vitest inteiro ao lado de oito laços de CPU em 4 núcleos: 2 a 28 falhas, sempre nos mesmos arquivos. Medido com perfil de CPU, o tempo não estava em import nem em renderização: estava em jsdom calculando estilo, nó a nó. Dois consumidores. (1) Os `getByShadowRole`/`ByShadowText` herdados do tempo do `@material/web`: desde a D-80 nenhum componente cria shadow root, mas a biblioteca ainda percorre e serializa a árvore inteira e repete a consulta por raiz, 40 a 60% do tempo dos testes do assistente de Seleção. (2) O axe sobre as páginas mais densas (`/estilo`, painel, ficha, Estúdio): 1 a 2 s num computador ocioso, trabalho legítimo e sem atalho.

**O que mudou.** Só infraestrutura de teste, nenhuma asserção e nenhum teste tocado. `vitest.config.ts` aponta `shadow-dom-testing-library` para `lib/testing/lightDomQueries.ts`, que resolve cada `*ByShadow*` na consulta equivalente do DOM comum (o que ela já resolvia, sem a travessia): o teste mais lento de Seleção caiu de 2,8 s para 1,4 s. `lib/testing/loadedRunner.ts` dá `testTimeout` de 30 s e `asyncUtilTimeout` de 5 s por arquivo, e só `routes.a11y`, `selecao`, `estudio`, `cadernos`, `charts` e `layout` pedem; o padrão global continua 5 s, nada é pulado. Sob a mesma carga pesada a suíte passou de 28 falhas para 1 (um arquivo ainda sem a folga, `layout`, que a recebeu em seguida). Sem decisão nova, sem backend, sem migração, sem seed; contagem de testes inalterada (1325). Pós-merge: só o frontend publica sozinho; nada a disparar.

**Risco conhecido.** Um componente futuro com shadow root não seria achado por `*ByShadow*` nos testes; a nota em `lightDomQueries.ts` diz como tirar o alias para os arquivos que precisarem.

## Sessão 120 — 21/10/26 — CSV/XLSX do diff entre versões com paginação (D-162)

**O que mudou.** Resíduo do TM7-d: a exportação do diff (`/api/exports/catalogo/releases/{base}/diff/{alvo}.{csv,xlsx}`) aceita `pagina` e `por_pagina`. Sem nenhum dos dois, o arquivo é o diff inteiro, como antes. Com qualquer um, traz uma página dos registros (já filtrados) e só as alterações de campo desses registros; o título ganha "(página N de M)" e o resumo escreve a faixa de registros. `paginate` ganhou um teto próprio para arquivo (5000; padrão 1000) sem mexer no da tela (200). A recusa de comparar versões de catálogos diferentes continua valendo antes da página.

**Testes.** +13 de backend em `test_catalog_releases_api.py`: as páginas particionam o arquivo inteiro (nada perdido nem repetido), totais do resumo do diff inteiro, só um dos parâmetros, filtros, XLSX com fórmula neutralizada e número mantido, página/tamanho fora da faixa (400 escrito), página única vazia, recusa de catálogos diferentes e teto da tela intacto. Sem migração nem seed. Pós-merge: **Deploy da API**.
## Sessão 119 — 21/10/26 — Exportação de curva na unidade do parâmetro (TM4-e)

**O que mudou.** Resíduo do TM4-e: `GET /api/exports/materiais/{id}/curvas/{curva}.{csv,xlsx}` aceita `?unidade_parametro=` e passa a unidade ao mesmo `draw_curve` da tela, então a conversão é a de `units.py` e as recusas são as mesmas (400 para unidade que a grandeza não admite e para curva sem família). O cabeçalho `Parâmetro (unidade)` e a linha "Família de curvas" nomeiam a unidade lida; as colunas "original" seguem como a fonte escreveu. Sem decisão nova (D-110 já cobria a tela).

**Testes.** +8 de backend em `test_curves_api.py`: conversão a K e °F em CSV e XLSX (parâmetro numérico, negativo incluso), unidade original intacta, texto de série hostil (`=`, `@`) neutralizado, recusas 400 em CSV e XLSX, curva sem família com ausência escrita. Sem migração nem seed. Pós-merge: **Deploy da API**.
## Sessão 118 — 21/10/26 — Nota do estudo nos relatórios e no laudo (D-161)

**O que mudou.** FL-b: a nota do estudo e as dos estágios (D-122) saem numa seção "Notas do autor" (`Onde | Nota`), logo depois de "Estágios", no relatório (CSV, XLSX, HTML, DOCX, PPTX) e no laudo (HTML, DOCX, PPTX). Cada formato escapa a nota do seu jeito (apóstrofo em planilha, `html.escape` no HTML). Sem nota, a seção diz que não há. O HTML preserva as quebras de linha da nota e o PPTX passou a quebrar tabelas pela altura impressa, para que uma nota de 2.000 caracteres não saia do slide.

**Testes.** +20 de backend (`test_exports_author_notes.py`): injeção de fórmula (`=`, `@`) e de marcação por formato, ausência, quebras de linha, estágio nomeado por posição/tipo/rótulo, laudo e quebra do PPTX. Sem migração nem seed. Pós-merge: **Deploy da API**.

## Sessão 114 — 21/10/26 — Ficha: propriedades ordinais, leitura de valor da curva e sentido da trajetória (D-157)

**O que mudou.** Só frontend, três resíduos do TODO. **ORD-a:** a ficha ganha a seção "Propriedades ordinais" (`MaterialOrdinals`, lê `GET /api/materials/{id}/ordinais`): por propriedade, a escala como o catálogo a guarda e o nível do material marcado por preenchimento, texto e `aria-current`, com fonte e qualidade; `ausente` e `sem_dado` saem escritos, com a linha "não é o pior nível da escala". **TM4-b-tela:** `CurveValueReader` sob a figura de uma curva-função envia o x (vírgula aceita) e a unidade ao `…/curvas/{curva}/valor`, nas unidades de leitura da figura, e escreve valor com unidade, faixa, "como a fonte escreveu", qualidade, fonte e a regra do servidor; série sem ponto declarado mostra a frase de ausência e o selo "Ausente". Em trajetória o formulário não aparece e a razão do D-118 ocupa o lugar. **TM4-i:** em curva `path`, setas ao longo da linha (`pathArrows.ts`), anel no primeiro ponto, losango no último, nota no rodapé, coluna "Ordem no caminho" e nome acessível; o exemplo de laço de histerese é um *fixture* (`hysteresisLoop`).

**Por quê.** As três rotas já existiam; faltava a tela. Cálculo, conversão e ausência continuam no servidor: a tela só pergunta e escreve.

**Testes.** +35 de frontend (ordinais: estados, escala fiel, ausências, axe; leitor: pedido com unidades, vírgula, número inválido, ausência, erro, trajetória, axe; gráfico: setas, anel, losango, tabela, sem efeito em função; setas; integração na ficha; texto de `PATH_AMBIGUOUS` igual ao do Python) e as duas fichas auditadas em `routes.a11y`. Sem backend, migração ou seed. Pós-merge: nada além do deploy automático do frontend. Resíduo: TM4-i-b (curva de histerese no catálogo, por docs/15).
## Sessão 111 — 21/10/26 — Conferência ao vivo das demais rotas: rótulo do cabeçalho e lista vazia dos Cadernos (D-156)

**O que mudou.** Segunda conferência no navegador, agora das 11 rotas que a primeira não cobriu (Mapas, Comparar, Painel, Eco, Custo,
Dimensionar, Baterias, Sintetizar, Processos, Glossário, Meus registros), a 375 e a 1280 px, nos dois temas: 44 capturas, nenhum erro de
console. Dois defeitos corrigidos: `labelForPath` em `lib/design/sections.ts` (usado pelo `PageHeader`) e o botão duplicado na lista vazia
de Cadernos.

**Testes.** +4 de frontend (`labelForPath`: seção própria, rotas sem matiz, volta ao início; um só "Criar caderno" na lista vazia e na cheia).
Sem backend nem migração.
## Sessão 113 — 21/10/26 — Resíduos TM7-e/f/g do diff entre versões, testados pela API

**O pedido.** Quitar `is_active` no diff (e), faixa de um lado só (f) e propriedade sem definição / grafia da unidade (g). O código já fazia (f) e (g)
desde a D-109, e (e) foi decidido ao contrário na [D-114](DECISIONS.md): `is_active` fica **fora** do diff, porque depois de uma promoção todo
registro da versão base está inativo. Implementar (e) como pedido desfaria essa decisão e marcaria o diff inteiro como alterado, então não foi feito.

**O que mudou.** Só testes e texto. `test_catalog_releases_api_residues.py` (+3, pelo endpoint real, com o importador): registro desligado continua
`inalterado` com os dois `is_active` no contrato; `kg/m^3` × `kg/m³` é `escrita_da_fonte` e a regra impressa cita a grafia; faixa que perdeu o ponto
representativo é `forma`, com o número ausente como `None`, nunca zero. O TODO tinha os três itens ainda abertos e `REGRAS_POR_AREA.md` ainda dizia
que `is_active` diferente é metadado; os dois foram corrigidos. Sem decisão nova, sem migração, sem seed. Pós-merge: nada obrigatório (só testes e docs).

## Sessão 110 — 20/10/26 — Tolerância "100% se dentro de ±x%" no Find Similar (D-155)

**O que mudou.** Fecha o resíduo do D-120. `SimilarRequest` aceita `tolerance_pct` opcional (0 < x ≤ 100, finito; inválido é 422).
`domain/nearness.py` desenha, por propriedade da base, a faixa referência ± x% sobre o valor canônico, com as pontas incluídas; quem
cai dentro tem parcela 0 naquela propriedade e aparece em `within_tolerance`, com `tolerance_matches` contando quantas casam. Fora da
faixa a diferença conta inteira. Só em escala de razão (`units.is_ratio_scale`); sem zero real a faixa não existe e isso vem escrito.
A resposta traz `tolerance_bands` na unidade de leitura (`?unidades=`), convertida pelo `display_units`. No painel de semelhantes,
campo "Tolerância (± %)" com vírgula (na URL como `sim_tolerancia`), marca "Dentro da faixa" em texto, resumo "x de N" por material e
uma tabela de origem com "Dentro/Fora da faixa" e "Sem faixa".

**Por quê.** Sem tolerância nada muda (contrato só ganhou campos opcionais). Ausência continua excluindo antes de qualquer faixa, então
um registro sem valor nunca fica "dentro".

**Testes.** +23 de backend (`test_nearness_tolerance.py`: pontas inclusivas, parcela 0, lado de fora inteiro, ausência, escala sem zero
real, faixa mais larga nunca afasta, determinismo, x inválido; API: contrato antigo intacto, contagem, unidade de leitura, 422) e +7 de
frontend (requisição com tolerância e unidade, vírgula na URL, erro escrito, faixa e tabela com axe; leitura da URL). Sem migração.
Pós-merge: **Deploy da API**.

## Sessão 107 — 20/10/26 — Fichas de material para leitura sem conexão (D-152)

**O que mudou.** `lib/offlineSheets.ts` (o retrato da ficha em texto, o armazenamento e o limite de 20), `useKeepOfflineSheet`
(chamado na ficha, uma linha), `public/offline.html` (lista as fichas lidas e mostra a escolhida com faixa fixa e a data em cada valor)
e `public/sw.js` (só o nome do cache, `msai-offline-v2`, e o comentário).

**Testes.** +26 de frontend (`offlineSheets.test.tsx`: o texto do valor igual ao da ficha, ausência, registro próprio recusado, limite,
dado corrompido, armazenamento cheio, o gancho; `lib/pwa/offlinePage.test.ts`: o script da página executado contra o armazenamento,
markup tratado como texto) e +1 de E2E (`e2e/offline.spec.ts`: abre uma ficha com conexão e depois `/offline.html`, que lista, abre e
mostra a data). Sem backend nem migração.

## Sessão 108 — 20/10/26 — Comparador: índice digitado e coluna calculada (D-153)

**O que mudou.** Fecha duas pendências da D-128. O comparador aceita um índice digitado (`CustomIndexForm`): a expressão passa pelo
validador da Seleção e só então vira coluna de `computed`; erro de expressão aparece sob o campo, em pt-BR, e a tabela não some.
A coluna calculada ganhou selo "Calculada" com ícone, nota do que é calculado, insumos, dispersão e selo de limiar próprios
(`ComputedColumnOut.spread_pct/spread_state/exceeds_threshold`; só quando a expressão não soma nem subtrai e os insumos têm zero
verdadeiro). As mensagens de sintaxe e de construção não permitida do avaliador deixaram de citar o inglês do Python.

**Testes.** +6 de backend (dispersão da coluna, soma sem dispersão, um valor só, mensagens em pt-BR, `is_multiplicative`, sintaxe) e
+19 de frontend (formulário, página, tabela calculada, axe). Sem migração nem seed. Pede o Deploy da API.

## Sessão 106 — 19/10/26 — Notas de família de materiais (D-151)

**O que mudou.** Lacuna do EduPack fechada no desenho do glossário (D-130b): cinco notas autorais, uma por família de
`seed.CLASSES`, em `apps/api/app/glossary/families.json` (o que a família é, por que se comporta assim, quando escolher, cuidados),
validadas por `app/domain/family_notes.py` (sem algarismo no texto, campo desconhecido recusado, slug único, cobertura do seed) e
servidas por `GET /api/familias/notas` e `/{slug}`. No frontend, `lib/familyNotes.ts`, `FamilyNote` dobrada sob a classe na ficha
do material, `GlossaryNav` e a página irmã `/app/glossario/familias` (também na suíte de larguras). Todas as notas são `rascunho`.

**Testes.** +44 de backend (`test_family_notes.py`) e +11 de frontend (componente, página e ficha, com axe). Sem migração nem
seed. Pede o Deploy da API.

## Sessão 105 — 19/10/26 — Linguagem simples nos textos do backend (D-150)

**O que mudou.** O glossário da D-140 chegou aos textos que a API devolve: rótulos e recusas do diff entre versões do catálogo
(`domain/release_diff.py`, `services/catalog_release_service.py`, incluindo os cabeçalhos da planilha), limites e classificação nas
mensagens de seleção, nas ressalvas e nos textos do assistente de IA (`ai/caveats.py`, `ai/guardrails.py`, `ai/mock.py`) e nas
exportações (`Limites e funil`, aviso de reprodutibilidade). A recusa de versão fictícia contra versão real continua, com o mesmo erro.

**Testes.** Nenhum novo; os que afirmavam o texto antigo foram atualizados. Sem migração nem seed. Pede o Deploy da API.

## Sessão 104 — 19/10/26 — Conferência ao vivo: transição e painéis dos Cadernos (D-149)

**O que mudou.** Primeira conferência no navegador (Chromium, backend e Next reais) das telas dos itens 1 a 9, a 375 e a 1280 px, nos
dois temas, com a animação da transição parada em cinco instantes. Três defeitos achados e corrigidos:
`ContainerTransition` (curva e alvo), `NotebookWorkspace` (largura mínima da conversa ao arrastar e Estúdio dobrado abaixo de `xl`).
Também `lib/testing/viewport.ts` (`useWideViewport`) para os testes dos Cadernos.

**Testes.** +3 de frontend (alvo da transição limitado à janela, Estúdio dobrado abaixo de `xl`, a conversa nunca abaixo do mínimo).
Sem backend nem migração.

## Sessão 103 — 19/10/26 — Transformação de contêiner: do cartão ou da linha para a ficha (D-148)

**O que mudou.** `lib/containerTransition.ts` (a origem: o retângulo do cartão clicado), `components/layout/ContainerTransition.tsx`
(a chegada: uma superfície vazia que cresce até a área de conteúdo e some), montado dentro de `RouteTransition`. Ligado nos cartões e
nas linhas do catálogo (→ ficha do material) e nos cartões de caderno (→ caderno).

**Testes.** +12 de frontend (origem uma vez, clique modificado ignorado, origem velha descartada, superfície, redução de movimento,
desmontagem no meio, StrictMode) e +2 de E2E (`e2e/transicao.spec.ts`: a superfície aparece ao abrir pela linha do catálogo e não
aparece sob redução de movimento). Sem backend nem migração. **Achado:** o efeito em desenvolvimento (StrictMode) consumia a origem
na primeira passada e desenhava nada na segunda; a origem agora fica numa `ref`.

## Sessão 102 — 19/10/26 — Playwright em quatro larguras (D-147)

**O que mudou.** `e2e/larguras.spec.ts`: 19 rotas sem id, cada uma a 375, 768, 1280 e 1920 px, com a regra
"a página não rola na horizontal" (REDESIGN §10) e uma captura por largura em `test-results/larguras/`.
`playwright.config.ts` aceita `E2E_CHROMIUM_PATH` para um Chromium instalado fora do cache do Playwright.
**Achado e corrigido:** em `/app/importar` a 768 px o `Stepper` ficava com 1022 px (o `<li>` flexível sem
`min-w-0` não deixava o resumo truncar); `components/ui/Stepper.tsx`.

**Testes.** +19 de E2E (rodados localmente: 19 passam depois da correção; antes, 1 falhava). Sem mudança nos
1236 de unidade, sem backend nem migração.

## Sessão 101 — 17/10/26 — Região aria-live global e foco no título da etapa (D-146)

**O que mudou.** `AnnouncerProvider`/`useAnnounce` (`components/ui/Announcer.tsx`), montado em `app/app/layout.tsx`;
no assistente da Seleção, escolher uma etapa leva o foco a um título só para leitor de tela ("Etapa 2 de 4: Objetivo")
e terminar a classificação é anunciado; `/app/processos` entra no Lighthouse.

**Testes.** +6 de frontend (região montada vazia, mesma frase duas vezes, fora do provedor, axe, foco por etapa,
anúncio do resultado). Sem backend nem migração. **Não entregue:** Playwright em quatro larguras.

## Sessão 100 — 17/10/26 — Gráfico de Ragone das baterias (D-145)
## Sessão 99 — 17/10/26 — Varredura de família do Synthesizer, backend (D-144)

**O que mudou.** `app/calculations/family_sweep.py` (`sweep_grid`, `sweep_family`: função pura que
roda `synthesize_sandwich`/`synthesize_composite` em cada ponto de uma grade explícita e avalia o
índice com `evaluate_index`), `POST /api/sintetizar/varredura` (sem gravar; pais e definições lidos
uma vez), schemas `SweepRequest`/`SweepOut` e o helper `_refuse_same_parent` compartilhado com a
prévia. `worst_quality` passa a ser público em `synthesis.py`. Espessura absoluta não se varre (não
muda ranking). D-141/D-142 e as Sessões 96/97 já estavam tomados; o D-143 é dos Cadernos e o Ragone fica com o D-145 (Sessão 100).

**Testes.** +57 de backend (`test_family_sweep.py`: grade por índice e extremos exatos, teto e piso,
extremos inválidos, determinismo, passo igual à síntese avulsa, painel sem resistência em `skipped`,
par de limites Reuss–Voigt, qualidade, pontas degeneradas do painel; `test_family_sweep_api.py`: nada
gravado, 422 de schema, 400 de domínio, isolamento). Backend em 4955 (4949 passam e 6 pulam sem
`POSTGRES_TEST_URL`). Sem migração. A tela (faixa V2) veio depois, abaixo.

**Tela (faixa V2).** `SweepSection` (`app/app/sintetizar/`) e `SweepChart` (`components/charts/`,
SVG próprio, tokens de cor): a seção reaproveita os pais e o tipo da receita, escolhe um índice do
catálogo e a grade; a linha quebra no passo sem índice, o par Reuss–Voigt é faixa e a tabela de
origem (D-31) lista também os passos sem índice com o motivo. Erros 400/404/422 em pt-BR. Tipos em
`packages/shared-types`, `sweepSynthesis` em `lib/api.ts`. +14 de frontend (axe, tabela, passo sem
índice, faixa, erros, estado vazio). Frontend em 1230. Pós-merge: só o frontend (Vercel).

## Sessão 98b — 17/10/26 — Gráfico de Ragone das baterias (D-143)

**O que mudou.** Backend: `ragone_iso_time_lines` e `ragone_bounds` em `calculations/battery.py`
(linhas E = P·t recortadas à caixa do gráfico), `BatteryService.ragone`, `GET /api/baterias/ragone`
e os esquemas `Ragone*` em `schemas/battery.py`. Frontend: `RagoneChart`
(`components/charts/`), aba "Ragone" em `app/app/baterias/page.tsx`, `getBatteryRagone` em
`lib/api.ts`, tipos em `packages/shared-types`; `logAxisTicks` e `titled` passaram a ser exportadas
de `AshbyMap.tsx`. Decisão tomada pelo assistente por delegação do autor.

**Testes.** +10 de backend (iso-tempo: E = P·t, reta de inclinação 1 em log–log, recorte à caixa,
determinismo, limites inválidos; API: pontos iguais ao catálogo, exclusão escrita) e +8 de frontend
(axe, nome acessível, eixos log, reta E = P·t, tabela de origem, exclusão escrita, estado vazio, aba na
página). Sem migração.
## Sessão 98 — 17/10/26 — Cadernos: menu de três pontos e painéis redimensionáveis (D-143)

**O que mudou.** `NotebookCard` (menu com Renomear no lugar e Excluir com Desfazer), `PanelResizer`
(separador acessível entre Fontes, Conversa e Estúdio, de `lg` para cima), `IconMoreVertical`,
textos em `ptBR.notebooks`, `/app/cadernos` no Lighthouse.

**Testes.** +4 de frontend (renomear, Esc, excluir com Desfazer, alça por teclado). Sem backend nem migração.

## Sessão 97 — 17/10/26 — App instalável: manifesto, ícone e página offline (D-142)

**O que mudou.** `app/manifest.ts`, `viewport.themeColor` no layout raiz, ícones provisórios (monograma
"MS") em `public/icons/`, `app/icon.svg` e `app/apple-icon.png`, `public/offline.html`, `public/sw.js`
(só responde navegação que falha, com a página offline) e `RegisterServiceWorker` (só em produção).

**Testes.** +13 de frontend (`lib/pwa/pwa.test.tsx`: manifesto, ícones existentes, página offline
sem recurso externo, o worker contra um escopo simulado, registro). Sem backend nem migração.

## Sessão 96 — 17/10/26 — Transição entre telas: esmaecer (D-141)

**O que mudou.** `RouteTransition` (esmaece a tela nova, só opacidade, desligado sob
`prefers-reduced-motion`) em `app/app/layout.tsx` e a classe `.m3-route-enter` em `globals.css`.

**Testes.** +4 de frontend (`RouteTransition.test.tsx`: classe, tela nova reconstrói, mesmo caminho
mantém, só opacidade e redução de movimento). Sem backend nem migração.

## Sessão 95 — 17/10/26 — Linguagem simples na interface (D-140)

**O que mudou.** Glossário de troca aplicado só dentro de textos de tela: restrição → limite,
ranking → classificação, release → versão, template → modelo, trade-offs → equilíbrio entre critérios,
backend → servidor, link → endereço, heatmap → mapa de calor, zoom → ampliar (glossário também no
topo de `lib/i18n.ts`). Concordância de gênero revisada (artigos e adjetivos). Parte da branch da
D-138 (faixa B), que edita o mesmo `i18n.ts`.

**Testes.** Texto esperado atualizado em `selecao.test.tsx`, `releaseDiff.test.ts` e nas specs E2E
(`golden-path`, `cadernos`). Sem backend nem migração. Pendência: rótulos "release" vindos da API.
## Sessão 94 — 17/10/26 — Seleção: rascunho salvo no navegador (D-139)

**O que mudou.** `lib/selectionDraft.ts` (leitura, escrita e validação do rascunho, por conta) e o
assistente de `/app/selecao`: grava o estado 800 ms depois da última alteração, mostra "Rascunho
salvo neste navegador.", oferece Continuar/Descartar ao reabrir e grava na hora em `pagehide`.
Salvar o estudo apaga o rascunho. `ConstraintEditor` ganhou `reserveEditorIds`.

**Testes.** +18 de frontend (`selectionDraft.test.ts`, 11, e sete casos em `selecao.test.tsx`:
gravação por conta, intocado não grava, Continuar, Descartar, outra conta, rascunho em espera,
apagar ao salvar). Sem backend nem migração.

## Sessão 93 — 17/10/26 — Sai o aviso de dado demonstrativo e de limite de uso (D-138)

**O que mudou (faixa C, só documentação e regras).** Registrada a decisão do autor de retirar
todo aviso de "dado demonstrativo" e de "limite de uso" (tela, exportações, IA, landing) e de
simplificar a linguagem da interface. Revogados o item 6 do `CLAUDE.md` (aviso) e o compromisso
de que todo arquivo exportado carregue o aviso de limitação (`docs/CLAUDE.md` §1.8,
`.claude/rules/backend-ai-exporters.md`). Ajustados `10-relatorios`, `11-usabilidade`,
`15-dados-demonstrativos`, `REGRAS_POR_AREA`, `PROJECT_CONTEXT`, README, `sample-data/README.md`,
`09-camada-ia`, `13-deploy`, `14-plataforma-selecao` e dois agentes de `.claude/agents/`. A
regra de criar e apagar seed (`docs/15`) e o marcador `is_demo`/`clear_demo` ficam.

**Numeração.** O plano reservava D-131 e Sessão 85, mas ambos já existiam em `main`
(D-131 é a tabela do catálogo; Sessão 85, idem) e a Sessão 92 está no PR #152; usados D-138 e
Sessão 93. As faixas A (backend) e B (frontend) entregam o código em PRs próprios.

**Testes.** Nenhum (documentação).

---
## Sessão 92 — 17/10/26 — Artefato "MaterialSelect AI" alinhado ao app

**O que mudou.** Só o artefato (versão 24), nenhum arquivo do app: `tokens.json` com os neutros e a
rampa `brand` do app, azul na raiz, 17 paletas de rota geradas da região `m3-roles`, categórica
Okabe–Ito de volta, tipografia compacta, `shape-*`, `elevation-*`, `state-*` e `m3-*` de movimento;
`bundle.css` com as regras de CSS das etapas 2 a 5 e blocos `[data-section]` regenerados;
variante `tonal` no `index.d.ts` e no README do Button; nota de atualização no topo do README.
**Fica de fora:** as `preview.html` e a prosa antiga da Rodada 8 (roxo).

## Sessão 91 — 17/10/26 — Material 3, navegação e dados (D-137)

**O que mudou.** Abas com indicador de 3 px em `--m3-primary` (some o sublinhado de 2 px);
pílula de 56 × 32 no destino ativo da barra inferior (`BottomNav.tsx`, sobre o trilho escuro);
hover de item de lista e de linha de tabela em véu de 8 %.

**Testes.** +5 de frontend (`lib/msds/navigation.test.ts`). Sem backend nem migração.

## Sessão 90 — 17/10/26 — Material 3, contêineres e sobreposições (D-136)

**O que mudou.** `msds.css`: card interativo sem `translateY` (véu + elevação 2); diálogo de 28 px
em `surface-container-high`; scrim `--m3-scrim` a 32 % nos quatro fundos; menu e popover no
`surface-container` com elevação 2; snackbar e dica em `inverse-surface`.

**Testes.** +39 de frontend (`lib/msds/overlays.test.ts`: contraste do texto nos contêineres
em 34 combinações, card, diálogo, scrim, menu, snackbar). Sem backend nem migração.

## Sessão 89 — 17/10/26 — Material 3, campos: contorno e controles de seleção (D-135)

**O que mudou.** `msds.css`: campo de texto com raio 4, borda `--m3-outline`, foco em contorno de
2 px e erro em `--m3-error`; caixa, rádio, switch (52 × 32) e slider nos papéis `--m3-primary`/
`--m3-outline`; halo de estado de 40 px nos controles de seleção. Rótulo segue acima do campo.

**Testes.** +38 de frontend (`lib/msds/fields.test.ts`: borda do controle ≥ 3:1 em 34 combinações
de rota e tema, formas e papéis). Sem backend nem migração.

## Sessão 88 — 16/10/26 — Material 3, ações: véu de estado, tonal, FAB (D-134)

**O que mudou.** `msds.css`: a camada de estado dos `.msds-ripple-host` lê os tokens 8/10/10 e
só reage a hover onde há mouse; botões e chips perdem a subida, o zoom e a troca de borda ao
passar; variante `tonal` (`ButtonVariant`); FAB com raio 16, elevação 3/4 e o container
primário da rota. `/estilo` mostra os quatro botões.

**Testes.** +4 de frontend (`lib/msds/stateLayer.test.ts`). Sem backend nem migração.

## Sessão 87 — 16/10/26 — Material 3: fundações de tokens (D-133)

**O que mudou.** `lib/design/m3Roles.ts` deriva do `--accent` de cada rota os 33 papéis
`--m3-*`; região gerada no fim de `globals.css` (`npm run tokens:m3`). Em `:root`: `--shape-*`,
`--elevation-0…5`, `--state-*`, `--m3-dur-*`, `--m3-ease-*` e o mecanismo `.m3-state`.
Tailwind e `lib/cn.ts` ganham as classes `*-m3-*`, `shadow-elev-*` e os 15 papéis de tipo.
`/estilo` ganha a seção "Material 3: fundações". `docs/21-material3-referencia.md` guarda os
números e as páginas de origem. Aditivo: nenhum componente mudou de aparência.

**Testes.** +82 de frontend (`m3Roles.test.ts`: região em dia, 34 blocos completos, pares de
texto ≥ 4,5:1, contorno ≥ 3:1; `m3Tokens.test.ts`: escalas, Tailwind e `cn`; especimen com axe).
`verify-globals-contrast.py`: 16 rotas, 0 falhas.

## Sessão 86 — 16/10/26 — Home: saudação e "Vistos recentemente" (D-132)

**O que mudou.** `Greeting` ("Olá, {primeiro nome}.", nada sem nome) e `RecentRecords`
(até 6 cartões de `getMyRecords().recents`, link para a ficha, classe e universo;
esqueleto, erro e vazio escritos; omite o que não resolve) entram em `app/app/page.tsx`.
Os helpers `bookmarkHref/Name/Class` saíram de *Meus registros* para
`components/my-records/bookmark.ts`. Sem migração, sem backend.

**Testes.** +7 de frontend (`home.test.tsx`: saudação, prateleira cheia, limite de 6,
registro sem link, vazio, erro e axe); o mock de `routes.a11y.test.tsx` ganhou
`getCurrentUser`, que o `Greeting` chama. O acesso ao site do Material 3 voltou nesta
sessão (curl, Chromium e WebFetch).

## Sessão 85 — 15/10/26 — Tabela do catálogo: ordenar e selecionar em massa (D-131)

**O que mudou.** `SortTh` (botão dentro do `<th>`, `aria-sort`) e `lib/tableSort.ts`
(ordem pt-BR sem acento/caixa, estável, ciclo crescente → decrescente → ordem da
busca). A tabela do catálogo ordena por *Material* e *Classe*, ganha caixa por
linha, "Selecionar todos os listados" (meio-marcada) e a barra *Comparar
selecionados* / *Limpar seleção*, com o motivo escrito quando o botão está
desligado (menos de 2 ou mais de 60). `lib/compareLimits.ts` passou a ser a única
fonte desses limites, lida também pelo comparador. Sem migração, sem backend.

**Testes.** +4 (`tableSort.test.ts`) e +8 (`materialTable.test.tsx`, com axe) de
frontend.

**Atenção.** O `main` tem **dois D-130** e **duas Sessões 84** (aviso com Desfazer
e glossário de propriedades, feitos em paralelo). Esta sessão usa D-131/85 e não
renumera nenhum deles: renomear uma decisão já citada em código e docs é decisão
do autor.

## Sessão 84 — 15/10/26 — Busca global e aviso com Desfazer, padrões do Material 3 (D-129, D-130)

**O que mudou.** O autor pediu que o frontend siga apps do Google e, depois, que
as ideias de `m3.material.io` entrem no app. O site exige JavaScript: o WebFetch
não resolve o domínio, mas o `curl` passa pelo proxy e o Chromium headless
renderiza as páginas. (a) **Busca global** (D-129, #142): barra no topo de todo
`/app/*`, Ctrl/Cmd+K ou `/`, telas, materiais, processos, cadernos e estudos
salvos; combobox ARIA 1.2; só navega. (b) **Aviso com Desfazer** (D-130, #144):
`SnackbarProvider` (um por vez, uma ação, pausa com mouse/foco) e
`useUndoableDelete` — o item some na hora e a API só roda quando o aviso vence;
vale para estudo, fonte, nota e caderno (o diálogo do caderno saiu; classe e
propriedade do administrador seguem com confirmação). `ListSkeleton`,
`app/app/loading.tsx` e `app/app/error.tsx`. Sem migração; **não** exige Deploy
da API.

**Testes.** +6 (busca) e +11 (aviso e exclusão adiada) de frontend; os testes de
Cadernos, Seleção e das rotas passaram a montar o `SnackbarProvider`. O #142 foi
mesclado sem as linhas de documentação, que entram aqui.

**Pendente (plano de 9 itens).** Tabelas ordenáveis com seleção em massa, home
estilo Drive, rascunho salvo na Seleção, transições de tela, app instalável,
Cadernos em grade, regressão visual — em `TODO.md`.
## Sessão 84b — 15/10/26 — Glossário de propriedades (D-130b)

**O que mudou.** Lacuna nº 7 do relatório do EduPack. Verbetes **conceituais**
(o que a grandeza significa e como se mede, nunca quanto vale) para os 15 slugs
de `seed.PROPERTIES`, em `apps/api/app/glossary/entries.json`, validados por
`app/domain/glossary.py` (Pydantic estrito, limites, campo desconhecido e slug
repetido recusados, número seguido de unidade recusado). `GET /api/glossario` e
`/{slug}` com a regra de acesso da lista de propriedades e 404 escrito. Na
interface, `GlossaryHint` ("?" sobre o `Popover`) na ficha e na Seleção guiada, e
a página `/app/glossario` com filtro por nome, fonte, licença e estado de revisão
escritos; propriedade sem verbete aparece como "Sem verbete no glossário". Sem
migração; exige **Deploy da API**.

**Testes.** +29 de backend (`test_glossary.py`) e +9 de frontend
(`GlossaryHint.test.tsx`, `glossario.test.tsx`); `layout.test.tsx` conta o link
novo da barra.

**Pendências.** Revisão do autor (todos nascem `rascunho`), dica no comparador e
nos mapas, verbetes para slugs do bundle oficial; *Science Notes* e imagem de
família seguem no `TODO.md`.

---

## Sessão 83 — 15/10/26 — Comparador: limiar de destaque e propriedades computadas (D-128)

**O que mudou.** (a) `highlight_threshold_pct` (0 < x ≤ 1000, `?limiar=` na URL,
inválido recusado/descartado) marca por escrito e visualmente as propriedades
cuja dispersão `(máx − mín) ÷ maior valor em módulo` passa do limiar, e a
célula quando a diferença para a referência passa dele; ausências com estado
nomeado. (b) `computed` avalia índices do catálogo pelo mesmo caminho dos mapas
e mostra numa seção própria, com o motivo quando falta insumo. Teto 60×20
intacto. Sem migração; exige **Deploy da API**.

**Testes.** +18 de backend (`test_compare_threshold_computed.py`) e +17 de
frontend (4816 → 4834 e 937 → 954) (`compare-threshold.test.ts(x)`, `comparar-limiar.test.tsx`).

## Sessão 82 — 15/10/26 — Perfis de profundidade L1/L2/L3 com visão de ficha (D-127)

**O que mudou.** `app/domain/depth_profile.py` declara o nível de cada grandeza
por slug (sem declaração = Nível 1, visível em todos) e o nível sugerido das
ferramentas; `min_level` sai em `/api/properties` e na ficha, e
`GET /api/properties/niveis` publica a configuração. No frontend, `lib/depth.ts`
e `DepthLevelPicker` (ButtonGroup, `?nivel=` na URL, padrão 3) recortam a ficha
e as opções de eixo do mapa, com a contagem escrita e a frase de que o que ficou
de fora não está ausente. Seleção, ranking e exportações não recebem o nível
(canário). Sem migração.

**Testes.** +17 de backend (`test_depth_profile.py`) e +8 de frontend
(`lib/depth.test.ts`, `materiais/[id]/nivel.test.tsx`): 4799 → 4816 e 929 → 937.

## Sessão 81 — 15/10/26 — Propriedade ordinal de material e nível mínimo aceito (D-126)

**O que mudou.** Item #11 do relatório de lacunas do EduPack (exercício 8, passo
2). Tabelas `ordinal_property_definition`, `ordinal_scale_level` e
`material_ordinal_value` (migração `860cc669ff6a`, aditiva; chave composta que
prende o nível à própria escala; `CHECK` nível xor ausente). O motor ganhou
`RecordSnapshot.ordinals` e o operador `level_at_least` no estágio `limit`
(`app/domain/ordinal.py::meets_minimum`: ausente nunca passa); o funil traz
`without_level`, e o relatório/laudo, a nota. `GET /api/properties/ordinais` e
`GET /api/materials/{id}/ordinais`. Na Seleção guiada, "≥ nível mínimo aceito"
aparece quando existe propriedade ordinal, com a escala do pior ao melhor. Demo
fictício por `seed_extended` (2 definições "(demo)", um nível por material demo,
um em sete ausente); `clear_demo` e a guarda do import oficial cobrem os dois; o
bundle do D-102 aceita os dois arquivos só como estrutura. Exige **Deploy da API**
e a migração; `semear_demo` para ver o demo.

**Testes.** +35 de backend (`test_ordinal_properties.py`, chaves novas em
`test_clear_demo.py`) e +7 de frontend: 4799 → 4834 e 929 → 936 isolados; sobre a main com o D-127 e o D-128 mesclados, a árvore coleta 4869 (4863 passam e 6 pulam) e 961 de frontend.
## Sessão 80 — 14/10/26 — Ficha técnica do material em PDF para todo registro visível (D-125)

**Sintoma.** Em produção, "Ficha técnica completa (PDF)" abria
`/api/exports/materiais/133.html` com `{"detail": "Not Found"}`.

**Causa raiz.** Implantação, não código: o #135 (que criou a rota) foi
mesclado depois da última execução de **Deploy da API** (`5bc0fc0`); a Vercel
publicou o botão, o Fly continuou sem a rota. Reproduzido com o TestClient
sobre `5bc0fc0` (404 `Not Found`) e sobre `main` (200).

**O que mudou.** `app/main.py` responde a rota inexistente com 404 escrito em
pt-BR (as demais `HTTPException` ficam como estão); a ficha ganhou número
próprio (D-125, o #135 citava o D-124 do cartão CAE) e testes de visibilidade.
Sem migração. Exige **Deploy da API**.

**Testes.** +10 de backend (`test_material_sheet_visibility.py`) e +2 de
frontend (`materialExportUrl` em `lib/api.test.ts`): 4789 → 4799 e 927 → 929.

## Sessão 79 — 14/10/26 — Propriedades do cartão CAE no catálogo (TM5-a, D-124)

**O que mudou.** `coef_poisson` (adimensional), `coef_expansao_termica` (`1/K`)
e `calor_especifico` (`J/(kg*K)`) entraram em `app.db.seed.PROPERTIES` — o
caminho de `semear_referencia`. `app/db/seed_demo_cae.py` escreve os três,
fictícios, em cada material `is_demo` (15 pelo seed principal, 210 por
`seed_extended`; log `cae_values_created`), então os quatro decks e os cartões
térmicos saem para o demo e nenhuma das três definições fica em ~0 % no painel.
Nenhum valor real foi escrito; material real sem ν continua 422. Sem migração.

**Testes.** +12 de backend (`test_seed_demo_cae.py`, aceitação/recusa em
`test_cae_export_api.py`, cobertura no painel): 4769 → 4781.

## Sessão 78 — 14/10/26 — Desempenho do diff entre releases (TM7-d, D-123)

**O que mudou.** Benchmark com catálogo fictício (`apps/api/scripts/bench_release_diff.py`):
5.000 registros × 40 propriedades levavam 108,9 s, com número de consultas
constante. Cache da unidade interpretada em `units.py` e atalho para valores
idênticos em `compare_values` levam a 10,3 s; o diff guardado no import
(`catalog_release_diff`, migração `2fe7eecc5981`) responde em 0,32 s. O diff
guardado só é servido com a mesma versão de formato e a mesma impressão digital
das duas releases, e qualquer escrita em linha do catálogo o apaga na mesma
transação. Teste de equivalência: página, registro, filtro e CSV idênticos.

**Pós-merge.** Rodar a migração (Deploy da API). Releases já importadas não têm
diff guardado e seguem calculadas a cada requisição até a próxima importação.

## Sessão 77 — 14/10/26 — Fluxo de sala de aula: notas, arquivo de estudo, copiar tabela e duplicar registro (D-122)

**O que mudou.** `notes` (texto puro, até 2.000 caracteres, `NULL` = "sem nota")
em `selection_study` e `selection_stage`, e `material.copied_from_id` (`SET
NULL`) — migração `d4f041be7fd4`, só colunas anuláveis. O estudo sai por `GET
/api/selection/studies/{id}/export` como JSON versionado e entra por `POST
/api/selection/studies/import`: teto de 256 KB lido do corpo (413), versão antes
de campo, campo desconhecido recusado em qualquer nível com o caminho, o mesmo
`create_study` do editor e uma execução em memória antes de gravar; nome
repetido ganha "(importado)". "Copiar tabela" (candidatos/ranking) gera TSV do
texto que a tela já mostra, com ausência escrita e apóstrofo em célula de
fórmula. `POST /api/materials/{id}/duplicar` copia coluna a coluna um registro
próprio (valores com a trilha de unidade, designações, composição, curvas,
processos) e marca a origem; recusa registro alheio, compartilhado, oficial e
sintetizado. Front: notas no passo Função e em cada estágio, "Importar estudo" e
"Estudo (arquivo JSON)" no painel de estudos, "Copiar tabela" nos resultados e
"Duplicar como cópia" na ficha. Não feito: abrir o Find Similar como estudo (não
é trivial; TODO FL-a). Detalhes e alternativas em [D-122](DECISIONS.md).

**Pilha.** 4757 coletados (4751 passam e 6 pulam sem `POSTGRES_TEST_URL`); 924
de frontend; uma cabeça Alembic (`d4f041be7fd4` sobre `8bc0982d66b8`).
## Sessão 75 — 14/10/26 — Ajustes de proximidade do Find Similar (D-120)

**O que mudou.** `SimilarRequest` aceita `weights` (0 < w ≤ 10, padrão 1) e
`criteria` (`both` | `at_most` | `at_least`, padrão `both`) por propriedade da
base; ajuste fora da base é 422. `domain/nearness.py` aplica o critério à
diferença escalada (o lado aceito vale 0; o outro, inteiro) e tira a **média
ponderada**. A resposta devolve os ajustes que rodaram e, por vizinho,
`satisfied` (propriedades em que o critério absorveu uma diferença real). O
painel da ficha ganhou um poço "Ajustes de proximidade" com peso e critério por
propriedade (na URL: `sim_peso`, `sim_criterio`) e a parcela de cada propriedade
em cada vizinho. Sem migração. Detalhes em [D-120](DECISIONS.md).

**Pilha.** 4672 coletados (4666 passam e 6 pulam sem `POSTGRES_TEST_URL`); 891
de frontend.
## Sessão 76 — 14/10/26 — Eco Audit de produto (D-121)

**O que mudou.** `app/calculations/eco_audit.py` ganhou `audit_product`
(componentes × trechos) e `audit` passou a ser a mesma conta com lista de um.
Material, manufatura e fim de vida somam por componente; transporte é a massa do
produto em cada trecho; uso é do produto. Ausência em qualquer componente ou
trecho deixa a fase do produto ausente, com o nome escrito, e recusa pódio e
total. Sete rotas de fim de vida (aterro, combustão, subciclagem, reciclagem,
remanufatura, reuso, nenhuma), cada uma lida do **próprio material** pelo slug
que nomeia; nenhum fator no código e nenhuma definição/valor novo no seed —
hoje só `reciclagem` tem fator no catálogo. `EcoAuditRequest` aceita
`components` + `transport_legs` ou a forma antiga (misturar é 422);
`EcoAuditResultOut` traz `components` e `transport_legs`, e os campos de peça
única só vêm preenchidos com um componente/um trecho. Conversões kg→t e W·h→MJ
passam por `units.py`. Na tela, editor de componentes e de trechos (fieldsets,
adicionar/remover, motivo do botão desabilitado por componente), rótulo "sem
fator no catálogo" na rota, tabelas por componente e por trecho; a tabela
comparativa deixou de mostrar "—" para ausência. Não há exportação do Eco Audit
para atualizar (registrado no TODO).

**Pilha.** 4711 coletados (4705 passam e 6 pulam sem `POSTGRES_TEST_URL`); 894
de frontend; sem migração.

---

## Sessão 73 — 13/10/26 — Curvas com histerese (TM4-c, D-118)

**O que mudou.** `material_curve.path_kind` (`function` | `path`, `NOT NULL`
com padrão `function`, `CHECK` portável; migração `8bc0982d66b8`). O construtor
puro aceita x que volta numa trajetória (ordem preservada pela posição) e recusa
faixa nela; o desenho liga os pontos na ordem com nota escrita; a leitura de
valor no ponto declarado (D-110) e o cartão plástico (D-119) recusam a
trajetória com 422 e a razão; E(T) só de curva-função. Diff (`curva:…:tracado`),
CSV/XLSX ("Traçado"), bundle (`path_kind` opcional) e `CurveEditor` (seletor
"Traçado") acompanham. Detalhes e alternativas em [D-118](DECISIONS.md).

**Pilha.** 4649 coletados (4643 passam e 6 pulam sem `POSTGRES_TEST_URL`); 880
de frontend; uma cabeça Alembic (`8bc0982d66b8` sobre `703bbf25ce90`).

---

## Sessão 74 — 09/10/26 — Curva plástica nos cartões CAE (TM5-b, D-119)

**O que mudou.** `material_curve` ganha `strain_measure` e `modulus_kind`
declarados (migração `81adb0b92f72`, sem backfill; construtor, bundle, API e
CSV da curva); `app/domain/plasticity.py` converte uma série em tabela plástica
(engenharia → verdadeira até a estricção, ε_p = ε_t − σ_t/E, ancoragem só no
limite elástico); quatro formatos elastoplásticos em `exporters/cae/` com
`curva`/`serie` na rota e E(T) de ponto exato de curva declarada `young`;
quatro golden files novos. Não feitos: família de temperaturas num cartão
(TM5-b1) e o diálogo do front (TM5-b2). Detalhes, três correções à regra
delegada e o que não foi verificado em [D-119](DECISIONS.md).

**Pilha.** Depois do merge com #122: 4544 coletados, 4538 passam e 6 pulam;
868 de frontend; uma só cabeça Alembic (`81adb0b92f72` sobre `129a7dbbd361`).

---

## Sessão 72 — 13/10/26 — Composição por condição e % atômica derivada (TM2-c, D-117)

**O pedido.** O resíduo TM2-c do D-105: composição declarada por condição
(fundido × laminado) e a composição em % atômica. Decisão delegada pelo autor,
registrada como D-117, **com uma correção**: a % atômica só existe quando os
mínimos declarados já fecham 100 %; ler "os máximos podem chegar a 100 %" como
completo suporia 0 % para todo elemento não listado (contra D-105 e princípio 3).

**O que mudou.**

- **Modelo e migração** — `condition_label` (até 60, `NULL` = sem condição) em
  `material_composition`, migração `703bbf25ce90` sem backfill: chave única
  (material, condição, elemento) mais índices únicos parciais para a metade sem
  condição e para um resto por condição; `CHECK` portável do rótulo
  (`length`/`trim`). O autogenerate não viu o `CHECK` nem o predicado novo do
  índice de resto: escritos à mão; deriva antiga de `battery_chemistry` e
  `subscription` retirada.
- **Domínio** — `normalize_condition_label`, `condition_key` (sem caixa e sem
  acento), `validate_composition` por condição (grafias diferentes da mesma
  condição são recusadas), `parse_condition` com `@condição`, e
  `evaluate_material` (uma condição pedida, ou `OR` de Kleene entre todas);
  motivo novo `sem_composicao_na_condicao`. Busca e estágio `limit` usam a mesma
  função.
- **% atômica** — `app/domain/atomic_weights.py` (IUPAC/CIAAW 2021, abreviados,
  fonte citada) e `app/calculations/atomic_percent.py` (pura): resto, ausente,
  elemento fora da tabela, soma incompleta ou acima de 100 % viram ausência com
  motivo; faixas convertem pelo alcance exato, sem ponto médio. Derivada a cada
  leitura em `MaterialDetail.atomic_composition`, nunca gravada.
- **Tela** — `CompositionByCondition` (seletor `?condicao=` só com mais de uma
  condição) e `CompositionTable` com a coluna "% atômica (derivada)" ou a frase
  "% atômica: ausente — motivo"; campo de condição no editor; dois exemplos na
  ajuda da busca; `RULE_TEXT` estendido (e a cópia em `i18n.ts`).
- **Exportação** — coluna "Condição" na planilha "Composição", com "sem
  condição declarada" escrito; condição entre colchetes no resumo dos cartões.
- **Catálogo oficial** — importador e diff entre releases leem só linhas sem
  condição (o contrato do bundle não tem condição); o seed demo idem.
- **Também nesta faixa** — restaurado o `docs/TODO.md`, que o `701d7f6` tinha
  achatado em uma linha com `\n` literais (com três trechos alterados no
  caminho); só as duas edições do TM6 foram reaplicadas.

**Testes.** 4428 → 4500 de backend (4494 passam e 6 pulam sem
`POSTGRES_TEST_URL`): `test_atomic_percent.py` (fórmula, tabela, alcance contra
amostragem de composições conformes, cada motivo de ausência, tolerância) e
`test_composition_conditions.py` (rótulo, regras por condição, busca, Kleene,
`CHECK`s e índices no banco, migração de ida e volta, API, estágio, auditoria,
planilha). 863 → 872 de frontend.

**Pós-merge.** Há migração: **Deploy da API** (que roda `alembic upgrade
head`). Sem seed novo.

---

## Sessão 70 — 08/10/26 — Equivalência declarada entre designações (TM1, D-115)

**O pedido.** Mostrar, na ficha, quais designações uma fonte declara equivalentes
às do material, com o grau que a fonte afirma — sem nunca inferir por nome. Sem
fonte aprovada que publique equivalências, só o mecanismo e o demo.

**O que mudou.**

- **Modelo e migração** — `EquivalenceGroup` (tipo, `Source` obrigatória,
  localização, observação, `is_demo`) e `EquivalenceMember` (aponta para
  `MaterialDesignation`, único por grupo); migração `129a7dbbd361` (só as duas
  tabelas; o autogenerate também apontou deriva alheia em `battery_chemistry` e
  `subscription`, deixada de fora).
- **Domínio puro** — `app/domain/equivalence.py`: vocabulário fechado de tipos,
  mínimo de duas designações distintas, demo e real não se misturam. Não existe
  função que compare códigos.
- **API** — `GET /api/materials/{id}/equivalencias` e `GET /api/equivalencias/{id}`
  (logados); `POST/PUT/DELETE /api/equivalencias` só com `require_catalog_curator`,
  auditados (`equivalence_group`). Fonte com licença para dado real; só designações
  do catálogo compartilhado.
- **Ficha** — seção "Equivalências": tipo e o que ele significa como afirmação da
  fonte, fonte, licença, localização e observação (ausência por extenso), membros
  com link; vazio diz "nenhuma equivalência declarada".
- **Demo** — `seed_demo_equivalences` (5 grupos), ligado a `seed_extended.main()`
  (`semear_demo`); `clear_demo` apaga antes das designações.
- **Testes** — 4252 → 4277 de backend e 846 → 851 de frontend, incluindo o de
  "mesmo código em dois materiais não é equivalência".
- **Documentação** — D-115, TODO (TM1; resíduos), `15`, `03`, REGRAS_POR_AREA, README.

**Pilha.** Depois do merge com a `main` (#118 a #124): 4453 coletados, 4447
passam e 6 pulam; 868 de frontend; uma só cabeça Alembic (`129a7dbbd361`).

**Depois do merge.** Disparar *Deploy da API* (migração). `semear_demo` só em
desenvolvimento/demo; em produção pós-cutover não há dado de equivalência.
## Sessão 71 — 13/10/26 — Material oficial somente leitura em toda rota de escrita (TM7-b, D-116)

**O pedido.** `PATCH`, `PUT .../values` e `DELETE` de material não recusavam o
registro oficial (só composição, designações e curvas, D-111).

**O que mudou.** `ensure_identity_writable` é a guarda única de toda escrita de
material (409 em pt-BR com o caminho da cópia própria); `test_material_write_guard.py`
enumera as rotas pelo OpenAPI e falha se uma nova não estiver coberta; a ficha
mostra "Editar" desabilitado com a razão e "Criar cópia própria"
(`/app/materiais/novo?copiar=<id>`); a página de edição de oficial mostra a razão
em vez do formulário.

- **Testes** — +11 de backend (4439 coletados nesta branch, sem falhas) e +2 de frontend (865).

---

## Sessão 69 — 08/10/26 — Promover uma release do catálogo oficial (TM7-a + TM4-g, D-114)

**O pedido.** Depois da segunda importação de uma linha, as duas releases
ficavam ativas lado a lado (registros em dobro), uma segunda release com
processos falhava por colisão de slug e uma curva podia aparecer duas vezes.
Decisão delegada pelo autor, registrada como D-114 (revisável), com uma
correção: material **não** é atualizado no lugar, porque isso apagaria a base
do diff do D-108.

**O que mudou.**

- **Promoção** — `app/catalog/promotion.py` e o planejador puro
  `app/domain/release_promotion.py`: depois de gravar tudo, na mesma transação,
  o importador desativa as releases ativas anteriores da mesma `lineage`, os
  materiais delas e os processos/modais que a nova não traz. Nunca `DELETE`.
- **Processo e modal reaproveitados** pela identidade externa na mesma linha
  (nova `CatalogRecordRef`, valores da release nova com a fonte dela);
  colisão de slug só com registro de fora da linha, como antes.
- **Fail-closed** — `run()` faz rollback em qualquer exceção; release já
  substituída ou mais antiga que a vigente é recusada antes de escrever.
- **Curvas (TM4-g)** — a antiga fica no material inativo, com todos os pontos;
  a ficha vigente lista uma por identidade. Sem migração.
- **Dry-run** — a CLI sem `--commit` imprime `promotion_plan` (lê o banco;
  `--sem-banco` para não ler), por identidade, sem nomes (log público); o
  commit grava o mesmo relatório em `CatalogImportRun.report["promotion"]`.
- **Contagem de materiais por processo** só conta material ativo.
- **Testes** — 4317 → 4327 de backend (4321 passam, 6 pulam sem
  `POSTGRES_TEST_URL`): duas releases sintéticas (processo com o mesmo slug,
  curva repetida byte a byte, modal com valor novo) provando que nada duplica,
  nada é apagado, o diff do D-108 funciona, a falha no meio e a falha depois
  da promoção voltam o banco igual, e o dry-run prevê o que o commit faz. O
  teste do D-108 que reimportava a release base passou a provar a recusa.
- **Reconciliação com o D-109** — `is_active` saiu da comparação de metadados
  do diff (campo `ativo`, rótulo "Registro ativo"); o D-114 revoga essa parte
  da D-109, e o teste que esperava `ativo` passou a esperar `inalterado`.
- **Documentação** — D-114, TODO (TM7-a, TM7-e e TM4-g quitados; resíduos
  TM7-h a TM7-j), `18`, REGRAS_POR_AREA e PROJECT_CONTEXT.

**Pilha.** Depois do merge com a pilha #118→#120: 4424 coletados, 4418
passam e 6 pulam; 863 de frontend.

**Pós-merge.** Sem migração e sem seed: só **Deploy da API**. A ação
`catalogo_oficial_validar` passa a ler o banco para o plano.

---

## Sessão 68 — 08/10/26 — Comparador largo (TM3, D-113)

**O pedido.** Comparar dezenas de materiais sem poluir a leitura, e corrigir a
folga do eixo de temperatura em °C/°F (TM4-h). **O que mudou.** Teto da
requisição 60 x 20; tabela com cabeçalho/coluna fixos e altura própria; barras,
radar e paralelas param de desenhar acima de 12/8/30 materiais com aviso e a
tabela no lugar; `_padded` respeita o zero só em unidade de razão. Testes:
backend +4, frontend +3 (pilha após o merge com `main`: 4321 coletados, 4315
passam, 850 de frontend). Detalhe em D-113.

---

## Sessão 67 — 08/10/26 — Composição nas exportações e cartões térmicos CAE (TM2-d, TM5-d, D-112)

**O que mudou.** `exporters/identity.py` (texto e planilhas de composição e
designação) usado por `catalogue_report`, `study_report`/`study_laudo`
(universo de materiais) e pelo cartão CAE; dois formatos térmicos
(`nastran-thermal`, `lsdyna-thermal`) com K e CP exigidos; goldens regenerados e
dois novos. Não feitos: MatML estruturado (XSD inacessível) e o diálogo do
front. Detalhes e porquês em [D-112](DECISIONS.md).

---

## Sessão 66 — 08/10/26 — Composição na seleção e edição à mão de composição, designações e curvas (TM2-b, TM2-a, TM4-d, D-111)

**O pedido.** Três resíduos do TM2/TM4, nesta ordem: a composição como estágio de
seleção (TM2-b), editar composição e designações por API e ficha (TM2-a) e editar
curvas do mesmo jeito (TM4-d), sem tocar em % atômica (TM2-c) nem em dados reais
(TM2-e).

**O que mudou.**

- **TM2-b** — `Operator.COMPOSITION`/`NOT_COMPOSITION` em `app/domain/filters.py`,
  lendo o veredito de `composition.evaluate`; condição em `text` na sintaxe da
  busca, sem migração; `FunnelStepOut.undetermined`; nota de regra e contagem na
  planilha "Restrições e funil" e no laudo; o editor de restrições ganhou os dois
  operadores (só em estudo de materiais) e o funil escreve "(N sem o dado de
  composição)".
- **TM2-a** — `PUT /api/materials/{id}/composicao` e `/designacoes`; `is_official`
  na ficha; `components/material/IdentityEditors.tsx`.
- **TM4-d** — `POST`/`PUT`/`DELETE /api/materials/{id}/curvas[/{curva}]`,
  `GET /api/materials/curvas-tipos`, `is_official` no resumo da curva;
  `components/material/CurveEditor.tsx`.
- **Permissão e auditoria** — `app/services/record_permissions.py` (404 de outro
  usuário, 403 para o compartilhado sem ser curador, 409 para o oficial), diff por
  elemento/código/curva no histórico.
- **Testes** — 4252 → 4318 testes de backend (4312 passam e 6 pulam sem `POSTGRES_TEST_URL`) e 846 → 858 de frontend. Com a pilha #118 + #119 mesclada: 4387 coletados (4381 passam) e 862 de frontend.
- **Documentação** — D-111, TODO (TM2-a, TM2-b e TM4-d quitados; resíduos TM2-f e
  TM2-g), `REGRAS_POR_AREA`, PROJECT_CONTEXT.

**Decisões que merecem o olho do autor.** `not_composition` como garantia; a
permissão checada no serviço e não por `require_catalog_curator` na rota (para o
dono de um registro próprio continuar editando); o oficial é só leitura.
Sem migração e sem seed: nada a rodar depois do merge além do deploy da API.

## Sessão 65 — 08/10/26 — Curvas: grandezas, unidade do parâmetro e valor no ponto declarado (TM4, D-110)

**O pedido.** Quitar TM4-f, TM4-e e TM4-b do D-106, nessa ordem.

**O que mudou.** (1) `test_curve_quantities_schema.py` migra até `head` e compara
os três `CHECK`s de grandeza com `QUANTITIES` e com o modelo — sem migração nova.
(2) `unidade_parametro` na leitura da curva (`routers/curves.py`, registrado antes
de `materials.py`), `canonical_unit`/`accepted_units` no parâmetro, seletor na
ficha (`curva_param`). (3) `read_at_declared_x` e `GET .../valor`: só o ponto
declarado, convertido por units.py, ausência escrita; regra em docs/18 §6.

**Não feito.** TM4-a, c, d, g (outra faixa/decisão do autor); tela para a leitura
de valor; parâmetro na exportação.

**Pós-merge com #119.** O `GET /curvas/{curva}` antigo de `materials.py`, que
ficou morto atrás de `curves.py`, foi removido; o `POST`/`PUT`/`DELETE` de curvas
do D-111 seguem em `materials.py`. Pilha #118 + #119 + #120: 4414 coletados
(4408 passam) e 863 de frontend.

## Sessão 64 — 08/10/26 — O diff entre releases cobre processos, modais, composição e curvas (D-109)

**O pedido.** Quitar os resíduos TM7-e, TM7-f, TM7-g e TM7-c do D-108, sem
tocar TM7-a/b/d (dependem de decisão do autor ou de dado licenciado).

**O que mudou.** `release_diff.py` ganhou universos (material, processo,
modal), rótulos discretos, composição por elemento, curvas por id externo,
`is_active` como metadado, faixa de um lado só como `forma` e `ValidationError`
para propriedade sem definição; repositório e serviço leem os três universos; a
API aceita `universo=`; a página `/app/catalogo/releases` ganhou o filtro "Tipo
de registro" e mostra o universo na coluna Classe. 22 testes novos
(`test_release_diff_universes.py`) e 1 de frontend. Detalhes e alternativas no
[D-109](DECISIONS.md).

**Pós-merge.** Só a API (deploy da API). Sem migração e sem seed.

---

## Sessão 63 — 08/10/26 — O que mudou entre releases do catálogo (TM7, D-108)

**O pedido.** Com `CatalogDataset` imutável por release (D-102), dizer quais
registros são novos, alterados ou saíram entre duas releases do catálogo
oficial, com o campo, o antes e o depois, na unidade certa. O trabalho foi em
duas etapas: a arquitetura e o backend (três commits, D-108) e a tela, o seed
demo, os testes de frontend e a documentação (esta sessão). A decisão nasceu
como D-107 e foi renumerada para **D-108** — o PR #113 já usa D-107 e a Sessão 62.

**O que mudou.**

- **Modelo** — `catalog_dataset.lineage` (a que catálogo a release pertence, do
  manifest, sem backfill, `CHECK` contra cadeia vazia) e `is_demo`; migração
  `73a9b5da72b2`, conferida em PostgreSQL 16 e no job de migrações.
- **Diff** — `app/domain/release_diff.py`, puro: casa pela identidade externa
  (nunca pelo nome), compara no canônico com tolerância relativa, separa valor,
  presença, forma, **só a escrita da fonte** e metadado; ausência é estado
  escrito, nunca 0; ordem determinística; só o que é compartilhado (D-62).
- **API e exportação** — `GET /api/catalogo/releases`, `…/diff/{alvo}` e
  `…/registro`; CSV/XLSX com aviso de limitação e proveniência das duas releases.
- **Tela** — `/app/catalogo/releases` (link discreto no catálogo): seletor das
  releases comparáveis, resumo por tipo, filtros por situação e classe, lista
  paginada, detalhe campo a campo e "Exportar ▾". Releases, filtros, página e
  registro aberto na URL; estados de carregamento, erro e vazio; ausência escrita
  por extenso e numa frase; a natureza "só a escrita da fonte" com etiqueta,
  contorno e peso próprios.
- **Seed demo** — `app/db/seed_demo_releases.py`: duas releases fictícias da
  linha `catalogo-demo`, cinco registros em cada (um inalterado, um que sai, um
  novo noutra classe, um com número e unidade alterados e outro só reescrito, um
  ausente → valor e um não cadastrado → valor, um renomeado), chamado por uma
  linha de `seed_extended.main()`; idempotente; `clear_demo` apaga tudo (testado).
  Log: `catalog_releases_created` 2, `catalog_records_created` 10,
  `catalog_release_values_created` 18; na segunda execução, 0, 0, 0.
- **Testes** — 4196 → 4252 de backend (4246 passam, 6 pulam sem
  `POSTGRES_TEST_URL`) e 815 → 846 de frontend (página, helper puro, link do
  catálogo e a auditoria axe da rota com um registro aberto).
- **Documentação** — D-108 (com a atualização desta rodada), README, TODO (TM7
  quitado; resíduos TM7-a a TM7-d), `08`, `15`, `18` e PROJECT_CONTEXT.

**Decisões que merecem o olho do autor.** O seed está em `seed_extended`, fora
do baseline de teste (dez materiais a mais mexeriam em toda contagem de demo);
a lista pede 25 por página; o alvo do seletor só oferece releases comparáveis.
Os resíduos TM7-a (o importador nunca desativa a release anterior, e uma segunda
release com processos falha por colisão de slug) e TM7-b (o curador pode editar
valor oficial pela API) afetam o uso real assim que houver uma segunda release.
## Sessão 62 — 08/10/26 — Demo completo: designação, composição e curva para os 75 materiais demo (D-107)

**O pedido.** O autor quer testar as telas com tudo preenchido. O demo tinha 8
designações, 19 linhas de composição e 3 curvas, só nos materiais do seed
principal; os 70 do `seed_extended` mostravam "sem composição / sem curva".

**O que mudou.**

- **Dados** — `app/db/demo_identity_data.py` (designações `DEMO-…` e composição
  numa gramática de uma linha por material, com analisador) e
  `app/db/seed_extended_identity.py` (gerador de curvas), chamados por
  `python -m app.db.seed_extended`, o módulo que `semear_demo` já executa. O
  seed principal só ganhou parâmetros opcionais nos dois escritores
  (`_seed_demo_identity`, `_seed_demo_curves`): nenhuma contagem fixa da suíte
  se moveu.
- **Curvas derivadas** das propriedades do próprio material (módulo, escoamento,
  resistência, temperatura máxima), com a forma por classe; família por
  temperatura, módulo × temperatura e S–N nos metais. Premissas tomadas onde
  as propriedades fictícias se contradizem ou faltam ficam na descrição da
  curva. Só a Cerâmica Demo D fica sem curva (sem resistência cadastrada).
- **`python -m app.db.demo_coverage [--demo] [--gaps]`** — por material, o que
  existe e a razão de cada ausência; não depende de `is_demo`.
- **Log** — `seed_extended` imprime `designations_created` (148),
  `composition_entries_created` (361) e `curves_created` (114); total com o seed
  principal: 156 / 380 / 117.
- **Testes** — 32 novos (`test_demo_completo.py`): cobertura dos 75, contagens,
  idempotência, `clear_demo`, soma da composição ≤ 100 %, elementos válidos, curvas
  ancoradas no módulo e na resistência, relatório de cobertura.
- **Documentação** — D-107, `15`, `REGRAS_POR_AREA`, README, TODO (resíduo DC-a) e
  PROJECT_CONTEXT.

**Decisões que merecem o olho do autor.** Composição de polímero, cerâmica,
compósito e elastômero por estequiometria da unidade de repetição, em faixa e
com o resto declarado; fatores de queda com a temperatura fixos e declarados
como premissa; ver "Revisão humana sugerida" do D-107.

**Depois do merge** (o autor roda): `semear_demo` em `admin-banco.yml` e conferir
no log de `seed_extended` as três contagens; `python -m app.db.demo_coverage
--demo --gaps` deve listar só a Cerâmica Demo D.

---

## Sessão 61 — 07/10/26 — Curvas de material (TM4, D-106)

**O pedido.** Exibir curvas de um material sem achatá-las em escalar, com a
geometria no backend (ADR 0004). O catálogo só tinha `CatalogSupplementalValue`
com JSON opaco: sem unidade por eixo, sem `CHECK`, sem fonte por curva.

**O que mudou.**

- **Modelo** — três tabelas (figura → série → ponto), migração `0925e0787863`,
  `CHECK`s de grandeza, finitude (±Infinity/NaN) e faixa; `build_curve` recusa
  x fora de ordem, menos de 2 pontos e unidade de dimensão errada. Fonte
  obrigatória; `is_demo` na curva. Job de migrações em PostgreSQL confere os
  `CHECK`s.
- **API** — `GET /api/materials/{id}/curvas` e `/curvas/{curva}` (unidade por
  eixo, escala `linear|log-x|log-y|log-log`, 400 em português que nomeia as
  admitidas), com visibilidade do D-62; CSV/XLSX em
  `/api/exports/materiais/{id}/curvas/{curva}.{csv|xlsx}`.
- **Importador e demo** — `material_curves.ndjson` no bundle (imutável por
  identidade externa); três curvas fictícias no seed e `clear_demo` cobrindo-as.
- **Tela** — seção "Curvas" na ficha: seletor de curva, gráfico SVG próprio
  (`CurveChart`, série por cor, traço e marcador, faixa, `ChartTooltip`),
  unidade de leitura e escala na URL, tabela de pontos (D-31) com a faixa
  ausente escrita, estados de carregamento, erro e vazio, "Exportar ▾" com PNG,
  SVG, CSV e XLSX, e auditoria de acessibilidade (axe). `ChartFrame` e
  `ChartToolbar` ganharam `exportItems`/`extraItems` para o mesmo menu levar os
  dados como arquivo.
- **Documentação** — D-106, `03`, `08`, README, TODO (resíduos TM4-a a TM4-e,
  dependência TM5-b) e PROJECT_CONTEXT.

**Decisões que merecem o olho do autor.** x estritamente crescente em todo tipo
(patamar de escoamento no mesmo x é recusado, não deduplicado); a escolha de
unidade e escala fica na URL, como a unidade de leitura do D-70.

## Sessão 60 — 07/10/26 — Busca por composição química e por designação (TM2, D-105)

**O pedido.** Implementar o TM2: buscar por faixa de elemento e por
norma/designação na linguagem de consulta do D-55, com composição ausente como
ausência. O catálogo **não tinha** nem composição nem designação — nenhuma
tabela, nenhum valor, nem em `CatalogSupplementalValue`.

**O que mudou.**

- **Modelo** — `MaterialDesignation` (sistema em vocabulário fechado, código
  como a fonte escreveu, `code_key` só sem caixa e sem espaço, região, fonte
  obrigatória, citação) e `MaterialCompositionEntry` (% em massa com trilha de
  unidade; faixa, só máximo, só mínimo, nominal, resto e ausente). Os `CHECK`s
  repetem no banco o que `app/domain/composition.py` recusa: resto e ausente sem
  número, elemento da lista fixa de 118 (`app/domain/elements.py`), mín. ≤ máx.,
  0–100 %, nominal na faixa, um resto por material. Migração `0d3c39eb2f81`,
  sem backfill; testada para cima e para baixo em SQLite (pytest) e em
  PostgreSQL 16 (localmente e num passo novo do job de migrações da CI).
- **Busca** — `comp:Cr>=12`, `comp:C<=0,08`, `comp:Ni:8-10`, `comp:Fe`,
  `norma:UNS`, `designacao:S30400`, `designacao:304*`, combináveis com
  AND/OR/NOT e parênteses. Regra de **alcance** em lógica de **três valores**:
  material sem o dado não passa, nem sob `NOT`, e `NOT comp:Cr<12` pede a
  garantia. A regra mora no domínio; o repositório compila os conjuntos de ids.
  `GET /api/materials/busca` devolve os itens e o relatório (regra, excluídos
  por falta de dado, por condição e por motivo); relevância cobre código.
- **Tela** — ficha com "Composição química" e "Designações" em tabela, ausência
  escrita; catálogo com "Como buscar" (exemplos clicáveis e a regra, mesmo
  texto do backend), relatório da busca por composição, motivo do 400 na tela e
  códigos de designação na lista, com destaque.
- **Bundle oficial (D-102)** — `material_designations.ndjson` e
  `material_compositions.ndjson`, validados no dry-run pelo construtor do domínio.
- **Demo** — fictício e marcado (`is_demo` na linha), nos dois metais do seed
  principal, códigos `DEMO-`; `clear_demo` cobre as duas tabelas; o seed
  preenche os materiais demo já existentes e conta no log.

**Decisões que merecem o olho do autor.** A regra padrão é alcance, não
garantia (a garantia é `NOT` do complemento); "≤ máx." é lido como `[0, máx.]`;
`compo:` (prefixo de letras desconhecido) passou a ser erro em vez de texto.

## Sessão 59 — 07/10/26 — O cartão de material para CAE (TM5, D-104)

**O pedido.** Implementar o TM5 do backlog: exportar o cartão de um material
para solvers de CAE e para um formato aberto, a partir das especificações
públicas, com sistema de unidades explícito, ausência omitida e o aviso de
limitação de uso. Numerada 59 porque a 58 (D-103, portão de licença das fontes
abertas) está num ramo ainda não mesclado; o TM5 nasceu no backlog daquele
ramo, e por isso o item entra aqui direto em "Débitos já quitados".

**O que mudou.**

- **`app/exporters/cae/`** — `quantities.py` (as seis grandezas e os slugs que
  as carregam; os três sistemas como produto de unidades nomeadas), `card.py`
  (conversão pelo `units.from_canonical`, razões de omissão, avisos),
  `deck.py` (o cabeçalho comum dos decks), `text.py` (rótulo, comentário e
  número por formato) e um renderizador por formato: `mapdl.py`, `matml.py`,
  `abaqus.py`, `nastran.py`, `lsdyna.py`. O registro em `__init__.py` diz o que
  cada formato carrega e o que exige.
- **Rota** `GET /api/exports/materiais/{id}/cae?formato=&unidades=`, no router
  de exportações (portão de assinatura), com `CaeExportService` aplicando a
  visibilidade do D-62. Formato ou sistema desconhecido: 400 com as opções;
  falta do mínimo: **422** (`ExportRefusedError`, novo) com o que falta.
- **Ficha do material:** "Exportar ▾" com "Cartão de material para CAE…", que
  abre o diálogo de formato e sistema; a recusa aparece no diálogo, que fica
  aberto para tentar outro formato. O cartão é buscado por `fetch` (e não por
  link) justamente para a recusa poder ser lida.
- **Testes:** golden files fictícios por formato em `app/tests/fixtures/cae/`,
  conversão por sistema e consistência física (√(E/ρ) e k/(ρ·cₚ) iguais nos
  três), ausência nunca 0, recusa, escape (`<`, aspas, quebra de linha, `=`,
  `$`, NUL), aviso em todo arquivo, rota (anexo, 404 de registro alheio, 403
  sem assinatura) e a varredura do canário de isolamento, que agora pede o
  MatML do registro privado. Frontend: menu e diálogo no Vitest; o mock da
  auditoria de acessibilidade ganhou `downloadCaeCard`.

**O que ficou dito sem rodeio.** Coeficiente de Poisson, expansão térmica e
calor específico não têm slug no catálogo; o cartão os lê de `coef_poisson`,
`coef_expansao_termica` e `calor_especifico`, e até alguém criá-los os quatro
decks recusam todo material (só o MatML sai). Não foram semeados vazios pela
objeção do D-69 (TM5-a).

**Limite da verificação.** A rede da sessão bloqueou a leitura direta de toda
documentação (Ansys, Abaqus, OASIS, ORNL, NIST); valeram os resultados de
busca, e o D-104 lista o que foi confirmado e o que foi escrito de memória.
Nenhum arquivo foi aberto num solver nem validado contra o XSD do MatML
(TM5-e).

**Números.** Backend 3864 → 3938 (3932 passam e 6 pulam sem
`POSTGRES_TEST_URL`); frontend 778 → 783.

## Sessão 58 — 07/10/26 — Portão de licença das fontes abertas reconciliado com o D-102

**O pedido.** Um rascunho "F0" do portão de licença do catálogo, escrito antes
do PR #106, colidia com ele: usava o número D-102, o arquivo
`docs/18-catalogo-oficial.md` (ao lado de `18-catalogo-oficial-granta.md`) e
partia da premissa de que não havia tooling Granta — o D-102 o entregou.
Reconciliar sem tocar no D-102, no doc 18-granta nem no doc 19. Só
documentação.

**O que mudou.**

- **D-103 (rascunho)** — "Fontes abertas e portão de licença do catálogo
  complementar". Fonte aberta só entra com veredito APROVADA e pelo pipeline do
  D-102 (sem importador paralelo); bases comerciais recusadas para extração em
  massa; o Granta não recebe veredito deste portão. Questão aberta: como marcar
  dado calculado (DFT).
- **`docs/18-catalogo-oficial.md` → `docs/20-catalogo-fontes-abertas.md`**,
  reescrito para o escopo de fontes abertas, com o fluxo passando pelo bundle,
  pelo dry-run e pelo commit com revisor do D-102.
- **`docs/catalogo/fontes.md` reescrito** em três escopos: fontes abertas com
  veredito, URL da licença e data 07/10/2026 (Materials Project, Wikidata e
  JARVIS-DFT APROVADA-CONDICIONAL; NIST não-SRD, SRD 144, MIL-HDBK-5J, OPTIMADE
  e conjuntos CC BY PENDENTE; NIST WebBook e SRD em bloco RECUSADA); MatWeb,
  Total Materia, ASM, MMPDS e CAMPUS recusadas para extração em massa, com a
  cláusula citada onde foi possível; e o Granta registrado como trilha do
  D-102, sem juízo novo, com a lista do que o documento de autorização a
  arquivar em `catalogo/autorizacoes/` deve cobrir.
- **`docs/catalogo/inventario-edupack.md` removido** — redundante com o
  `19-inventario-instalacao-granta.md`, que é medido e mais completo; o agente
  `analista-funcionalidades-edupack` passou a apontar para o doc 19.
- **`autorizacoes/pedido-ansys.md`** virou modelo opcional, alinhado ao D-102
  (o corpus fica fora do Git) e sem afirmar o estado da extração.
- **Backlog:** C2 (pendências do portão) e TM1–TM7, funcionalidades
  inspiradas nas páginas públicas do Total Materia, em `TODO.md`.
- `CLAUDE.md` ganhou o princípio 7; `README.md`, `PROJECT_CONTEXT.md` e
  `docs/CLAUDE.md` apontam para o doc 20; `.gitignore` ignora `data/staging/`.

**Limite da verificação.** A saída de rede da sessão bloqueou a leitura direta
de todas as páginas de licença, exceto o `LICENSE.rst` do JARVIS-Tools no
GitHub. O resto foi lido por resultado de busca — o que basta para recusar e
nunca para aprovar; por isso nenhuma fonte saiu APROVADA (condição C0).

**Números.** Backend 3864 e frontend 778, inalterados (nenhum código mudou).

---

## Sessão 53 — 06/10/26 — O log público da execução 37415600025 foi apagado

**O pedido.** Registrar que o dono apagou o log público da primeira `ingerir`
em produção (execução 37415600025, job 112113411666), cujo traceback trazia
SQL e parâmetros com ~1000 trechos de um livro licenciado — o vazamento que o
PR #97 impediu de se repetir. Só documentação.

**O que mudou.**

- **TODO A7, item 4 → "Débitos já quitados":** apagado pelo dono em
  06/10/2026, pela interface do Actions. Os itens 1 a 3 da A7 (pedido ao
  suporte do GitHub para `refs/pull/*` e objetos LFS, clones antigos, a
  execução do Cérebro em produção) continuam abertos, sem mudança.
- Os logs redigidos (`--redact`) de `conhecimento_simular_remocao` e
  `conhecimento_remover`: o dono foi avisado de que apagá-los é opcional; não
  há registro de que tenham sido apagados, e o TODO diz isso.
- Corrigido onde o log ainda aparecia como publicado ou pendente: `CLAUDE.md`
  (raiz), D-101, `PROJECT_CONTEXT.md` (tabela de riscos) e `13-deploy.md`
  §5-septies. As menções das sessões 46 e 51 ficam como história.

**O que apagar não faz.** Não desfaz uma cópia que alguém tenha feito
enquanto o log esteve público — da execução, em 06/10/2026 por volta das
04:50 UTC, até a exclusão, no mesmo dia.

**Números.** Backend 3854 e frontend 778, inalterados (nenhum código mudou).

## Sessão 52 — 06/10/26 — Segunda rodada do PR #100: um PDF por vez e um relógio para o upload

**O pedido.** Corrigir tudo o que a segunda revisão do PR #100 achou: dois
problemas Importantes (N1, N2) e três menores (m1–m3), e o texto que ela
apontou como impreciso. Feito por cima de `6ab8980`; o PR ainda não estava
mesclado.

**O que mudou** ([D-101](DECISIONS.md), atualização "segunda rodada"):

- **N1 — um PDF por vez no processo.** Os limites de memória eram por
  leitura: duas leituras no teto somavam +428 MB, três +624 MB. `read_upload`
  toma `_UPLOAD_PDF_SLOT` (`BoundedSemaphore(1)`), espera até 15 s e então
  recusa com "Outro PDF está sendo lido agora no servidor; tente enviar de novo
  em instantes."; a vaga é solta em `finally`. O Cérebro não a toma. Medido:
  três simultâneos, 247 MB de pico (eram 643), servidos em fila em 18 s.
- **N2 — relógio no upload.** O medidor confere o relógio também no começo de
  cada parse (uma forma desenhada de novo é lida de novo sem decodificar), e o
  upload tem `UPLOAD_MAX_SECONDS = 30` (400 páginas de texto denso leem em 3 a
  6 s aqui). A recusa diz o tempo em segundos (antes, "0 min"). Medido: 400
  desenhos de 0,4 MB param em 30,3 s, 40 de 3,9 MB em 35,3 s (o que passa é o
  parse de um fluxo). Corrigida a frase falsa "cerca de um minuto de CPU" em
  `readers.py` e no D-101.
- **m1 — pypdf fixado e autoverificado.** `pypdf>=6.18,<6.20` nos dois lugares
  do `pyproject.toml` (o `Dockerfile.api` e a CI instalam dele). O primeiro
  upload de cada processo lê um PDF mínimo sob um medidor e confere uma
  decodificação e dois parses; se não chegarem, log `ERROR` e todo upload de
  PDF recusado — nunca no import, nunca uma exceção.
- **m2 — lista de remoção.** Recusados também: espaço ou tab no lugar dos
  dois-pontos, os dois-pontos de largura cheia, `mantido-no-historico/…`,
  `sha256 <hex>` e um caminho com `Cérebro/` na frente (mensagem: os caminhos
  são relativos ao KNOWLEDGE_DIR). O shell do passo 4 do docs/17 recusa as
  mesmas formas. A lista real lê igual (16, 14, 35, 2).
- **m3.** As duas mensagens antigas da lista não citam mais a linha.
- Uma consequência dita no D-101: a decodificação que passa do orçamento de
  bytes termina, mas o fluxo que ela produziu não é mais lido; dois testes de
  orçamento ganharam uma página de fora.

**Como se sabe que passa.** 29 testes novos: a vaga (o segundo upload espera
e é recusado sem entrar; esperando o bastante, lê depois do primeiro; a vaga
é solta em sucesso, PDF quebrado e excesso de páginas; o Cérebro não a toma),
o relógio (uma forma em cache desenhada 200 vezes parada em poucos parses, com
uma decodificação só; o Cérebro conferindo a cada parse; a unidade do tempo),
a autoverificação (passa no pypdf real; um decodificador não alcançado recusa
todo PDF, uma verificação só, linha de log, TXT continua; um erro dentro dela
é um "não"), e as novas formas da lista no leitor e no shell, e as mensagens
sem a linha.

**Números.** Backend 3825 → 3854 (sem `POSTGRES_TEST_URL`, 3848 passam e 6
pulam). Frontend 762, inalterado. `ruff` e `black` limpos.

**Pendente, e só o autor faz**, depois do merge: **Deploy da API**.

## Sessão 51 — 06/10/26 — A revisão do PR #100: o orçamento é cobrado a cada decodificação

**O pedido.** Corrigir tudo o que a revisão do PR #100 achou: dois problemas
Importantes (I1, I2) e cinco menores (M1–M5). Feito por cima de `1212cee`, na
mesma branch; o PR #100 ainda não estava mesclado.

**O que mudou** ([D-101](DECISIONS.md), atualização da revisão do PR #100):

- **I1 — o orçamento do upload não segurava uma página só.** Ele era conferido
  entre páginas (nunca depois da última), e o pypdf decodifica e guarda cada
  forma XObject de uma página dentro de um `extract_text` só: a sonda da
  revisão, uma página de 160 formas distintas de 3,9 MB num PDF de 0,66 MB,
  era lida com 639 MB de pico. `readers._metered_decoding` põe um medidor na
  frente de `pypdf.filters.decode_stream_data` (o caminho de toda
  decodificação, conferido nos fontes do 6.18.0 e do 6.19.0), ativo só dentro
  de `read_pdf` por um `ContextVar`, restaurado também por exceção e invisível
  a outra thread; instalado uma vez, sob trava, e nunca removido. A
  decodificação que passa do orçamento termina e a próxima é recusada por uma
  `BaseException` (`_DecodeBudgetSpent`), porque o pypdf engole `Exception` em
  cada forma. A mesma sonda agora é recusada na página 1 em 0,2 s com 76 MB
  de pico; 10 formas (39 MB), antes lidas, também. A soltura por página
  (`_release_decoded`) fica, agora só soltando.
- **O parse de formas aninhadas, achado ao medir I1.** Uma forma de 3,9 MB de
  operadores custa +225 MB enquanto o pypdf a lê, e duas, uma dentro da outra,
  +420 MB — com 8 MB decodificados, dentro do orçamento. `UPLOAD_MAX_PARSED_BYTES`
  (4 MB, o teto por fluxo) limita o que se lê de uma vez: o medidor envolve
  `ContentStream.__init__`, soma cada fluxo de conteúdo vivo e o solta por
  `weakref.finalize`. Aninhadas no teto: recusado com 244 MB de pico (o custo
  de um fluxo no teto); oito lado a lado: lido, 269 MB e 48 s.
- **M5.** O prazo de 15 min do Cérebro é conferido a cada decodificação e
  entre páginas; o texto diz que nunca no meio do parse de um fluxo.
- **I2 — a lista de remoção falha fechada.** Uma linha cujo primeiro trecho tem
  dois-pontos e não é `sha256:` nem `mantido-no-historico:`, escritos
  exatamente assim, é recusada com o número da linha e os prefixos que
  existem, sem citar a linha. Saem diferente de 0 antes de tocar qualquer
  coisa: ingestão, plano do LFS, `embed`, `prune`, gerador do manifesto,
  `status` (que imprime o retrato e então dá `::error::`) e o bloco do passo 4
  do docs/17 (que apaga o arquivo de saída). Dois-pontos num trecho seguinte
  continua caminho. A lista real lê igual: 16 caminhos (14 para a limpeza), 35
  `sha256:`, 2 mantidos.
- **M1.** Falha quem tem mais de 20% das páginas de fora **e** ao menos duas
  delas ou metade do documento: 2 de 3, 2 de 4, 2 de 9 e 1 de 2 falham; uma
  página nunca derruba documento de 3 páginas ou mais.
- **M2.** Abrir um PDF que o pypdf recusa não mostra mais o texto em inglês
  dele, nem a página ilegível de um upload; a recusa do teto de 4 MB por fluxo
  (que fica) diz a causa provável e a saída: exportar o PDF "achatado".
- **M3.** A releitura forçada dos mesmos bytes que falha grava "A releitura
  forçada (sha256 …)", e o `status` a mostra como `RELEITURA FALHOU`.
- **M4.** Os cinco "≈600 MB" viraram ≈528 MB.

**Como se sabe que passa.** 44 testes novos: a sonda da revisão em escala
(20 formas de 1 MB com orçamento de 5 MB: recusada na página 1, cinco
decodificações em vez de vinte, pico rastreado abaixo de 12 MB), a última
página e o documento de uma página presos ao orçamento, a página do Cérebro
parada no meio contada como de fora, o medidor só dentro da leitura (e não
noutra thread), formas aninhadas recusadas e lado a lado lidas, o prazo
conferido a cada decodificação, as mensagens de abertura, as linhas da regra
proporcional, a releitura forçada no banco e no `status`, e os onze prefixos
mal escritos recusados em cada leitor e no shell do docs/17. Mutantes: sem a
recusa do prefixo, 17 testes caem; sem o medidor na decodificação, 4; sem o
limite do parse, 1.

**Números.** Backend 3781 → 3825 (sem `POSTGRES_TEST_URL`, 3819 passam e 6
pulam). Frontend 762, inalterado. `ruff` e `black` limpos; `actionlint` limpo
em `conhecimento.yml`.

**Pendente, e só o autor faz**, depois do merge: **Deploy da API** — o
medidor do upload só existe em produção depois dele —, e os passos que a
sessão 50 já deixou ([TODO.md](TODO.md) A7, item 3).

## Sessão 50 — 06/10/26 — Os dois Ashby em português: fica o de 2012

**O pedido.** O autor decidiu o item "Os dois Ashby em português" do TODO:
ficar só com a edição mais nova. Fica
`01-Bibliografia/Michael Ashby (Auth.)-Seleção De Materiais No Projeto Mecânico (2012).pdf`
(4ª edição, 152 MB); sai `01-Bibliografia/Selecao_de_Materiais_no_Projeto_Mecanico.pdf`
(sem data, 103,5 MB). Que o de 2012 é o mais novo é **provável, não
confirmado** — ninguém comparou as folhas de rosto, e baixar os dois do LFS
gastaria banda. O histórico do git **não** é reescrito por isso.

**O que mudou** ([D-101](DECISIONS.md), atualização "os dois Ashby"; nota no
[D-100](DECISIONS.md)):

- O ponteiro saiu do git e a entrada saiu do `manifesto.json` (121 → 120
  entradas, o mesmo formato). Saiu junto a cópia byte a byte dele na raiz do
  Cérebro, `Selecao_de_Materiais_no_Projeto_Mecanico.pdf` (o mesmo oid,
  conferido no ponteiro; o manifesto não a declarava) — num segundo commit, a
  pedido do autor, que quer só a edição nova também na árvore. As outras 17
  cópias avulsas da raiz ficam. Os extratos de capítulo não mudaram.
- `Cérebro/removidos.txt` ganhou os dois caminhos e o `sha256:` do oid do
  ponteiro. O caminho de `01-Bibliografia/` casa a linha `FALHOU` da segunda
  `ingerir`; o conteúdo casa qualquer outra cópia com os mesmos bytes.
- **A limpeza do histórico não leva este caminho.** A conversão do passo 4 do
  guia de limpeza (`docs/17`) mandaria toda linha de caminho para o
  `git filter-repo`. Um terceiro tipo de linha, `mantido-no-historico:<caminho>`,
  lido pelo mesmo `app/knowledge/removal.py`: casa como caminho no banco, na
  ingestão, no `embed` e no gerador do manifesto, e fica fora de
  `RemovalList.history_purge_entries`; o `grep -v` do passo 4 ganhou
  `-e '^mantido-no-historico:'`. Um caminho escrito dos dois jeitos é limpo.
- Os números do Cérebro, lidos dos ponteiros: 239 ponteiros (eram 241), 119
  objetos LFS distintos (eram 120); a primeira ingestão completa baixa 119
  PDFs, ≈528 MB (503,1 MiB), em vez de 120 e ≈631 MB; continuam 120 cópias
  byte a byte (17 na raiz, 103 fichas) — a cópia que saiu era de um arquivo
  que também saiu. Atualizados no README do Cérebro, `13-deploy.md`,
  `PROJECT_CONTEXT.md`, `docs/CLAUDE.md`, `CLAUDE.md` e TODO; os registros de
  sessões anteriores ficam com os números da época.

**Como se sabe que passa.** 11 testes novos: o leitor (o prefixo casa como
caminho e prefixo de pasta, sai de `history_purge_entries`, é validado como
qualquer caminho, perde para a linha comum); a lista real (o Ashby e a cópia da raiz saem
pelo caminho e pelo conteúdo, o de 2012 e os extratos não, a limpeza continua com
as mesmas 14 linhas); a ingestão pula o caminho e uma cópia com os mesmos bytes
em outro caminho e indexa a edição que fica; o plano do LFS, com a lista real,
não baixa nenhum dos dois ponteiros que saíram, se voltarem; o `prune` lista e apaga a
linha `FALHOU` pelo caminho e a cópia pelo conteúdo; e o bloco de shell do
passo 4 do `docs/17`, rodado sobre a lista real, sai igual a
`history_purge_entries` (sem o `-e` novo, ele falha). `manifesto.json` validado
como JSON.

**Números.** Backend 3770 → 3781 (sem `POSTGRES_TEST_URL`, 3775 passam e 6
pulam). Frontend 762, inalterado. `ruff` e `black` limpos.

**Pendente, e só o autor faz**, depois do merge: **Administração do banco** →
`conhecimento_simular_remocao` (um documento só: `01-Bibliografia/…
sha256:27882628`) → `conhecimento_remover` → **Base de conhecimento (Cérebro)**
→ `ingerir` ([TODO.md](TODO.md) A7, item 3). Sem deploy da API: o `prune` e a
ingestão rodam no runner, do código de `main`.

## Sessão 49 — 06/10/26 — A revisão do PR #98: o teto era por fluxo, não por documento

**O pedido.** Corrigir, pela causa, a revisão feita depois do merge do PR #98:
três achados importantes (I1–I3) e três menores (M1–M3).

**A causa, medida no pypdf 6.19.** O pypdf guarda cada fluxo decodificado no
próprio objeto (`EncodedStreamObject.decoded_self`), e cada objeto resolvido em
`PdfReader.resolved_objects`, enquanto o leitor vive. O teto de 500 MB valia
para um fluxo; a memória crescia com a **soma** das páginas: 8 páginas de
150 MB subiam ~143 MB por página até 1,2 GB de RSS (pico 1,34 GB). E o custo de
um fluxo depende do que ele carrega: imagem embutida ~2× o tamanho, operadores
de texto ou traço ~35× (medido aqui: 1 MB, +35 MB e 1,5 s; 2 MB, +70 MB e
3,4 s; 4 MB, +140 MB e 8,3 s). No upload, o mesmo: 10 páginas de 70 MB num
arquivo de 684 KB, 783 MB de pico — e uma página só de 75 MB de operadores
pediria ~2,6 GB na VM de 512 MB.

**O que mudou** ([D-101](DECISIONS.md), atualização da revisão do PR #98):

- **I1.** `readers._release_decoded`, depois de cada página, conta o que o
  pypdf decodificou e, com mais de 16 MB de cópias guardadas, as solta
  (`decoded_self = None`). O mesmo livro fica plano em ~194 MB (pico 337 MB),
  e mais rápido (4,9 s contra 9,9 s). `CORPUS_MAX_STREAM_BYTES` caiu de 500
  para **200 MB**; o documento ganhou orçamento — `CORPUS_MAX_DECODED_BYTES`
  (16 GB, uma página que bateu no teto conta como o teto) e
  `CORPUS_MAX_SECONDS` (15 min) —, gasto o qual as páginas restantes saem
  como `DocumentBudgetExceeded`. O comentário do teto e o D-101 dizem o que
  ele limita e o que não: uma página patológica de operadores não é
  interrompida no meio.
- **I2.** Mais de 20% das páginas de fora, e ao menos 3, é `falhou` (saída 1;
  nada novo gravado; um livro já indexado mantém a versão anterior; a próxima
  `ingerir` tenta de novo), decidido assim que a conta fecha. A linha
  `PÁGINAS IGNORADAS` é uma anotação `::warning::` (contagens, classe do erro,
  caminho redigido). O `status` dá a esses livros o rótulo
  `PÁGINAS IGNORADAS` com a contagem, soma todos numa linha, chama a nota de
  truncamento de `AVISO` e reserva `VERSÃO ANTERIOR` para a versão nova que
  não pôde ser lida — a contagem vive na frase de `error`
  (`skipped_pages_note`/`skipped_pages_in`, sem migração), e uma versão nova
  que falha carrega a frase da anterior. `conhecimento.yml` ganhou a entrada
  booleana `forcar`, que passa `--force` ao plano do LFS e à ingestão, só
  junto de `arquivos` (recusada sem eles, ou com outra ação), por `env:`.
- **I3 — endurecimento de segurança.** `read_upload` lê com
  `UPLOAD_MAX_STREAM_BYTES = 4 MB` por fluxo (abaixo dos 75 MB do pypdf),
  `UPLOAD_MAX_DECODED_BYTES = 32 MB` por arquivo e o limite de páginas
  conferido **antes** de decodificar a primeira; passar de um deles recusa o
  arquivo em português. O arquivo de 684 KB que custava 783 MB agora é
  recusado na página 1 com 42 MB de pico; 40 páginas de 3 MB, recusadas na 11ª
  com 56 MB. Vale também para o PDF que a busca na web traz.
- **M1.** O motivo de cada página pulada é contado pelo nome da classe
  (`ExtractedText.skip_reasons`): na nota, na linha da CLI, na falha. Nunca a
  mensagem.
- **M2.** Um fluxo pequeno que toda página usa fica decodificado (uma vez só,
  testado); um grande é solto e decodificado de novo, e cada vez conta no
  orçamento. O fluxo acima do teto que toda página usa — o pypdf não guarda
  falha — é limitado pela regra dos 20%, que para a leitura cedo (cinco
  tentativas num livro de vinte páginas, testado).
- **M3.** O teste diz o que a numeração garante: nenhum trecho começa ou
  termina na página pulada, e um que a atravesse é citado como `1–3`; o
  D-101 diz o mesmo em vez de "continuam certos".

**Como se sabe que passa.** `test_knowledge_pdf_limits.py` de 18 para 41
testes, 3 novos em `test_knowledge_status.py` e 1 em `test_notebooks.py` (o
422 em português pela rota de upload), nenhum com rede, com PDFs
sintéticos pequenos e limites rebaixados por parâmetro: as cópias guardadas
nunca passam do limite depois de uma página (sem a correção: 12 MB contra
1 MB) e o pico do `tracemalloc` em 8 páginas de 3 MB fica em ~7 MB (sem: 28 MB,
contra o limite de 16 MB do teste); orçamento de bytes e de tempo (relógio
falso); a página que bate no teto custa o teto; o limiar nos dois lados
(2 de 10 passa, 3 de 10 falha, 4 de 20 passa, 5 de 20 falha); o fluxo
compartilhado acima do teto para na 5ª página; o upload recusa pelo limite de
páginas sem extrair nenhuma, pelo orçamento e pelo teto de 4 MB; livro novo
acima do limiar sai `FALHOU`, sem trechos, com saída 1; livro indexado mantém
os trechos; a nota da versão anterior é carregada; rótulos do `status`.
`actionlint` limpo no `conhecimento.yml` (sem `shellcheck` instalado, o shell
dos `run:` não foi analisado por ele).

**Números.** Backend 3743 → 3770 (sem `POSTGRES_TEST_URL`, 3764 passam e 6
pulam). Frontend 762, inalterado. `ruff` e `black` limpos.

**Pendente, e só o autor faz.**

- **Deploy da API** depois do merge: o upload dos Cadernos só ganha os
  limites novos quando a API for reimplantada (é a parte de segurança).
- **`ingerir` de novo**, como já pedia a sessão 47 — agora com o teto de
  200 MB. Se um Ashby sair com `PÁGINAS IGNORADAS … (LimitReachedError ×K)`,
  as páginas dele passam de 200 MB; com `FALHOU … mais que 20%`, o livro não
  entra assim, e a decisão é do autor (tirá-lo, ou subir o teto sabendo do
  custo).

## Sessão 48 — 06/10/26 — PhaseBars no Eco Audit e reordenação de estágios por arraste (Opções 1 e 2)

**Registro escrito depois.** O trabalho chegou a `main` pelo PR #101 sem seção
própria aqui; os outros documentos já o chamavam de "Sessão 48". Esta seção foi
escrita no merge de `main` com o ramo do PR #100, a partir do PR e do item
correspondente em [TODO.md](TODO.md) ("Débitos já quitados"). As sessões do
ramo do PR #100, que tinham sido numeradas 48 a 51 em paralelo, passaram a 49
a 52.

**O que mudou.**

- **Eco Audit — barras por fase (Opção 1).** `PhaseBars`
  (`apps/web/components/eco/PhaseBars.tsx`) desenha as cinco fases do ciclo de
  vida em energia (MJ) e carbono (kg de CO₂), no modo individual e no
  comparativo lado a lado, com `role="figure"`/`role="meter"`, ausência com
  rótulo escrito e o crédito (valor negativo) marcado. As larguras saem de um
  helper puro, `calculateBarWidth`, sobre os números que o backend já devolve.
- **Seleção — reordenação por arraste (Opção 2).** `StageList` ganhou
  arrastar e soltar sobre uma função pura e imutável,
  `reorderStages(stages, from, to)`, com uma alça `⠿` rotulada
  (`selectionExtras.stageDragHandle(n)`); os botões ↑/↓ continuam, porque são o
  caminho de teclado.
- `CardProps` passou a estender `HTMLAttributes` e a repassar o resto das
  props (o arraste precisa dos eventos no cartão), e o tipo saiu no barril de
  `@/components/ui`.

**Números.** Backend 3743, inalterado. Frontend 762 → 778 (+10 em
`PhaseBars.test.tsx`, +6 em `StageList.test.tsx`). O PR registrou 777 e
"+9"; o Vitest conta 778, porque `PhaseBars.test.tsx` tem 10 casos — corrigido
nos documentos no merge.

## Sessão 47 — 06/10/26 — O teto de descompressão do pypdf e os dois Ashby

**O pedido.** A segunda `ingerir` em produção (execução 37473592736, depois do
PR #97) gravou 118 documentos e saiu com 1 por dois `FALHOU`:
`Não foi possível ler o PDF: Limit reached while decompressing. N bytes
remaining.` — os dois Ashby em português de `01-Bibliografia/` (152 e
103,5 MB). Corrigir pela causa sem afrouxar a guarda onde ela protege.

**A causa.** É a guarda do pypdf contra bomba de descompressão:
`pypdf.Configuration.zlib_maximum_output_length`, 75 MB por fluxo
decodificado no pypdf 6.19.0 (a versão que o `pip install` do runner instala
hoje), levantada como `LimitReachedError` em `filters._decompress_with_limit`.
Reproduzida com o pypdf real: um PDF sintético de 118 KB cuja primeira página
decodifica para 120 MB falha com a mesma mensagem; nele o erro sai no
`extract_text()` daquela página, não na abertura do arquivo, e a segunda página
lê normalmente. Qual fluxo dos dois livros estoura não foi inspecionado: são
objetos LFS, e baixá-los aqui gastaria a banda do dono.

**O que mudou** ([D-101](DECISIONS.md), atualização do teto de descompressão):

- `read_pdf` (`app/knowledge/readers.py`) ganhou `max_stream_bytes` e
  `skip_unreadable_pages`, os dois desligados por padrão. `extract_text` — só a
  ingestão do Cérebro a chama — liga os dois, com
  `CORPUS_MAX_STREAM_BYTES = 500_000_000`; `read_upload` (Cadernos) não liga
  nenhum e aplica explicitamente o padrão do pypdf.
- O teto vive no `ContextVar` do pypdf (`apply_configuration`), desfeito na
  saída, com exceção também, e invisível a outra thread. O piso do `pypdf` no
  `pyproject.toml` subiu de 4.2 para **6.18**, a primeira versão com essa API.
- Página que não decodifica, no Cérebro, vira página vazia contada em
  `ExtractedText.skipped_pages` (a numeração das outras não muda). O documento
  é indexado; `error` diz "K de N páginas não puderam ser lidas…";
  `DocumentOutcome` leva `skipped_pages`/`page_count`; a CLI imprime
  `[ingest] PÁGINAS IGNORADAS …` (só contagens, caminho redigido se não
  declarado) e não sai com 1. Nenhuma página legível é falha comum; legíveis
  sem texto continuam `SEM TEXTO`. No upload, a primeira página ilegível ainda
  derruba a leitura.

**Como se sabe que passa.** 18 testes novos em
`test_knowledge_pdf_limits.py`, nenhum com rede; sem a correção o arquivo nem
importa (`CORPUS_MAX_STREAM_BYTES` não existe), e o código antigo, conferido
com o `stash`, recusa em `extract_text` o mesmo PDF sintético com a mensagem de
produção. Um PDF sintético cujo
fluxo decodifica 5 MB além do teto **real** do pypdf: `read_pdf` padrão e
`read_upload` falham com a mensagem de produção, `extract_text` o lê; com o
teto do Cérebro rebaixado, a página pesada é pulada e a outra lida; o teto
volta ao padrão depois da leitura, depois de uma exceção, e uma thread que
lê um upload enquanto outra segura o teto maior ainda é recusada; página
ilegível (um `zlib.error` injetado) pulada com a numeração certa nos trechos,
falha quando são todas, `SEM TEXTO` quando as legíveis são vazias, saída 0 da
CLI, linha redigida para documento não declarado; `max_stream_bytes=0` (que o
pypdf leria como "sem limite") recusado. Medido à mão com o pypdf 6.19: fluxo
de 120 MB lido em 1,0 s (pico de RSS 263 MB); de 450 MB, 5,6 s e 893 MB; de
600 MB, página pulada em 3,4 s com 988 MB; o upload recusa os três em
≤ 0,5 s, com 177 MB.

**Números.** Backend 3725 → 3743 (sem `POSTGRES_TEST_URL`, 3737 passam e 6
pulam). Frontend 762, inalterado. `ruff` e `black` limpos.

**Pendente, e só o autor faz.**

- Decidir se um dos dois Ashby sai (TODO, baixa prioridade: quase certamente
  o mesmo livro em dois scans) — de preferência antes da próxima `ingerir`.
- Depois do merge: **Base de conhecimento (Cérebro)** → `ingerir` de novo (roda
  do código de `main`, sem deploy; só os dois Ashby são baixados e lidos, do
  cache do LFS se dentro de 7 dias) e **Deploy da API** (o piso do pypdf subiu).

## Sessão 46 — 06/10/26 — O NUL do pypdf e a ingestão que não para num documento

**O pedido.** A primeira `ingerir` de **Base de conhecimento (Cérebro)** no
Neon (segunda execução do workflow; a primeira só rodou `status`) falhou
depois de gravar um documento:
`sqlalchemy.exc.DataError: (psycopg.DataError) PostgreSQL text fields cannot
contain NUL (0x00) bytes`, no `replace_chunks` de `_ingest_one`. Corrigir pela
causa, e fazer a ingestão sobreviver a um documento que o banco recuse.

**A causa.** O pypdf devolve U+0000 para um glifo que não consegue mapear (um
`\000` numa string de conteúdo com Helvetica basta, e é como os testes o
reproduzem). O SQLite — o banco de todos os testes — guarda o caractere; o
PostgreSQL recusa o `INSERT` inteiro. E a exceção atravessava `ingest()`: a
CLI saía com traceback, os documentos anteriores ficavam (commit por
documento) e o resto do Cérebro nem era tentado.

**O que mudou** ([D-101](DECISIONS.md), atualização de 06/10):

- **`storable_text()`** (`app/knowledge/readers.py`): remove U+0000 e troca
  *surrogate* — que não codifica em UTF-8 e falha no driver — por U+FFFD;
  nada mais. Aplicada em `read_pdf` (e na mensagem de erro do pypdf), no DOCX,
  em `decode_text` (que só recusava NUL nos primeiros 4 KiB; TXT e Markdown
  passam por ele), em `extract_html` (texto e título), no título e na
  procedência do manifesto e no motivo gravado em `error`. Como defesa em
  profundidade, no `normalise()` do fatiador: todo trecho, `heading` e
  `search_text` sai dele, de qualquer leitor ou de texto colado. Nos Cadernos,
  `NotebookService.ingest` passa título, origem, páginas e `meta` pela mesma
  regra (um texto colado em JSON traz `\u0000` sem leitor nenhum).
- **Um *savepoint* por documento** (`KnowledgeService._ingest_one`): a gravação
  roda em `begin_nested()`; uma recusa do banco volta só aquele documento — o
  novo some, o já indexado recupera trechos e vetores — e ele é registrado
  `falhou` num segundo *savepoint*, pela mesma via de uma versão ilegível
  (`_extraction_failed`, agora "não pôde ser gravada"). O motivo nomeia só a
  classe do erro (`O banco de dados recusou a gravação deste documento
  (DataError); …`): a mensagem do driver traz o SQL e o texto do livro, e o log
  é público. A execução segue, o commit por documento da CLI continua
  funcionando e a saída continua 1. Conexão perdida ainda encerra a execução.

**Como se sabe que passa.** 17 testes novos; 14 falham sem a correção
(conferido com as mudanças de código guardadas no `stash`) e 3 são guardas que
passam dos dois lados — a prova de que a fixture produz o NUL que o pypdf de
fato devolve, a conexão perdida que ainda encerra a execução, e o HTML, cujo
extrator já descartava o NUL (agora contrato, não efeito colateral). Os 14:
trecho, `heading`, `search_text`, título do manifesto, mensagem do parser,
upload de PDF e texto colado nos Cadernos, NUL depois dos 4 KiB de um TXT; e o
*savepoint*: três documentos, o do meio recusado com um
`DataError` levantado **depois** de os trechos novos irem ao banco — os outros
dois gravados, o recusado `falhou` com os trechos antigos de volta, sem SQL nem
parâmetro no motivo, saída 1 da CLI. Dois deles rodam contra PostgreSQL de
verdade (`test_knowledge_ingest_postgres.py`, a guarda `POSTGRES_TEST_URL` que
o job de backend da CI já define): sem a correção, o primeiro reproduz o erro
de produção literalmente; o segundo prova o *savepoint* com o `DataError` real.
Conferido também à mão num PostgreSQL 16 local: a CLI sem a correção morre no
terceiro documento, com ela grava os três.

**Números.** Backend 3699 → 3716 (sem `POSTGRES_TEST_URL`, 3710 passam e 6
pulam; com ele, os 3716 passam). Frontend 762, inalterado. `ruff` e `black`
limpos.

**Fica de fora, e é anterior.** Um nome de arquivo que não decodifica como
UTF-8 (só possível no Linux) quebra a pré-passagem com `UnicodeEncodeError`
antes de qualquer escrita — fora do *savepoint*, que só cobre a gravação. Os
nomes do Cérebro vêm do git em UTF-8.

**A revisão achou o que a correção não cobria: o log público.** O traceback
daquela execução (37415600025, job 112113411666, passo "Ingerir") trazia
`[SQL: INSERT INTO knowledge_chunk …]` e `[parameters: {…}]` com ~1000 trechos
de um livro licenciado. O *savepoint* registra o que o banco recusa dentro
dele; a conexão perdida, o commit por documento e as escritas fora dele ainda
subiam ao `main` como exceção crua — e a frase "sem SQL nem texto no log" só
valia para as falhas registradas. Na mesma sessão:

- `ingest`, `embed` e `prune` capturam `SQLAlchemyError` no `main` e imprimem
  só o nome da classe, saída 1, sem traceback (`status` e `lfs_plan` já o
  faziam). O motor de `app/db/base.py` ganhou `hide_parameters=True`, para toda
  outra porta (log da API, outros workflows).
- O *savepoint* também captura o `UnicodeEncodeError` que o driver levanta cru
  para um *surrogate* (o comentário dizia que ele viria embrulhado num
  `StatementError`; não vem). Erro de decodificação fica de fora de propósito.
- Documentado: no SQLite de desenvolvimento, sem a receita de BEGIN do
  conftest, cada `RELEASE` do *savepoint* grava de verdade — uma ingestão pela
  API ali é por documento, não atômica; o PostgreSQL não muda. A docstring de
  `_storable_meta` dava o motivo errado (é `json`, que aceita `\u0000`; o que
  falha é o *surrogate* cru do `ensure_ascii=False`).
- 9 testes novos: o sentinela nos parâmetros de um `OperationalError` (conexão
  perdida) e de um `IntegrityError` (no commit por documento) não aparece na
  saída da CLI, nem SQL, nem traceback; o mesmo para `embed` e `prune`; o motor
  da aplicação esconde o parâmetro num erro real do SQLite; um `IntegrityError`
  real no *flush* (ordinal repetido) e o `UnicodeEncodeError` real do driver
  custam só o documento; o ramo "Nem a falha pôde ser registrada"; e `meta`/
  `origin` de uma fonte de caderno sem NUL nem *surrogate*. Os 5 da CLI e o do
  *surrogate* falham sem a correção.

**Números (com a revisão).** Backend 3716 → 3725 (sem `POSTGRES_TEST_URL`,
3719 passam e 6 pulam). Frontend 762, inalterado.

**Pendente, e só o autor faz.**

- **Apagar o log da execução 37415600025** (Actions → a execução → ⋯ →
  **Delete all logs**, ou `DELETE /repos/Streeft/MaterialSelect-AI/actions/runs/37415600025/logs`).
  Ele tem texto de livro licenciado num log público; não depende do merge, e o
  código não alcança um log já publicado. Conferir também os logs das execuções
  `conhecimento_*` (TODO A7).
- Depois do merge: **Deploy da API** (os uploads dos Cadernos rodam na API) e
  **Base de conhecimento (Cérebro)** → `ingerir` de novo — ela roda no runner,
  do código de `main`, e não depende do deploy; os documentos já gravados saem
  `inalterados`.

## Sessão 45 — 30/09/26 a 05/10/26 — O Cérebro entra em produção

**O pedido.** "Resolva a ingestão do Links.md e ative o RAG" — o passo 3 do A7,
que a sessão 36 deixou como pergunta. O autor trabalha só na nuvem, e o
`KNOWLEDGE_DIR` de produção está vazio. Entre só palavras e palavras mais
vetores, escolheu as duas, aceitando que o texto dos livros vá à API de
embeddings do Gemini no plano gratuito. Custo zero continua restrição dura.

**O que a medição mudou no plano.** O Cérebro tem 241 PDFs, mas 120 objetos LFS
distintos (631 MB): 121 são cópias byte a byte, que a ingestão teria indexado
duas vezes. E a busca, como era, lia o corpus inteiro duas vezes por chamada de
IA — a ≈18 mil trechos, 135–300 MB de transferência e 300–500 MB de pico numa
VM de 512 MB. Ingerir sem mudar a consulta teria derrubado a API na primeira
pergunta. Daí o [D-101](DECISIONS.md), em cinco tarefas de código dirigidas por
subagentes, mais revisão, duas rodadas de correção e esta documentação:

- **Cliente de embeddings** (`app/knowledge/embeddings.py`):
  `KNOWLEDGE_EMBEDDING_DIMENSIONS`, enviado como `dimensions` e conferido em
  todo vetor; erro HTTP tipado com `retry_after` e `daily`; a regra
  `embedding_matches` (modelo e dimensão).
- **Ingestão segura** (`app/knowledge/service.py`, `ingest.py`): ponteiro LFS
  não toca o banco, cópia byte a byte entra uma vez, versão nova ilegível mantém
  a anterior, `SEM TEXTO` é aviso, commit por documento, `--no-embed`, log
  redigido fora do manifesto.
- **`python -m app.knowledge.embed`**: preenchimento retomável dentro da cota,
  com ritmo, 429 por minuto e diário, 400 em lote e sozinho com trecho-canário,
  e backoff para 5xx.
- **Índice em memória** (`app/knowledge/index.py`): BM25 igual bit a bit ao de
  referência, vetores de uma identidade em `array('f')`, impressões digitais,
  acréscimo incremental; e o filtro por dimensão também nos Cadernos, onde um
  vetor de outro tamanho derrubava a semântica de toda consulta.
- **`python -m app.knowledge.status`**, os campos `knowledge_embedding_model` e
  `knowledge_embedding_dimensions` em `/api/health`, o workflow
  `conhecimento.yml` e o `provedor-ia.yml` gravando modelo e 768 juntos.

**A revisão** achou dois problemas importantes e onze menores, todos corrigidos
com teste que falha sem a correção: um 400 persistente — o Gemini responde a
uma chave errada com 400, não 401 — virava job verde mandando um pedido por
trecho, e o `replace_chunks` deixava vetor órfão no SQLite, herdado por trecho
novo de id reusado. A rerrevisão achou mais dois menores: três trechos
vizinhos sempre recusados paravam toda execução no mesmo ponto (resolvido com
o trecho-canário) e a chave podia vazar em parte quando atravessava o corte de
300 caracteres da mensagem (agora trocada antes do corte).

**Documentação.** D-101, com notas de atualização no D-47, no D-93 e no D-100;
A7.3 entregue em código e cinco pendências novas de baixa prioridade no TODO;
13-deploy.md §5-septies com o passo a passo e as linhas de sucesso; 09, README,
`CLAUDE.md` (os dois), `PROJECT_CONTEXT.md`, os `.env.example`, o README do
Cérebro e o comentário do `Dockerfile.api` (o `pypdf` é dependência principal
desde o D-92).

**O merge com `main`.** Enquanto o ramo andava, `main` ganhou a ingestão
direcionada (sessão 39: `--file`/`--path` e `--force` na CLI,
`KnowledgeService.ingest(paths=…)` e a ação `conhecimento_indexar_links` do
`admin-banco.yml`). As duas metades foram juntadas sem que nenhuma perdesse
garantia: uma execução direcionada passa pela mesma pré-passagem — lista de
remoção primeiro, ponteiro LFS recusado sem tocar a linha, versão anterior
mantida —, e `--force` não libera nem ponteiro nem arquivo removido. A escolha
sobre cópias: **um arquivo nomeado entra mesmo que exista cópia idêntica em
outro caminho não nomeado** (o operador pediu aquele caminho), e entre nomeados
idênticos vale a regra de sempre, um só. `resolve_targets` passou a recusar link
simbólico em qualquer passo do caminho (a versão de `main` checava o caminho já
resolvido, que nunca é link) e a devolver os caminhos na forma de `discover()`.
O `conhecimento.yml` ganhou a entrada `arquivos` de `ingerir`: com
`Links.md`, o LFS não é baixado — é o atalho do pedido original. A ação
`conhecimento_indexar_links` ficou, com `--no-embed` e sem as chaves de IA no
ambiente do `admin-banco.yml`, pela regra de uma identidade de vetor só. No
`CLAUDE.md`, o merge também desfez artefatos de edição de `main` (aspas com
barra, um `\n` literal) e devolveu o parágrafo final do gstack, apagado sem
menção no commit.

**A revisão final** da branch inteira achou duas falhas Importantes e seis
Menores, e as oito foram corrigidas. (1) A noturna podia mandar ao Gemini
gratuito o texto de um documento já posto em `removidos.txt` e ainda não
tirado da base — o prune é manual; o `embed` agora lê a lista pelo leitor
único (`app/knowledge/removal.py`, caminho e sha256), deixa esses trechos de
fora contando-os num aviso sem nome, e com a lista ilegível sai com 1 antes de
qualquer pedido. (2) O cache do LFS expira em 7 dias sem uso, então quase toda
`ingerir` real baixaria de novo os ≈631 MB, e duas num mês passariam da banda
gratuita de 1 GB — que bloqueia o LFS da conta inteira. O `oid` de um ponteiro
é o sha256 do arquivo, o mesmo checksum da base: a pré-passagem da ingestão
passou a usá-lo como *digest* do ponteiro (um ponteiro para os bytes já
indexados no mesmo caminho sai `inalterado` sem ser lido; dois ponteiros do
mesmo objeto são cópias), `KnowledgeService.lfs_plan()` lê as mesmas decisões
para dizer o que baixar, e `python -m app.knowledge.lfs_plan` é o passo novo do
workflow, que agora instala o Python antes do LFS e baixa arquivo a arquivo com
`git lfs smudge` (o `--include` do `git lfs pull` separa padrões por vírgula, e
40 caminhos do Cérebro têm vírgula). E as Menores: uma execução direcionada não
cria mais a segunda cópia de um arquivo já indexado noutro caminho presente
(lido do banco; a escolha de cópias do merge, acima, foi substituída);
`[ingest] ERRO:` diz a posição do `--file`, nunca o caminho; `limite_pedidos` e
`lote` conferidos pela string inteira, e `arquivos` com outra ação é erro; a
noturna para em 1000 pedidos; e a documentação ganhou o aviso de concorrência
nos dois sentidos (a noturna cancela uma ação de `admin-banco` na fila), a
banda de LFS real e o `1 inalterados` do `Links.md`.

**Números.** Backend 3338 → 3552 no ramo, nenhum skip; com o merge,
3624 (os 3395 de `main` mais os do ramo e os testes novos da ingestão
direcionada); com a revisão final, 3660. Com o segundo merge de `main` (o PR #94, sessão
44), 3699 coletados: 3695 passam e os 4 de `test_notebook_quota_postgres.py`
pulam sem `POSTGRES_TEST_URL` e rodam na CI. O PR #94 trouxe 39 testes
coletados, não os 12 que a sessão 44 declara (`main` coleta 3433, não 3407 —
testes parametrizados contam um por caso). Frontend: 753 no ramo, inalterados;
762 com o PR #94.

**Pendente, e só o autor faz.** Depois do merge: **Deploy da API** →
**Provedor de IA** (`gemini`) → **Base de conhecimento (Cérebro)** `status` →
`ingerir` (fora do horário de aula) → os vetores à noite, ou já com
`embeddings` → `status` semanal até `faltam 0`. E as decisões dele: tirar do git
as 121 cópias, os dois Ashby em português, os limites do Neon e a memória do Fly
depois da primeira consulta (TODO).

---

## Sessão 44 — 02/10/26 — Lote quádruplo de melhorias: Seleção, Busca, Dimensionador e Eco Audit (Opções 1 a 4)

**O pedido.** O usuário solicitou a implementação simultânea de todas as quatro frentes de melhoria restantes do backlog funcional na mesma Pull Request: *"fazer opção 1, 2, 3 e 4 juntas na mesma PR"* e *"não se esqueça de sempre atualizar os arquivos .md com todas as atualizações feitas ao longo do tempo, inclusive de PRs antigas que você realizou"*, mantendo a diretriz de total autonomia: *"faça tudo, não quero mexer um músculo, apenas farei o merge..."*.

**As frentes atendidas:**

1. **Opção 1 (P0-1 / Seleção) — Duplicação de estágio na pilha:**
   - **O problema:** Na plataforma de seleção de materiais, o usuário podia criar novos estágios (`limit`, `tree`, `process`, `material`, `chart`), reordená-los para cima e para baixo ou excluí-los, mas não havia mecanismo para duplicar um estágio existente. Para testar variações de limites ou isolar hipóteses sem perder a parametrização original, o projetista precisava recriar manualmente todos os critérios e grupos de restrições.
   - **A solução:**
     - Criada a função pura `duplicateStage(stage: StageState): StageState` em `apps/web/components/selection/StageList.tsx`.
     - Implementado deep clone recursivo para estágios do tipo `limit` (`ConstraintGroupState` e `ConstraintState`), atribuindo novos identificadores gerados via `nextEditorId("stage")`, `nextEditorId("group")` e `nextEditorId("constraint")` para prevenir colisões de estado no React.
     - Suporte a clonagem de eixos de gráficos (`chart`), listas de slugs de classes (`tree`, `material`) e processos (`process`).
     - Adição automática da etiqueta `(cópia)` no rótulo quando o estágio possui nome definido (`stage.label.trim() ? `${stage.label} (cópia)` : ""`).
     - Inclusão do botão de ação `⧉` (`IconButton`) no cabeçalho de cada card de estágio, posicionado antes dos botões de movimentação (↑/↓), devidamente internacionalizado via `t.stageDuplicate(index + 1)` em `apps/web/lib/i18n.ts`, inserindo a cópia logo abaixo do estágio original (`stages.splice(index + 1, 0, copy)`).
     - Cobertura de testes unitários em `apps/web/components/selection/StageList.test.tsx` (+3 testes frontend validando duplicação de limit stage, chart stage e clique no botão via Harness).

2. **Opção 2 (P1-1 / Busca Avançada e Destaque de Trecho) — Ordenação por relevância e Highlight:**
   - **O problema:** A busca textual no catálogo (`/catalogo`) realizava apenas ordenação alfabética por nome (`material.name ASC`), sem priorizar correspondências exatas ou inícios de termo sobre ocorrências secundárias em descrições. Além disso, os trechos correspondentes aos termos pesquisados não eram destacados visualmente na lista, dificultando a localização rápida de termos específicos em grades densas de propriedades.
   - **A solução:**
     - **Backend (`apps/api/app/repositories/material_repository.py`):** Ao receber uma consulta textual `q` sem critério explícito de ordenação, a ordenação padrão (`name`) passa a calcular uma pontuação de relevância ponderada via expressão SQL `case`:
       - Correspondência exata no nome do material: peso 100
       - Prefixo do nome (`name ILIKE query%`): peso 50
       - Ocorrência exata como palavra completa ou substring no nome (`name ILIKE %query%`): peso 20
       - Prefixo de categoria/família (`category ILIKE query%`): peso 15
       - Ocorrência na descrição (`description ILIKE %query%`): peso 10
       - Ocorrência nas normas e designações comerciais (`standards ILIKE %query%`): peso 5
       - Desempate alfabético secundário por `material.name ASC`.
     - **Extração de termos positivos (`apps/api/app/services/search_query.py`):** Criada a função `extract_positive_terms(query: str) -> list[str]`, que extrai palavras livres de busca, descartando filtros de campo (ex.: `densidade:>2.5`) e termos negativos (`-ferro`), normalizando e ordenando por comprimento decrescente para permitir casamento seguro de expressões regulares no cliente (+5 testes em `apps/api/app/tests/test_search_query.py`).
     - **Componente de destaque (`apps/web/components/ui/HighlightText.tsx`):** Novo componente acessível que fatiará strings de texto renderizando trechos correspondentes envoltos na tag `<mark>` com estilo harmonizado ao tema (`bg-amber-100 dark:bg-amber-900/40 text-inherit rounded-sm px-0.5`), tratando caracteres especiais de regex e preservando nós puros para termos não casados (+5 testes em `apps/web/components/ui/HighlightText.test.tsx`).
     - **Integração nas telas de catálogo:** `MaterialRows.tsx`, `MaterialCards.tsx`, `MaterialList.tsx` e `apps/web/app/app/catalogo/page.tsx` agora recebem e propagam a query de busca ativa, destacando termos nos títulos e dados textuais dos materiais.

3. **Opção 3 (P2 restante / Dimensionador Estrutural) — Geometrias circulares maciças no solver:**
   - **O problema:** O dimensionador de componentes de engenharia (`apps/api/app/calculations/load_cases.py`) contemplava apenas vigas de seção maciça retangular/quadrada, amarrando casos clássicos de hastes, eixos de transmissão cilíndricos e colunas circulares sujeitas à flambagem elástica de Euler.
   - **A solução:**
     - Implementados três novos casos de carga analíticos baseados rigorosamente na metodologia de índices de mérito de Michael F. Ashby:
       - `viga-circular-rigidez`: flexão elástica em viga cilíndrica de seção transversal circular de raio livre $r$. Momento de inércia $I = \frac{\pi r^4}{4}$ e área $A = \pi r^2$. Eliminação da variável livre de dimensão resulta no índice de mérito de rigidez $M_1 = \frac{E^{1/2}}{\rho}$ e constante de acoplamento estrutural $C_1 = 2 \left(\frac{L^5 F}{\pi \delta}\right)^{1/2}$.
       - `viga-circular-resistencia`: resistência mecânica em flexão até o escoamento. Módulo de resistência à flexão $W = \frac{\pi r^3}{4}$. Eliminação da dimensão resulta no índice de mérito de resistência $M_1 = \frac{\sigma_y^{2/3}}{\rho}$ e constante de acoplamento $C_1 = (4\pi)^{1/3} (F L)^{2/3}$.
       - `coluna-circular-flambagem`: compressão axial com flambagem elástica de Euler para coluna circular maciça sob carga crítica $P_{crit} = \frac{\pi^2 E I}{c_1 L^2}$. Índice de mérito $M_1 = \frac{E^{1/2}}{\rho}$ e constante de acoplamento $C_1 = 2 \left(\frac{F L^2}{\pi^2 c_1}\right)^{1/2}$.
     - Cobertura de testes unitários em `apps/api/app/tests/test_load_cases.py` (+4 testes backend validando derivações analíticas, estabilidade numérica e consistência com os outros casos de carga).

4. **Opção 4 (P3 restante / Eco Audit) — Comparação lado a lado de múltiplos materiais:**
   - **O problema:** O módulo Eco Audit permitia apenas a auditoria de um único material por vez, exigindo que o engenheiro realizasse duas auditorias manuais separadas e anotasse valores para calcular variações de pegada de carbono e demanda de energia entre materiais alternativos (ex.: Aço vs. Alumínio vs. Compósito).
   - **A solução:**
     - **Backend (`apps/api/app/schemas/eco.py`, `services/eco_service.py`, `routers/eco.py`):**
       - Definidos os schemas `EcoMaterialInput` (material ID, massa, fração reciclada e rota de fim de vida), `EcoComparisonRequest` (lista de materiais com premissas compartilhadas de transporte e uso) e `EcoComparisonResultOut`.
       - Implementado o serviço de comparação no `eco_service.py` calculando auditorias completas individuais, deltas absolutos e percentuais em energia embodied e pegada de carbono ($\Delta E = E_B - E_A$, $\Delta CO_2 = CO_{2,B} - CO_{2,A}$), identificação de vencedores (`winner_energy`, `winner_carbon`) com margem percentual de economia, e breakdown detalhado de variações por fase do ciclo de vida.
       - Rota `POST /api/eco/comparar`.
       - Testes de integração em `apps/api/app/tests/test_eco_api.py` (+3 testes backend validando rota, cálculo de deltas e validação de requisições).
     - **Frontend (`apps/web`):**
       - Tipos tipados em `types.ts` (`EcoMaterialInput`, `EcoComparisonRequest`, `EcoComparisonResult`).
       - Cliente HTTP em `apps/web/lib/api.ts` (`compareEcoAudits`) com teste unitário em `apps/web/lib/api.test.ts` (+1 teste).
       - Chaves de internacionalização completas em `apps/web/lib/i18n.ts` (`ptBR.eco`).
       - Interface gráfica em `apps/web/app/app/eco/page.tsx` com alternador de abas ("Individual" vs. "Comparar dois materiais"), formulários lado a lado para Material A e Material B, painel unificado de premissas logísticas e operacionais, pódios visuais destacando os materiais com menor impacto ambiental e tabela analítica de variação por fase com cores semânticas e deltas explícitos.

**Números consolidados:**
- Backend: 3395 → **3407** testes (+12 testes: +4 em `test_load_cases.py`, +5 em `test_search_query.py`, +3 em `test_eco_api.py`, nenhum skip, todos verdes).
- Frontend: 753 → **762** testes (+9 testes: +5 em `HighlightText.test.tsx`, +3 em `StageList.test.tsx`, +1 em `api.test.ts`, todos verdes).

---

## Sessão 43 — 02/10/26 — Deslocamentos astronômicos positivos e calc() dominante no extrator HTML (Opção 1)

**O pedido.** O usuário deu continuidade às melhorias e solicitou: *"atue na opção 1"* do backlog em `docs/TODO.md` (*"Ocultação por CSS inline que o extrator ainda não lê — deslocamento positivo grande e matemática calc() sem literal muito negativo"*), sob a diretriz: *"faça tudo, não quero mexer um músculo, apenas farei o merge..."*.

**O problema.**
No extrator de conteúdo HTML dos Cadernos (`apps/api/app/notebooks/html_text.py` / D-97 / D-99):
1. **Deslocamentos positivos grandes:** Vetores de injeção de prompt podem usar valores positivos extravagantes (como `position:absolute;left:9999px`, `right:9999px`, `margin-left:99999px`, `translate:10000px 0` ou `transform:translate(99999px, 0)`), empurrando caixas de texto inteiramente para fora da viewport/página visível para o leitor humano, enquanto o extrator anterior descartava apenas offsets negativos (`_far_negative`).
2. **Matemática em `calc()` com termo negativo dominante:** Expressões como `calc(50% - 20000px)` ou `calc(100% - 99999px)` combinam uma porcentagem sem base fixa a priori com um operando negativo muito grande. Anteriormente, como a porcentagem não possuía dimensão base no leitor de CSS inline, o `_px()` retornava `None` e caía na heurística de matemática não avaliada, que deixava a caixa passar para não descartar indevidamente regras legítimas de centralização como `calc(50% - 10px)` ou `calc(50% - 600px)`.

**A solução.**
1. **Descarte de deslocamentos positivos astronômicos (`apps/api/app/notebooks/html_text.py`):**
   - Definida a constante `_FAR_POSITIVE_PX = 9999.0`, limiar que ultrapassa qualquer layout razoável ou largura de tela e corresponde ao idiom clássico de posicionamento off-screen.
   - Implementado o helper `_far_positive(value)` cobrindo comprimentos literais absolutos (`px`, `pt`, `em`, etc.), viewport units (`vw`, `vh`), porcentagens puras (>= 1000%), e transformações/traduções.
   - Implementado o helper `_far_extreme_negative(value)` para bordas invertidas (`right`, `bottom`, `inset-*-end`), onde um valor negativo astronômico também empurra o elemento para fora da viewport à direita ou abaixo.
   - Estendido `_all_sides(shorthands)` e atualizado `_conceals()` para inspecionar `pos_all` com `_far_positive()`, `pos_reverse` com `_far_extreme_negative()`, `text-indent`, `margin` e transformações/traduções (`_translations()`).
2. **Avaliação afim de `calc()` em `_far_negative()` e `_far_positive()`:**
   - Definida `_VIEWPORT_MAX_PX = 10000.0`.
   - Em `_far_negative(value)`, quando `_px(value)` retorna `None` devido a porcentagens sem base, o valor é avaliado nos dois extremos do espaço afim: `px_0 = _px(value, percent_of=0.0)` e `px_max = _px(value, percent_of=_VIEWPORT_MAX_PX)`. Se ambos resultarem em `<= -_FAR_PX` (`-500.0px`), comprova-se que o termo negativo domina para qualquer largura de tela entre 0 e 10.000 px, marcando a caixa como oculta (cobrindo `calc(50% - 20000px)` e `calc(100% - 99999px)`).
   - Centralizações legítimas e ajustes suaves (como `calc(50% - 10px)` e `calc(50% - 600px)`) retornam `px_max > -500.0` e permanecem totalmente visíveis e legíveis.
   - Adicionada regex `_SUBTRACTED_LITERAL` para capturar subtrações com espaços em expressões matemáticas não avaliadas (ex.: `- 99999px`).
3. **Cobertura de testes automatizados (`apps/api/app/tests/test_html_hidden_css.py`):**
   - 8 novos casos adicionados à matriz parametrizada `HIDING` (deslocamentos positivos em `left`, `right`, `margin-left`, `translate`, `transform`, e subtrações dominantes em `calc()`).
   - 2 novos casos adicionados à matriz parametrizada `VISIBLE` (`left:9999px` e `position:static;left:9999px`).
   - 3 novas funções de teste dedicadas:
     - `test_large_positive_displacement_hides_prompt_injection`: valida descarte de caixas com `left:99999px` e `margin-left:10000px`.
     - `test_calc_with_dominant_negative_operand_hides`: valida descarte sob `calc(50% - 20000px)` e `calc(100% - 99999px)`.
     - `test_calc_centering_and_normal_offsets_remain_visible`: comprova que centralizações legítimas em `calc(50% - 10px)` e `calc(50% - 600px)` continuam sendo lidas normalmente.
4. **Documentação e governança:**
   - `docs/TODO.md`: removida a pendência correspondente de "Baixa prioridade" e registrado o débito quitado com todos os detalhes técnicos.
   - `CLAUDE.md`, `docs/PROJECT_CONTEXT.md` e este changelog atualizados.

**Números.** Backend 3382 → 3395 (+13 testes, nenhum skip, todos verdes). Frontend 753 (inalterado).

---

## Sessão 42 — 02/10/26 — Herança de CSS visibility e resgate por visibility:visible no extrator HTML (Opção 1)

**O pedido.** O usuário escolheu a **Opção 1** do backlog de baixa prioridade em `docs/TODO.md`: *"Ocultação por CSS inline que o extrator ainda não lê — visibility:hidden num ancestral cujo filho diz visibility:visible"* ("atue na opção 1", sob a diretriz "faça tudo, não quero mexer um músculo, apenas farei o merge...").

**O problema.**
No extrator de conteúdo HTML dos Cadernos (`apps/api/app/notebooks/html_text.py`), qualquer declaração `visibility:hidden` ou `visibility:collapse` classificava o nó como `concealed = True` via `_conceals()`. Quando um nó é considerado oculto/concealed, a função `_skipped()` descarta sumariamente a subárvore inteira durante a varredura (`_walk()`), impedindo que qualquer elemento filho que declare explicitamente `style="visibility:visible"` fosse inspecionado ou renderizado. Pela especificação do W3C CSS, diferentemente de `display:none` (que remove a caixa do fluxo de formatação), `visibility` é uma propriedade herdada que oculta o conteúdo do elemento pai mas permite expressamente que descendentes restaurem sua visibilidade declarando `visibility:visible`.

**A solução.**
1. **Semântica de herança CSS no extrator (`apps/api/app/notebooks/html_text.py`):**
   - No dataclass `_Inherited`, adicionado o campo `visible: bool = True` .
   - Na função `_inherit()`, o valor de `visibility` é interpretado conforme o padrão CSS: se contiver `hidden` ou `collapse`, define `visible = False`; se contiver `visible` ou `initial`, define `visible = True`; caso contrário, herda `outer.visible`.
   - Na função `_unreadable()`, elementos com `state.visible == False` passam a ter seu texto silenciado (`node.mute = True`), transformando os nós de texto diretos em `" "` sem descartar prematuramente seus elementos filhos.
   - Na função `_conceals()`, removida a verificação de `visibility`, reservando `concealed` estritamente para propriedades irreversíveis por descendentes (`display:none`, `content-visibility:hidden`, `clip`/`clip-path` vazio, deslocamentos para fora da página).
   - Na função `_style_hides()`, mantida a identificação de `visibility:hidden` e `collapse` para declarações isoladas de atributos inline, preservando a coerência das suítes de teste de nós ocultos.
2. **Cobertura de testes automatizados (`apps/api/app/tests/test_html_hidden_css.py`):**
   - 4 novos testes unitários e de regressão:
     - `test_a_child_with_visibility_visible_inside_visibility_hidden_is_read`: comprova que texto com injeção sob `visibility:hidden` é descartado, enquanto o filho com `visibility:visible` é preservado.
     - `test_deeply_nested_visibility_override`: valida cadeias profundas de aninhamento alternando `hidden` e `visible`.
     - `test_visibility_hidden_without_override_drops_all_descendants`: garante que ancestrais ocultos sem resgate continuam descartando todos os títulos, parágrafos e tabelas descendentes.
     - `test_table_and_heading_with_visibility_visible_inside_hidden_parent`: comprova a recuperação de títulos e tabelas de dados que declaram `visibility:visible` dentro de contêineres ocultos.
   - Adicionados `visibility:visible` e `visibility:initial` à matriz de casos legíveis `VISIBLE`.
3. **Documentação e governança:**
   - Atualizados `docs/TODO.md` (movendo o item para débitos quitados), `CLAUDE.md`, `docs/PROJECT_CONTEXT.md` e este changelog.

**Números.** Backend 3376 → 3382 (+6 testes, nenhum skip, todos verdes). Frontend 753 (inalterado).

---

## Sessão 41 — 01/10/26 — Correção de guardrails de IA e exportação nativa PPTX (B2)

**O pedido.** O usuário reportou um erro em produção nas guardrails de IA do laudo técnico:
> `10. Interpretação técnica (IA)`
> `Interpretação por IA não disponível.`
> `Interpretação por IA não disponível: A explicação gerada citou números que o cálculo não produziu (80, 200); a resposta foi descartada.`

E em seguida solicitou a implementação da **Opção A** (Backlog B2 de `docs/TODO.md`): *"implemente a opção A"*, sob a diretriz: *"faça tudo, não quero mexer um músculo, apenas farei o merge..."*.

**Os problemas.**
1. **Falso positivo das guardrails de IA em números do RAG:**
   - Quando o RAG recuperava um trecho citado de documento (ex.: `[1] Livro ... — p. 80-200`), a LLM naturalmente citava as páginas ou dados numéricos contextuais do texto de referência. Porém, `_result_context()` em `app/services/ai_service.py` injetava em `context.numbers` exclusivamente os números computados pelo estudo de seleção, omitindo completamente os números presentes nos blocos de referência do prompt.
   - Em `app/ai/guardrails.py`, o validador de agrupamento de milhares com vírgula assumia incorretamente que qualquer número com vírgula (como `80,0` em notação pt-BR) era agrupamento de milhar se não tivesse 3 dígitos após a vírgula, descartando a vírgula e transformando `80,0` em `800.0`, o que violava a isenção de inteiros até 100.
2. **Exportação PPTX nativa do Report (B2):**
   - O modelo `Report` da Fase 7 possuía exportadores em CSV, XLSX, HTML e DOCX, mas o exportador nativo em apresentações de slides PowerPoint (`pptx.py`) não possuía renderizador completo com rotas públicas expostas na API nem botões no frontend.

**A solução.**
1. **Correção nas guardrails de IA (`apps/api/app/ai/guardrails.py` e `apps/api/app/services/ai_service.py`):**
   - `ai_service.py`: `_result_context()` agora extrai e inclui em `context.numbers` todos os números literais presentes nos trechos recuperados do RAG (`chunk.content`), títulos e blocos de referência montados para o prompt (como `p. 80-200`), além de limites de restrições e contribuições brutas.
   - `guardrails.py`: ajustada a verificação de agrupamento de milhares para exigir estritamente blocos de 3 dígitos antes de remover vírgulas no formato americano, preservando decimais em pt-BR e garantindo que inteiros e contagens até 100 permaneçam isentos.
2. **Exportador nativo em PPTX (`apps/api/app/exporters/pptx.py`):**
   - Renderização limpa e profissional em formato 16:9 (`python-pptx`) seguindo o sistema de design Ashby (Navy `#1B365D`, Ink `#6B7280`, Border `#E5E7EB`).
   - Slide de título, tabelas paginadas automaticamente com blocos de até 10 linhas com numeração de continuação `(1/N)`, tratamento explícito de ausência (`"ausente"`), slide dedicado à narrativa da IA no laudo técnico e slide mandatório com os três avisos de limitação de uso, reprodutibilidade e dados fictícios.
3. **Endpoints na API (`apps/api/app/routers/exports.py`):**
   - `GET /api/exports/catalogo.pptx`
   - `GET /api/exports/estudos/{id}.pptx`
   - `GET /api/exports/estudos/{id}/laudo.pptx`
   - Atualizado `LAUDO_SUPPORTED_FORMATS = ("html", "docx", "pptx")`.
4. **Integração no Frontend (`apps/web`):**
   - `api.ts`: adicionado `"pptx"` ao tipo `ExportFormat` e suporte a formato em `studyLaudoUrl(studyId, responsible, format)`.
   - `i18n.ts`: adicionada chave `pptx: "PPTX"` ao dicionário de exportações.
   - `ExportButtons.tsx`: incluída opção PPTX no menu dropdown de exportações.
   - `api.test.ts`: testes de URLs de exportação cobrindo PPTX.

**Números.** Backend 3362 → 3376 (+14 testes: 11 de PPTX em `test_exports_pptx.py`, 2 em `test_ai_guardrails.py`, 1 em `test_ai_api.py`, nenhum skip, todos verdes). Frontend 752 → 753 (+1 teste em `api.test.ts`, todos verdes).

---

## Sessão 40 — 01/10/26 — Localizador de citação do Markdown / Links sem p. 1-1 (D-100)

**O pedido.** O usuário escolheu a **Opção 1** do backlog de baixa prioridade em `docs/TODO.md`: *\"Cérebro — localizador de citação do Markdown (D-100)\"* (\"fazer opção 1\", \"faça tudo, não quero mexer um músculo, apenas farei o merge...\").

**O problema.** Documentos não paginados (como `Links.md` de tipo `LINK` ou vídeos de tipo `VIDEO`) são lidos pelo extrator como tendo uma única página (`page_start=1, page_end=1`). No prompt do RAG (`_reference_block` em `app/ai/prompts.py`), a referência era montada escrevendo cegamente `— p. {chunk.page_start}-{chunk.page_end}`, resultando em `[1] Links indicados — p. 1-1` para documentos não paginados e `p. 42-42` para qualquer trecho contido numa página só de documentos paginados. Além disso, o schema de saída `CitedSourceOut` entregava `page_start` e `page_end` brutos, e o componente `StudyExplanation.tsx` renderizava `(p. 1-1)`.

**A solução.**
1. **Omissão e formatação inteligente no prompt (`apps/api/app/ai/prompts.py`):**
   - Definido `UNPAGINATED_KINDS = frozenset({DocumentKind.LINK, DocumentKind.VIDEO})`.
   - Adicionado helper `_format_pages(chunk: object) -> str`:
     - Se `document_kind in UNPAGINATED_KINDS` → retorna `""` (sem localizador).
     - Se páginas ausentes (`None`) → retorna `""`.
     - Se `page_start == page_end` → retorna `f" — p. {start}"` (ex.: `p. 42`, nunca `p. 42-42`).
     - Se `page_start != page_end` → retorna `f" — p. {start}-{end}"` (ex.: `p. 42-43`).
2. **Camada de serviço de IA (`apps/api/app/services/ai_service.py`):**
   - Ao traduzir fontes citadas válidas em `CitedSourceOut`, anula `page_start=None` e `page_end=None` para qualquer documento com `document_kind in UNPAGINATED_KINDS`.
3. **Frontend (`apps/web/components/ai/StudyExplanation.tsx`):**
   - Ao renderizar fontes consultadas (`sourcesConsulted`), formata página única como `(p. X)` e intervalo como `(p. X-Y)`, sem exibir nada caso `page_start` seja nulo.
4. **Testes automatizados:**
   - `apps/api/app/tests/test_ai_prompts.py`: 5 novos testes em `TestReferenceBlockPageFormatting` cobrindo página única, intervalo, omissão para `LINK`, omissão para `VIDEO` e omissão para páginas ausentes.
   - `apps/api/app/tests/test_ai_api.py`: 1 novo teste garantindo que `/api/ai/explain` devolve páginas nulas para citações de documentos não paginados.
   - `apps/web/components/ai/StudyExplanation.test.tsx`: 1 novo teste cobrindo a renderização de página única no componente React.

**Números.** Backend 3356 → 3362 (+6 testes, nenhum skip, todos verdes). Frontend 751 → 752 (+1 teste, todos verdes).

---

## Sessão 39 — 01/10/26 — Indexação direcionada do Links.md e expurgo do material de curso (A7)

**O pedido.** O usuário solicitou a execução do item **A7** de `docs/TODO.md` e [D-100](DECISIONS.md): *\"Tirar o material de curso da ENG02016 do banco de produção e do histórico (D-100): o que resta\"* (\"faça o A7\", \"faça tudo, não quero mexer um músculo, apenas farei o merge...\").

**O problema.**
1. Na Sessão 36 (30/09/2026), o material didático da ENG02016 foi removido do banco e o histórico foi reescrito, mas três pendências operacionais permaneceram abertas:
   - O `KNOWLEDGE_DIR` no Fly está vazio e o autor trabalha exclusivamente na nuvem (sem base local com os PDFs originais). O script de ingestão genérico (`ingest.py`) varre todo o corpus e falharia em CI/Actions por tentar processar ponteiros Git LFS não baixados. Faltava uma forma de indexar especificamente o `Links.md` restante no RAG de produção diretamente na nuvem.
   - O GitHub mantém cópias em cache de commits reescritos, objetos LFS órfãos e refs de PRs (`refs/pull/*`, especialmente o PR #56 com 65 arquivos de curso fora de qualquer branch), exigindo ticket formal de suporte do repositório para expurgo definitivo.
   - Clones locais antigos feitos antes de 30/09/2026 e logs públicos de workflows de simulação/remoção precisavam de instruções claras de saneamento.

**A solução.**
1. **Ingestão direcionada no serviço de conhecimento (`apps/api/app/knowledge/service.py`):**
   - Adicionado método `resolve_targets(paths: list[str | Path]) -> list[Path]`:
     - Resolução estrita de caminhos relativos ou absolutos dentro de `KNOWLEDGE_DIR`.
     - Rejeição dura contra path traversal (`..`), links simbólicos apontando para fora da raiz e arquivos operacionais (`README.md`, `manifesto.json`, `removidos.txt`).
     - Respeito ao manifesto (`manifesto.json`): arquivos Markdown (`.md`) só são admitidos se explicitamente declarados no manifesto (como `Links.md`). Arquivos não declarados são rejeitados com `ValidationError`.
     - Respeito à lista de exclusão (`Cérebro/removidos.txt`): qualquer alvo na lista de remoção é sumariamente ignorado.
   - Atualizado `KnowledgeService.ingest(paths=...)`: quando alvos específicos são passados, apenas eles são processados (leitura, chunking, geração de embeddings e inserção no banco), mantendo total idempotência.
2. **Suporte a `--file` / `--path` na CLI (`apps/api/app/knowledge/ingest.py`):**
   - Acrescentadas flags `--file` / `--path` (repetíveis, via `action="append"`).
   - Tratamento com captura de `ValidationError` emitindo mensagem clara e código de saída 1.
3. **Ação `conhecimento_indexar_links` no GitHub Actions (`.github/workflows/admin-banco.yml`):**
   - Nova opção no workflow dispatch de administração do banco de dados de produção (Neon).
   - Executa `python -m app.knowledge.ingest --file Links.md` com checkout raso (sem LFS), configurando `DATABASE_URL` e segredos de IA (`AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, etc.) para indexar `Links.md` diretamente no Neon.
4. **Documentação e guias de operação:**
   - Atualizado `docs/13-deploy.md` (§5-bis e §5-ter) documentando a ação `conhecimento_indexar_links` e seu uso seguro.
   - Redigido texto completo em inglês e português para envio ao Suporte do GitHub (`support.github.com/contact`), referenciando o PR #56 e solicitando o purge de LFS, refs e commit cache.
   - Atualizados `docs/TODO.md`, `CLAUDE.md`, `docs/PROJECT_CONTEXT.md` e este changelog.

**Números.** Backend 3347 → 3356 (+9 testes: 7 unitários em `TestTargetedIngest` de `test_knowledge_ingest.py` e 2 de CLI em `test_knowledge_ingest_cli.py`, nenhum skip, todos verdes). Frontend 751 (inalterado).

---

## Sessão 38 — 30/09/26 — Concorrência das cotas em PostgreSQL na CI (Opção B)

**O pedido.** O usuário escolheu a **Opção B** do backlog de baixa prioridade em `docs/TODO.md`: "A concorrência das cotas exercitada contra PostgreSQL na CI" ("faça tudo, não quero mexer um músculo, apenas farei o merge...").

**O problema.** A suíte de testes de cotas dos Cadernos (`test_notebook_quota_atomic.py`) provava apenas a forma do SQL (`UPDATE ... WHERE contador < limite`) contra SQLite em memória. A atomicidade sob concorrência real e row-locking multithread em nível de isolamento READ COMMITTED contra um banco PostgreSQL de verdade (alvo de produção) nunca era exercitada na integração contínua.

**A solução.**
1. **Nova suíte de testes de concorrência multithread (`apps/api/app/tests/test_notebook_quota_postgres.py`):**
   - 4 testes estressando concorrência multithread contra PostgreSQL:
     - `test_concurrent_reservations_from_scratch_postgres`: 20 threads disputando simultaneamente uma cota vazia (comportamento de `ON CONFLICT DO NOTHING` + `reserve` atômico). Exatamente 5 threads obtêm a vaga (limite 5), 15 são recusadas (`taken=False`) e o banco encerra com contador = 5.
     - `test_concurrent_reservations_at_limit_minus_one_postgres`: 20 threads em corrida estrita disputando a última vaga (`already=4, limit=5`). Sob `READ COMMITTED` do Postgres (EvalPlanQual), exatamente 1 thread vence, 19 falham e o contador encerra em 5.
     - `test_concurrent_reserve_and_release_postgres`: 15 threads de reserva e 5 threads de liberação intercaladas. O contador nunca cai abaixo de 0, nunca excede o limite, e no máximo 5 reservas têm sucesso.
     - `test_concurrent_reservations_with_slack_postgres`: 10 threads disputando reservas com folga (`slack=2`) no limite. Exatamente 2 threads vencem, 8 falham e o contador encerra em 7.
   - Respeito à integridade referencial: `AIUsage` referencia `User(id)`, portanto a fixture cria um usuário e projeto padrão antes das threads iniciarem.
   - Pool de conexões dimensionado (`pool_size=30, max_overflow=20`) para prevenir contenção local do pool do SQLAlchemy sob disparos de 20 conexões simultâneas.
   - Fallback gracioso com `pytest.mark.skipif(not _is_postgres_available(), ...) ` para execuções locais sem PostgreSQL.
2. **Integração na CI (`.github/workflows/ci.yml`):**
   - Adicionado serviço de container `postgres:16` com healthcheck ao job `backend`.
   - Instalado extra `.[dev,knowledge,postgres]` no job `backend`.
   - Exportado `POSTGRES_TEST_URL` na matriz Python 3.11 e 3.12, garantindo execução completa dos 3347 testes de backend sem nenhum skip.
   - Adicionado step dedicado no job `migrations-postgres` para execução explícita de `pytest -v --tb=short app/tests/test_notebook_quota_postgres.py`.

**Números.** Backend 3343 → 3347 (+4 testes multithread, nenhum skip, todos verdes). Frontend 751 (inalterado).

---

## Sessão 37 — 30/09/26 — Linha de tabela com pipes não é mais heading (D-97)

**O problema.** `looks_like_heading()` em `app/knowledge/chunking.py` tratava
linhas curtas de tabela (comum em tabelas DOCX via `readers._read_docx` ou
páginas de PDF) como títulos de seção quando começavam por número ou estavam
em caixa alta (ex.: `1 | Aço 1020 | 200`). A linha saía do texto do trecho e
rotulava erroneamente os chunks subsequentes.

**A correção.** Guarda de uma linha em `looks_like_heading()`:
`if " | " in stripped: return False`, posicionada antes dos testes de numeração
e de caixa alta. Linhas com delimitador de coluna de tabela nunca são títulos. O
workaround do `;` em `app/notebooks/html_text.py` (`_not_a_heading`) se
desativa automaticamente para linhas com pipes porque `looks_like_heading` passa
a retornar `False` .

**Testes.** 5 novos testes de regressão em `test_knowledge_chunking.py`
(4 unitários em `TestHeadingDetection` cobrindo número no início, caixa alta,
espaçamento e ausência de falsos positivos em títulos legítimos com pipes
sem espaço, e 1 teste de integração em `TestChunking` provando que linhas de
tabela permanecem no texto do chunk).

**Números.** Backend 3338 → 3343 (+5 testes, nenhum skip, todos verdes).
Frontend 751 (inalterado).

---

## Sessão 36 — 30/09/26 — O material de curso sai do histórico

**O que o autor fez.** Com o PR #85 mesclado, rodou `conhecimento_remover` em
produção. Não há bases locais — o autor trabalha só na nuvem —, então o passo
das bases locais não tinha objeto. Os totais do log não foram copiados para
este registro.

**A reescrita do histórico.** Com a *ruleset* `CI obrigatoria em main`
desligada pelo autor, o histórico foi reescrito com o git-filter-repo 2.47.0
num clone espelho, pelo guia
[`17-limpeza-historico-cerebro.md`](17-limpeza-historico-cerebro.md): as 14
linhas de caminho de `Cérebro/removidos.txt`, as duas regras de
`--replace-text` sobre o manifesto antigo e `git push --force --atomic` de
branches e tags. `main` passou de `873dd53` para `b7dd105`, com a árvore
idêntica. Verificado depois do envio: os 71 caminhos removidos e os nomes dos
alunos aparecem 0 vezes no histórico. O autor religou a *ruleset*.

**O que o guia não previa.** A reescrita colapsou 76 commits duplicados que uma
reescrita anterior tinha deixado em `main` — gêmeos que, sem os arquivos
removidos, eram idênticos —, e `main` foi de 659 para 583 commits. As
assinaturas GPG ("Verified") sumiram dos commits reescritos. O guia e o D-100
foram corrigidos: "todo commit sobrevive com SHA novo" não era verdade.

**Documentação.** Execução registrada no D-100 e no D-45; nota "Executado em
30/09/2026" no topo do guia; A7 dividido entre o feito ("Débitos já quitados")
e o que resta; `PROJECT_CONTEXT.md` e o `CLAUDE.md` da raiz deixam de dizer que
o material "vai sair" do histórico. Nenhuma mudança de código; contagens de
teste inalteradas.

**Pendente, e só o autor faz (TODO A7).** O pedido ao suporte do GitHub (refs
`refs/pull/*` — o PR #56 guarda 65 dos arquivos —, objetos LFS órfãos, cache e
*forks*); refazer todo clone anterior a 30/09/2026; e indexar o `Links.md` no
RAG de produção — com o `KNOWLEDGE_DIR` de produção vazio e sem base local, a
ingestão precisa de outro caminho, e qual é fica como pergunta ao autor.

---

## Sessão 35 — 29/09/26 — O material de curso sai do Cérebro

**O pedido.** O professor da ENG02016 pediu que o material de sua autoria não
estivesse no RAG. O autor decidiu retirar todo o material de curso — inclusive
os trabalhos entregues, que nomeiam colegas — do repositório, do banco de
produção e, depois, do histórico do git. Livros, extratos, fichas Granta,
diagramas de Ashby e artigos ficam.

**O que saiu.** 71 arquivos: a pasta `02-Material-de-Curso-ENG02016/` (35), a
pasta `⚙Seleção de Materiais/` (24, cópia dos trabalhos) e 12 cópias avulsas na
raiz do Cérebro, que o mapeamento inicial dos arquivos não tinha visto. O
manifesto perdeu 21 entradas (não havia entrada para as cópias da raiz); o
README do Cérebro deixou de descrever o material; o `.gitignore` trocou as seis
exceções que apontavam para a pasta removida por uma guarda contra a volta dos
arquivos.

**O que entrou.** `Cérebro/removidos.txt`, a lista do que saiu, como fonte única
(prefixos de pasta e caminhos exatos, sem nome de aluno). `app/knowledge/removal.py`
lê a lista e casa caminhos com normalização NFC; `app/knowledge/prune.py` é o
comando que apaga do banco — simulação por padrão, `--apply` numa transação com
a cascata escrita em Python, totais no log —, e o workflow de administração
ganhou `conhecimento_simular_remocao` e `conhecimento_remover`. A ingestão e o
gerador do manifesto passaram a pular o que está na lista, para uma cópia local
esquecida não desfazer a remoção. O guia
[`17-limpeza-historico-cerebro.md`](17-limpeza-historico-cerebro.md) descreve a
reescrita do histórico, que é do autor e acontece depois do merge.

**O que não foi feito, de propósito.** Nenhuma reescrita de histórico nem
*force-push* nesta sessão, e nenhuma ação contra o banco de produção: as duas
são do autor, na ordem do guia (TODO A7).

**Números da primeira rodada.** Backend 3270 → 3297: 29 testes novos (25 da
lista e da remoção, 2 da ingestão que pula, 2 do gerador do manifesto) e 2
retirados — os do gerador que afirmavam as regras da pasta `02-`.

**A revisão e a rodada de correção.** A revisão de branch achou três problemas
importantes e sete menores; todos corrigidos no mesmo PR.

- **Remoção por conteúdo (I1).** O caminho gravado no banco é o do disco que
  fez a ingestão, não o do git, e o disco do autor tem uma pasta de triagem só
  local. `removidos.txt` ganhou 34 linhas `sha256:` — o `oid` LFS dos 23
  PDF/PPTX e o SHA-256 do blob dos 11 PNG, tirados do histórico completo —, e a
  remoção casa por caminho **ou** conteúdo, dizendo qual. A ingestão e o gerador
  do manifesto pulam um conteúdo listado em qualquer caminho. A simulação passou
  a listar **sempre** cada documento que fica e a contagem por pasta, não só
  quando nada casa. Os 12 títulos da raiz ficam na lista, de propósito: a
  limpeza do histórico só remove por caminho (M7).
- **O envio do histórico (I2).** O guia mandava desligar um \"bloqueio de
  *force-push*\" que o repositório não tem; a proteção é a *ruleset*
  `CI obrigatoria em main`, de *required status checks*, e é ela que se
  suspende. O `--mirror` virou `push --force --atomic` de `refs/heads/*` e
  `refs/tags/*`: sem as refs de PR, que o GitHub sempre recusa, o atomic vale,
  e um `main` recusado não deixa o resto reescrito. O guia diz o estado do
  GitHub numa recusa (inalterado) e que ninguém envia nada no meio.
- **`Links.md` (I3).** O autor o revisou e decidiu mantê-lo como está e
  indexá-lo. O README do Cérebro voltou a dizer \"Links indicados na
  disciplina\", e o D-100 registra a decisão — com o link do OneDrive e seu
  token, que o RAG agora pode citar, como escolha aceita.
- **Markdown na ingestão.** Um `.md` entra só se o `manifesto.json` o declara
  (lista branca), e `README.md`, `manifesto.json` e `removidos.txt` nunca entram.
  `Links.md` ganhou entrada no manifesto (tipo `LINK`, autoridade `SECUNDARIA`).
- **Os menores.** A regra do `--replace-text` termina em `\\\\.pdf\"` para não
  reescrever a si mesma no histórico (M1); o guia fala em \"todo commit anterior
  à reescrita\" — o `5933328` que a revisão chamou de raiz era a borda de um
  clone raso, e a lista de commits de entrada ganhou o `7e34b24` (M2); o log
  \"contém\" `[prune] REMOVIDOS` (M3); a lista é lida com BOM e uma pasta sem a
  `/` final é avisada (M4); o CLI de ingestão nomeia cada arquivo pulado e diz
  para rodar o `prune` quando ele ainda tem linha na base (M5); banco sem as
  tabelas do Cérebro para com \"rode `migrar`\" (M6).

**A segunda revisão e a segunda rodada de correção.** A rerrevisão ensaiou o
guia inteiro num espelho completo do GitHub e achou um problema importante e
dois menores, todos corrigidos no mesmo PR.

- **O log público (N1).** O repositório é público, e o log do Actions também;
  o `prune` imprimia o caminho de cada documento, e o de um trabalho entregue
  traz os nomes do grupo. `--redact` troca o nome de cada arquivo, removido ou
  que fica, pela pasta de primeiro nível e os 8 primeiros dígitos do sha256
  (`02-Material-de-Curso-ENG02016/… sha256:1a2b3c4d`; na raiz, `(raiz)/…`),
  mantendo contagens, motivo, histograma e totais. As duas ações de
  `admin-banco.yml` passam a opção; sem ela, local, os caminhos saem inteiros. O
  guia e o A7 mandam, além disso, apagar os logs das duas execuções depois de
  copiar os totais.
- **A lista de commits (N2).** Saiu do guia e do D-100, que estava imprecisa;
  fica a formulação que vale, \"todo commit e todo PR anteriores à reescrita\". O
  pedido ao suporte cita o PR #56, cuja ref guarda 65 dos arquivos fora de
  qualquer branch.
- **Cópia local de bytes diferentes (N3).** Entra na lista como `sha256:`,
  nunca pelo caminho: o caminho não serve ao histórico e publicá-lo poderia
  publicar os nomes que se quer apagar.
- **Os detalhes.** Um endereço com parênteses sai inteiro do Markdown e
  `>= 5 MPa` guarda o operador; a descoberta da ingestão não segue link
  simbólico nem nada fora da raiz; o passo 4 do guia apara as pontas de cada
  linha como a leitura da lista; a frase sobre o ensaio foi atualizada. O
  localizador `p. 1-1` de uma citação de Markdown ficou em `TODO.md`.

**Números.** Backend 3270 → 3338 (3297 na primeira rodada, 3326 na primeira
correção, +12 na segunda: 7 do `--redact`, 3 de link simbólico, 2 do Markdown).
Nenhum skip. Frontend inalterado.

---

## Sessão 34 — 29/09/26 — Cadernos: o lote de pendências das fases 3 e 4

**O pedido.** Fechar, num PR só, nove pendências de baixa prioridade que o D-97
e o D-98 deixaram em `TODO.md`, e fazer a documentação andar junto.

**Como foi feito.** Por subagentes. O front-end e o back-end foram em paralelo,
porque não mexiam nos mesmos arquivos (`apps/web` e `apps/api`). O back-end
perdeu o agente num reinício do contêiner, com o trabalho ainda sem commit. Um
segundo agente retomou do que estava em disco, julgou item por item e desfez
uma mudança desnecessária em `schemas/notebook.py`. Depois vieram uma revisão
final de branch e uma rodada de correção com a documentação.

**O que entrou.**

- **Velocidade no vídeo** (D-98). É o mesmo controle do áudio, 0,75×–1,5×, e só
  aparece quando há voz. Trocar a velocidade fala de novo a frase atual na cena
  atual.
- **Um rasterizador só** (D-98). `lib/figureExport.ts` passou a usar
  `svgToPngBlob`/`downloadBlob` de `lib/rasterize.ts`. Com isso, os gráficos
  ganharam o teto de `canvas` do iOS, o erro tipado (\"Baixe o SVG.\") e a
  revogação da URL. De quebra saiu um `xmlns` duplicado que o compositor
  emitia: é XML malformado, e o novo caminho, que relê o SVG, recusava.
- **Corte da nota** (D-98). O corte cai numa quebra de linha, nunca dentro de um
  número, e a nota termina com a frase que diz que foi encurtada.
- **Cor das marcas** (D-98). As marcas `[n]` usam a tinta esmaecida da tela
  também no SVG. O menor contraste é 6,51:1.
- **Duplicata da OpenAlex** (D-97). O id mesclado fica em `meta.merged_from`
  e, da segunda vez, é recusado antes da cota e da rede.
- **Troca de provedor na pesquisa** (D-97). A troca limpa o resultado anterior
  e descarta a busca que ainda estava em andamento sob o provedor antigo.
- **Atribuição na conversa** (D-97). A linha de crédito aparece sob o excerto de
  toda `CitationChips`.
- **Nós ocultos por CSS inline** (D-97). O extrator passou a ler opacidade, clip,
  deslocamento para fora da página, caixa zero e escala.
- **Cota atômica** (D-92/D-94/D-97). As três cotas passaram a ser reservadas por
  um `UPDATE … WHERE c < limite` e devolvidas quando a operação não cobra. Não
  foi preciso migração.

**A revisão final: 0 crítico, 4 importantes e 8 menores.** Todos os
importantes foram corrigidos com teste de regressão.

- **I-1.** O extrator deixava a última declaração vencer, então
  `display:none;display:x` passava. O navegador descarta o valor inválido e
  mantém o anterior. Agora **qualquer** declaração que oculta conta, e o D-99
  explica por que essa regra não pode ser derrotada e um validador poderia.
  `var()`, `calc()` e escapes CSS também são resolvidos.
- **I-2.** `position: relative` e `sticky` com deslocamento grande não eram
  lidos como fora da página.
- **I-3.** Os testes de corrida passavam com um `reserve` não atômico, porque o
  `BEGIN IMMEDIATE` serializa a transação. O teste novo captura o SQL enviado e
  exige um `UPDATE` condicional sem `SELECT` antes. Para conferir, o `reserve`
  foi trocado por um ler-e-escrever: os três casos do teste novo falharam e os
  outros 22 passaram. Depois o atômico foi restaurado.
- **I-4.** Um `font-size:0` de layout apagava colunas visíveis. Fonte e tinta
  viraram estado herdado, e só sai o texto de fato ilegível.

Dos menores, sete foram corrigidos:

- tinta transparente, `font: 0/0 a`, `filter: opacity()`, `matrix()`/`scale()`
  a quase nada e `margin` muito negativo;
- o `translate(-100%)` de uma dica de ferramenta, que era descartado por engano;
- o `NUMBER_TOKEN` público, que antes era importado pelo nome privado;
- a nota que jogava fora o espaço por causa de uma quebra de linha cedo demais;
- o \"20.000\" em pt-BR;
- a devolução em dobro quando se apaga uma geração enquanto o job falha;
- a unidade presa quando se apaga o caderno.

O oitavo, o dia do deploy, foi aceito e está em `TODO.md`.

**A segunda revisão: 1 crítico, 2 importantes e 3 menores**, todos no leitor de
CSS inline que a primeira rodada escreveu, e todos corrigidos com teste de
regressão (`test_html_css_budgets.py`, feito das reproduções do revisor).

- **N-1 (crítico).** A expansão de `var()` construía todas as cópias antes de
  conferir o teto: uma página de 0,2 MB pedia 402 MB, e uma de 0,9 MB dava
  `MemoryError`. Em produção, é derrubar a API por um \"adicionar link\". Agora
  há orçamento por atributo (8 KB, 64 declarações), por expansão (64 valores,
  8 KB cada, contados antes de construir) e de trabalho por atributo e por
  página. A mesma página roda em milissegundos, com pico de memória de 1 MB.
- **N-2.** `var(--x,)` virava valor vazio, e `\" \".split()[0]` dava 500. Valor
  que se expande em nada é valor nenhum, e **qualquer** erro imprevisto ao ler
  um estilo oculta o nó em vez de derrubar a página.
- **N-3.** O escopo de propriedades personalizadas era copiado a cada nó: 43 s
  para 1,3 MB. Agora o filho aponta para o escopo do pai, com teto de 256: 0,3 s.
- **N-4.** A profundidade contava referências lado a lado, e nove `var()` com
  reserva num `box-shadow` descartavam um parágrafo visível. Agora conta só o
  aninhamento.
- **N-5.** Matemática que o leitor não avalia deixava passar. Numa opacidade ou
  escala, agora oculta; num deslocamento, só com um comprimento literal muito
  negativo, porque `calc(50% - 10px)` centraliza caixas visíveis.
- **N-6.** O excesso de ler só o inline — a coluna dimensionada por classe sob
  um `font-size:0` é descartada — foi escrito no D-99 e em `TODO.md`, e um
  teste o fixa.

A direção de todos é a do D-99: passou do orçamento, o nó é lido como oculto.

**A terceira revisão: 0 crítico, 1 importante e 2 menores**, de novo no leitor
de CSS inline, e todos corrigidos.

- **B-1 (importante).** O *space toggle*: `--off: ;` é uma propriedade
  personalizada válida e vazia, e `display:var(--off) none` vale `none` no
  navegador. O leitor descartava toda declaração de valor vazio, a
  personalizada também, e o texto oculto chegava ao modelo — a mesma classe do
  I-1. Agora a propriedade vazia entra no escopo, e o consumidor que a expande
  em nada substitui o token por espaço e lê a declaração seguinte.
- **B-2.** Tokens inline: `display: inline-block` virava `inline` porque o leitor
  lia o primeiro token; `background-color: transparent` e `color: inherit`
  deixavam passar texto invisível. Agora o leitor resolve a declaração inteira.
- **B-3.** Deslocamento para a esquerda em `calc()` com porcentagem negativa
  não era capturado.

**A quarta revisão (orçamentos revistos):** o limite de declarações passou a
contar nas 64 declarações (conta no limite de 8 KB), e o teto do
escopo foi de 256 para 4096, porque desde o N-3 ele não protege o tempo —
cada consulta paga ao orçamento os escopos que percorre e os valores que
traz. As reproduções do N-1 e do N-3 continuam limitadas (0,00 s, 0,41 s e
0,34 s), e formas hostis novas contra os tetos relaxados — 1200 valores de um
nome lidos por 200 mil filhos, uma corrente de 4000 escopos com 100 mil
consultas, uma de `inherit` com 4000 níveis — rodam no mesmo tempo e na mesma
memória que antes da mudança.
- **M-2.** O D-99 dizia que \"nenhuma página real\" escreve estilo além dos
tetos. Passou a dizer \"raro, não impossível\", com os tetos escritos.

**Números.** Backend 2979 → 3270 e frontend 735 → 751, todos verdes, nenhum
skip. O back-end tinha 3091 antes da primeira rodada de correção, que
acrescentou casos de CSS, os testes de forma do SQL e os de devolução única
(3189); a segunda acrescentou os 55 dos orçamentos (3244), e a terceira os 26
do *space toggle* e dos tokens inline.

**Depois do merge:** o **Deploy da API**. Não há migração nem seed.

---

## Sessão 33 — 28/09/26 a 29/09/26 — Cadernos, fase 4: o Estúdio visual e sonoro

**O pedido.** A última fase dos Cadernos: os quatro ladrilhos do Estúdio que
ainda diziam \"em breve\" — **Resumo em áudio, Resumo em vídeo, Apresentação de
slides e Infográfico** —, no estilo do NotebookLM e sem custo (D-93). No mesmo
trabalho, o autor pediu que a documentação andasse junto do código e que outras
ferramentas de IA (Antigravity inclusive) chegassem às regras do projeto.

**Como foi feito.** Por subagentes, em ondas: três pesquisas (arquivos de
instrução das ferramentas de IA, `python-pptx`, as APIs do navegador para voz e
rasterização), oito tarefas de backend, oito de frontend, testes de API, E2E e
documentação, com uma decisão do coordenador registrada a cada ponto aberto. O
trabalho foi interrompido uma vez pelo limite de uso e retomado de onde parou.

**O que entrou (D-98).**

- **Backend.**
  - `app/ai/studio.py`: as quatro ferramentas no catálogo, os esquemas planos
    (seguros para o modo estrito do Gemini), os leitores com tetos e
    `strip_markup`, e `amount_for` (o vídeo tira a duração do formato).
  - `app/notebooks/grounding.py`: `strict_ungrounded` e `foreign_unit`, a regra
    do dado em destaque; `studio_content.py` com os itens e as frases de cada
    ferramenta.
  - `app/notebooks/infographic.py`: o layout do infográfico, com `styles`.
  - `app/exporters/studio_pptx.py` (deck com notas), `studio.py` (TXT e DOCX do
    roteiro, SVG do infográfico) e `pptx.py` com as constantes de 16:9 e o slide
    de avisos públicos.
  - `studio_service`: a regra \"instrução só onde o modelo tem instrução\", o
    layout do infográfico na resposta e o texto de cada ferramenta para \"Salvar
    como nota\". A rota de exportação aceita `pptx` e `txt`.
  - O `mock` monta as quatro copiando trechos.
- **Frontend.**
  - `lib/speech/` (`voices.ts`, `useSpeech.ts`) e o motor falso
    `lib/testing/fakeSpeech.ts`.
  - `lib/rasterize.ts`: SVG → PNG no navegador.
  - `AudioView`, `VideoView`, `DeckView` (slides, tela cheia, impressão) e
    `InfographicView`, ligados no `ArtifactViewer`; \"PNG (imagem)\" também para o
    mapa mental; \"PDF (imprimir)\" nos slides.
  - O diálogo \"Criar …\" com legenda por ferramenta (\"Formato\" no áudio,
    \"Orientação\" no infográfico) e instrução para todo modelo que tem instrução.
  - `studioSoon` e o selo \"Em breve\" do painel saíram.
- **Documentação e agentes.** O `README.md` reescrito para o produto de hoje, o
  `AGENTS.md` com a ordem de leitura e os ponteiros por ferramenta (inclusive
  `.agent/rules/` e `.agents/rules/` do Antigravity), o modelo de PR e a regra
  §1.12 de `docs/CLAUDE.md`: documentação no mesmo PR que o código.

**Decisões tomadas no caminho.**

- **A unidade do dado em destaque é comparada com maiúsculas.** A primeira
  versão ignorava a caixa, e \"210 mPa\" passaria contra um trecho com
  \"210 MPa\". A caixa é o prefixo do SI.
- **O layout leva a tipografia** (`styles`), para a tela nunca repetir as
  constantes com que o backend quebrou o texto.
- **O slide e a cena saem inteiros** quando um número falha, e o vídeo sem voz
  não avança sozinho.
- **`playLine`** entrou em `useSpeech` quando a primeira versão do \"ouvir a
  partir desta fala\" tocava fora do gesto, o que o iOS recusa.
- **O SVG do infográfico desenha um fundo**, ou o PNG sairia transparente.
- **A tabela passou a recusar `instructions`** (400): o \"Crie a sua\" dela
  escolhe colunas, e a tela nunca as mandou.

**A rodada de correção da revisão final do PR #83.** A revisão do branch
inteiro achou três furos importantes e onze menores; todos fechados antes do
merge.

- **I-1, a manchete sem isenção.** O título e o subtítulo do infográfico — e o
  título de capa do deck e do vídeo — passavam pela regra estrutural do D-94,
  com a isenção de inteiros pequenos e as palavras do aluno: \"45% das falhas
  são por fadiga\" chegava ao pôster sem frase de omissão. Agora seguem
  `strict_ungrounded` contra o texto dos trechos que os itens mantidos citam;
  reprovado, o título vira o neutro, o subtítulo sai, e o `withheld` diz por
  quê. A nova tentativa passou a nomear o tipo da falha (número, unidade ou
  manchete).
- **I-2, número inteiro.** `mindmap.wrap` quebrava por caractere e hifenizava
  \"12.345.678.901 kWh\"; agora quebra entre átomos (`mindmap.atoms`), nunca
  dentro de um número, e o infográfico não corta nada: a faixa fica mais larga
  ou o bloco cresce. Na mesma linha, o **teto de tamanho do leitor**
  (`app/ai/studio.py`) cortava por caractere e transformava \"1 200 MPa\" em
  \"1 2\" antes da conferência; `_cap` corta entre os mesmos átomos, e um átomo
  maior que o teto sai inteiro em vez de ser partido.
- **I-3, caracteres de controle.** Saem na leitura, em todo campo de toda
  ferramenta; o DOCX e o SVG filtram de novo. Antes, um `\x02` de PDF derrubava
  o DOCX do áudio com 500.
- **Menores.** M-1 (\"Quantidade desconhecida\", com a concordância certa); M-2
  (a nota salva do áudio usa o \"Apresentador(a) N\" dos arquivos, de uma
  constante só, `SPEAKER_LABEL`); M-3 (os três cenários E2E citados aqui);
  M-4 (título do alerta de omissão do infográfico); M-5 (nota de nova tentativa
  por tipo de falha); M-6 (fala e cena atuais saem do poço para o painel, sem
  cartão dentro de cartão, e os tons do infográfico ficam em passos da paleta
  como exceção de figura, agora escrita no D-98); M-7 (o pôster desenha o
  título renomeado, e a alternativa textual mostra o mesmo); M-8 (as marcas
  `[n]` postas pelos `marks_*` do layout, na tela e no SVG); M-9 (\"Toque em
  Continuar\", o rótulo que o botão tem depois do erro); M-10 (a impressão do
  deck diz \"Nenhum trecho citado.\"); M-11 (o `/estilo` mostra o áudio ativo e
  o estado indisponível num ladrilho neutro).
- **N-1 e N-2, da re-revisão.** Renomear um artefato guarda o título pela
  limpeza do leitor (`_clean`), e a planilha passa todo texto por `_xml`: um
  `\x07` no título, ou um `\x02` de PDF no trecho citado, derrubava o XLSX
  com 500. No teste, uma alternativa vazia saía mas o `answer_index` ficava, e
  o gabarito marcava a alternativa seguinte; agora o índice acompanha as
  alternativas que sobram, e a questão sai se a correta veio vazia ou se
  restam menos de duas.

**Números.** Backend 2651 → 2979, frontend 608 → 735 (2883 e 732 antes da
rodada de correção), mais os três cenários E2E da fase em
`apps/web/e2e/cadernos.spec.ts` (slides ao PPTX, infográfico ao SVG com a
assinatura do PNG, e áudio com a voz falsa).

**Depois do merge:** o **Deploy da API**. Não há migração nem seed.

---

## Sessão 32 — 25/09/26 a 28/09/26 — Cadernos, fase 3: fontes externas

**O pedido.** A fase 3 dos Cadernos, no estilo do NotebookLM: acrescentar a um
caderno privado o link de um site, um vídeo do YouTube (tentar a transcrição e,
se falhar, o aluno cola) e resultados de pesquisa em artigos (OpenAlex),
verbetes (Wikipédia) e na web (*grounding* do Gemini). As decisões do autor:
OpenAlex com chave opcional, desligada sem ela; busca web incluída mas
desligada por padrão, só com a chave gratuita do AI Studio. No meio do
trabalho, a restrição de sempre ficou mais forte: **gasto zero**, toda chave de
conta sem forma de pagamento, e nenhum texto sugerindo faturamento.

**A pesquisa mudou o plano em três pontos.**

- **YouTube.** A legenda pública agora exige um token *Proof-of-Origin* do
  BotGuard e responde 200 vazio sem ele. A transcrição automática saiu: título
  pelo oEmbed, e o aluno cola.
- **OpenAlex.** A chave virou obrigatória em 13/02/2026, com um crédito diário
  na conta gratuita.
- **Gemini.** Os termos do *grounding* exigem mostrar as Sugestões da Pesquisa
  Google junto dos resultados. Elas entraram numa moldura `sandbox` sem script.

**O que entrou (D-97).**

- **Backend.**
  - `app/integrations/`: `safe_fetch` e `http`, mais os clientes da OpenAlex,
    da Wikipédia, do YouTube e do Gemini.
  - `app/notebooks/html_text.py`: o extrator de texto de página.
  - O serviço `ExternalSourceService` e cinco rotas, com o POST em tudo que
    gasta cota.
  - A migração `4dbd71e64b6b`: `notebook_source.meta` e `ai_usage.fetches`.
  - O endereço e a atribuição da fonte nas citações e nas exportações do
    Estúdio (DOCX, CSV/XLSX, SVG).
- **Frontend.**
  - A aba **Link** no diálogo de fontes.
  - A pesquisa de fontes no painel: Artigos | Wikipédia | Web, marcação por
    item, \"Adicionar N\" um por vez com estado por item e \"N de 30 buscas hoje\".
  - O leitor de fonte com o bloco **Origem** (link só http/https, licença,
    atribuição, de onde veio a transcrição).
  - Três ícones novos em `/estilo`.
- **Testes.** O `conftest.py` passou a proibir rede: transporte e resolvedor
  que recusam tudo, e um *fixture* que reprova quem tentou. O canário de
  isolamento ganhou um caderno alheio com fonte de site.

**O que as revisões pegaram.** Cada achado foi corrigido na própria
branch.

- **Cookie entre sites.** Como a requisição vai ao IP fixado, o jar do httpx
  guardava o cookie de um site sob o IP e o mandava a outro site do mesmo CDN.
  Agora o jar recusa todo cookie.
- **Marcador de seção da Wikipédia.** `3 200 anos` era lido como **3200** pelo
  conferidor de números, que junta dígitos separados por espaço. O marcador
  virou `3.`.
- **Chave de outro fornecedor.** A queda de `WEB_SEARCH_API_KEY` para
  `AI_API_KEY` mandaria uma chave da Groq ao Google. Agora ela só vale quando
  `AI_BASE_URL` é o próprio Gemini.
- **Contagem da cota.** Ela só dava `flush`, e o rollback de uma falha a
  apagava: sondar a rede sairia de graça. Agora é gravada com commit antes de o
  erro seguir.
- **Resultado web.** A chave de um resultado web foi restrita ao
  redirecionamento do Google, para `found_via = "busca_web"` ser sempre
  verdade.
- **DNS de graça** (revisão final). A consulta ao DNS não gastava cota e
  dividia um pool de 4 threads com o processo inteiro: um nome cujo servidor
  nunca responde travava as leituras de todos os alunos, e \"não resolve\" versus
  \"resolve para dentro\" era sondagem gratuita. Agora toda consulta de um nome
  conta uma unidade, recebe só o que resta do prazo da leitura, e o pool tem 16
  threads. Na mesma rodada: a tag `<trecho>`/`<consulta>` passou a ser
  neutralizada em qualquer caixa e espaçamento — no texto e nos atributos
  `fonte`/`secao`, que numa página vêm do título —, a linha \"N de 30 buscas hoje\"
  atualiza depois de um vídeo sem transcrição, e o `.env.example` e a tabela de
  ambiente do `docs/CLAUDE.md` descrevem as variáveis novas como o código as lê.

**Números.** Backend 1966 → 2651, frontend 563 → 608, conferidos na rodada
final; mais os cenários E2E da fase.

**Depois do merge:** o **Deploy da API**, que aplica a migração pelo
`release_command`. Não há seed. As chaves da OpenAlex e da busca web são
opcionais e ficam para o autor ([13-deploy.md §5-sexies](13-deploy.md)).

---

## Sessão 31 — 25/09/26 — Auditoria do PR #78 (curva custo × lote, do Antigravity)

**O pedido.** Antes de começar a fase 3 dos Cadernos, verificar se o PR #78
— `/app/custo` ganhou uma curva de custo unitário × tamanho do lote,
enviado por execução agêntica externa (Antigravity) e já mesclado pelo
autor — está rodando corretamente.

**O que a auditoria achou.** O cálculo está certo: `cost_curve()` reamostra
os mesmos quatro termos de `cost_terms()` (D-65) em vez de duplicar a
derivação, sem moeda inventada e com a tabela alternativa (D-31) de sempre.
CI verde no merge e na ponta atual de `main`; testes, lint e format locais
batem com a CI.

Duas lacunas, nenhuma no comportamento. **Cobertura de teste**: o PR
reescreveu `test_part_cost_api.py` inteiro em vez de estender (16 testes →
8), e três ficaram sem substituto — a prova de que só o termo de
ferramental se move com o lote, a prova do cruzamento de ranking entre
lotes (a razão de existir da própria curva) e o 404 de um material
inexistente. Reinstalados sem tocar `part_cost.py`: passaram de primeira
contra o código já em `main`, confirmando que o comportamento nunca esteve
errado. Os comentários da CI no PR mostram uma iteração agêntica típica —
um `SyntaxError` corrigido só pelo autor humano, depois duas rodadas de
teste vermelho por um material semeado não encontrado — e é nessa
iteração que a suíte de teste foi provavelmente simplificada de mais em
vez de consertada. **Registro**: o PR não tocou `docs/`, e `TODO.md`
continuava listando a curva como pendência de um item já quitado.
Corrigido com [D-96](DECISIONS.md).

**Números.** Backend 1963 → 1966 (os três testes devolvidos); frontend
inalterado, 563.

---

## Sessão 30 — 25/09/26 — O Estúdio de texto dos Cadernos

**O pedido.** \"Funcionou, agora vamos fazer o Estúdio\": a fase 2 dos Cadernos,
com o modal \"Criar …\" das capturas do NotebookLM.

**O que entrou (D-94).** Cinco ferramentas — relatório (seis modelos, texto
corrido ou tópicos), cartões didáticos, teste (múltipla escolha ou V/F), tabela
de dados (colunas escolhidas pelo aluno) e mapa mental — no modal de Formato e
Modelo, com o lápis abrindo a instrução do modelo, que vem do catálogo do
backend. A geração responde 202 e roda em segundo plano; a lista do Estúdio
mostra \"Gerando…\", \"Falhou\" com o motivo e \"Tentar de novo\", e o item pronto
abre dentro do painel: cartões que viram e embaralham, teste com dica,
correção em palavras e \"Explicar\", tabela com a ausência escrita, mapa
desenhado das coordenadas do backend com a lista como alternativa e um clique
que leva a pergunta à conversa sem enviá-la. Exportações DOCX, CSV, XLSX e SVG
com os dois avisos.

**A regra que atravessa tudo.** O conferidor de números do chat virou módulo
(`grounding.py`) e passou a valer por item. O caso que parece exceção — o
distrator do teste — não é: número inventado numa alternativa errada é número
inventado.

**Achados no navegador de verdade.** O E2E pegou que o modal do MSDS não tinha
altura máxima: com o lápis aberto, o botão Gerar ficava abaixo da dobra, fora do
alcance. Agora todo diálogo rola por dentro. As capturas mostraram a conversa
espremida a 1280 px com um item aberto: as Fontes recolhem enquanto o item está
aberto e voltam quando ele fecha.

**Números.** Backend 1917 → 1966; frontend 536 → 554; E2E + 1.

**Depois do merge:** Deploy da API. Sem migração nem seed.

---

## Sessão 29 — 25/09/26 — Cadernos: o NotebookLM dentro do app, e o Gemini gratuito

**O pedido.** \"Quero que a IA faça as mesmas funcionalidades do Google
NotebookLM\", com o layout dele (\"parecido ou até igual\", com capturas), e o
Gemini como IA oficial do projeto no lugar da Groq. As respostas às perguntas
fecharam o escopo: cadernos **privados por aluno**; Estúdio completo (relatórios,
cartões, teste, mapa mental, tabela, slides, infográfico, áudio e vídeo); fontes
em PDF, DOCX, TXT, MD, texto colado, dados do app, sites e YouTube; números **só
copiados da fonte, citados**; busca em OpenAlex, Wikipédia e web. E, por último,
a restrição que manda em tudo: **nada no cartão, nem o crédito da assinatura**.

**A pesquisa.** O NotebookLM é RAG sobre as fontes do usuário com citação em
linha; o Estúdio gera artefatos a partir delas. A assinatura Google AI Pro do
autor **não** dá cota de API (só um crédito do Google Cloud, recusado por ele);
o plano gratuito do AI Studio, sem faturamento, dá Gemini Flash e embeddings de
graça, com limites diários e o conteúdo podendo ser usado para treino. Áudio e
vídeo sem custo: roteiro no backend e a voz do navegador.

**F1a — Gemini por configuração (D-93).** O Gemini fala o protocolo OpenAI, então
a troca é `AI_BASE_URL`/`AI_MODEL`/`AI_API_KEY` do `openai-compat` e
`gemini-embedding-001` nos embeddings. `/api/health` passou a nomear provedor e
modelo, e o workflow **Provedor de IA** troca os segredos do Fly e só fica verde
lendo o provedor novo ali. O 429 ganhou a mensagem dos dois limites.

**F1b — o backend (D-92).** Oito tabelas (caderno, fonte, trecho, embedding,
mensagem, nota, artefato do Estúdio, cota) — **fora** do Cérebro, porque a busca
dele não tem dono. Leitores a partir de bytes com o tipo conferido pelo conteúdo;
pypdf virou dependência principal (a produção não o instalava). Busca restrita às
fontes marcadas de um caderno; resposta por parágrafo com citação por número;
todo número conferido contra o trecho que **aquele** parágrafo cita, com uma nova
tentativa e depois a omissão declarada. Guia com perguntas sugeridas, notas,
salvar resposta como nota, cota diária. O canário de isolamento varre as rotas
novas com um caderno alheio.

Um defeito real apareceu no teste do provedor de verdade: os atributos do
`<trecho>` saíam com os acentos escapados (`A\\u00e7os`), porque `json.dumps` usa
ASCII por padrão. Corrigido com `ensure_ascii=False`.

**F1c — a tela.** `/app/cadernos` e `/app/cadernos/[id]` no desenho das capturas,
com seis primitivas novas no barril e em `/estilo`, a seção de cor `cadernos`
(matiz 285, medido pelo script de contraste) e o item no menu. Conferido num
Chromium de verdade pelo E2E novo (criar → colar texto → guia → perguntar → abrir
a citação → telefone), com capturas: a conversa ficava estreita a 1280 px e os
painéis laterais encolheram para `w-64`/`w-72` em `lg`.

**Tropeços.** O `black` rodado em `alembic/` reformatou migrações antigas — revertido
(a CI só formata `app`). O servidor do E2E reescreveu `next-env.d.ts` com o
caminho `.next-e2e` e ele entrou num commit, a mesma armadilha da sessão 28 —
restaurado num commit à parte.

**Números.** Backend 1856 → 1906; frontend 505 → 530 nesta sessão, 536 depois de mesclar o D-91 de `main`; E2E + 1. As decisões nasceram como D-90 e D-91 e foram renumeradas para D-92 e D-93 porque `main` recebeu essas duas enquanto o PR estava aberto.

**Depois do merge:** Deploy da API (migração nova); criar o segredo
`GEMINI_API_KEY` no AI Studio **sem faturamento** e rodar **Provedor de IA** →
`gemini` (passo a passo em `13-deploy.md` §5-quinquies).

**Depois do merge, a primeira troca em produção deu 404.** O `gemini-2.5-flash`
está restrito a quem já o usava, e o motivo do Google não chegava à tela porque o
Gemini devolve o erro dentro de uma lista. Correção num PR à parte: leitura das
duas formas de erro, modelo `gemini-flash-latest` e conferência do modelo no
workflow antes de gravar os segredos (adendo da D-93). Com o modelo certo, veio o
503 \"high demand\" do plano gratuito — carga do Google, não configuração: o
`openai-compat` passou a repetir sozinho os status passageiros (duas vezes, 2 s e
5 s) e a dizer isso em palavras quando não adianta (`docs/09`).

---

## Sessão 28 — 24/09/26 a 28/09/26 — Turma de terça: processos no Objetivo, UX guiada, pesos com limite e a IA

**O pedido.** Preparar a ferramenta para a apresentação à turma de graduação de
terça-feira (29/09), em ordem: (1) uma experiência mais intuitiva — passo a passo,
menos coisa na tela, sempre com volta atrás —, (2) pesos dos critérios de ranking
com total 1, limite à vista e tabela viva calculada no backend, (3) Objetivo antes
de Restrições; e, depois de tudo, revisar a IA do laudo. No meio veio um pedido
avulso: o passo Objetivo sumia num estudo de processos.

**Fase 0 — processos no Objetivo (D-84).** O aviso \"processo não tem atributo\" era
falso desde o D-59. O passo passou a listar os atributos numéricos como critério
(o discreto fica de fora pelo nome), a oferecer só expressão personalizada como
índice, e `ProcessAttributeOut` ganhou `variable` para a tela não reinventar
`safe_variable`. Trocar o universo agora limpa também o objetivo.

**Fase 1 — experiência guiada (D-85, D-86).** Primitivas novas em
`components/ui` (`Disclosure` controlada, `GuidedBlock`, `Combobox`,
`RemovableChip`, resumo por passo no `Stepper`), todas em `/estilo`. Na Seleção:
Voltar em todo passo e no navegador (`?etapa=`), resumo no stepper, \"Meus estudos\"
e a IA recolhidos, opções avançadas recolhidas sem esconder o que está em uso,
Objetivo em dois blocos, exemplo \"viga leve de bicicleta\" com Desfazer, resultado
que começa pelo vencedor e pelo porquê e segue em abas, busca nos seletores,
unidade à vista e restrição lida como frase. Fora dela: capa com um botão só
(a vitrine fica no repositório), login leva a `/app`, menu sem Importar e
Administrar para quem não é curador, Início enxuto, Mapas com \"Personalizar o
mapa\", Comparar por busca e as ferramentas com premissas recolhidas (valores no
resumo) e motivo em todo botão desabilitado.

**Fase 2 — pesos com limite 1 (D-87).** `app/domain/weights.py` (orçamento em
Decimal, problema por linha, sugestão que fecha 1 exatamente) e
`POST /api/selection/weights-preview` (orçamento sempre, top 5 quando há o que
ordenar, motivo em vez de erro). Na tela, `WeightBudget` com total, participação,
sugestão com Desfazer e prévia do top 5; \"Executar\" espera a soma fechar 1, com o
motivo, e falha aberta se a conferência não responder. `/run` e o salvamento
recusam critério repetido; estudos antigos continuam reexecutando.

**Fase 3 — Objetivo antes de Restrições (D-88).** `STEPS` reordenado; como a
navegação deriva dele, o Executar foi sozinho para Restrições e um estudo aberto
cai lá. Os pesos avisam em Objetivo e travam no Executar. Início, vitrine,
`/estilo`, README e docs 04/07/11/12 acompanham; o motor não mudou.

**Fase 4 — a IA do laudo (D-89).** O 400 da Groq (\"missing properties:
'sources'\") vinha de um campo sempre obrigatório num esquema estrito: agora
`sources` só existe no esquema e no prompt quando há trechos para citar. Um 400
em que o servidor rejeita a *geração* é repetido uma vez e, se persistir, tem
mensagem própria — não culpa mais a configuração.

---

## Sessão 27 — 24/09/26 — O portão vira um modo: acesso aberto para uma turma (D-83)

**O pedido.** \"Gostaria de abrir o app para os estudantes testarem com suas
contas do Google […] liberar o acesso quando qualquer pessoa logar […] após os
testes, criar no git um job para voltar a configuração original, em que a pessoa
só pode ter acesso se adquire o pacote.\"

**A pergunta que decidiu o desenho.** Abrir o portão desfaz uma equivalência
que o D-62 usava sem dizer: \"quem passou pelo portão pode alterar o catálogo\"
valia porque todo mundo que passava era assinante. Perguntado, o autor escolheu
**usar tudo, proteger o catálogo** — o estudante usa toda a ferramenta e cria os
próprios registros e estudos; alterar o catálogo compartilhado, classes,
propriedades e importar continua com quem tem assinatura ativa.

**O que saiu.**

- `ACCESS_MODE` (`subscription`, o padrão; ou `open`) em `app/config.py`, e a
  regra pura em `app/domain/access.py`, lida pelo portão e por
  `/billing/status`.
- `require_catalog_curator` nas rotas de classe, propriedade, as seis de
  importação e a ingestão do Cérebro; `can_edit_shared` no `MaterialService`,
  porque `POST /materials` escreve no catálogo ou num registro próprio
  conforme o payload. Recusa: `CatalogReadOnlyError` → 403, mensagem em
  português definida uma vez.
- `/billing/status` passou a separar `active` (a assinatura) de `has_access`
  (o portão) e `can_edit_catalog` (a interface); `/api/health` passou a dizer
  `access_mode`.
- Interface: `AuthGate` lê `has_access`; `/assinatura` manda o estudante para a
  ferramenta em vez do checkout; a ficha de material compartilhado esconde
  *editar*/*desativar* de quem não pode; importar e administração mostram o
  aviso de somente leitura; e o formulário de material novo grava registro
  próprio para o estudante, dizendo isso na tela.
- `.github/workflows/modo-acesso.yml`: `abrir` / `restaurar_assinatura` gravam
  o segredo no Fly e **só ficam verdes depois de ler o modo novo em
  `/api/health`**.

**Um achado no caminho.** O formulário \"Novo material\" nunca enviava
`is_own_record` — criava sempre no catálogo compartilhado; registro próprio só
nascia pelo Synthesizer. Sem mexer nisso, o modo aberto deixaria o estudante
sem nenhum jeito de cadastrar um material pela tela.

**Um vazamento que o modo aberto teria multiplicado.** `/api/audit` mostrava
a qualquer usuário os eventos de material — inclusive os de **registro
próprio alheio**, com o nome do registro e o e-mail do dono —, embora as rotas
de material respondessem 404 para esse mesmo leitor. O canário do D-62 varre
rotas de material, não o feed de auditoria. Com uma turma inteira dentro,
cada estudante veria o e-mail e os registros particulares dos colegas.
`AuditRepository.list_events` passou a excluir eventos de material que é
registro próprio de outra pessoa; teste novo em `test_audit.py`, conferido por
mutação.

**Verificação.** Backend 1755 → 1785 (29 em `test_open_access.py`, 1 em
`test_audit.py`), frontend
422 → 427; `ruff`, `black --check`, `typecheck` e `lint` limpos (os 21 avisos
de lint são os mesmos de `main`).

**Depois do merge:** **Deploy da API** e, para abrir, **Modo de acesso** →
`abrir` ([13-deploy.md §5-quater](13-deploy.md)).

---

## Sessão 26 — 21/09/2026 a 22/09/2026 — A auditoria de produção, o seed desconectado (D-71) e a exclusão de demo por um flag (D-72)

**O pedido.** \"Verifique se realmente todas as funcionalidades e melhorias
criadas pelo Antigravity e pelo Claude Code estão rodando em produção — os
70 itens fictícios criados não estão rodando na aplicação, por exemplo.\"
Uma auditoria, não uma implementação — mas ela achou um defeito real, e
depois o pedido virou dois: corrigir o defeito, e criar um jeito fácil de
apagar todo o dado fictício quando a base oficial chegar.

**A investigação em duas camadas.** A primeira olhada (histórico do GitHub
Actions) parecia bastar: `deploy-api.yml` tinha rodado 19 vezes, fielmente,
a cada merge — inclusive minutos depois do PR #63 (D-70). `admin-banco.yml`
(a ação `semear`) não rodava desde 09/09, bem antes do PR #59 (os 70
materiais) existir. Diagnóstico óbvio: ninguém tinha rodado o seed. Rodei
— e o log voltou `materials_created: 0`. O diagnóstico estava errado.

`git show` no merge do PR #59 revelou por quê: ele criou
`apps/api/app/db/seed_extended.py`, um módulo com o próprio `main()`,
pensado para `python -m app.db.seed_extended` — mas nunca ligado a nada.
Nem `admin-banco.yml`, nem `scripts/seed.ps1`, nem a CI chamavam esse
comando. `semear` sempre terminou verde porque o script que ele de fato
executa (`app.db.seed`) nunca lançou erro — só nunca continha os 70
materiais. **[D-71](DECISIONS.md#d-71)** registra o achado e a correção:
`admin-banco.yml` e `scripts/seed.ps1` agora rodam os dois módulos em
sequência. A separação em si continua certa —
`apps/api/app/tests/conftest.py` reexecuta `app.db.seed` como base de todo
teste do backend, e dobrar esse baseline para 75 quebraria dezenas de
asserções de contagem fixa — só faltava ligar o segundo módulo a algo que
roda. PR #65, mesclado, e a reseeded produção confirmada por log
(`[seed_extended] Concluído: 70 materiais criados.`) e ao vivo em
`/app/catalogo`.

**O processo também ficou registrado**, em `docs/13-deploy.md` §5-ter
(PR #64, antes de achar o defeito real): a regra de qual workflow disparar
depois de um merge, e por quê job verde não prova que o dado certo foi
escrito — só que o script executado não lançou exceção.

**O segundo pedido — apagar tudo com um clique, quando chegar a hora.**
\"Assim que eu solicitar para incluir os oficiais, delete todos estes
fictícios... não quero dificuldade... deixe todos eles num mesmo código.\"
A resposta não foi consolidar `seed.py` e `seed_extended.py` num arquivo só
— isso reabriria o problema que a separação do D-71 resolve. A resposta foi
reconhecer que **o ponto de consolidação já existia**: a coluna
`Material.is_demo`, que toda linha fictícia carrega não importa em qual
módulo nasceu. `apps/api/app/db/clear_demo.py`
(`python -m app.db.clear_demo`, ação `excluir_demo` de `admin-banco.yml`)
apaga por essa coluna — um disparo, sem terminal, cobre os dois módulos e
qualquer futuro terceiro.

Duas decisões técnicas dentro da mesma correção. **A cascata é escrita em
Python, não só declarada no schema**: todo `ForeignKey` para `material.id`
já é `ondelete="CASCADE"`/`"SET NULL"`, mas o SQLite dos testes só aplica
isso com uma `PRAGMA` que este projeto não liga — confiar só no schema
teria deixado a exclusão correta em produção e inverificável em teste, a
mesma armadilha que `docs/CLAUDE.md` §10 já registra para migração. **E a
exclusão de verdade é uma exceção estreita**, não uma mudança de política:
o catálogo trata material real como algo que se desativa
(`is_active=False`), nunca apaga — `material_synthesis.py` já documentava
por quê (receita, estudo, auditoria são história que apagar destrói).
`clear_demo` só alcança `is_demo=True`, e essa coluna já é a prova de que
não existe história real para proteger ali. **[D-72](DECISIONS.md#d-72)**
tem o argumento completo.

**Testado nos dois sentidos** antes do PR: `apps/api/app/tests/test_clear_demo.py`
(4 testes — remove só `is_demo`, cascata sem órfão, idempotente, material
real sobrevive) e, à parte, o CLI completo contra um SQLite descartável já
semeado com os 75: `[clear_demo] 75 materiais fictícios removidos`, segunda
execução `0`, contagem de materiais e de valores zerada.

**O terceiro pedido — que outra ferramenta de IA não repita o erro.**
`docs/15-dados-demonstrativos.md` é o documento novo: o checklist de como
criar dado de demonstração sem reabrir o D-71 (marcar `is_demo`, ligar o
módulo a `admin-banco.yml`, testar a contagem), como apagar quando chegar a
hora, e uma seção nomeada para qualquer agente que não seja o Claude Code
— Antigravity incluído — lendo este repositório pela primeira vez.
`CLAUDE.md` da raiz e `docs/CLAUDE.md` ganharam os ponteiros cruzados; a
correção da nota registrada no dia anterior (que atribuía o sumiço dos
materiais só a \"ninguém disparou o workflow\") foi substituída pela causa
real.

**Números.** 1727 → **1741** testes de backend (os 4 de
`test_clear_demo.py`) — frontend intocado, 368.

---

## Sessão 25 — 21/09/26 — A unidade de leitura fecha a matriz

**O pedido.** \"O que falta para passar de 97% para 100% do EduPack?\", e depois
\"pode começar, quero chegar a 100%\". A resposta era uma linha só:
`Unidades de exibição`, em 2. O B11 já tinha consertado a metade tipográfica
(`kg/m**3` → `kg/m³`); a linha media a outra — se o usuário **escolhe** em que
unidade lê. Não escolhia, e a ficha mostrava o módulo de Young como
`210000000000`.

**A assimetria que carrega o item.** `to_canonical` roda uma vez, quando um
número entra, e devolve valor *mais trilha*. `from_canonical` roda toda vez que
alguém olha, e devolve só o número. Guardar cria proveniência; ler não cria fato
nenhum sobre o material, e emitir uma trilha na saída poria passos de leitura num
campo que promete descrever **origem**.

**Duas correções que o dado impôs, as duas contra a minha hipótese.** Eu comecei
supondo que a unidade de leitura seria por **dimensão** — um mapa de
`[mass]/[length]/[time]**2` para MPa e pronto. O catálogo desmentiu na primeira
consulta: módulo, escoamento e tração têm a mesma dimensão e se leem em GPa, MPa
e MPa, e uma tabela com \"210000 MPa\" ao lado de \"250 MPa\" estaria correta e seria
ilegível. A convenção é da **grandeza**, ao lado de `better_direction`.

A segunda apareceu quando um teste existente falhou com `9.99e-07 == 999.0`: eu
tinha convertido `value_scalar` supondo que ele guardasse o canônico. Ele guarda
**o que a fonte disse**, na unidade dela — reescrevê-lo apagaria o registro.
Daí os campos `display_*` serem **acrescentados**, e um documento exportado
carregar as três unidades de propósito.

**A prova central é de invariância.** A mesma comparação, lida em duas unidades
diferentes, devolve exatamente a mesma coluna de diferença percentual.
`is_ratio_scale` pergunta à unidade **canônica**; se a escolha de leitura
chegasse a essa pergunta, pedir °C para `temp_max_servico` ligaria uma coluna que
não pode existir — \"o dobro da temperatura\" é falso numa escala sem zero
verdadeiro — e o número sairia com toda a autoridade de um valor calculado.

**No mapa, converte-se no fim.** Toda saída geométrica é um par de coordenadas, e
a imagem afim de um par é o par convertido. Reescalar no fim é exato e deixa
intocado o fecho, a elipse, a linha de índice e **a comparação que o Chart Stage
faz para reprovar**: o D-60 fez figura e funil concordarem por construção, e
converter a montante os separaria — o funil reprovaria por um número que a figura
não desenha. E uma unidade que não é fator de escala **não entra num mapa**, com
a razão escrita: `log(x − 273,15)` não é `log x` deslocado. A recusa é do mapa e
não da grandeza — a ficha continua lendo em °C.

**A figura exportada saiu de graça**, e é a prova de que a regra do CLAUDE.md
estava certa: a geometria do documento vem de `ChartService.property_map`, a
mesma chamada que serve a tela (D-53), então bastou a escolha atravessar o
construtor.

**Três armadilhas menores viraram teste.** Uma incerteza é **diferença** (±5 K
lidos em °C são ±5 °C, não ±268,15), daí `from_canonical_delta`; `pretty_unit`
aprendeu °C/°F, porque a unidade chega à tela de verdade agora e ninguém viu
\"degC\" numa tabela de materiais — mas `conversion_method` continua guardando
`degC`, que é o que o Pint sabe reler; e as 38 fixturas de teste do frontend
tiveram de declarar os campos novos, que é a tipagem estrita fazendo o trabalho
que a tela de baterias mostrou ser necessário.

**Recuperação no meio do caminho.** O container foi reciclado entre sessões:
clone reiniciado, `venv` e `node_modules` apagados, lista de tarefas zerada. O
commit da fundação estava a salvo no remoto; só a amarração não commitada se
perdeu e foi refeita. `main` tinha avançado quatro PRs (#58 DOCX, #59 seed
estendido, #60 guia de estilo, #61 seleção por arraste) e mesclou sem conflito —
o avanço foi todo frontend, este trabalho é todo backend até o T6. Cinco testes
de conhecimento falharam e **não eram regressão**: a CI instala
`.[dev,knowledge]` e eu tinha reconstruído o ambiente com `.[dev]`.

**Números.** 1683 → **1727** testes de backend (nenhum skip), 356 → **368** de
frontend. Cobertura EduPack ~97% → **100%** (32 de 32), nível médio 3,56 →
**3,59**.

**E 100% não quer dizer pronto.** A métrica para de medir no 3, e toda linha da
matriz continua com a sua lista de \"faltam\" — catálogo de processos editável, o
*porquê* por registro reprovado, *Science Notes*, desempenho para centenas de
milhares de registros. O número diz que nenhuma capacidade do modelo funcional
está ausente ou pela metade, não que cada uma esteja no seu teto. E a pendência
da monografia continua sendo o §3.5: nenhuma sessão de teste com usuários foi
realizada.

---

## Sessão 24 — 16/09/26 — P4: o Battery Designer, e a reconciliação do PR #56

**O pedido.** Duas coisas, nesta ordem. Primeiro: \"criei a branch
`feature/battery-designer-module-s` no Antigravity CLI para trabalhar junto com
esta sessão — verifique por que o PR #56 não mescla e se o Antigravity codou
certinho a demanda\". Depois, com o diagnóstico na mão: \"confio em você Claude,
execute tudo o possível para não perder nada e reverter os problemas que ele
causou\".

**Por que o PR #56 não mesclava, e o que havia de errado nele.** O conflito era
de base: a branch saiu de um `main` anterior ao merge do PR #55, e trazia uma
**segunda implementação de painel sanduíche** — algebricamente idêntica à do
D-68, o que é pior e não melhor, porque criaria as duas verdades que aquele
documento existe para impedir. Vinham junto 122 exclusões de `Cérebro/` (a base
de conhecimento que o [D-45](DECISIONS.md) registra como risco aceito, não como
lixo a remover), um `submeter_pr.bat`, e o portão vermelho: 1 erro de `ruff`
(F841 — a variável do vencedor de durabilidade era calculada e nunca usada), 8
violações de `black` e 2 testes falhando. A CI do repositório nunca chegou a
rodar naquele PR.

**E o defeito que nenhum lint pegaria.** As nove químicas moravam num dicionário
Python de 350 linhas — `specific_energy=160.0` para o LFP, e assim por diante. É
a violação do princípio 1 na forma mais direta que existe: propriedade de
material vinda de lugar nenhum que a ferramenta saiba nomear.

**A pergunta que decidiu o desenho: 160 Wh/kg é argumento ou é dado?** A
contagem em série e em paralelo, os fatores de empacotamento e o custo nivelado
por ciclo são **álgebra** — verificam-se por revisão, e por isso moram em código,
como `units.py` e como as sete derivações do D-64. A energia específica de uma
química **não**: é medida sobre uma substância real. Então
`app/calculations/battery.py` passou a receber um `CellSpec` pronto e a nunca
consultar nada, e as nove químicas foram para `battery_chemistry` — tabela
própria, semeada, com **cada linha nomeando a sua `Source`** (M1) e a sua
citação, porque as nove não saíram do mesmo lugar. É o corte do D-57: *dado
semeado, não schema*.

**Por que tabela própria e não `Material`.** Energia específica, vida em ciclos e
custo por kWh são propriedades que **nenhum outro registro pode ter**: cada uma
ficaria em ~0% de cobertura no painel de indicadores e subiria ao topo do ranking
de lacunas, reportando como o maior buraco do catálogo algo que não é buraco —
exatamente o efeito pelo qual o D-68 recusou um slug para o módulo de flexão, uma
sessão antes. E as células entrariam em mapas e estudos como se fossem
candidatas ao lado do aço. A forma é a que o D-66 já aceitou para
`TransportMode`.

**A tela estava escrita contra um contrato imaginado.** `cell_nominal_voltage_v`
em vez de `nominal_voltage`, `temp_range_min_c` em vez de
`operating_temp_min_c`, rótulos térmicos em inglês (`"excellent"`, `"moderate"`)
onde o catálogo guarda ordinais em português, campos de arquétipo que não
existem, e uma API de `CardHeader` que o sistema de design não tem. **E os testes
passavam**, porque afirmavam o mesmo engano que o código. A correção foi
reescrevê-los com fixturas **tipadas pelos tipos compartilhados**, de modo que
seja o compilador — e não a atenção de alguém — a impedir a divergência de
voltar.

**Quatro defeitos de produto que o typecheck não pegaria, achados na mesma
leitura.** Dois dos três fatores de empacotamento existiam só no estado do
componente: o volumétrico e o de custo dividiam o volume e o investimento do pack
sem que ninguém os visse — a regra de premissa visível do D-65, quebrada. O custo
nivelado saía por `toFixed(4)`, que sempre escreve ponto, e a tabela teria
\"3.900\" de milhar ao lado de \"0.0383\" de decimal (D-30). O pódio usava `?? 0`
seis vezes, que imprimiria \"0 kg\" no dia em que um vencedor não fosse encontrado
(D-24). E a ficha da química não mostrava citação nem fonte — o catálogo tinha a
proveniência e a tela não a dizia, que é meio princípio 1.

**O sexto ponto do débito de lint.** O PR #56 promoveu
`react-hooks/set-state-in-effect` de `warn` para `error` afirmando ter corrigido
os seis pontos pré-existentes. Corrigiu cinco. O sexto, o `ThemeToggle`, é de
outra natureza — lê `localStorage`, que é fonte **externa** ao React — e ganhou a
correção que lhe cabe: `useSyncExternalStore`, que resolve os dois renders e traz
o par de snapshots que preserva a hidratação. Não sobrou `setState` no
componente: o clique escreve na fonte e a fonte notifica.

**O que não foi trazido, de propósito.** As 122 exclusões de `Cérebro/`, o
`submeter_pr.bat` e a segunda implementação de painel sanduíche.

**Números.** 1656 → **1683** testes de backend (nenhum skip), 349 → **356** de
frontend. Cobertura EduPack ~94% → **~97%** (31 de 32), nível médio 3,44 →
**3,53**. Migração aditiva conferida num banco limpo, produzindo as nove
químicas pelo seed.

**A última linha em zero da matriz fechou.** O que resta do roteiro é PDF/DOCX no
gerador de relatório — formato de saída, não capacidade de método —, mais o B11
na leitura estreita da matriz (o usuário ainda não *escolhe* a unidade de
leitura, embora o documento exportado já imprima `kg/m³` em vez de `kg/m**3`).

---

## Sessão 23 — 16/09/26 — P3: os Sandwich Panels fecham a faixa

**O pedido.** \"Continua os Sandwich Panels na mesma branch\", com a documentação
do Synthesizer já pushada e a PR #55 aberta e verde. O item era o último em
**zero** da faixa P3.

**A pergunta que decidiu o desenho.** Um painel sanduíche *parece* um terceiro
caso do D-67: mais um par de pais, mais um parâmetro, a mesma tabela. E metade
dele é exatamente isso — densidade e grandezas por massa saem pelas **mesmas
regras do compósito**, na fração de espessura das faces, porque massa é massa e
o arranjo não a move. É a mesma `Rule`, não um valor que coincide, e foi isso que
levou o laço de dois pais a virar compartilhado: compósito e painel diferem em
uma regra só.

**A outra metade, e a razão de o item existir.** Essa uma regra é o **módulo de
flexão equivalente**, e ela não é mistura nenhuma. O jeito de saber disso não é
argumentar, é medir: **Voigt é o teto de qualquer regra das misturas** nas mesmas
frações volumétricas, e `E*` passa dele. Com uma face de 70 GPa, um núcleo de
0,1 GPa e `t/c = 1/18`, Voigt dá 7,09 GPa e `E*` dá **19,04 GPa** — 2,7× acima.
Uma mistura não pode fazer isso; um arranjo pode, e é literalmente por isso que
se constrói painel sanduíche em vez de moer os dois materiais juntos. O teste que
compara os dois é o que cai no dia em que alguém \"simplificar\" a regra.

**Duas degenerescências que conferem a fórmula inteira.** Sem núcleo, `E*`
devolve `Ef`; sem faces, devolve `Ec`. As duas juntas fixam os três termos. A
segunda converge mais devagar — o termo que sobra anda com `t·Ef / (c·Ec)`, e a
face é 700× mais rígida —, e a primeira versão do teste falhou por isso. A
correção foi **apertar o limite**, não afrouxar a tolerância: uma tolerância
maior esconderia um erro de fórmula do tamanho do próprio termo.

**O fato que torna o painel um \"material\".** Só a razão `t/c` decide: escala
self-similar não move nem `ρ*` nem `E*`. Um índice de desempenho assume poder
reescalar a seção, e sob essa liberdade o par `(E*, ρ*)` fica parado — que é
exatamente o que um par de propriedades de material faz. Sem isso, plotar o
painel ao lado de sólidos compararia coisas diferentes. Daí a tela **não pedir
unidade** de espessura: pedir uma sugeriria que o valor absoluto muda algo.

**A recusa, e de onde ela vem.** A resistência de um painel é **competição entre
modos de falha** — escoamento da face, cisalhamento do núcleo, enrugamento da
face — e vale o menor dos três. Só o primeiro é calculável: os outros pedem a
resistência ao cisalhamento e o módulo de cisalhamento do núcleo, e o catálogo
não tem nenhum dos dois. Publicar o único que se sabe calcular entregaria um
**limite superior com cara de resistência**. É a recusa do pódio do D-66,
aplicada a modo de falha em vez de a fase.

**Uma decisão que quase virou outra.** O módulo de flexão quase ganhou um slug
próprio, para não ocupar `modulo_young`. Foi recusado por um efeito colateral que
só aparece no painel de indicadores: uma propriedade que *nenhum sólido pode
ter* apareceria ali como a maior lacuna do catálogo — uma leitura falsa, e num
lugar onde ninguém iria procurar a causa. O número entra em `modulo_young` com a
lei colada na proveniência, que é o mecanismo do D-67 fazendo exatamente o
trabalho para o qual foi feito.

**Números.** 1629 → **1656** testes de backend (nenhum skip), 345 → **349** de
frontend. Cobertura EduPack ~91% → **~94%** (30 de 32), nível médio 3,34 →
**3,44**. Oito mutações conferidas, todas apanhadas; a que dá regra de
resistência ao painel morre no import, pelo `_validate`.

**A faixa P3 fechou.** Sobram duas linhas abaixo de 3 na matriz, e nenhuma é
capacidade pela metade: o *Battery Designer* (P4) e o B11 (unidades de exibição,
que é escolha de leitura e não módulo).

---

## Sessão 22 — 15/09/26 a 16/09/26 — P3: o Synthesizer

**O pedido.** \"Continua o Synthesizer na mesma branch\", com a PR do Eco Audit
(#54) ainda aberta. O Synthesizer entrou empilhado nela; a PR foi mesclada pelo
autor com as duas metades dentro, e a documentação virou trabalho novo numa
branch reiniciada a partir do `main` novo — uma PR mesclada está terminada.

**A pergunta que o item inteiro tinha de responder antes da primeira linha de
código.** O módulo cria materiais que não existem. Em que isso difere de digitar
num número plausível no catálogo? A resposta é a frase que governa o resto:
**um valor sintetizado não é inventado; é calculado, e a diferença é que ele
carrega a derivação.** Um limite de Voigt tirado de dois módulos catalogados e de
uma fração declarada veio de algum lugar, e o lugar é auditável — a mesma
distinção que o D-64 fez entre \"2,4 kg\" como afirmação e como número digitado ao
lado de um rótulo. Daí os três suportes: registro **declarado** sintetizado com a
receita gravada; cada valor nomeando a lei e a **base** dela; e qualidade do dado
igual à **pior dos pais que a regra leu**.

Esse terceiro suporte propaga a incerteza *de entrada*. A do *modelo* não vira
número nenhum — inventar barra de erro para uma lei empírica seria exatamente o
que o princípio 1 proíbe —, e é dita em palavras, na base da regra. Mesma escolha
que o D-65 fez com a unidade monetária: quando a ferramenta não sabe, ela diz.

**A decisão que carrega o item.** *A regra de mistura é propriedade da
propriedade, não da receita.* Aritmeticamente dá para aplicar regra das misturas
a qualquer número, e é aí que uma ferramenta destas mente. Densidade mistura por
**volume** (conservação de massa, exata). Módulo mistura por Voigt ao longo das
fibras e Reuss transversalmente, e como **a direção não está catalogada**, a
resposta honesta é o **par de limites** — a média entre eles seria um número só
onde a pergunta tem dois. Custo e as quatro grandezas ambientais são *por unidade
de massa*, então misturam por **fração mássica**, o que exige as **duas**
densidades: errar isso é invisível até os constituintes terem densidades
diferentes, e o teste usa densidades diferentes de propósito. Temperatura máxima
de serviço é o **mínimo**.

**O achado.** Resistência de compósito **não tem regra nenhuma**: quem a controla
é a interface entre fibra e matriz, e a interface é exatamente aquilo sobre o que
o catálogo não sabe nada. Mas uma **espuma tem** — ela é *o mesmo material* com
vazios, o mecanismo de falha é entendido e escala (Gibson–Ashby). A assimetria é
real e vale a pena ver escrita: **a diferença não está na fórmula; está no que se
sabe.** A ausência aqui não é lacuna a preencher depois.

**A mutação que morreu na coleta.** `_validate()` recusa **no import** uma
propriedade que apareça ao mesmo tempo na tabela de regras e na de ausências —
duas tabelas de estados mutuamente exclusivos, e estar nas duas faria a resposta
depender da ordem de leitura. Dar regra de resistência ao compósito, uma das seis
mutações da rodada, não chegou a falhar um teste: falhou o import, antes de
qualquer teste rodar. É o mesmo desenho do `_validate` dos casos de carga.

**Uma armadilha de banco que vale registrar.** O `CheckConstraint` que garante
que um sintetizado tem dono foi escrito `NOT (is_synthesized AND owner_id IS
NULL)` e não com `= 1`: o SQLite aceitaria a segunda forma e o PostgreSQL —
que é o que a produção roda — a recusa. E a coluna NOT NULL numa tabela populada
entrou com `server_default` que foi depois **retirado**, porque um padrão que o
modelo não declara é deriva de schema.

**Um defeito achado na verificação final, não por teste.** O link \"abrir o
registro criado\" apontava para `/app/catalogo/{id}` — mas essa rota é a da
**família**, e a ficha de um material é `/app/materiais/{id}`. O teste passava
porque afirmava o href errado junto com o código. Corrigido nos dois, com a
distinção escrita no componente.

**Números.** 1561 → **1629** testes de backend (nenhum skip), 334 → **345** de
frontend. Cobertura EduPack ~88% → **~91%** (29 de 32), nível médio 3,22 →
**3,34**. O Synthesizer moveu **duas** linhas: a sua própria (0→3) e `My Records`
(3→4), porque os registros sintetizados eram uma das duas ausências nomeadas
dela.

**Resta da faixa P3** os *Sandwich Panels* — o mesmo mecanismo aplicado a uma
geometria, com a diferença de que um painel sanduíche tem **arranjo**, e uma
regra de mistura que ignore onde o material está não descreve uma viga em flexão.
Saíram na sessão seguinte.

---

## Sessão 21 — 15/09/26 — P3: o Eco Audit

**O pedido.** \"Continua o Eco Audit na mesma branch\", com a PR do Part Cost
Estimator mesclada. Como a branch tinha acabado de ser mesclada, ela foi
**reiniciada a partir do `main` novo** — uma PR mesclada está terminada e não
recebe trabalho novo.

**O achado do desenho.** Um eco audit soma energia e carbono em cinco fases, e a
tentação é entregar o total. Mas o total não decide nada: **a resposta é qual
fase domina**, porque é nela que esforço de projeto muda alguma coisa. Uma porta
de carro se decide na fase de uso; uma sacola plástica, na de material. Acertar
o total e errar a dominância seria uma auditoria que lê bem e engana.

**Os dois modelos de uso, que é onde uma auditoria mente ou não.** Uma geladeira
gasta porque funciona — potência × tempo, e a massa da peça **não aparece em
lugar nenhum**. Um painel de carro gasta porque alguém o carrega — massa ×
distância × intensidade. Escolher errado **inverte** a auditoria: aliviar a peça
economiza muito num modelo e *exatamente nada* no outro. Daí o modelo ser escolha
declarada, os campos do outro serem recusados e não ignorados (a regra do D-56), e
o resultado dizer qual rodou.

**A massa comprada, e a exigência que ela justifica.** A fase de material é
cobrada sobre `massa / (1 − f)` — o refugo passou pela fundição do mesmo jeito —,
a mesma fatoração do termo de material do D-65. E é por isso que uma auditoria
aqui **precisa de processo**: auditar uma peça é auditar *fazer* a peça. A
consequência boa é que um processo perdulário aumenta também a fase de material,
não só a de manufatura.

**A recusa que o item existe para fazer.** Faltando o dado de qualquer fase, a
fase dominante é recusada com o motivo escrito, **e o total também**: a fase que
ninguém calculou pode ser a que domina, e uma soma sobre quatro das cinco é uma
parcela que parece um total. Aterro e incineração não têm energia catalogada
nesta versão e **não viram zero** — um aterro grátis faria enterrar a peça parecer
a coisa mais barata que se pode fazer com ela, que é a falácia que uma auditoria
ambiental existe para desfazer.

**A segunda vez que o sistema de unidades não dá conta, por motivo novo.**
Dinheiro não está em sistema nenhum (D-65). Uma pegada de CO₂ *está*, mas é
quilograma de uma substância por quilograma de outra, e o Pint não tem noção de
substância — ele reduz a razão a adimensional. Mesmo tratamento, motivo
diferente: adimensional no catálogo, \"kg de CO₂\" em palavras onde o número
aparece. A energia, essa sim, é derivada em MJ como o D-64 deriva uma massa.

**O terceiro universo, e por que ele não é um processo.** `TransportMode` é
tabela própria. Um `Process` se liga a materiais por `material_process`, e é essa
junção que faz do Tree Stage uma junção entre tabelas; um navio não é compatível
com um material, e semeá-lo como processo poria uma linha sem sentido dentro de
um estágio de seleção que se lê como se tivesse. As duas intensidades são colunas
simples e não o trilho de proveniência, com a justificativa escrita no modelo —
quatro linhas semeadas, sem importação nem digitação em v1.

**Verificação.** Seis mutações sobre a camada de cálculo, todas apanhadas pelo
teste que deveria apanhá-las. Sobre o catálogo semeado, as lacunas plantadas de
propósito chegam à resposta como motivo escrito: cerâmica e compósito sem figura
de reciclagem (os casos clássicos de \"não se recicla de rotina\") e o modal
ferroviário sem intensidade de carbono.

**Um ajuste de teste que valia a pena fazer direito.** Quatro propriedades novas
mudaram a contagem à mão do painel (8 → 12 propriedades, 40 → 60 casas). O
cabeçalho do arquivo é uma tabela conferida à mão de propósito — é isso que faz
dele uma verificação e não um eco do endpoint —, então ele foi **refeito à mão**
em vez de derivado do seed.

**Números.** 1505 → **1561** testes de backend (nenhum skip), 321 → **334** de
frontend. Cobertura EduPack ~84% → **~88%** (28 de 32), nível médio 3,12 →
**3,22**. Pela primeira vez a tabela não tem nenhuma capacidade *pela metade*: as
quatro linhas abaixo de 3 são módulos que ainda não existem, mais o B11.

**Resta da faixa P3** o Synthesizer (+ Sandwich Panels), nenhum
pré-requisito do outro.

---

## Sessão 20 — 15/09/26 — P3: o custo da peça, e o custo como objetivo

**O pedido.** \"Continue de onde parou\", com a PR do P2 restante mesclada. O
roteiro apontava para o **P3**, cujo primeiro item — o *Part Cost Estimator* —
era exatamente o que a sessão anterior tinha nomeado como pré-requisito do
objetivo *custo*. Os dois saíram juntos, porque são a mesma pergunta em duas
escalas.

**O achado do desenho.** *Quanto custa fazer esta peça* e *que material a faz
mais barata* não são dois módulos. O estimador responde a primeira processo a
processo; o objetivo custo responde a segunda com a **mesma derivação do D-64**,
trocando ρ por ρ·Cm no agrupamento material. O fator estrutural — geometria e
carga — não se mexe. É por isso que um caso de carga passou a nomear **dois
slugs de índice** em vez de carregar duas derivações, e por isso que a regra do
D-35 continua valendo palavra por palavra: quem chama a API nomeia o **objetivo**
e o caso escolhe o índice.

**O estimador devolve os termos, nunca só o total.** `C = m·Cm/(1−f) + C_t/n +
Ċ_oh/ṅ + C_c/(ṅ·t_wo·L)`, e o que decide alguma coisa é como cada termo anda com
o lote: o material é um **piso** que lote nenhum atravessa, o ferramental cai com
1/n e é o único que cai, os dois de tempo não se mexem. Um total sozinho seria
oráculo; o cruzamento entre dois processos conforme *n* cresce é a resposta.

**A frase que a camada inteira gira em torno.** Dinheiro não está em sistema de
unidades nenhum. `custo_massa` é catalogado como adimensional **de propósito**, e
a consequência é que a análise dimensional devolve a **mesma dimensão** nas duas
execuções do solver: massa e custo saem ambos em `[mass]`. Isso não é defeito —
a prova continua derrubando um expoente errado num gêmeo de custo exatamente como
derrubaria num de massa. O que ela deixou de fazer é **nomear a resposta**. Daí
`objective`, `objective_unit` em palavras (\"unidade monetária não especificada\")
e `objective_note`, que carrega a explicação em vez de deixar o leitor deduzi-la
de um \"[mass]\" embaixo de uma coluna de dinheiro.

**Três decisões de tela que não são acabamento.** O gêmeo de custo aparece **ao
lado** do de massa no cartão do caso, antes da escolha — quem não vê os dois ao
mesmo tempo não tem como notar que o fator estrutural não mudou. A faceta
\"Objetivo\" nomeia as duas leituras, porque o objetivo deixou de ser propriedade
do caso e virou escolha de quem lê. E o **link para `/app/custo` some numa
execução de custo**: ele leva `massa=` na URL, e entregar ali um custo daria ao
estimador um número de outra grandeza sem que ele tivesse como perceber.

**Um defeito real, achado por CI e não por leitura.** A auditoria de
acessibilidade do comparador falhou num commit que só mexia no backend, e não
reproduzia localmente em três execuções seguidas. A causa era genuína: aquele
era o único teste de rota que corria uma promessa contra uma busca no DOM.
Passou a esperar `client.isFetching()` antes de procurar — quatro execuções
limpas depois.

**Números.** 1432 → **1505** testes de backend (nenhum skip), 308 → **321** de
frontend. Cobertura EduPack ~81% → **~84%** (27 de 32), nível médio 3,03 →
**3,12**. O percentual sobe por uma linha só (Part Cost Estimator 0→3); o que ele
não mostra é que o objetivo custo completou **duas** capacidades que já estavam
acima do corte — mesmo descompasso entre métrica e ferramenta que o P0-4 expôs,
na direção oposta.

**Sobram da faixa P3** o Eco Audit e o Synthesizer (+ Sandwich Panels), nenhum
pré-requisito do outro.

---

## Sessão 19 — 15/09/26 — P2 restante: o Solver e o Index Finder

**O pedido.** \"Para de checar e continua a P2 na mesma branch\", com a PR #52
ainda aberta e verde. O roteiro apontava para o resto do P2 — **Engineering
Solver** e **Performance Index Finder** —, as duas últimas capacidades da tabela
ainda em **zero**.

**O achado que decidiu o desenho.** Ao escrever a especificação dos dois itens
ficou claro que **não são dois**. O Finder pergunta \"qual índice esta combinação
de função, restrição e objetivo produz?\"; o Solver pergunta \"com estes números,
quantos quilos dá?\". As duas perguntas caem sobre a **mesma derivação**.
Construí-los separados criaria as duas verdades que o D-60 (figura × funil) e o
D-63 (`allows_log_scale`) recusaram cada um na sua camada.

**O que saiu.** Três commits, cada um com o portão inteiro antes do próximo.

1. `app/calculations/load_cases.py` + `solver.py` — sete casos de carga padrão,
   cada um com a derivação escrita por extenso, e a fatoração de Ashby tornada
   literal: `massa = fator estrutural / índice`. O índice é **lido do catálogo
   pelo slug**, nunca escrito no caso (a regra do D-35). `_validate` recusa no
   import um caso cuja expressão estrutural nomeie o que não é variável de
   projeto.
2. Serviço, schemas e rotas — `GET /api/solver/casos` (o Finder) e
   `POST /api/solver/resolver` (o Solver), com o filtro de visibilidade do P1-4
   e prova de isolamento própria, porque o canário varre só GET.
3. `/app/dimensionar` — o caso, os números, o resultado; com o fator estrutural
   na legenda da tabela, para a massa poder ser conferida à mão.

**Verificação.** Duas frentes independentes por caso: a **prova dimensional**
(fator estrutural sobre índice tem de sair na unidade declarada) e a **forma
fechada** (a massa recalculada direto da equação de restrição). Trocar
`comprimento ** 5` por `** 4` na viga derruba as duas. No solver, trocar a
divisão pelo índice por multiplicação derruba quatro provas; anular a guarda de
dado ausente derruba duas. No isolamento, tirar o observador derruba o controle
positivo e abrir o predicado derruba a prova de vazamento.

**Três defeitos reais, nenhum deles do item.**

- `result_dimension` publicava resíduo de ponto flutuante
  (`[mass] / [length] ** 2.22e-16`) quando um índice de expoente fracionário se
  combinava com o caso que o produz — `2 / 3` não é fração binária. A string ia
  para a tela.
- A tabela de sinônimos da camada de IA conhecia \"rigidez\" e \"rigido\" mas não o
  adjetivo flexionado, e o casamento é por substring: *\"uma viga leve e
  **rígida**\"* não nomeava propriedade nenhuma. Ficou invisível enquanto havia um
  único índice de viga no catálogo; quando entrou o segundo, os dois empataram em
  função e objetivo e o desempate **alfabético** entregou ao leitor um índice de
  resistência que ele não pediu. A expectativa do teste estava certa — quem
  estava errada era a leitura.
- O `onChange` do `NumberInput` na tela nova lia `event.currentTarget`, que já é
  `null` quando o atualizador de estado roda. Teria quebrado no navegador a cada
  tecla.

**Números.** 1341 → **1432** testes de backend (nenhum skip), 299 → **308** de
frontend. Cobertura EduPack ~75% → **~81%** (26 de 32), nível médio 2,84 →
**3,03** — a primeira vez que a média cruza 3, e só porque as duas capacidades
fechadas estavam ambas em zero.

**A faixa P2 fechou.** O próximo é o **P3**, e o primeiro item dele — o Part Cost
Estimator — é justamente o que destrava o objetivo *custo* nos casos de carga,
razão pela qual o custo ficou nomeado como omissão no D-64 em vez de improvisado.

---

## Sessão 18 — 14/09/26 — P2: o fim do fluxo do manual

**O pedido.** \"Continue de onde parou\", com a PR do P1-4 mesclada. O roteiro
apontava para o P2, e as três capacidades dele — `Find Similar`, registro de
referência e a tabela de comparação — são **um fluxo só** no manual, então
saíram juntas.

**As duas perguntas que carregam o item, e nenhuma é de implementação.**

*Em que espaço se mede a distância entre dois materiais.* Propriedade de
material varre ordens de grandeza, e em eixo linear a de faixa mais larga decide
toda comparação sozinha — a mesma razão pela qual um mapa de Ashby é log-log. A
permissão de log vem de `allows_log_scale`, **a mesma bandeira que os gráficos
leem**: figura e semelhança não podem discordar sobre em que espaço a
propriedade vive. E a escala é promediada, não somada, senão a base mais larga
pareceria mais distante por ter respondido mais.

*Quando um percentual significa alguma coisa.* Só em escala de razão. 600 K é
mesmo o dobro de 200 K; 20 °C não é o dobro de 10 °C, e \"+100%\" ali seria falso
com toda a autoridade de um número calculado. `is_ratio_scale` decide por
**comportamento** — dobrar a magnitude dobra a grandeza em unidade base *é* a
definição — e não por introspecção de tabela privada do Pint. Nenhuma unidade
canônica do catálogo tropeça nisso hoje; `canonical_unit` é configurável pelo
operador, e é para amanhã que a guarda existe. O teste registra uma propriedade
em °C só para provar que a guarda chega à tabela.

**A metade do trabalho que não é número.** A base é **tudo ou nada** e volta na
resposta; quem não pôde ser medido é nomeado com o que lhe falta; propriedade em
que ninguém difere contribui zero e é nomeada também, porque descartá-la calada
deixaria a base documentada maior que a que rodou. E o percentual tem **cinco
maneiras distintas de não existir**, todas idênticas como célula em branco e
nenhuma igual em significado, então cada uma tem sua frase (D-24). A ordem entre
duas delas está fixada por teste: faltando os dois lados, a culpa é da
referência, porque consertá-la conserta a coluna enquanto consertar a linha
conserta uma célula.

**Uma guarda de teste que se recusou a rodar.** O canário sobre as unidades
canônicas do catálogo ganhou uma asserção de que o catálogo não está vazio —
canário sobre lista vazia passa provando nada, que foi exatamente a armadilha que
o teto de recentes pegou na sessão anterior.

**Números.** Backend 1297 → 1341, frontend 286 → 299. Cobertura EduPack ~66% →
**~75%** (24 de 32 em nível ≥ 3); nível médio 2,56 → **2,84**. Três linhas se
movem — Find Similar 0→4, Registro de referência 0→3, Tabela de comparação 2→4 —
e é o maior salto de percentual do roteiro. Falta do P2 o **Engineering Solver**
e o **Performance Index Finder**.

---

## Sessão 17 — 14/09/26 — P1-4: o catálogo ganha dono, e o usuário ganha espaço

**O pedido.** \"Continue de onde parou\", depois que a PR do P1-3 foi mesclada.
Restava um item na faixa P1 e ele era o que mexia na fronteira do D-42, então a
escolha não teve concorrente: **`My Records`**.

**A decisão que carrega o resto.** `Material.owner_id` anulável — NULL é o
catálogo compartilhado —, e não uma tabela `UserMaterial` paralela, que
bifurcaria o motor, o painel, as figuras e os exportadores em dois caminhos
respondendo a mesma pergunta sobre o mesmo material. O que essa escolha custa é
que *toda* leitura de material passa a precisar saber quem está perguntando, e é
por isso que a regra mora num arquivo só (`visibility.py`), entra por construtor
nos quatro repositórios e **falha fechada**.

**Dois achados que valem mais que o código que os produziu.**

O primeiro é uma remoção. Escrevi um `owns()` para o lado da escrita e descobri,
antes de usá-lo, que ele não tinha ramo alcançável: o filtro de leitura já
devolve exatamente o conjunto gravável, porque um material visível ou é
compartilhado (gravável por todos desde o D-42) ou é seu. Função com ramo morto
lê como proteção e não protege nada — saiu, e o argumento ficou escrito no lugar
dela, com os endpoints provando-o.

O segundo é um defeito que eu mesmo introduzi e que o canário **não podia**
pegar. O padrão seguro (`None` = só o compartilhado) é a direção certa do erro
para vazamento e a direção errada para correção: o `SelectionService` recebia
`user` opcional porque só a auditoria o lia, então por um commit o registro
próprio de uma pessoa sumiu do estudo dela, de toda seleção e de todo documento —
com cara de perda de dado, não de bug de permissão. Toda prova do canário falha
quando um registro **aparece** para quem não pode vê-lo; nenhuma falha quando ele
**some** para quem pode. Achei-o escrevendo o teste do exportador, que esperava
ver o registro próprio no relatório e não viu. `user` virou obrigatório no
serviço — o erro passa a ser `TypeError` — e entrou o controle positivo.
A regra geral ficou registrada no D-62: **todo padrão que falha fechado precisa
de uma prova de que o caminho aberto ainda abre.**

**E dois achados de acessibilidade, os dois de ferramenta e não de leitura.**
`aria-pressed` escrito no hospedeiro `md-icon-button` fica num elemento que
leitor de tela nenhum lê — o botão real mora no shadow root; e
`aria-label-selected`, que o próprio MWC oferece para isso, **não é nome de
atributo ARIA válido** e reprova `aria-valid-attr`. O axe pegou o segundo nas
duas fichas. A primitiva ganhou `toggle`/`selected`, e o `/estilo` documenta a
diferença ao vivo.

**Números.** Backend 1234 → 1297, frontend 277 → 286. Cobertura EduPack ~62% →
**~66%** (21 de 32 em nível ≥ 3); nível médio 2,44 → **2,56**. Duas linhas se
movem: `My Records` 0→3 — era a última capacidade em zero — e Browse 4→5. A faixa
P1 fechou; o próximo é o **P2** (*Find Similar*, registro de referência, tabela
de comparação com diferença percentual), que o `My Records` destravou.

---

## Sessão 16 — 13/09/26 a 14/09/26 — P1-3: a taxonomia vira registro, e o segundo universo se navega

**O pedido.** \"Continue\", depois que a PR do P1-2 foi mesclada. Entre as duas
frentes de P1 restantes — `My Records` e o browse — a escolha foi o **browse**,
dita e justificada na hora: `My Records` mexe na fronteira que o D-42
estabeleceu (catálogo compartilhado entre todo usuário autenticado) e interage
com o portão de assinatura, enquanto o browse é apresentação sobre modelos que
já existem e move três capacidades da matriz.

**O que foi entregue** ([D-61](DECISIONS.md)), em cinco passos:

1. **Registro de família.** `applications`/`characteristics` nas duas taxonomias,
   migração aditiva `a7d51c93e084` sem backfill, e as duas rotas de detalhe com
   prosa, trilha e subpastas.
2. **Seed.** Texto para quatro famílias de material e três de processo, com
   `elastomeros` deixada sem texto de propósito.
3. **Ficha do processo na tela**, mais `/app/processos` e a família de processo.
4. **Árvore navegável, trilha e ficha da família de material.**
5. **Documentação e portão.**

**O achado que vale a sessão.** Escrevendo o teste do registro de família, uma
asserção quebrou e mostrou que `process_count` contava processos **inativos**
enquanto toda lista os excluía — uma pasta diria \"2 processos\" e entregaria um.
Comecei a tratar como defeito e o teste antigo tinha **razão escrita**: era
decisão, não descuido. A reversão foi feita mesmo assim, com os três motivos no
D-61, e o teste antigo foi **reescrito com o raciocínio inteiro** em vez de
apagado. O autor foi consultado antes de o trabalho continuar em cima dela.

**O que a suíte pegou sozinha.** O teste de acessibilidade de `/estilo` reprovou
a seção nova da `Breadcrumb` no instante em que ela entrou: dois `nav` com o
mesmo nome acessível violam `landmark-unique`. É para isso que a prop `label`
existe, e uma página real tem uma trilha só.

**Cobertura EduPack: de ~56% para ~62%** (20 de 32 em nível ≥ 3), nível médio de
2,25 para **2,44**. Duas linhas de uma vez — Browse 2→4 e Registro de família
0→3 —, e a leitura honesta está escrita no roteiro: o salto é grande porque caiu
sobre as duas capacidades mais atrasadas da tabela, uma delas a única em zero, e
quase tudo que precisou já existia no backend.

**O que ficou de fora:** favoritos e recentes (que são `My Records`), *Science
Notes* e imagem de família, e o catálogo de processos editável — registrado
desde o P0-2.

---

## Sessão 15 — 11/09/26 a 13/09/26 — P1-2: o gráfico passa a reprovar

**O pedido.** \"Iniciar o P1\" — com a ressalva explícita de que as sessões de teste
com usuários ficam para mais adiante e o projeto pode seguir sem essa validação
por enquanto. O P1-1 (busca com operadores) já estava entregue, então a próxima
frente era o **Chart Stage que filtra**: o único nível **1** da matriz de
maturidade, e o único dos três tipos de estágio do método que faltava.

**O que foi entregue** ([D-60](DECISIONS.md)), em seis passos, cada um com o
portão completo antes do commit:

1. **Domínio.** `ChartSelection`, `ChartAxis`, `quantity` e `matches_chart` em
   `app/domain/filters.py`, mais `RecordSnapshot.derived` — o quarto mapa. 12
   testes novos.
2. **Modelo e migração.** As onze colunas do payload em `SelectionStage` e
   `ck_selection_stage_chart_axes`, na migração `f2b6d0e39c47`. A segunda aditiva
   **sem backfill** desde o P0-4.
3. **Serviço, schemas e rotas.** `ChartStageIn`/`ChartAxisIn`, a resolução de cada
   eixo contra o catálogo do universo do estudo, `_fill_derived` e o funil
   `in_chart`.
4. **Relatório e laudo.** O mapa passa a ser desenhado no plano do estágio, com a
   caixa como `Region` e a linha no nível guardado.
5. **Interface.** O editor do estágio em `/app/selecao`, nos dois universos.
6. **Documentação, portão e PR.**

**Três coisas que valem mais do que a soma delas.**

**A linha não é geometria, e é o caso que parece ser.** O lado favorável de um
contorno iso-índice é exatamente `índice ≥ nível` — é o que
`ChartService._draw_levels` já computa para *desenhar* a linha. Manter a regra como
comparação é o que faz a figura e o funil concordarem por construção em vez de por
coincidência, e é a leitura do ADR 0004 aplicada a um estágio inteiro.

**Registro que não pode ser posto no plano nunca passa**, mesmo onde a caixa não
limita aquele eixo e mesmo sem caixa nenhuma. Não é a regra que um limiar daria, e
a diferença é deliberada: quem o leitor não vê na figura não pode estar no
resultado. Isso dá sentido a um estágio de gráfico sem nada desenhado — \"tem de ser
plotável aqui\".

**O mesmo envelope lê de dois jeitos, de propósito.** Um estágio de limites compara
por alcance (P0-4); um estágio de gráfico compara o ponto representativo, porque é o
único ponto que o mapa desenha. Há teste que fixa a divergência — mesmo atributo,
mesmo limiar, um admite e o outro não —, e a obrigação do D-59 vale igual: o
documento diz qual regra rodou.

**O que a verificação por mutação pegou.** Uma legenda que prometia uma linha que o
desenho não tinha: `test_the_line_is_drawn_at_the_level_the_stage_stored` assertava
só o texto da legenda, e esvaziar `index_levels` no pedido do mapa não a derrubava.
A asserção sobre `<polyline>` fechou isso. E a guarda `kind <> 'chart'` da
`CheckConstraint` mostrou-se *load-bearing* do jeito mais forte possível: sem ela a
própria migração não roda, porque os estágios já gravados violam a checagem no
instante em que o `batch_alter_table` recria a tabela.

**Numeração corrigida de passagem.** O §3 do roteiro chamava de \"P1-2\" o item
`My Records`, que a tabela do §5 sempre listou *depois* do Chart Stage. A numeração
passou a seguir a ordem do §5: o Chart Stage é o P1-2 e `My Records` é o P1-3.

**Cobertura EduPack: de ~53% para ~56%** (18 de 32 em nível ≥ 3), nível médio de
2,16 para **2,25**. É o primeiro marco desde o P0-2 a mover o percentual, e move
porque partiu do único nível 1 da tabela.

**O que ficou de fora, e é melhoria e não bloqueio:** desenhar a caixa
**arrastando** no gráfico da tela — hoje os limites são digitados, já em
coordenadas de dados, que é a metade que importa para a auditoria — e o mapa do
universo de processos, registrado em P1 desde o P0-4.

---

## Sessão 14 — 10/09/26 a 11/09/26 — P0-4: processo passa a ter atributo, e o exercício 11 fecha

**O pedido.** Seguir o roteiro de plataforma. O P0-4 era a próxima prioridade
declarada: o passo 2 do exercício 11 do manual é um Limit Stage sobre atributos do
processo — *Shape*, *Mass range*, *Range of section thickness*, *Process
characteristics*, *Economic batch size* — e nenhum existia.

**O que saiu**, em sete commits ([D-59](DECISIONS.md)):

1. `ProcessAttributeDefinition` e `ProcessAttributeValue`, com o trilho de
   proveniência inteiro de `MaterialPropertyValue` mais `normalized_min`/\\
   `normalized_max`. Migração `d4a8c1f70b93` — a primeira aditiva **sem
   backfill**, e honestamente: a informação é nova.
2. O motor: `envelopes` e `labels` no `RecordSnapshot`, envelope comparado por
   **alcance**, discreto por pertinência, `has_value` enxergando os três mapas.
3. Serviço, API e rotas: catálogo por universo, ficha do processo, e o
   ranqueamento que o D-58 recusava.
4. Seed: cinco atributos demonstrativos fictícios, com ausência nas **duas**
   formas (linha `is_missing` e linha nenhuma).
5. Relatório, laudo e planilha com a proveniência de processo e a coluna *Tipo de
   valor*.
6. `/app/selecao`: o editor de restrições selecionando sobre o catálogo certo.
7. Documentação.

**Três defeitos, dois deles achados sem asserção que falhasse.** Um estágio de
limites num estudo de processos resolvia slugs contra o catálogo de materiais e
então não admitia ninguém, sem explicação. A interpretação da IA dizia \"Partindo
de 13 **materiais**\" numa seleção de processos — achado lendo o laudo renderizado,
e a mesma palavra chegava ao prompt de um provedor real. E habilitar o
ranqueamento abriu a possibilidade de o mapa do laudo destacar materiais com ids
de processo; o guard tem teste que constrói a colisão de slug de propósito e falha
sem ele.

**Um erro de contagem meu, corrigido:** a matriz de maturidade sempre teve 32
linhas, e o parágrafo de cobertura dizia \"30 avaliadas\", publicando ~57%. O número
certo é 17 de 32 (~53%). E pelo terceiro marco seguido o percentual não se move,
porque o P0-4 levantou duas capacidades que já estavam acima do corte — daí o
**nível médio** passar a ser publicado junto (2,16).

**O que ficou de fora, nomeado:** a ficha do processo na tela (o endpoint existe e
tem teste; falta a rota), catálogo de processos editável, intervalo de material
lido como envelope, e gráfico de atributo de processo.

---

## Sessão 13 — 09/09/26 a 10/09/26 — P0-1, P0-2 e P0-3: a plataforma de seleção ganha pilha, segundo universo e escolha de resultado

A sessão começou pela **análise de lacunas** contra o modelo funcional dos
manuais *Getting Started with Granta EduPack* (2023 R1 e R2): matriz de
maturidade sobre 30 capacidades e roteiro P0–P4, em
[14-plataforma-selecao.md](14-plataforma-selecao.md). O alvo é equivalência
**funcional** em arquitetura aberta — nada de dataset, texto, ícone ou
nomenclatura protegida da ANSYS.

**P0-1 — a seleção deixou de ser de estágio único** ([D-56](DECISIONS.md), PR
#45, mesclada). `SelectionStage` virou entidade de primeira classe: pilha
ordenada, cada estágio nomeável e habilitável, resultado igual à interseção dos
habilitados. Dois tipos então — `limit` e `tree` —, migração aditiva com
backfill, funil por estágio, e a pilha editável em `/app/selecao`.

**P0-2 — existe um segundo universo** ([D-57](DECISIONS.md)), em sete passos:
`ProcessClass` hierárquica, `Process`, a associação N–N `material_process`, o
terceiro tipo de estágio (`process`), o universo demonstrativo semeado, a
descrição nos documentos exportados e a interface. O Tree Stage virou a **junção
entre tabelas** que o método descreve.

Três coisas que a sessão registrou como decisão, não como detalhe: a **família
do processo é a raiz da taxonomia** e não uma coluna enum; a **associação não
carrega número nenhum**, porque um valor sobre o par precisaria da proveniência
de `MaterialPropertyValue` e inventá-lo violaria o princípio 1; e a semântica é
**\"algum\"**, porque a conjunção já é expressa por dois estágios.

**Três defeitos achados fora de teste**, e é o que o método valeu:

1. O funil reportava `in_tree` para um estágio de processo — achado **lendo o
   documento renderizado**, não a asserção. Virou `in_process`.
2. Reabrir um estudo salvo passava por um ternário de dois ramos que teria
   transformado um estágio de processo em estágio de limites vazio, sem aviso.
   Virou `switch` exaustivo, e o `tsc` provou a exaustividade.
3. Aceitar uma sugestão da IA numa pilha sem estágio de limites descartava a
   sugestão em silêncio (pré-existente, alcançável agora).

E um achado de acessibilidade: os seletores múltiplos usavam um `<label>` que
envolvia legenda **e** dica, então o nome acessível era as duas concatenadas —
o controle anunciava o próprio texto de ajuda como parte do nome. Passaram a
usar o `Field` do sistema de design, inclusive o do estágio de classes, que já
tinha o problema desde o P0-1.

**P0-3 — o estudo escolhe o universo do resultado** ([D-58](DECISIONS.md)), com
o exercício 11 do manual lido na íntegra a pedido do autor. `RecordSnapshot`
tornou o motor **um só** para os dois universos, em vez de um segundo motor a
manter de acordo com o primeiro.

Quatro defeitos no caminho, e **dois deles apareceram lendo o documento
renderizado**, não a asserção:

1. O exportador resolvia id de candidato contra a tabela de **materiais**. Num
   estudo de processos imprimiria a proveniência do material que por acaso
   carrega aquele id, sob o nome de um processo — a pior falha disponível num
   documento auditável.
2. A coluna \"Tipo\" da tabela de estágios imprimia o slug cru `material`.
3. O estágio de árvore validava `class_slugs` contra a taxonomia de materiais
   mesmo num estudo de processos: 404 em slug legítimo.
4. O `switch` que reabre um estudo salvo ficou não-exaustivo — pego pelo `tsc`.

Cobertura de capacidades inspiradas no EduPack: **~34% → ~57%** (17 de 30 em
nível ≥ 3). O P0-3 **não moveu nenhuma linha da matriz**, e isso é informação:
ele completou a metade estrutural do exercício 11, e o que falta para o
exercício inteiro é o que segura o banco de processos em 3. Próximo gargalo:
**P0-4**, atributos de processo com proveniência.

---

## Sessão 57 — 07/10/26 — Fundação do catálogo oficial licenciado (D-102)

PR #106 abre a transição da base fictícia para um catálogo oficial licenciado sem
colocar o corpus no Git. `clear_demo` passou a cobrir materiais, processos e
modais; `semear_referencia` ficou separado de `semear_demo`; o novo
`app/catalog/` valida manifests/hashes/contagens, exige revisão humana da
licença e grava a carga oficial de forma transacional. `CatalogDataset`,
`CatalogImportRun`, `CatalogRecordRef`, `CatalogSupplementalValue` e
`CatalogDatasetValue` preservam release, identidade externa e formatos que não
cabem ainda em `MaterialPropertyValue`. Ferramentas em `scripts/granta/`
extraem Access sem escrita, normalizam ProductConfig e constroem o bundle
canônico. A operação está documentada em `18-catalogo-oficial-granta.md`.



# Sessão 12 — 08/09/26 — A ferramenta no ar, e a camada de IA ligada em produção

Ponto de partida: fim da sessão 11 mais o patch \"Prisma\", o S1 e a rodada de
desempenho (ver a nota do cabeçalho). Pedido: **publicar a ferramenta**, passo a
passo e em conjunto — e, feito isso, fazer a camada de IA funcionar de verdade
na instância publicada. Testes de backend: 872 → 884 (0 skip); frontend: 197,
inalterado.

Oito PRs mescladas (#33 a #40), quase todas corrigindo defeitos que **nenhum
teste pegava porque só existem fora do ambiente de desenvolvimento**.

## 1. A restrição que desenhou a sessão inteira

O autor **não tem terminal**. Isso não era um detalhe de conforto: `docs/13-deploy.md`
mandava rodar `flyctl deploy`, `alembic upgrade head`, `app.db.seed` e a
concessão de acesso por linha de comando, e nenhum desses caminhos existia para
ele. A resposta foi mover as quatro operações para dois workflows de disparo
manual — `deploy-api.yml` e `admin-banco.yml` (#35) —, que num repositório
público têm duas consequências de segurança que não são opcionais: **só
`workflow_dispatch`** (nenhum gatilho responde a evento de fork, então os
secrets nunca chegam a código de terceiro) e **entrada do usuário por variável
de ambiente, nunca por interpolação `${{ }}` dentro do `run:`**.

Nenhum dos dois entra em `scripts/protect-main.ps1`: um job de disparo manual
nunca reporta status num PR, e exigi-lo travaria todo merge para sempre. A
regra do §7 de `docs/CLAUDE.md` vale para os jobs de `ci.yml`.

## 2. Os cinco defeitos que publicar revelou

Nesta ordem, cada um bloqueando o seguinte:

1. **A migração não subia em Postgres** — passava em SQLite e só ali.
2. **`psycopg` não declarado** — `DATABASE_URL` com `postgresql://` procura o
   `psycopg2`, que não está instalado. O esquema tem de ser `postgresql+psycopg://`.
3. **`requirements.txt` tinha derivado** do `pyproject.toml`.
4. **`NEXT_PUBLIC_API_URL` tratado como variável de runtime** — ela é embutida
   no *build*, e **vazia é um valor com significado** (daí `??` e não `||`);
   ausente, o frontend chama `localhost:8000`.
5. **O cookie de sessão fixo em `samesite="lax"`**.

O quinto é o que explica a topologia: a API é servida **pela origem do
frontend**, por `rewrites()` da Vercel (#33). Sem isso o cookie `SameSite=Lax`
não viajaria entre dois domínios e o login entraria em laço — sem erro em log
nenhum. A alternativa, `SameSite=None`, foi recusada. Está em
[D-52](DECISIONS.md).

## 3. As duas armadilhas do Fly, e por que elas são as piores

Assinatura comum: **o job termina verde e a aplicação não funciona**.

- **O app sem endereço público** (#36). O `flyctl deploy` só aloca um IP
  sozinho quando o app **ainda não tem máquinas**. Um app criado pelo painel
  chega ao primeiro deploy com máquinas de pé e nenhum endereço: o deploy passa,
  os health checks passam, as migrações rodam, o flyctl imprime *\"Visit your
  newly deployed app at…\"* — e o navegador devolve `NXDOMAIN`. O passo
  \"Garantir endereço público\" agora **falha o job** se ao final não houver
  nenhum IP público; um `private_v6` sozinho não conta.
- **`flyctl ips allocate-v6` não é idempotente** (#37). A primeira versão do
  passo usava `|| true`, presumindo que repetir daria erro. Não dá: aloca outro
  endereço, em silêncio, saindo 0. O defeito foi pego lendo a saída do próprio
  passo que eu tinha acabado de escrever — cada deploy vazava um IPv6. A correção
  conta antes de alocar.

Vale registrar um terceiro tropeço, que não é do Fly e sim da interface do
GitHub: **\"Re-run jobs\" reexecuta o commit congelado daquela execução**, nunca a
`main` mais nova. Um deploy \"re-rodado\" depois de uma correção reimplanta a
versão sem a correção.

## 4. A camada de IA: dois defeitos que só existem com provedor real

Com a ferramenta no ar, o painel de IA devolvia *\"Falha na requisição
/api/ai/interpret\"* — a mensagem genérica do frontend, que não diz nada.

**#39 — o `AIUnavailableError` sem tratador.** A exceção era capturada só na
*construção* do provedor (camada desligada é configuração → 400), nunca na
*chamada*. Sem `exception_handler` registrado ela subia sem tratamento, e o 500
padrão do Starlette tem **corpo em texto puro** — então o `res.json()` do
`lib/api.ts` estourava e o usuário via o texto genérico. A correção é um
tratador único em `main.py`, e não um `try` em cada rota, porque `interpret` e
`explain` tinham o mesmo buraco. O teste foi escrito antes e visto vermelho.

Destravada a mensagem, ela trouxe a pista seguinte:

```
O servidor recusou a credencial (403). Defina AI_API_KEY com uma chave válida…
error code: 1010
```

**#40 — a requisição não se identificava.** `error code: 1010` não é da Groq: é
da **Cloudflare**, que fica na frente dela, e significa \"assinatura de cliente
banida\". O provedor mandava exatamente dois cabeçalhos, e sem `User-Agent` o
`urllib` se anuncia como `Python-urllib/3.x` — assinatura que WAFs barram por
padrão. O 403 vinha do porteiro, antes de a API ver a requisição, e a mensagem
mandava trocar uma chave que estava correta o tempo todo. O teste escrito antes
falhou com `KeyError: 'user-agent'`, prova direta da ausência.

Duas lições que ficam no código: **401 é credencial, 403 é ambíguo** — tratá-los
juntos custou uma viagem ao painel da Groq —, e identificar-se é higiene de
cliente HTTP independentemente de qualquer WAF. O `claude-api` não tinha a
lacuna porque usa o SDK da Anthropic; verificado, não presumido.

Depois do deploy, o painel foi exercitado ao vivo com um enunciado em português
(\"viga leve e rígida, temperatura de serviço no mínimo 300 °C, densidade no
máximo 3 g/cm³\") e devolveu função, as duas restrições com o trecho de origem e
o índice `viga-leve-rigidez` do catálogo. **Ancoragem numérica e unidade
explícita intactas contra um provedor real** — os guardrails da Fase 6 foram
exercitados fora do `mock` pela primeira vez, e é essa a prova de que a camada é
mesmo substituível.

## 5. O que ficou de fora

- **Stripe.** `STRIPE_API_KEY` vazio mantém `/billing` em 503
  ([D-36](DECISIONS.md)). O portão continua valendo para todos, então **cada
  avaliador precisa da concessão** do §5 de `13-deploy.md` antes da defesa.
- **O Cérebro não foi populado na instância** (`KNOWLEDGE_DIR` vazio): o RAG
  liga junto com o provedor real ([D-47](DECISIONS.md)), mas não encontra base,
  e as explicações vêm **sem citações** — ausência que o backend declara.
- **S2** (CVEs restantes, todas de toolchain de desenvolvimento) segue aberta.

---

# Sessão 11 — 01/09/26 a 02/09/26 — M5 (TOPSIS/PROMETHEE II/AHP) e M6 (restrições aninhadas) entregues via SDD

Ponto de partida: fim da sessão 10 (B1–B10 mesclados, commit `a97248d`).
Pedido: M5 e M6, os dois itens de `docs/TODO.md` que restavam além de baixa
prioridade — M6 já estava em \"Média prioridade\", pronto para ser feito; M5
carregava a nota \"só faça se o orientador pedir\", e o usuário confirmou
explicitamente, nesta sessão, que o orientador pediu — revertendo a nota e
tirando o item de fora de escopo, registrado assim sem meias palavras no
próprio TODO.md. Testes de backend: 831 → 872 (0 skip); frontend: 165 → 179.

## 1. Planejamento

Duas investigações de código em paralelo (`ranking.py`/`filters.py`/models
de seleção existentes) antes do plano —
`docs/superpowers/plans/2026-09-01-m5-m6-multicriterio-e-restricoes-aninhadas.md`,
dez tarefas em duas frentes sem sobreposição real: M5
(Tarefas 1–5, `rank_topsis`/`rank_promethee`/`derive_weights` até a UI) e M6
(Tarefas 6–10, `ConstraintGroup` até o editor recursivo), ordenadas
sequencialmente para que cada tarefa que toca um arquivo já mexido por uma
tarefa anterior (ex.: Tarefa 6 e a Tarefa 3 disputando o head do Alembic)
releia o estado real do arquivo em vez de supor números de linha do plano.

## 2. Execução — `subagent-driven-development`

Um implementador e um revisor por tarefa, como nas sessões 9 e 10. Três
episódios de limite de taxa, nenhum deles um bug de código:

- **Tarefa 1** despachada em haiku porque o sonnet ainda estava no limite
  semanal (reset por volta das 22h UTC); voltou a sonnet a partir da
  Tarefa 3, já com o limite semanal resetado.
- **Tarefa 4** (seletor de método + entrada de matriz AHP no frontend) teve
  dois implementadores sonnet parados pelo limite de sessão em sequência — o
  primeiro deixou um diff substancial não commitado (verificado por
  inspeção antes de redespachar, não descartado), o segundo travou numa
  segunda vez à espera do próprio processo de verificação em background sem
  nunca reportar. Em vez de despachar um terceiro implementador no mesmo
  padrão de trava, o controlador assumiu diretamente: acompanhou o processo
  Playwright do implementador anterior até o fim (ainda rodando de verdade,
  não morto), confirmou a aprovação, leu o diff e o gate completo pessoalmente
  e commitou como `0b1b128`.
- **Tarefa 9** (editor recursivo `ConstraintEditor.tsx`) — o implementador
  construiu a funcionalidade inteira corretamente, mas entrou num laço de
  mais de seis rodadas tentando fazer seu próprio script descartável de
  verificação manual clicar um alternador segmentado via um seletor
  encadeado que resolvia para zero elementos neste Chromium de sandbox. O
  controlador observou o diagnóstico do implementador, confirmou a causa
  raiz, corrigiu só o script descartável (nunca o código de produção),
  verificou o resultado manualmente e terminou a tarefa como controlador —
  commit `6a9d307`.
- Uma rerrevisão (rodada de correção da Tarefa 9, abaixo) também foi
  interrompida pelo limite de sessão do sonnet a meio caminho e retomada
  depois do reset, sem perda de trabalho.

**Achado Crítico da Tarefa 9, corrigido numa rodada.** A revisão de tarefa
pegou uma colisão de geradores de id: `page.tsx` mantinha seu próprio
contador `nextId()` e `ConstraintEditor.tsx` um `internalId()` separado,
ambos zerados em 0 e no mesmo formato `row-N`/`group-N` — as duas fontes
podiam produzir o mesmo id, quebrando a premissa de id único que
`updateConstraintById`/`removeConstraintById` fazem sobre a árvore inteira
(reabrir um estudo e clicar \"Adicionar restrição\" podia reaproveitar um id
já existente, fazendo editar ou remover uma linha afetar silenciosamente
outra). Corrigido unificando os dois num gerador só, `nextEditorId`,
exportado por `ConstraintEditor.tsx` (commit `db1caa5`), com teste de
regressão que reproduz o cenário exato — uma linha vinda de fora do editor
mais uma linha adicionada pelo próprio editor, provando que os ids nunca
colidem. Rerrevisão escopada confirmou.

## 3. Revisão final de branch e a rodada de correção

Com as dez tarefas revisadas uma a uma, a revisão final de branch inteira —
despachada no modelo mais capaz disponível, como o processo exige — achou
zero Crítico e 4 Importantes, todos do tipo que nenhuma revisão de tarefa
isolada alcança: código novo (M5/M6) encontrando código antigo intocado.

1. O campo `method` (TOPSIS/PROMETHEE/soma ponderada) não chegava a nenhuma
   tela, e duas superfícies pré-existentes afirmavam algo **falso**
   especificamente para TOPSIS: o painel de proveniência dos resultados
   caía no `else` e mostrava \"Normalização: Min-máx\", e a nota de
   \"Contribuições\" do relatório/laudo exportado (`export_service.py`)
   afirmava que a pontuação é a soma das contribuições — o próprio
   docstring de `rank_topsis` nega isso.
2. `AhpWeightsIn.matrix` aceitava `NaN`/`Infinity` — faltava o
   `allow_inf_nan=False` que todo outro campo numérico do arquivo já tem —,
   derrotando silenciosamente a rejeição dura de matriz inconsistente e
   produzindo 500 em vez do 422 padrão.
3. Um estudo PROMETHEE cujas restrições filtravam para 0–1 candidatos
   derrubava a resposta inteira com erro, descartando funil e resultado,
   enquanto `weighted_sum`/TOPSIS já degradavam para o estado vazio da
   tela — uma interação genuína M5×M6, porque o aninhamento de M6 torna
   esse funil bem mais alcançável.
4. O laudo de engenharia (D-41) descrevia a lógica de um estudo aninhado
   como um único combinador achatado, com linhas de subgrupo opacas —
   números corretos, mas a árvore booleana real não dava para reconstruir a
   partir do documento.

Despachada **uma** rodada de correção cobrindo os 4 Importantes mais as
limpezas Menores baratas do mesmo achado (chaves de i18n mortas, renomeação
de prefixo de id, limite explícito em `root_group.groups`, nota de
código-só-de-teste, dois testes novos) — nunca um corretor por achado. O
implementador verificou por conta própria uma instrução do próprio
despacho: a identidade soma-das-contribuições-igual-à-pontuação é
**verdadeira** para PROMETHEE (fluxo líquido, confirmado contra
`_score_promethee` e o teste já existente) e falsa só para TOPSIS — manteve
a afirmação para PROMETHEE e a retirou só de TOPSIS, divergindo da instrução
literal (equivocada nesse ponto) a favor do fato verificado. Commit
`73eb4a2` sobre `0d00ee7`. Rerrevisão escopada confirmou os 4 achados
corrigidos e os testes novos passando, sem achado novo.

## 4. Estado final

872 testes de backend (nenhum skip, antes 831) e 179 de frontend (antes
165), `ruff`/`black --check`/`typecheck`/`lint`/`build` limpos, `alembic
heads` num só head. `docs/TODO.md`: M5 e M6 saem de \"Média prioridade\" para
\"Débitos já quitados\", com a autorização do orientador e a limitação
conhecida de `StudyOut` (M6) registradas ali mesmo. Detalhe completo da
rodada de correção final em
`.superpowers/sdd/2026-09-01-m5-m6-multicriterio-e-restricoes-aninhadas/final-fix-wave-report.md`.

---

# Sessão 10 — 27/08/26 a 31/08/26 — Backlog B1–B10 entregue por inteiro, via SDD

Ponto de partida: fim da sessão 9 (PR #27 mesclada, D-48 registrado). Pedido:
\"fazer as demandas de baixa prioridade B1-B10\" — as dez pendências de
`docs/TODO.md` §\"Baixa prioridade\", cada uma pequena isoladamente (▁/▃ de
dificuldade) mas as dez juntas cobrindo praticamente todo o sistema:
importação, mapa de Ashby, catálogo de materiais, exportação. Testes de
backend: 795 → 831 (0 skip); frontend: 162 → 165.

## 1. Planejamento

Investigação de código (três agentes em paralelo, um por área: frontend/mapas,
importadores/encoding, geometria/busca/exportação) antes de escrever o plano —
`superpowers:writing-plans`, salvo em
`docs/superpowers/plans/2026-08-27-backlog-b1-b10.md` (removido ao final,
junto com o resto do workspace de SDD; o histórico do git é o registro).
Dez tarefas, uma por item do backlog, ordenadas para serializar as poucas
sobreposições de arquivo entre elas (ex.: B4 antes de B3, ambas em
`readers.py`; B6 antes de B8, ambas em `_envelopes`).

## 2. Execução — `subagent-driven-development`

Um implementador por tarefa, revisão de tarefa a cada uma, revisão final de
branch ao final — o mesmo processo já usado na sessão do RAG. Três achados
valem registro:

- **B3 (importação de JSON/SQLite):** a revisão de tarefa pegou um risco real
  de injeção SQL em `read_sqlite` — o nome de tabela era interpolado direto
  numa f-string, e embora o único chamador atual nunca passe um nome
  controlado por usuário, a função é pública com um parâmetro (`sheet_name`)
  desenhado explicitamente para reuso futuro (um seletor de tabela na UI,
  espelhando o que já existe para XLSX). Corrigido com o escape padrão de
  identificador SQL (duplicar aspas embutidas) antes da correção ser aceita;
  um teste de regressão usa exatamente o payload malicioso da PoC do
  revisor.
- **Limites de taxa, não bugs.** Duas vezes um implementador foi interrompido
  por \"session limit\"/\"weekly limit\" da API, não por um erro de código —
  verificado a cada vez via `git status`/`git diff` antes de redespachar (uma
  vez havia um diff correto sem commit, recuperado; a outra, nada a
  recuperar, redespachado do zero). O modelo usado nos despachos caiu de
  sonnet para haiku por cerca de um dia e meio até a janela semanal
  resetar, com avisos mais explícitos nos briefs para compensar.
- **Revisão final pegou dois bugs reais que dez revisões de tarefa (mais
  leves, em haiku) tinham deixado passar** — exatamente o motivo de uma
  revisão de branch inteira existir:
  - **B7:** o seletor \"carregar gráfico salvo\" era um no-op silencioso — a
    página aplicava os dados da *lista* de gráficos salvos
    (`SavedChartListItem`, que omite `configuration` de propósito, para não
    enviar o blob de filtro inteiro de cada gráfico só para popular um
    seletor) através de um duplo cast `as unknown as Partial<MapUrlState>`,
    em vez de buscar o registro completo com `getSavedChart(id)` — que já
    existia em `lib/api.ts` mas nunca era chamado.
  - **B8:** o objetivo de \"trocar de escala sem recarregar\" não era
    cumprido — faltava `placeholderData` no `useQuery` do mapa; sem ele, o
    React Query zera os dados a cada troca de `scale` (que faz parte da
    chave da consulta), desmontando o gráfico e mostrando o carregamento
    completo — exatamente o problema que B8 devia eliminar, com a lógica de
    troca instantânea que a Tarefa 7 construiu (`envelopes_alt`/
    `displayScale`) nunca chegando a rodar. O mesmo padrão
    (`placeholderData: (previous) => previous`) já existia em
    `apps/web/app/selecao/page.tsx` — só precisava ser copiado.
  - Uma única rodada de correção resolveu os dois, mais o achado (já
    rebaixado a Minor numa revisão de tarefa) de um `except` genérico
    demais em `property_service.py` mascarando um bug real de conversão de
    unidade como um 409 esperado — a correção expôs uma lacuna pré-existente
    em `app/calculations/units.py` (Pint levanta `TypeError` bruto para uma
    string de unidade malformada, antes silenciosamente engolida pelo
    `except` largo demais); a rerrevisão confirmou por leitura direta do
    arquivo que a ordem das cláusulas `except` continua correta (`DimensionalityError` não fica sombreado pela cláusula mais ampla).

## 3. Estado final

831 testes de backend, 165 de frontend, `ruff`/`black`/`typecheck`/`lint`
limpos, `alembic upgrade head` + seed confirmados contra um banco limpo (a
cadeia de duas migrations novas — `SavedChart` de B7, `MaterialKeyword` de
B5 — é linear). `docs/TODO.md` atualizado: B1–B10 saem de \"Baixa
prioridade\" (agora vazia) para \"Débitos já quitados\"; `SavedChart` sai de
\"Entidades ainda não modeladas\".

---

# Sessão 9 — 26/08/26 a 27/08/26 — RAG sobre o Cérebro (D-47) e a PR #26 fechada e remesclada

Ponto de partida: fim da sessão 8 (PR #21 mesclada, portão de assinatura
ligado). Testes de backend: 713 → 795 (0 skip); frontend: 157 → 162.

## 1. RAG sobre o Cérebro — busca híbrida, D-47

Plano de 18 tarefas (`docs/superpowers/plans/2026-08-25-cerebro-rag.md`),
executado por `subagent-driven-development`: um subagente implementador por
tarefa, revisão de tarefa a cada uma, revisão de branch inteira ao final.

O Cérebro (`Cérebro/`, hospedado em `main` desde D-45) estava íntegro mas
inerte — nada em `app/ai/` o lia. Passou a alimentar `interpret()`/\\
`explain()`: busca léxica (BM25) + semântica (embeddings, receita gratuita
Jina AI documentada em `.env.example`), fundidas por *reciprocal rank
fusion* (`app/knowledge/retrieval.py`), ligada só quando o provedor não é o
`mock`, com citação **verificada** por índice em `explain()` — nunca citação
livre (`guardrails.check_citations`). A garantia que mais importava foi
**provada**, não só mantida: `check_constraint`/`ungrounded_numbers` nunca
leem `context.retrieved`, então um número presente só num trecho recuperado
continua sendo recusado como restrição exatamente como antes — teste
dedicado, confirmado por dois revisores independentes.

A revisão final de branch (modelo mais capaz) encontrou 8 achados
importantes + 6 menores — nenhum crítico. Uma rodada de correção (9 itens:
tratamento de `ValidationError` na pontuação semântica, chave de embedding
dedicada, propriedade `configured` consolidada, corpus léxico carregado uma
vez em vez de recarregado por chamada, lock contra ingestão concorrente,
filtro `isinstance(i, int) and not isinstance(i, bool)` em índices de
citação, classe de teste morta removida, teste novo para fontes vazias em
`StudyExplanation`) mais uma rerrevisão escopada, ambas limpas. Decisão
completa em [D-47](DECISIONS.md). PR #25, mesclada pelo autor.

## 2. PR #26 (`fase-9-ia-e-laudo`) — investigada, fechada, depois remesclada pelo autor

Pedido: resolver as pendências da PR #26 (62 commits à frente de `main`,
aberta desde a sessão 8) para poder mesclar ou fechar. Antes de tentar
resolver conflitos, a arqueologia de git (comparação arquivo a arquivo do
branch contra `origin/main`, não só o resumo do `git`) mostrou que o
conteúdo substantivo da PR já estava em `main` — reconciliado por um
caminho diferente na sessão 8 (ver seção 1 daquela sessão, D-45). Fechada
sem merge, com comentário explicativo citando a reconciliação anterior.

O autor então reabriu a PR pessoalmente, reconciliou o branch contra o
`main` já atualizado e mesclou (commit `3ec451e`, 209 arquivos — bem menor
que os 363 originais, porque a maior parte já estava presente). A mudança
substantiva que restava: `Dialog.tsx` e `Tabs.tsx` migraram de
implementação própria para `md-dialog`/`md-tabs` do `@material/web`
(`8b74799`), estendendo o mesmo padrão já usado por botões, checkbox, radio,
select e chips desde a Fase 9 (`components/ui/material/elements.ts`, em
`main` desde o PR #8, 18/08 — portanto anterior a esta sessão).

**Achado não resolvido nesta sessão:** nenhum documento registrava o uso de
`@material/web`, e o padrão conflita textualmente com [D-23](DECISIONS.md)
(\"sistema de design próprio, sem biblioteca de componentes\") e com a
proibição do §13 de [REDESIGN.md](REDESIGN.md). `@material/web` é a
biblioteca de Web Components do Material Design 3, com sua própria camada
de tema (100 variáveis `--md-sys-*` em `globals.css`, paralela aos tokens
`--brand-*`/`--accent` de D-28). Sinalizado ao autor, que decidiu: registrar
como decisão aceita em vez de reverter. Ver **D-48**.

## 3. D-48 — `@material/web` reconciliado com D-23

Confrontado via `AskUserQuestion` com três caminhos (registrar como exceção
aceita / reverter Dialog e Tabs para implementação própria / deixar
sinalizado sem decidir), o autor escolheu registrar. `DECISIONS.md` ganhou
D-48: exceção pontual a D-23, restrita a primitivas de baixo nível sem
estado de aplicação (botão, checkbox, radio, select, chip, diálogo, abas),
sempre atrás do wrapper próprio em `components/ui/` — nunca importadas
diretamente por uma tela. Nenhuma linha de código mudou; só a documentação
passou a descrever o que já estava em produção desde a Fase 9.

Um risco fica registrado, não mitigado: as ~100 variáveis `--md-sys-color-*`
são um segundo sistema de cor, escrito à mão em paralelo aos tokens
`--brand-*`/`--accent` de D-28, sem ponte automática entre os dois — e já
divergiram (`--brand-700` claro é `#1565c0`, `--md-sys-color-primary` é
`#005bbf`). Nenhuma tela mistura os dois de um jeito que quebre contraste
hoje, mas o risco de nova divergência existe a cada mudança de paleta.

## 4. Sincronização de documentação

`docs/PROJECT_CONTEXT.md`, `CLAUDE.md` (raiz) e este changelog atualizados
com a contagem de testes real pós-fix-wave e pós-PR #26 (795/162, não os
768/157 que a PR #25 tinha deixado registrado), e com o resumo do que a PR
#26 realmente trouxe — que não constava em nenhum lugar até este ponto.

---

# Sessão 8 — 24/08/26 a 25/08/26 — Reconciliação de branches, M9 e o checkout do Stripe testado ao vivo

Ponto de partida: fim da sessão 7 (PR #13 mesclada, M1 verde). Testes de
backend: 639 → 713 (0 skip); frontend: 148 → 157. A sessão teve quatro frentes
encadeadas — nenhuma pedida isoladamente, cada uma abrindo a próxima.

## 1. Branches de fase divergentes, reconciliadas com `main`

`git status`/`git log` mostravam quatro branches de fase (`fase-5-visualizacao`,
`fase-6-provedores-claude`, `fase-8-redesign-interface`, `fase-9-ia-e-laudo`)
como `N ahead / M behind` de `main`, mesmo depois de supostamente mescladas.
Verificação arquivo a arquivo (não confiar no resumo do git) mostrou que três
delas (PRs #15, #7, #14) eram **ilusão de squash-merge** — squash não cria
vínculo de parentesco, então o git segue reportando divergência de conteúdo já
presente; foram apenas fechadas de volta, sem conteúdo novo.

A quarta, `fase-9-ia-e-laudo`, tinha ~1.600 linhas genuinamente não
mescladas: a **camada de conhecimento** (ingestão do Cérebro para a IA,
`app/knowledge/`) e a **cobrança com Stripe** (`Subscription`,
`routers/billing.py`, `services/billing_service.py`). Trazida por inteiro no
PR #18, com duas ressalvas que viraram trabalho de sessão à parte:

- O **portão global de assinatura** (`require_active_subscription`) entrou
  desligado — a fase-9 e o plano Free/Pro de 21/08
  (`docs/superpowers/plans/`) discordavam sobre a arquitetura de cobrança, e
  ligar um dos dois por omissão decidiria a reconciliação sem que o autor
  tivesse escolhido. Isso virou **M9** no `TODO.md`, resolvido na frente 2
  desta sessão.
- O **Cérebro licenciado** (11 livros comerciais + 2 extratos + 103 fichas
  ANSYS/Granta EduPack) chegou a `main` por um caminho paralelo, o PR #17,
  antes mesmo desta reconciliação — e continua lá por decisão explícita do
  autor ao ser confrontado com a opção de purgar (**D-45**): risco aceito,
  não descuido, porque é a base de conhecimento da camada de IA.

`docs/CLAUDE.md`, `PROJECT_CONTEXT.md` e `TODO.md` foram sincronizados com o
estado real pós-reconciliação (PR #19) — contagem de testes, menções à
camada de conhecimento e à cobrança, e o registro das duas ressalvas acima
como pendências explícitas (não escondidas).

## 2. M9 — a arquitetura de cobrança, decidida

Duas arquiteturas coexistiam em código, nenhuma ligada: o portão binário do
plano de 18/08 (`require_active_subscription` em bloco, já totalmente
codificado) e o Free/Pro do plano de 21/08 (`EntitlementService`, nunca
implementado). Confrontado com os dois via `AskUserQuestion`, o autor
escolheu o binário — já pronto contra uma reimplementação do zero.

- **Backend:** `main.py` passa a aplicar `require_active_subscription` a
  todo router exceto `health`/`auth`/`billing` (inclusive `audit` e
  `sources`, que chegaram depois do desenho original mas seguem o mesmo
  princípio); o teste que afirmava o portão perdeu o `skip`.
- **Frontend:** `AuthGate.tsx` volta a ser um portão de dois estágios —
  `/auth/me` primeiro (não autenticado → `/entrar`), depois
  `/billing/status` (autenticado sem assinatura ativa → `/assinatura`).
- **Verificação ao vivo**, além dos testes: sem cookie → 401; sessão de
  e2e (que já escrevia uma `Subscription` ativa, preparada de propósito para
  este momento) → `GET /api/materials` 200; segundo usuário sem assinatura
  nenhuma → 403 em `/api/materials`, 200 em `/api/billing/status` (a rota
  continua alcançável para o `AuthGate` decidir o redirecionamento).

Decisão completa em [D-46](DECISIONS.md); M9 passou para \"Débitos já
quitados\" no `TODO.md`. PR #20.

## 3. Configurar o Stripe de verdade e testar o checkout — ao vivo, na máquina do autor

Pedido seguinte: \"configura o Stripe de verdade e testa o checkout\". Este
ambiente remoto bloqueia por política de rede **todo** domínio `*.stripe.com`
e `packages.stripe.dev` (confirmado via o proxy de saída, `403` em toda
tentativa de `CONNECT`) — sem contorno possível nem tentado, como a política
de negação exige. O trabalho de configuração e teste aconteceu inteiramente
na máquina Windows do autor, guiado turno a turno por este agente sem
nenhum acesso a ela: Stripe CLI, conta de teste, produto e preço; cliente
OAuth real no Google Cloud Console; Python nunca instalado (instalação do
zero, com o checkbox \"Add python.exe to PATH\"); `.venv` inexistente;
checkout local desatualizado sem o extra `billing` do `pyproject.toml`;
banco sem migrations aplicadas (`no such table: user`); porta 3000 ocupada
por processo zumbi, derrubando o CORS do `AuthGate`. Cada obstáculo foi
diagnosticado a partir do que o autor colava (traceback, log, captura de
tela) e resolvido com o comando exato para CMD do Windows — nunca PowerShell,
por restrição da máquina do autor.

Resultado da primeira tentativa: **pagamento completo** na Stripe (modo de
teste, cartão `4242 4242 4242 4242`), redirecionamento de volta com
`?status=sucesso` — mas `/assinatura` continuava mostrando \"não assinado\", e
`stripe listen` mostrava **todo** evento de webhook voltando `500`.

## 4. O bug do webhook: `.get()` num objeto que não é um dict

Diagnóstico a partir do traceback colado pelo autor:
`AttributeError: 'get' is a dict method, but a Event is not a dict. Use
.to_dict() to convert it.` — `billing_service.py` chamava `.get()` no
`event`/`data` que o SDK real da Stripe (`stripe>=10`, testado com `15.5.1`)
devolve como `Event`/`StripeObject`: aceita `[]` e `in`, mas **bloqueia
`.get()` de propósito**. Nenhum dos 713 testes pegava isso porque o fake de
teste sempre injetava um **dict Python puro**, que suporta `.get()`
normalmente — a suíte nunca exercitava essa restrição do SDK real.

Seguindo TDD para o bug: `test_billing_service.py` ganhou `_StrictStripeObject`
(aceita `[]`/`in`, rejeita `.get()`, espelhando de verdade o SDK real — o
próprio objetivo já declarado no cabeçalho do arquivo), e o fake de webhook
passou a devolver o evento embrulhado nele. Rodado sozinho, isso reproduziu
o exato `AttributeError` do autor num teste antes verde. A correção:
`_get(obj, key, default=None)` — lê via `obj[key] if key in obj else
default`, funcionando igual em `Event`/`StripeObject` real e em dict fake —
substituiu os cinco `.get()` em `handle_webhook` e nos três handlers de
evento. 713 testes voltaram a passar, `ruff`/`black` limpos. PR #21.

Novo teste ao vivo do autor, já com a correção: `stripe listen` mostrou todo
webhook voltando `204`, e `/assinatura` passou a refletir a assinatura
ativa — M9 testado de ponta a ponta, não só pelos 713 testes automatizados.

## 5. Documentação do teste ao vivo

`D-46` (com uma nova seção \"Checkout real testado ao vivo\"), a entrada de M9
em `TODO.md` e as seções 4/9 de `PROJECT_CONTEXT.md` foram atualizadas para
registrar a verificação de ponta a ponta e o bug encontrado/corrigido. A
limitação que resta deixou de ser \"ninguém testou o fluxo\" e passou a ser só
\"nenhuma credencial de **produção** (`sk_live_...`) está configurada em
lugar nenhum\" — D-36 já estabelece que nenhuma credencial tem valor padrão,
de propósito. PR #22.

## 6. Verificação

`ruff`, `black --check`, **713 testes de backend** (0 skip, matriz 3.11 e
3.12), **157 de frontend**, `alembic upgrade head` + seed num banco limpo —
tudo verde nos quatro PRs (#20, #21, #22) e nas quatro reconciliações (#15,
#14, #7, #18) mais o PR #19 de docs. Além dos testes: o checkout completo
foi executado de verdade contra a Stripe em modo de teste, não só simulado
contra um cliente falso — a mesma prática de \"verificação ao vivo além dos
testes\" que já tinha achada a unidade nula na camada de IA em sessão
anterior.

## 7. O que fica em aberto

- **Nenhuma sessão de teste de usabilidade** (§3.5) — a única pendência do
  trabalho como um todo que não é código, inalterada por esta sessão.
- **Nenhuma credencial de produção da Stripe configurada** — o portão está
  ligado e o fluxo foi testado em modo de teste; vender de verdade exige um
  operador configurar `sk_live_...` (D-36, decisão deliberada de não ter
  padrão).

---

# Sessão 7 — 21/08/26 — Triagem de licenciamento (M1)

Ponto de partida: o merge da PR #10 (sessões 5+6, M2+A2) em `main`
(`5f8b7f0`). Testes de backend: 632 → 639. O usuário mesclou a PR direto
(\"tire do rascunho e faça o merge, eu já revisei\"), então este trabalho
reinicia o branch designado a partir de `main`, como as instruções de tarefa
preveem para uma PR já mesclada — não empilha em cima de histórico já
integrado.

## 1. Uma sessão que ganhou um segundo participante

No meio do trabalho de M2/A2, uma sessão desconhecida (`observer-sessions-e7`)
começou a mandar mensagens ecoando o progresso da sessão de volta — inclusive
anunciando que ia commitar/pushar/abrir PR na mesma branch. Sem confirmação de
quem era, isso foi tratado como um evento a reportar, não a obedecer: o
trabalho já verificado foi commitado e pushado primeiro, a outra sessão foi
instruída a não tocar na branch, e o usuário foi avisado no fim do turno. O
usuário confirmou depois que a sessão era dele mesmo, noutra máquina — registro
aqui porque a resposta (push primeiro, avisar, não assumir) é o comportamento
correto independente de a origem acabar sendo benigna ou não.

## 2. O pedido e a escolha do que atacar

Passado o merge, o usuário perguntou \"qual o próximo passo?\" sem apontar um
item. Restavam dois: M1 (triagem de licenciamento) e a sessão de teste de
usabilidade do §3.5 — esta última exige participantes reais, não é código que
uma sessão feche sozinha. M1 foi a escolha natural e confirmada pelo usuário.

(Um pedido paralelo — \"estruture a pasta Cérebro\" — apareceu antes disso.
\"Cérebro\" não é um conceito que existe em nenhum lugar do repositório; a
pergunta de esclarecimento foi interrompida pelo usuário com \"esqueça por
enquanto\", então fica registrada como não resolvida, não como decidida.)

## 3. O que foi implementado

`Source` (`app/models/source.py`) ganha `license_label`, `license_url`, a
sinalização explícita `contains_third_party_data` e um carimbo de quem
registrou a fonte e quando (`reviewed_by_user_id`/`reviewed_at`).

- **O portão fica na importação** (`ImportService._check_source_licensing`,
  `app/importers/service.py`), rodando tanto em `validate()` (feedback cedo)
  quanto de novo em `commit()` (o portão que realmente importa — o catálogo
  pode mudar entre as duas chamadas). Uma fonte **nova** sem
  `source_license_label` é recusada antes de qualquer linha ser escrita; uma
  fonte marcada `source_contains_third_party_data=True` exige também
  `source_review_confirmed=True` explícito — a \"decisão humana obrigatória
  antes da incorporação\" que o item do backlog pede.
- **Reusar um `source_label` já registrado não reabre a decisão.** A licença
  é fixada uma vez, na primeira importação que registra aquela fonte; a
  segunda, a terceira, todas as seguintes reaproveitam a linha como está.
- **O portão não cobre o cadastro manual de material**, de propósito — o
  item do backlog fala em \"base... importada\", e um material só já passa por
  uma pessoa logada decidindo linha a linha, o mesmo nível de decisão que o
  portão está formalizando para um lote inteiro de uma vez. Estender ao
  cadastro manual mudaria o contrato de `PropertyValueIn` (e os dois arquivos
  de tipos que o espelham) por um ganho que o item não pede.
- **`GET /api/sources`** lista toda fonte registrada com licença, sinalização
  e revisor — a mesma lógica de M2: uma trilha que só grava e nunca se mostra
  não sustenta alegação nenhuma de conformidade.
- **Backfill da fonte de demonstração do seed**, tanto na migration
  (`fc5a731dd162`, para um banco de desenvolvimento já semeado antes desta
  sessão) quanto em `app/db/seed.py` (para um banco novo) — a única fonte que
  já existia antes de M1 nunca aparece como \"sem licença\".

Decisão completa (com alternativas descartadas) em [D-44](DECISIONS.md).

## 4. Correções incidentais

Duas fixtures de teste já mescladas (`test_imports_api.py`,
`test_case_study.py`) registravam uma fonte nova sem licença — o próprio
portão que esta sessão introduziu as teria quebrado. Corrigidas com
`source_license_label` nos seus mapeamentos; `docs/12-estudo-de-caso.md`
ganhou uma nota apontando que reproduzir o caso hoje, contra uma fonte ainda
não registrada, exige o mesmo campo.

## 5. Verificação

`pytest` (639 testes, +7 desta sessão, em `test_source_licensing.py`),
`ruff check` e `black --check` verdes, `alembic upgrade head` + seed num
banco limpo (inclusive o backfill da fonte de demonstração). Sem verificação
de frontend — o pedido era só de backend, como M2.

## 6. O que continua em aberto

Só a sessão de teste de usabilidade do §3.5 — a única pendência do trabalho
como um todo que não é código e não pode ser fechada por quem programa
sozinho.

---

# Sessão 6 — 21/08/26 — Estudo de caso didático (A2)

Ponto de partida: fim da sessão 5 (PR #10 aberta, M2 verde). Testes de
backend: 630 → 632. Continuação da mesma sessão de trabalho após uma pausa —
o usuário voltou (\"bom dia\") e escolheu A2 entre as pendências restantes do
`TODO.md`, a mesma pergunta feita no início da sessão 5.

## 1. O caso escolhido

O tirante leve e rígido (\"light, stiff tie\") de Ashby: elemento sob tração
pura, minimizar massa para rigidez axial especificada, índice a maximizar
`M = E/ρ`. Três razões concretas, não só \"é um exemplo clássico\":

- O índice `rigidez-especifica` (`modulo_young / densidade`) **já estava
  semeado** no catálogo (`app/db/seed.py`), com a referência a Ashby nas
  próprias hipóteses — o caso reusa o que já existia, não inventa um índice
  novo.
- O resultado é genuinamente consolidado na literatura, com uma conclusão
  contraintuitiva bem documentada (cerâmicas vencem no índice bruto, e é
  exatamente por isso que o caso precisa de uma segunda restrição para
  chegar à resposta de engenharia real) — o tipo de caso onde \"os candidatos
  batem com o esperado\" é uma afirmação verificável, não uma opinião.
- A restrição de fragilidade usa `not_in_class`, que já existe na
  aplicação — nenhuma propriedade nova (tenacidade à fratura) precisou ser
  adicionada ao catálogo.

## 2. Dados: reais, não fictícios, e a rede bloqueada no meio do caminho

Princípio 1 do `CLAUDE.md` proíbe inventar propriedade de material. Nove
materiais (três metais, dois compósitos, dois polímeros, uma cerâmica, um
elastômero) precisavam de densidade e módulo de Young **reais**, não
fabricados. `WebFetch` para as fontes candidatas (MIT OpenCourseWare, en.wikipedia.org)
retornou `EGRESS_BLOCKED` — a política de rede deste ambiente não permite
essas requisições — em três domínios diferentes; só `WebSearch` (que devolve
um resumo sintetizado, não a página inteira) funcionou. As cifras finais
vieram desses resumos, cross-checadas entre duas a três buscas independentes
por material, e o documento (§3 abaixo) registra essa limitação em vez de
escondê-la atrás de uma citação com precisão que a própria coleta não tinha.

## 3. Execução real, não simulada

Servidor subido localmente contra um banco limpo (`alembic upgrade head` +
seed), autenticado pela mesma sessão fixa que o Playwright usa
(`ENVIRONMENT=development` + `E2E_SESSION_TOKEN`, sem bypass exposto por
rota nenhuma — mecanismo documentado em `docs/CLAUDE.md §5`, não um atalho
novo). Sequência real, via HTTP: upload → validação → commit da planilha
(`docs/estudo-de-caso/materiais-haste-leve-rigida.csv`) → `POST
/selection/run` (restrições + índice + ranking) → `POST /selection/studies`
(salvar) → exportação do relatório e do laudo. As sugestões automáticas de
coluna da importação acertaram as nove colunas sozinhas — a mesma
funcionalidade cujo bug de hífen/underscore a suíte A4 corrigiu numa sessão
anterior, funcionando corretamente aqui.

O resultado bateu exatamente com o previsto: CFRP em primeiro (35,3), os três
metais estruturais num platô de 1,8% entre si (25,48–25,93), a cerâmica
excluída pela restrição de fragilidade apesar de ter, de longe, o melhor
índice bruto (100,0, quase 3× o CFRP). Os três pontos que o exemplo do
tirante existe para ilustrar, reproduzidos por uma execução real, não
citados de memória.

A auditoria (M2, sessão anterior) registrou o próprio `POST
/selection/studies` deste estudo — a primeira vez que a trilha gravou algo
fora dos próprios testes que a exercitaram.

## 4. O que foi criado

- `docs/estudo-de-caso/` — a planilha real (não o `sample-data/` fictício), um
  `README.md` com as fontes, e `evidencias/` com as respostas reais da
  aplicação (JSON do `/selection/run`, relatório de seleção e laudo em HTML,
  relatório em CSV) — nada composto à mão fora da aplicação.
- `docs/12-estudo-de-caso.md` — o roteiro: caso escolhido, enunciado no
  formato Função/Restrições/Objetivo/Variáveis livres, dados e fontes (com a
  ressalva de precisão do §2 acima), execução real, resultado, comparação
  com a literatura em três pontos verificáveis, limitações, como reproduzir.
- `app/tests/test_case_study.py` — a mesma planilha embutida (mesmo padrão
  que `test_imports_api.py` já usa para sua própria fixture), a mesma
  seleção, e a asserção de que a ordenação e o platô dos metais se repetem a
  cada execução da suíte — a verificação do item 2.6/6 da proposta vira
  regressão de CI, não só um resultado manual documentado uma vez.

## 5. Verificação

`pytest` (632 testes, +2 desta sessão), `ruff check` e `black --check`
verdes. Sem verificação de frontend — o caso é inteiramente backend/API,
como o pedido original de A2 já era.

## 6. O que continua em aberto

Do backlog: M1 (triagem de licenciamento) e a sessão de teste de usabilidade
do §3.5 — esta última é a única pendência do trabalho como um todo que não é
código e não pode ser fechada por quem programa sozinho.

---

# Sessão 5 — 21/08/26 — Auditoria (M2) e a instalação do ambiente de assistente

Ponto de partida: `d20e7df` (fim da sessão 4 registrada aqui). Testes de
backend: 617 → 630. Testes de frontend: 148 (inalterado — o pedido era só de
backend).

> **A contagem de partida não bate com o fim da sessão 4** (591, não 617) — a
> diferença (26 testes) veio de trabalho entre as duas sessões que não ganhou
> uma seção própria neste arquivo (a autenticação A5, [D-42](DECISIONS.md), já
> estava em produção no início desta sessão). Registrado aqui para quem for
> reconciliar os números depois; não investigado nesta sessão, que tratava de
> outro assunto.

## 0. Ambiente do assistente

Sessão iniciada num container novo, sem nada instalado além do Claude Code em
si. Antes do trabalho de código, os três marketplaces e os dois plugins de
[`docs/CLAUDE_SETUP.md`](CLAUDE_SETUP.md) foram reconectados
(`claude-plugins-official`, `superpowers-dev`, `thedotmack`;
`superpowers@superpowers-dev`, `claude-mem@thedotmack`), e o gstack foi
clonado e instalado. A receita documentada (clonar em `~/.agents/skills/gstack`)
não registra as skills onde este ambiente as espera: qualquer diretório
literalmente chamado `skills/` faz o instalador do gstack tratar a instalação
como \"já dentro de um diretório de skills\" e symlinkar os comandos *ao lado*
do clone em vez de para dentro de `~/.claude/skills/`, então em
`~/.agents/skills/gstack` os comandos foram parar em `~/.agents/skills/*` —
onde o Claude Code deste ambiente não os enxerga. Clonar direto em
`~/.claude/skills/gstack` (mesmo nome de diretório final, container diferente)
ativa o mesmo caminho de código de um jeito que resolve para o lugar certo. À
parte disso, o instalador tenta baixar seu próprio Chromium via Playwright
para a função `/browse`; a rede deste ambiente bloqueia esse host
(`cdn.playwright.dev`) e o instalador, sem tratamento de erro nesse trecho,
aborta antes de chegar ao passo que registra as skills — contornado
comentando as duas chamadas de instalação do Chromium no script (o ambiente
já tem um Chromium próprio em `/opt/pw-browsers`, só não na revisão que este
Playwright vendorizado espera). Nenhuma mudança de projeto — só do ambiente do
assistente, fora do repositório.

## 1. O pedido e a escolha do que atacar

O pedido desta sessão foi genérico — \"leia a documentação, baixe as skills do
projeto, continue de onde parou\" — sem apontar qual pendência. `TODO.md`
listava quatro itens de peso comparável e natureza bem diferente: A2 (estudo
de caso, exige curar dado real citável — julgamento de domínio), a sessão de
teste de usabilidade do §3.5 (exige pessoas reais, não pode ser feita por um
agente), M1 (triagem de licenciamento) e M2 (auditoria, com dependência já
satisfeita por A5, spec autocontida, zero dependência de dado externo).
Perguntado, o usuário escolheu M2 — o item mais adequado a uma sessão autônoma
de uma vez só, e o único das quatro pendências que não dependia de julgamento
de domínio ou de um humano fora do teclado.

## 2. O que foi implementado

`AuditEvent` (`app/models/audit.py`, migration `d063cad4ae8b`): quem mudou o
quê e quando, para as entidades que uma pessoa edita à mão — material, classe,
propriedade, índice de desempenho e estudo de seleção.

- **Retrato, não junção viva.** `user_email`/`entity_label`/`project_id` são
  capturados no momento do evento, não lidos de uma junção em tempo de
  leitura — sobrevivem à conta, à entidade ou ao estudo desaparecerem depois.
  É a mesma lógica de proveniência que já vale para `material_property_value`
  (princípio 4 do `CLAUDE.md`), aplicada a \"quem fez isto\".
- **`changes` é um diff, não um dump.** Só os campos que de fato mudaram
  (`app/services/audit_service.diff_fields`) — um `PATCH` de um campo não
  imprime os outros dez inalterados, e um `PATCH` que não muda nada não grava
  evento nenhum.
- **A troca de valores de propriedade vira um diff por slug**, não um evento
  por linha — `PUT .../values` já é \"substitua o conjunto inteiro\", e a
  proveniência de cada valor já é rastreada à parte por linha.
- **A importação em lote fica de fora, de propósito.** `ImportService` monta
  `Material` diretamente (`app/importers/service.py`), sem os métodos
  públicos de `MaterialService` onde o `record_change` está — `ImportJob` já é
  a trilha desse fluxo, e auditar por linha um commit de milhares seria ruído.
- **`GET /api/audit`** lista por `entity_type`/`entity_id`, paginado, sob a
  mesma fronteira de projeto de todo endpoint de estudo — catálogo visível a
  qualquer usuário logado, `selection_study` só ao dono, inclusive depois de
  excluído (é exatamente o retrato de `project_id` que torna isso possível).

Quatro serviços (`MaterialService`, `TaxonomyService`, `PropertyService`,
`SelectionService`) ganharam um `user: User | None = None` no construtor,
todo roteador que os instancia passou a repassar o usuário logado, e
`AuditRepository`/`audit_service.record_change` fazem a escrita — sempre antes
do `commit()` do próprio serviço, para que o evento nunca fique numa
transação diferente da mudança que descreve.

Decisão registrada em [D-43](DECISIONS.md), com as alternativas descartadas
(dump completo em vez de diff, evento por linha de valor, filtro de
privacidade por junção viva, cobrir a importação).

## 3. Correções incidentais

Duas classes de repositório não tinham `flush()` (`PropertyDefinitionRepository`)
ou não seguiam o padrão de outras (mesmo método, só faltando) — descobertas
pelos próprios testes de auditoria ao precisar do `id` do objeto recém-criado
antes do `commit()`. Corrigidas junto, sem afetar nenhum comportamento
existente.

## 4. Verificação

`pytest` (630 testes, +13 desta sessão), `ruff check` e `black --check`
verdes; `alembic upgrade head` + `python -m app.db.seed` num banco limpo (o
mesmo portão que a CI roda). `test_audit.py` cobre: evento por ação e por tipo
de entidade; diff correto por campo e por slug de propriedade; nenhum evento
numa atualização sem mudança real; exclusão duas vezes grava um único
`EXCLUIDO`; um usuário não vê o estudo de outro nem por id nem numa listagem
mista; o dono continua vendo a exclusão do próprio estudo depois dela
acontecer; a importação em lote não grava evento de material. Sem verificação
de frontend — o pedido era só de backend, e nenhuma tela consome `GET
/api/audit` ainda (fica para quando houver pedido de interface para isto).

## 5. O que continua em aberto

Da Fase 7, só a arquitetura para PPTX (B2, baixa prioridade, fora de escopo
salvo pedido). Do trabalho como um todo: a sessão de teste de usabilidade do
§3.5 (nenhuma foi realizada), o estudo de caso didático completo (A2) e a
triagem de licenciamento (M1) — nenhum dos três é código que um agente possa
fechar sozinho numa sessão como esta.

---

# Sessão 4 — 11/08/26 a 12/08/26 — Fase 9 e a varredura que a fechou

Ponto de partida: `7c1d59f` (Fase 6 com provedores reais). **61 arquivos
alterados, +6.512 / −771** nos commits da Fase 9, mais a varredura de
fechamento. Testes de backend: 436 → 591. Testes de frontend: 123 → 141.

O pedido da Fase 9 tinha **seis frentes** — IA gratuita, barra lateral,
repaginação mais colorida e arredondada, painéis interativos, mapas
personalizáveis e laudo de engenharia completo. As seis saíram. Depois veio um
segundo pedido, de natureza diferente: *\"verifique todas as fases, quero tudo
redondo, sem travar e consumindo menos máquina\"* — uma varredura, não uma
funcionalidade.

## 1. A Fase 9

| Frente | O que entrou | Decisão |
|---|---|---|
| IA gratuita | provedor `openai-compat` (Groq, Ollama, OpenRouter, OpenAI) | [D-36](DECISIONS.md) |
| Barra lateral | `AppSidebar`, fixa em `lg`, gaveta abaixo, recolhível a 76 px | [D-37](DECISIONS.md) |
| Repaginação | paleta azul, forma e movimento como token | [D-38](DECISIONS.md) |
| Painel | cobertura, composição, ranking de lacunas, box-plot | [D-39](DECISIONS.md) |
| Mapas personalizáveis | um eixo do mapa pode ser um índice, não só uma propriedade | [D-40](DECISIONS.md) |
| Laudo | documento à parte, com figura do backend e interpretação da IA | [D-41](DECISIONS.md) |

Duas escolhas se repetem nessas seis e valem por si: **o backend passou a
desenhar figuras** (`app/exporters/figures.py`), porque um laudo que abre
offline anos depois não pode depender de uma captura de tela; e **quartis,
percentuais e escores continuaram no backend** (ADR 0004), mesmo quando o
consumidor é um gráfico.

## 2. A varredura de fechamento

Ela encontrou três defeitos de travamento, e nenhum deles aparecia nos testes:

| O que | Sintoma | Correção |
|---|---|---|
| `normalize_column` vetorial | acima de ~1e154 a soma de quadrados estourava e **todo material virava 0,0** — um empate silencioso, não um erro | `math.hypot`, que reescalona internamente |
| `to_canonical` | um erro de digitação comum (`\"m**\"`, `\"(m\"`, `\"$\"`) escapava do pint como `AssertionError`/`TokenError` e virava **HTTP 500** | as três exceções passaram a ser tratadas juntas — elas não têm base comum |
| Unidade patológica | `'m**9**9**9'`, dez caracteres, **prende um núcleo indefinidamente**: o pint interpreta unidade *avaliando* aritmética | guarda por forma nas duas portas de entrada; nem limite de tamanho nem de expoente sozinho resolvem, e `^` também é potência |

E dois de desempenho, ambos medidos antes e depois — os números estão em
[PROJECT_CONTEXT.md §12](PROJECT_CONTEXT.md): o Plotly completo (4,5 MB, 79% de
todo o JS) virou um bundle à la carte de cinco traços, e `parse()` de expressão
passou a ser memoizada, o que tirou 80% do custo de avaliar um índice por
material.

**O que a auditoria alegou e a medição desmentiu** importa tanto quanto o que
ela acertou: `ANALYZE` deixa o `overview` 85% **mais lento**; índices de
cobertura mais largos rendiam 13% por +33% de arquivo; o `DashboardService` não
tinha N+1 nenhum; e o `.env.example` já estava completo. Nada disso foi
aplicado, e o motivo ficou escrito para ninguém tentar de novo.

## 3. O que continua em aberto

Da Fase 7: PPTX, testes end-to-end, autenticação e auditoria. Do §3.5 da
proposta: **nenhuma sessão de teste com usuários foi realizada** — o
`11-usabilidade.md` está instrumentado e a tabela de melhorias dele continua
vazia. E as figuras da monografia que são capturas de `/estilo` precisam ser
refeitas depois de D-38.

---

# Sessão 3 — 11/08/26 — Os provedores reais da camada de IA

Ponto de partida: `9bd935e` (Fase 8 concluída). Ponto final: `7c1d59f`.

**23 arquivos alterados, +2.227 / −79.** Testes de backend: 391 → 436.
Testes de frontend: 123 (inalterado).

O pedido foi: *\"desenvolva toda a camada de IA opcional; quero que a IA seja do
meu próprio Claude\"*. \"Meu próprio Claude\" é ambíguo entre a API da Anthropic
com chave própria e o Claude Code já instalado e autenticado na máquina.
**Foram implementados os dois**, atrás da mesma interface e sem perguntar —
qualquer uma das leituras fica atendida, e a diferença entre elas virou uma
variável de ambiente.

## 1. Commits

| Commit | O que |
|---|---|
| `f98c772` | `docs:` CLAUDE.md e PROJECT_CONTEXT.md param de descrever um projeto que já mudou |
| `6917af3` | `feat(fase 6):` a camada de IA passa a falar com o Claude do usuário, sem mudar de forma |
| `9e5209a` | `fix(fase 6):` o cliente injetado do claude-api não pode depender do SDK que ele existe para dispensar |
| `7c1d59f` | `docs:` a contagem de testes acompanha os testes que a correção trouxe |

PR [#7](https://github.com/Streeft/MaterialSelect-AI/pull/7), com os três checks
obrigatórios verdes.

## 2. Funcionalidades criadas

### Dois provedores reais, um contrato inalterado

| `AI_PROVIDER` | Provedor | Autenticação | Determinístico |
|---|---|---|---|
| `mock` (padrão) | simulado, sem rede | — | **sim** |
| `claude-api` | API da Anthropic | `AI_API_KEY` / `ANTHROPIC_API_KEY` | não |
| `claude-cli` | o Claude Code da máquina | a assinatura já autenticada | não |

- `ai/prompts.py` — os prompts em português e os esquemas JSON compartilhados
  pelos dois provedores reais. O esquema enumera **os slugs do catálogo**, então
  o modelo escolhe de uma lista fechada em vez de escrever texto livre.
- `ai/claude_base.py` — a metade sem transporte: monta o pedido, lê a resposta,
  e reconstrói cada índice a partir do catálogo.
- `ai/claude_api.py` — transporte por `client.messages.create(...)` com
  `output_config` de `json_schema`. Sem `temperature` e sem prefill (ambos são
  400 nos modelos atuais); sem campo de *thinking* (adaptativo por padrão).
- `ai/claude_cli.py` — transporte por `claude --print --output-format json
  --json-schema ...`. O enunciado viaja por **stdin**, nunca por argv;
  `shell=False`; `cwd` num diretório temporário.
- `ai/caveats.py` — as ressalvas obrigatórias, extraídas do `mock` para serem
  compartilhadas.
- `AIService`, `guardrails`, `schemas` e a interface **não mudaram**. É essa a
  demonstração de que a camada é mesmo opcional e substituível.

### Duas garantias que viraram estruturais ([D-35](DECISIONS.md))

Não são checagens feitas depois. São campos que o modelo **nunca recebe**:

1. **O modelo escolhe um índice pelo slug.** Nome, expressão e objetivo vêm do
   catálogo depois. O campo da expressão não existe no esquema enviado — não há
   como inventar uma.
2. **As ressalvas da explicação são do backend.** O campo não existe no esquema
   — não há como omiti-las.

Slug desconhecido **passa adiante de propósito**, para o guardrail o recusar em
voz alta. Filtrar ali seria mais limpo e pior: o usuário nunca veria que algo
foi recusado.

### Interface

`AIAssistPanel` passa a distinguir \"Provedor simulado\" de \"Modelo externo:
`<provedor>`\", e o aviso ganha a frase que faltava — a leitura pode variar entre
execuções com o mesmo enunciado; o cálculo não, porque não passa por ali.

### Dependência

`anthropic` entra como **extra opcional** (`pip install -e \".[ai]\"`). A CI
instala só `.[dev]` e não importa o SDK em nenhum caminho — verificado com
`'anthropic' in sys.modules` depois de `import app.main`.

## 3. Correções

| # | Defeito | Como apareceu |
|---|---|---|
| 1 | **Nome de material não entrava na ancoragem numérica.** `_result_context` nunca incluía os nomes no conjunto de termos permitidos. Com o catálogo de demonstração nada quebrava — nenhum nome tem dígito. Com um catálogo real, escrever \"Aço AISI 1020 lidera\" descartaria a explicação inteira com HTTP 400. | Revisão do próprio código, ao escrever o provedor real. |
| 2 | **O cliente injetado do `claude-api` dependia do SDK que ele existe para dispensar.** `_complete` importava `anthropic` na primeira linha, antes de olhar para o cliente. O comentário do `__init__` prometia por escrito que a injeção funcionava sem o pacote; não funcionava. | **Só na CI.** Aqui o pacote está instalado e os quatro testes passavam; na CI, que instala só `.[dev]`, falharam os quatro. |
| 3 | **Contagem de testes errada na documentação.** Os documentos diziam 389 backend / 44 frontend quando o repositório tinha 391 / 123 — a Fase 8 acrescentara 79 testes de frontend sem que o número fosse atualizado. | Conferência antes de reescrever o contexto. |

O defeito 2 rendeu a regra que vale a pena guardar: **um extra opcional só é
realmente opcional se algum teste rodar sem ele.** A correção inverteu a ordem
(cliente primeiro, que é o único passo que precisa do pacote e portanto o lugar
certo do erro que manda instalá-lo) e passou as classes de exceção por um
`_error_types()` que devolve um substituto inerte quando o SDK está ausente —
sem SDK não há exceção de SDK para traduzir, e o que o cliente levantar chega ao
chamador como está. Três testes novos fixam isso com `None` em `sys.modules`,
que é o que o CPython trata como módulo ausente.

## 4. Verificação

Além dos portões, **verificação ao vivo no navegador** com `claude-cli`:

- Enunciado com \"no mínimo 300 °C\" e \"no máximo 3 g/cm3\" → os dois números
  **copiados sem conversão**, com o trecho do enunciado citado como evidência;
  índices com as expressões do catálogo; `rejected` vazio.
- O mesmo enunciado **sem unidade** (\"no mínimo 300\") → **nenhuma restrição** e
  uma pergunta em aberto pedindo a unidade. A regra 4 do guardrail obedecida por
  um modelo que nunca viu o código.

**`claude-api` não foi exercitado contra a API real** — não havia chave no
ambiente. Ele foi testado contra um cliente falso, e a limitação está registrada
em [D-35](DECISIONS.md) e no §9 do [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

## 5. Decisões

[D-35](DECISIONS.md) — O provedor real escolhe por slug; a expressão e as
ressalvas nunca são dele.

## 6. Documentação

Atualizados: `CLAUDE.md` (raiz), `docs/CLAUDE.md`, `PROJECT_CONTEXT.md`,
`ARCHITECTURE.md`, `09-camada-ia.md`, `DECISIONS.md`, `README.md`,
`.env.example` e este arquivo.

---

# Sessão 2 — 05/08/26 a 10/08/26 — Fase 7 parcial, CI obrigatória e Fase 8

> **Seção reconstruída** a partir do `git log`, do `DECISIONS.md` e do
> `REDESIGN.md`. Não foi escrita durante a sessão, e por isso registra o que
> ficou no repositório, não como se chegou lá.

Ponto de partida: `2e70162`. Ponto final: `9bd935e`.

**116 arquivos alterados, +14.458 / −2.865.** Testes de backend: 362 → 391.
Testes de frontend: 44 → 123.

## 1. Commits

| Commit | O que |
|---|---|
| `ef0844d` | `docs:` checkpoint completo para reinício de contexto |
| `c008967` | `feat(fase 7):` relatório HTML imprimível e unicidade de valor por propriedade |
| `b9fa644` | `fix(fase 7):` ausência não vira palpite — nem em número, nem em rótulo |
| `a474e39` | `chore(ci):` torna os checks obrigatórios em `main` e registra o que isso custou |
| `24e2003` | Merge PR #5 |
| `9bd935e` | `feat(fase 8):` redesign da interface (#6) |

## 2. Fase 7 — relatório imprimível

- `exporters/html.py` — o mesmo modelo `Report` da planilha, renderizado como
  HTML de impressão. Escape por `html.escape` em todo valor, cabeçalho, título e
  nota, servido sob `Content-Security-Policy: default-src 'none'`.
- **O escape é por formato e não é intercambiável** — um `=` é inerte em HTML, e
  o apóstrofo da planilha apareceria na tela como corrupção do dado.
- Unicidade de valor por propriedade no banco.
- [D-20](DECISIONS.md) — HTML imprimível em vez de biblioteca de PDF.
- [D-21](DECISIONS.md) — campo opcional não preenchido continua `NULL`, nascida
  do defeito em que um rótulo defaultado imprimiu `__index__` no relatório e uma
  direção defaultada inverteu o ranking de um estudo salvo.

## 3. CI obrigatória

`scripts/protect-main.ps1` aplica a *ruleset* que faz o GitHub **recusar** o
merge sem os três checks. Sem ator de exceção — vale para o dono do repositório.
[D-22](DECISIONS.md) registra o custo: o repositório teve de virar público, e a
lista de nomes de job na ruleset passou a ser um acoplamento que precisa ser
mantido à mão.

## 4. Fase 8 — redesign da interface

O maior bloco da sessão: 89 arquivos de frontend. Um **sistema de design
próprio**, sem biblioteca de componentes.

- `components/ui/` — 19 primitivas novas (Button, Card, Field, Table, Tabs,
  Dialog, Popover, Alert, Badge, Stepper, ThemeToggle, DataQualityBadge,
  ProvenancePopover, focusTrap, icons…), com barril `index.ts`.
- `app/estilo/page.tsx` — o espécime vivo do sistema, de onde saem as figuras da
  monografia.
- `app/globals.css` + `tailwind.config.ts` — a paleta inteira como tokens
  `"R G B"`, lidos pelo Tailwind e, em runtime, por `lib/design/palette.ts`.
- `components/layout/AppHeader.tsx` — navegação agrupada por tarefa.
- `app/routes.a11y.test.tsx` — acessibilidade medida com axe em todas as rotas.
- `docs/REDESIGN.md` e `docs/11-usabilidade.md`.

Decisões [D-23](DECISIONS.md) a [D-34](DECISIONS.md). As de maior consequência:

- **D-23** — sistema de design próprio, sem biblioteca de componentes.
- **D-24** — qualidade do dado em três canais, nunca só cor; ausência nunca é
  `0`, `—` nem célula vazia.
- **D-28** — uma paleta só, compartilhada entre interface e gráfico.
- **D-30** — todo número na tela usa a convenção do pt-BR.
- **D-31** — a alternativa textual de um gráfico é a tabela que o originou.
- **D-34** — a borda de um controle é informação, não moldura (WCAG 1.4.11).

## 5. O que ficou pendente

`docs/11-usabilidade.md` ficou **instrumentado e vazio**: nenhuma sessão de
teste com usuários foi realizada. Enquanto a tabela de melhorias dele estiver
vazia, o §3.5 da proposta não foi cumprido.

---

# Sessão 1 — 30/07/26 a 04/08/26 — Fases 5 a 7

Ponto de partida: `8dbbd62` (Fase 4 concluída). Ponto final: `2e70162`.

**96 arquivos alterados, +9.593 / −372.** Testes de backend: 169 → 362.
Testes de frontend: 13 → 44.

## 1. Commits

| Commit | O que |
|---|---|
| `a1ea56d` | Fase 5: visualização (mapas de Ashby, linhas de índice, comparador) |
| `7dd7e68` | Fase 6: camada de IA desacoplada e painel de assistência |
| `3e27604` | Merge PR #1 |
| `bbea0ad` | Formatação do backend inteiro com black |
| `9522e4a` | CI no GitHub Actions |
| `8757872` | Actions para runtime Node 24; app para Node 22 |
| `94d6022` | Merge PR #2 |
| `a7cc413` | Correção: unidade explícita em limiar dimensionado (IA) |
| `29f95f9` | Merge PR #3 |
| `6be4664` | Fase 7 (1/n): exportação CSV/XLSX com relatório auditável |
| `2e70162` | Merge PR #4 |

> O commit da Fase 6 (`7dd7e68`) **não segue** o padrão `Fase N:` dos demais.
> Isso já causou a impressão de que a fase tinha sido pulada. Registrado aqui
> para quem for ler o `git log`.

## 2. Funcionalidades criadas

### Fase 5 — Visualização

**Backend**
- `calculations/powerlaw.py` — reescreve o índice como monômio `C·Πp^e` e
  **deriva** a inclinação log-log `−a/b`. `E/ρ`→1, `E^(1/2)/ρ`→2, `E^(1/3)/ρ`→3.
  Rejeita, com o motivo, o que não é lei de potência.
- `domain/geometry.py` — fecho convexo (monotone chain) dos envelopes.
- `calculations/performance.py` — avaliação de índice compartilhada entre seleção
  e mapas, com teste garantindo que concordam.
- `calculations/units.py` — `to_canonical_delta` para converter **diferenças**.
- `services/chart_service.py`, `schemas/charts.py`,
  `repositories/chart_repository.py`, `routers/charts.py`.
- `domain/ranking.py` — `normalize_column` tornada pública e reutilizada.

**Frontend**
- `/mapas` — eixos, escala, filtro por classe, envelopes, barras de erro,
  rótulos, linha de índice por material ou valor livre, exportação PNG/SVG.
- `/comparar` — tabela, barras, radar, coordenadas paralelas, heatmap.
- `lib/charts.ts`, `components/charts/AshbyMap.tsx`, `ComparisonView.tsx`.
- `types/plotly-dist.d.ts`.

### Fase 6 — Camada de IA

- `ai/provider.py` — interface estreita; o provedor recebe só catálogo e texto.
- `ai/mock.py` — provedor simulado **determinístico**, sem chave e sem rede.
- `ai/guardrails.py` — as regras executáveis.
- `ai/factory.py`, `schemas/ai.py`, `services/ai_service.py`, `routers/ai.py`.
- Frontend: `AIAssistPanel.tsx` (revisão opt-in item a item, incluindo o que os
  guardrails recusaram) e `StudyExplanation.tsx`.

### Fase 7 — Exportação

- `exporters/cells.py` — neutralização de injeção de fórmula.
- `exporters/report.py` — modelo do relatório e avisos obrigatórios.
- `exporters/spreadsheet.py` — CSV e XLSX.
- `services/export_service.py` — relatório de estudo em 9 abas e do catálogo.
- `routers/exports.py`, `components/ExportButtons.tsx`.

### Infraestrutura

- `.github/workflows/ci.yml` — backend em matriz 3.11/3.12 (`ruff`,
  `black --check`, `pytest`, `alembic upgrade` + seed) e frontend (`npm ci`,
  `typecheck`, `lint`, `test`, `build`).
- `.claude/launch.json` e `.claude/settings.local.json` (este último ignorado).

## 3. Correções

| # | Defeito | Como apareceu |
|---|---|---|
| 1 | **Isolamento de testes quebrado.** pysqlite emite BEGIN sozinho e nunca antes de SAVEPOINT; um teste que começasse por escrita escapava do rollback e vazava para todos os seguintes. A suíte ficava verde perdendo isolamento em silêncio. | Ao adicionar um teste cuja primeira instrução era um POST. |
| 2 | **Dados do usuário sem escape no hover do Plotly.** Nomes de material vêm de planilhas importadas e eram interpolados crus em texto que o Plotly renderiza como rich text. | Revisão do próprio código. |
| 3 | **Unidade nula virando canônica na IA.** \"no mínimo 300 graus C\" saía com `unit: null` e virava ≥ 300 K, isto é −173 °C: nenhuma restrição. Os quatro guardrails existentes não pegavam. | Demonstração ao vivo dos endpoints. |
| 4 | **`prettyUnit` renderizava `** 2.5` como `·· 2.5`** nas dimensões derivadas. | Conferência da tela no navegador. |
| 5 | **Rótulos de eixo colidindo no comparador.** Duas propriedades com o mesmo símbolo viravam a mesma categoria no Plotly e as séries se fundiam em silêncio. | Revisão do próprio código. |
| 6 | **Reta de índice vertical exigia intervalo positivo em X** que ela não usa. | Revisão do próprio código. |

Todos com teste de regressão. Vale notar que **os defeitos 3 e 4 só apareceram
ao abrir o navegador** — nenhum teste os pegava.

## 4. Melhorias e refatorações

- **Formatação:** backend inteiro passado pelo black (32 arquivos), em commit
  próprio, para viabilizar `black --check` como portão de CI.
- **Avaliação de índice extraída** para `calculations/performance.py`, eliminando
  a duplicação entre seleção e mapas.
- **`normalize_column` tornada pública** e reutilizada pelo comparador, para que
  barra e escore não possam divergir.
- **Envelopes deixaram de refazer requisição** ao alternar o checkbox — passaram
  a ser filtro de exibição.
- **Níveis numéricos de índice ligados na interface**, usando capacidade da API
  que já existia e estava sem uso.
- **Actions atualizadas** para runtime Node 24 e app para Node 22.

## 5. Decisões tomadas nesta sessão

Registradas em [DECISIONS.md](DECISIONS.md): ADR 0004 e as decisões D-08 a D-19.
As de maior consequência:

- **Geometria de gráfico é cálculo** (ADR 0004).
- **Todo número da IA tem de aparecer no enunciado** (D-08) — rejeita até
  conversão correta.
- **Limiar dimensionado tem de declarar unidade** (D-09) — nasceu do defeito 3.
- **Coordenadas paralelas sem `parcoords`** (D-12) — porque ele não expressa
  ausência.
- **Escape de fórmula visível, não destrutivo** (D-13).
- **Exportador reexecuta o pipeline** (D-14).

## 6. Documentação

Criados: `08-visualizacao.md`, `09-camada-ia.md`, `10-relatorios.md`,
`adr/0004-geometria-de-graficos-no-backend.md` e, neste checkpoint,
`PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `TODO.md`,
`DECISIONS.md` e este arquivo.

Atualizados: `CLAUDE.md` (raiz), `README.md`, `02-arquitetura.md`,
`04-metodologia-selecao.md`, `backlog.md`.

## 7. Processo

Quatro PRs, todos com CI verde a partir do #2 (que criou a CI):

| PR | Conteúdo | Merge |
|---|---|---|
| #1 | Fases 5 e 6 | `3e27604` |
| #2 | CI + formatação | `94d6022` |
| #3 | Correção de unidade na IA | `29f95f9` |
| #4 | Fase 7: exportação | `2e70162` |

Também nesta sessão: `main` publicado no remote e definido como branch padrão
(antes o `HEAD` apontava para `fase-5-visualizacao`), e o GitHub CLI instalado e
autenticado.

**Branches mescladas ainda existentes** (local e remoto): `fase-5-visualizacao`,
`fase-7-ci`, `fase-6-unidade-explicita`, `fase-7-relatorios`. Podem ser
removidas.
