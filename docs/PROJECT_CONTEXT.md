# Contexto do projeto

**Comece por aqui.** Este é o ponto de entrada para quem (ou o que) vai
continuar o desenvolvimento sem ter acompanhado o histórico.

Ordem de leitura sugerida: este arquivo → [CLAUDE.md](CLAUDE.md) (regras
invioláveis) → [ARCHITECTURE.md](ARCHITECTURE.md) → [TODO.md](TODO.md).

---

## 1. O que é

**MaterialSelect** — plataforma web de apoio à seleção de materiais de
engenharia pela metodologia de Michael Ashby (mapas de propriedades e índices de
desempenho). Trabalho de Conclusão de Curso em Engenharia de Materiais, UFRGS,
semestre 2026/2.

- **Aluno:** Francisco de Almeida Lemos (cartão 00299090)
- **Orientador:** Prof. Felipe A. L. Sánchez
- Proposta aprovada: `Proposta_TCC_MaterialSelect_AI_rev01.docx`

## 2. Objetivo do sistema

A contribuição **não é um catálogo de materiais**. É a implementação verificável
de uma abordagem que torna o método de Ashby **reprodutível, auditável e
extensível** a bases de origens diversas.

O trabalho ataca três problemas concretos da prática acadêmica:

1. **Heterogeneidade das bases** — planilhas com unidades inconsistentes,
   valores intervalares, vírgula decimal e lacunas não sinalizadas.
2. **Opacidade do processo** — ferramentas comerciais entregam o resultado da
   triagem sem expor quais conversões, hipóteses e critérios o produziram.
3. **Uso indiscriminado de IA para tarefas numéricas** — risco de valores
   fabricados e recomendações não reproduzíveis.

A resposta a (3) é estrutural: **separação rigorosa entre cálculo e IA**. Todo
resultado numérico é determinístico no backend; à IA cabe apenas interpretar,
sugerir e explicar.

## 3. Estado atual

**Catálogo oficial licenciado (D-102)** — a fundação para substituir a base
fictícia por datasets licenciados está implementada: identidade externa por
dataset/tabela/id/GRUID/hash, import run auditável, bundle canônico com SHA-256 e
contagens, dry-run, import transacional e preservação lossless de valores que o
modelo numérico ainda não representa. O corpus não entra no Git; a extração dos
`data.gdb` roda fora do repositório com o extrator somente leitura em
`scripts/granta/`. O cutover exige zero `is_demo=True` em todos os modelos marcáveis antes de
aceitar a base oficial, e **depois do cutover** produção passa a usar
`semear_referencia` em vez de `semear_demo`. **O cutover não aconteceu**: o
catálogo oficial não ficou pronto (C1 no `TODO.md`), e a produção segue com o
demo, que o `semear_demo` completa de forma aditiva e idempotente
([D-189](DECISIONS.md)). A instalação auditada tem 21 `data.gdb` (3.273.637.888
bytes) mais ProductConfig, Templates, Attribute Notes e Exporters; inventário em
[`19-inventario-instalacao-granta.md`](19-inventario-instalacao-granta.md).
Operação completa em
[`18-catalogo-oficial-granta.md`](18-catalogo-oficial-granta.md).

**Portão de licença das fontes abertas (D-103, rascunho)** — o catálogo
complementar (Materials Project, Wikidata, NIST, MIL-HDBK-5J, JARVIS-DFT,
OPTIMADE, conjuntos CC BY) só aceita fonte com veredito APROVADA em
[`catalogo/fontes.md`](catalogo/fontes.md), e entra pelo mesmo pipeline do
D-102 — não há importador paralelo. Na verificação de 07/10/2026 nenhuma fonte
saiu APROVADA: a leitura direta das páginas de licença foi bloqueada na sessão
(condição C0). Em 23/12/2026 o autor aprovou a Wikidata e o JARVIS-DFT 3D (v11)
e 2D (v8). MatWeb, Total Materia, ASM, MMPDS e CAMPUS estão recusadas para
extração em massa; o Total Materia ficou como inspiração de funcionalidade
(backlog em `TODO.md`). O Granta segue a trilha do D-102; o documento de
autorização dele está pendente de arquivo em `catalogo/autorizacoes/`. Regra
em [`20-catalogo-fontes-abertas.md`](20-catalogo-fontes-abertas.md).

**Testes: 7109 backend coletados em 287 arquivos (6 pulam sem `POSTGRES_TEST_URL`) / 3068 frontend (285 arquivos)** — backend medido em 28/12/2026 na branch da D-327, frontend no mesmo dia na branch da D-325: `pytest` em `apps/api` e `vitest run` em `apps/web` (`voz.test.ts` confere o guia de voz da D-274), mais os testes de E2E do Playwright (`e2e/`, 40 arquivos). Esta é a **única** linha de contagem: o PR que mexer em testes **substitui** os números aqui, nunca acrescenta outra linha, e mede em vez de somar changelogs. Atualize aqui, não no `CLAUDE.md`.

**Fases 1 a 9 concluídas.** Fase 7 fechou por completo — todas as exportações (CSV, XLSX, HTML, DOCX e PPTX) entregues para catálogo, relatório de estudo e laudo de engenharia, além do lote quádruplo de melhorias funcionais (3395 → 3407 backend, 753 → 762 frontend), na Sessão 48 a figura de barras por fase no Eco Audit e reordenação por arraste em seleção (Opções 1 e 2, 3743 backend e 762 → 778 frontend), na Sessão 54 a vinculação automática de processos demo aos materiais de teste por classe (3854 → 3857 backend e 778 frontend), na Sessão 55 a padronização do seletor de modo do Eco Audit para ButtonGroup/ButtonGroupItem (Segmented Control MSDS 2.0, 3857 backend e 778 frontend), e na Sessão 56 a auditoria de conformidade das Frentes 1 a 4 com o Design System (MSDS 2.0, D-80/D-91) e acessibilidade (WCAG 2.1 AA), a auditoria técnica do Mapa de Ashby 2D (`AshbyMap.tsx`, `chart_service.py`, `palette.ts`, `figureExport.ts`) e a quitação formal de A7 (Cérebro em produção no Neon executado pelo autor) (3857 backend e 778 frontend). A Sessão 57 adiciona a fundação do catálogo oficial (D-102) e sete regressões novas, levando o backend a 3864 testes; frontend em 778. A Sessão 59 entrega o **cartão de material para CAE** (TM5, D-104 — MAPDL, MatML 3.1, Abaqus, Nastran `MAT1`, LS-DYNA `*MAT_ELASTIC`), levando o backend a 3938 testes e o frontend a 783. A Sessão 60 entrega a **busca por composição química e por designação** (TM2, D-105), levando o backend a **4079 testes** (4073 passam e 6 pulam sem `POSTGRES_TEST_URL`) e o frontend a **797**. A Sessão 61 entrega as **curvas de material** (TM4, D-106 — modelo figura → série → ponto, geometria no backend, seção Curvas na ficha, CSV/XLSX), levando o backend a **4164 testes** (4158 passam e 6 pulam sem `POSTGRES_TEST_URL`) e o frontend a **815**. A Sessão 62 entrega o **demo completo** (D-107): designação, composição e curva fictícias para os 75 materiais demo (156 designações, 380 linhas de composição, 117 curvas), por `seed_extended`, com o relatório `python -m app.db.demo_coverage`. A Sessão 63 entrega o **que mudou entre releases** (TM7, D-108 — `lineage` e `is_demo` na release, diff derivado casado pela identidade externa, página `/app/catalogo/releases`, duas releases demo, CSV/XLSX), levando o backend a **4252 testes** (4246 passam e 6 pulam sem `POSTGRES_TEST_URL`) e o frontend a **846**. A Sessão 66 entrega a **composição como critério de seleção e a edição à mão de composição, designações e curvas** (TM2-b, TM2-a, TM4-d, D-111), levando o backend a **4318 testes** (4312 passam e 6 pulam) e o frontend a **858**. A Sessão 68 entrega o **comparador largo** (TM3, D-113) e a folga do eixo em °C/°F (TM4-h), levando a pilha a **4387 testes** de backend (4381 passam e 6 pulam) e **862** de frontend. A Sessão 65 entrega as grandezas de curva, a unidade do parâmetro e o valor no ponto declarado (TM4-f, TM4-e, TM4-b, D-110); com ela mesclada, a pilha fecha em **4424 testes** de backend (4418 passam e 6 pulam) e **863** de frontend. A Sessão 70 entrega a **referência por valor visível e filtrável** (TM6, D-115 — reference_count derivado no MaterialListItem, filtro com_referencia na listagem e busca, QualityBar e badge na ficha), levando o backend a **4428 testes** (4422 passam e 6 pulam) e **863** de frontend. A Sessão 71 entrega a **imutabilidade do material oficial** (TM7-b, D-116 — guarda única em toda rota de escrita de material, canário que enumera as rotas, "Criar cópia própria"): +11 testes de backend e +2 de frontend sobre a base mesclada. A Sessão 73 entrega as **curvas com histerese** (TM4-c, D-118 — `path_kind` função/trajetória, migração `8bc0982d66b8`, 422 escrito para leitura de valor e cartão plástico numa trajetória): +22 de backend e +1 de frontend. A Sessão 75 entrega os **ajustes de proximidade do Find Similar** (D-120 — peso por propriedade e critério unilateral "100% se igual ou menor/maior", na URL, com `satisfied` e parcelas por propriedade): +23 de backend e +11 de frontend. A Sessão 76 entrega o **Eco Audit de produto** (D-121 — vários componentes, vários trechos, sete rotas de fim de vida pagas pelo fator do próprio material, sem migração): +39 de backend e +3 de frontend. A Sessão 77 entrega o **fluxo de sala de aula** (D-122 — notas por estágio e por estudo, estudo como arquivo JSON versionado que se exporta e se importa sem executar nada, "Copiar tabela" em TSV, duplicar registro próprio com `copied_from_id`; migração `d4f041be7fd4`): +39 de backend e +3 de frontend vindos do #131 ficam na base; contagens finais na pilha da Sessão 77.  A Sessão 78 entrega o **desempenho do diff entre releases** (TM7-d, D-123 — unidade interpretada uma vez, atalho do valor idêntico e diff guardado no import; migração `2fe7eecc5981`): +12 de backend. A Sessão 79 entrega a **parte codável do TM5-a** (D-124 — definições `coef_poisson`, `coef_expansao_termica` e `calor_especifico` no seed de referência e valores fictícios só no demo, sem migração): +12 de backend, levando a **4781** (4775 passam e 6 pulam), frontend em 924. A Sessão 80 cobre a **ficha técnica completa em PDF** para todo registro visível (D-125 — 404 de rota escrito em pt-BR; o sintoma em produção era a API não implantada depois do #135), levando a **4799** de backend (4793 passam e 6 pulam) e **929** de frontend. A Sessão 82 entrega os **perfis de profundidade L1/L2/L3** (D-127 — nível por slug no código, visão na ficha e nos eixos do mapa, `?nivel=` na URL, canário "nível não altera ranking", sem migração), levando a **4816** de backend (4810 passam e 6 pulam) e **937** de frontend. A Sessão 83 entrega o **comparador com limiar de destaque e propriedades computadas** (D-128 — dispersão sobre o maior valor em módulo, `?limiar=` validado, índices do catálogo avaliados no backend; sem migração): +18 de backend e +17 de frontend A Sessão 81 entrega a **propriedade ordinal de material e o nível mínimo aceito** (D-126 — escala ordenada, ausente nunca passa, `without_level` no funil; migração `860cc669ff6a`): +35 de backend e +7 de frontend, levando a pilha mesclada (com #137 e #138) a **4869** (4863 passam e 6 pulam) e **961**. A Sessão 84 entrega a **busca global** (D-129) e o **aviso com Desfazer** nas exclusões (D-130), a partir do Material 3: +17 de frontend, sem backend nem migração. A Sessão 85 entrega a **tabela do catálogo ordenável e selecionável** (D-131, também do Material 3): +12 de frontend, sem backend nem migração. A Sessão 86 entrega a **home com saudação e "Vistos recentemente"** (D-132): +7 de frontend, sem backend nem migração. A Sessão 87 entrega as **fundações de tokens do Material 3** (D-133 — papéis de cor por rota, forma, elevação, estados, movimento e 15 papéis de tipo, aditivo): +82 de frontend (**1088**), sem backend nem migração. A Sessão 88 entrega as **ações do Material 3** (D-134 — véu de estado 8/10/10, botão tonal, FAB de 16 px): +4 de frontend (**1092**), sem backend nem migração. A Sessão 89 entrega os **campos do Material 3** (D-135 — contorno de 4 px, controles de seleção nos papéis da rota, halo de estado): +38 de frontend (**1130**), sem backend nem migração. A Sessão 90 entrega os **contêineres e sobreposições do Material 3** (D-136 — card sem movimento, diálogo de 28 px, menu, popover, snackbar e dica nos papéis M3): +39 de frontend (**1169**), sem backend nem migração. A Sessão 91 entrega a **navegação e os dados do Material 3** (D-137 — abas de 3 px, pílula na barra inferior, hover em véu em listas e tabelas), que fecha as cinco etapas: +5 de frontend (**1174**), sem backend nem migração. A Sessão 94 entrega o **rascunho salvo do assistente da Seleção** (D-139 — no navegador, por conta, com recuperação opcional): +18 de frontend (**1192**), sem backend nem migração. A Sessão 96 entrega a **transição entre telas** (D-141 — esmaecer só em opacidade, desligado sob redução de movimento): +4 de frontend (**1191** na base já sem os avisos de D-138), sem backend nem migração. A Sessão 97 entrega o **app instalável** (D-142 — manifesto, ícone provisório e service worker que só serve a página "Sem conexão"): +13 de frontend (**1204**), sem backend nem migração. A Sessão 98 entrega os **Cadernos no estilo NotebookLM** (D-143 — menu de três pontos com renomear e excluir com Desfazer, painéis redimensionáveis no desktop): +4 de frontend (**1208**), sem backend nem migração. A Sessão 99 entrega a **varredura de família do Synthesizer**, backend (D-144 — `POST /api/sintetizar/varredura`, índice ao longo de c/t do painel ou da fração do compósito, grade por índice com teto de 50 passos, `skipped` com motivo, sem gravar nem migração): +57 de backend, a tela é a faixa V2. A Sessão 100 entrega o **gráfico de Ragone das baterias** (D-145 — pontos do catálogo, linhas de iso-tempo E = P·t calculadas no backend, base da potência declarada como não conhecida; sem migração): +10 de backend e +8 de frontend. A Sessão 101 entrega a **região `aria-live` global e o foco no título da etapa** (D-146): +6 de frontend, sem backend nem migração. A Sessão 102 entrega a **suíte de larguras** (D-147 — 19 rotas × 375/768/1280/1920 px no Playwright, sem rolagem horizontal): +19 testes de E2E e a correção do `Stepper` a 768 px; sem backend nem migração. A Sessão 103 entrega a **transformação de contêiner** do cartão ou da linha para a ficha (D-148 — superfície própria, nunca ancestral do conteúdo, desligada sob redução de movimento): +12 de frontend e +2 de E2E; sem backend nem migração. A Sessão 104 entrega a **conferência ao vivo** (D-149 — correções achadas no navegador: curva da transição e largura mínima da conversa nos Cadernos): +3 de frontend; sem backend nem migração. A Sessão 107 entrega as **fichas de material para leitura sem conexão** (D-152 — retrato em texto, com fonte e a data da leitura em cada valor, só de ficha já aberta e nunca de registro próprio): +26 de frontend e +1 de E2E; sem backend nem migração. A Sessão 128 corrige a **busca global presa na barra de topo** achada na vistoria das interações (D-170): +2 de frontend; sem backend nem migração. A Sessão 127 entrega os **atalhos de teclado** (D-169 — "g" e uma letra navegam, "?" lista, interruptor para desligar): +8 de frontend; sem backend nem migração. A Sessão 126 entrega o **estado sem conexão** (D-168 — faixa no app e texto próprio no estado de erro): +6 de frontend; sem backend nem migração. A Sessão 125 troca o traço de **grandeza adimensional** pela palavra (D-167): +3 de frontend; sem backend nem migração. A Sessão 111 entrega a **segunda conferência ao vivo** (D-156 — rótulo do cabeçalho das rotas sem seção e o botão duplicado da lista vazia de Cadernos): +4 de frontend; sem backend nem migração. A Sessão 110 entrega a **tolerância "100% se dentro de ±x%" do Find Similar** (D-155 — faixa sobre o canônico com pontas incluídas, só em escala de razão, parcela 0 dentro dela; marcas, contagem e tabela no painel; sem migração): +23 de backend e +7 de frontend. A Sessão 108 entrega o **índice digitado no comparador e a coluna calculada com marca própria** (D-153 — expressão validada pelo servidor antes de entrar, selo "Calculada", dispersão e limiar por coluna; sem migração): +6 de backend e +19 de frontend. A Sessão 115 entrega a **tolerância por propriedade do Find Similar** (D-158 — `tolerances` slug → % sobrepõe a global só naquela propriedade, 422 em pt-BR, campo por linha no painel e `sim_tolerancia_prop` na URL; sem migração): +21 de backend e +7 de frontend.

| # | Fase | Estado | Documento |
|---|---|---|---|
| 1 | Fundação | ✅ | — |
| 2 | CRUD do catálogo | ✅ | — |
| 3 | Importação CSV/XLSX | ✅ | [06](06-importacao.md) |
| 4 | Seleção determinística | ✅ | [07](07-selecao-deterministica.md) |
| 5 | Visualização | ✅ | [08](08-visualizacao.md) |
| 6 | Camada de IA opcional | ✅ | [09](09-camada-ia.md) |
| 7 | Relatórios e qualidade | ✅ | [10](10-relatorios.md) |
| 8 | Redesign da interface | ✅ | [REDESIGN](REDESIGN.md) · [11](11-usabilidade.md) |
| 9 | IA gratuita, painel, mapas personalizáveis e laudo | ✅ | [D-36 a D-41](DECISIONS.md) |

A Fase 8 vem depois da 7 na numeração e antes dela na conclusão: o redesign era
independente do que faltava na 7 e resolvia a acessibilidade, que estava
listada como pendência daquela fase. A Fase 9 seguiu o mesmo raciocínio, e A5
(autenticação) e M2 (auditoria) fecharam a Fase 7 em sessões separadas, sem
esperar uma pela outra.

**Autenticação (A5) concluída** — login exclusivamente por terceiros (Google,
OAuth 2.0; nenhuma senha em lugar nenhum do sistema), sessão em cookie
`httpOnly` que é uma linha de banco (`UserSession`) e não um JWT, catálogo
compartilhado entre todo usuário autenticado e um `Project` isolando os
`SelectionStudy` de cada usuário — um projeto por usuário, criado
automaticamente no primeiro login ([D-42](DECISIONS.md),
[ARCHITECTURE.md §7](ARCHITECTURE.md)).

**Auditoria (M2) concluída** — `AuditEvent` registra quem mudou o quê e quando
para material, classe, propriedade, índice de desempenho e estudo de seleção,
com retrato de `user_email`/`entity_label`/`project_id` para que a linha
sobreviva à conta, à entidade ou ao estudo desaparecerem depois; `GET
/api/audit` lista por entidade, com a mesma fronteira de projeto de todo
endpoint de estudo ([D-43](DECISIONS.md)). A importação em lote fica de fora
de propósito — `ImportJob` já é a trilha desse fluxo.

**Estudo de caso didático (A2) concluído** — o tirante leve e rígido de Ashby,
do enunciado ao relatório exportado, executado contra a aplicação real (não
simulado): nove materiais reais de literatura, o índice `rigidez-especifica`
já semeado, e uma ordenação que bate com os três pontos consolidados na
literatura — compósitos à frente de metais, os três metais estruturais num
platô de menos de 2% entre si, cerâmica excluída por fragilidade apesar do
melhor índice bruto. Roteiro completo em
[`12-estudo-de-caso.md`](12-estudo-de-caso.md), regressão automatizada em
`test_case_study.py`.

**Trabalho que ficou só em branch foi trazido para `main`.** As branches de
fase apareciam como `N behind / M ahead` mesmo depois de mescladas — o PR #9
entrou por *squash*, que não cria vínculo de parentesco com a branch de
origem, então o git segue reportando divergência com o conteúdo já presente.
Verificação arquivo a arquivo confirmou isso para três branches
(`fase-5-visualizacao`, `fase-6-provedores-claude`, `fase-8-redesign-interface`
— PRs #15, #7, #14), que foram apenas mescladas de volta sem conteúdo novo.
Uma quarta, `fase-9-ia-e-laudo`, tinha ~1.600 linhas genuinamente não
mescladas: a **camada de conhecimento** (ingestão do Cérebro para a IA,
`app/knowledge/`) e a **cobrança com Stripe** (`Subscription`,
`routers/billing.py`). As duas entraram por completo no PR #18, com duas
ressalvas registradas no backlog:

- O portão global de assinatura (`require_active_subscription`) ficou
  **desligado** até a arquitetura ser decidida — resolvido depois, ver
  [D-46](DECISIONS.md): o binário do plano de 18/08 é o que está ligado.
- O Cérebro licenciado (11 livros comerciais + 2 extratos de capítulo + 103
  fichas ANSYS/Granta EduPack) foi **purgado do histórico** de
  `fase-9-ia-e-laudo` antes do merge (`git filter-repo`, 89 commits
  reescritos) — mas o mesmo material chegou a `main` por outro caminho, o
  PR #17, e continua lá por **decisão explícita do autor**: o Cérebro é a
  base de conhecimento da camada de IA, e ele optou por mantê-lo hospedado
  mesmo sabendo da exposição. Não é pendência — ver [D-45](DECISIONS.md).
  O **material de curso** da ENG02016 é a exceção posterior: saiu do
  repositório a pedido do professor e, em 30/09/2026, do banco de produção e
  do histórico ([D-100](DECISIONS.md)).

**O material de curso saiu do Cérebro** ([D-100](DECISIONS.md)). O professor
da ENG02016 pediu que o material de sua autoria não estivesse no RAG, e o autor
retirou todo o material de curso, trabalhos dos alunos inclusive: 71 arquivos
(a pasta `02-Material-de-Curso-ENG02016/`, a cópia `⚙Seleção de Materiais/` e
as cópias avulsas na raiz). Livros, extratos, fichas Granta, diagramas e
artigos ficam. `Cérebro/removidos.txt` é a lista do que saiu — por caminho e,
em linhas `sha256:`, por conteúdo, porque o caminho gravado no banco é o do
disco que fez a ingestão —, e três coisas a leem: `python -m app.knowledge.prune`
(simulação por padrão, que lista também tudo o que fica; `--apply` apaga
documento, trechos e embeddings numa transação; ações
`conhecimento_simular_remocao` e `conhecimento_remover` do workflow de
administração, com `--redact`, porque o log do Actions é público e um caminho
pode trazer nome de aluno), a ingestão (que pula o que está na lista, em qualquer caminho) e
o guia de limpeza do histórico,
[`17-limpeza-historico-cerebro.md`](17-limpeza-historico-cerebro.md). A
remoção em produção e a reescrita do histórico foram feitas pelo autor em
30/09/2026 (`main`: `873dd53` → `b7dd105`, árvore idêntica; 76 commits
duplicados colapsados; os 71 caminhos e os nomes dos alunos a 0 no histórico).
Não há bases locais. O pedido ao suporte do GitHub e refazer os clones
antigos seguem como ações exclusivas do proprietário (TODO A7 e
[`17-limpeza-historico-cerebro.md`](17-limpeza-historico-cerebro.md)), e
disparar a ingestão em produção, que o D-101 pôs num workflow, também. O
`Links.md` **fica e passa a ser indexado**, por decisão do autor: a ingestão lê
PDF e o Markdown que o `manifesto.json` declara, nunca o `README.md`. Ele pode
entrar sozinho, sem os PDFs do LFS, pela ingestão direcionada (`--file`/`--path`
e `--force` na CLI, `KnowledgeService.ingest(paths=…)`): a ação
`conhecimento_indexar_links` do `admin-banco.yml` ou `ingerir` com
`arquivos: Links.md` no workflow do Cérebro.

**O Cérebro entra em produção pelo GitHub Actions** ([D-101](DECISIONS.md)).
O autor pediu para resolver a ingestão do `Links.md` e ativar o RAG, e escolheu
busca por palavras **e** por vetores, aceitando que o texto dos livros vá à API
de embeddings do Gemini no plano gratuito (onde o Google pode usá-lo). O
workflow **Base de conhecimento (Cérebro)** (`conhecimento.yml`) ingere num
runner — `ingerir` baixa do LFS só os PDFs que o banco ainda não tem com
aqueles bytes (os 119 distintos, ≈528 MB, na primeira vez; o `oid` do ponteiro
é o checksum da base) e grava os trechos, sem chave de IA —, gera os vetores (`embeddings`, e uma
execução noturna com a sobra da cota do dia, 768 dimensões) e mostra o retrato
(`status`, com a comparação "API vs vetores"). A ingestão ficou segura contra o
que o Actions pode entregar (ponteiro LFS não toca o banco; as 120 cópias byte
a byte da árvore entram uma vez; versão nova ilegível mantém a anterior), e a
busca passou a um índice em memória no processo da API — antes, cada chamada de
IA lia o corpus inteiro duas vezes, o que derrubaria a VM de 512 MB e gastaria a
transferência mensal do Neon em poucas dezenas de chamadas. `/api/health` nomeia
o modelo e a dimensão dos embeddings. A ingestão direcionada vale sob as mesmas
garantias: lista de remoção primeiro, ponteiro LFS recusado sem tocar a linha,
`--force` sem liberar nenhum dos dois; um arquivo nomeado cujos bytes já estão
indexados noutro caminho do Cérebro sai como cópia dele (salvo o declarado no
manifesto). O `embed` nunca envia ao Gemini trecho de documento que esteja em
`removidos.txt`, e a noturna para em 1000 pedidos. **O código está pronto; a execução é do
autor**: Deploy da API → Provedor de IA (`gemini`) → `status` → `ingerir` → os
vetores chegam em 1 a 2 noites, se o Gemini aceitar lote, ou em 2 a 4 semanas no
pior caso ([13-deploy.md §5-septies](13-deploy.md)). A segunda `ingerir` (06/10)
gravou 118 documentos e barrou dois — os Ashby em português, no teto de 75 MB
por fluxo do pypdf, a guarda contra bomba de descompressão. O Cérebro passou a
ler com teto de 200 MB por fluxo (a revisão do PR #98 baixou dos 500 MB da
primeira correção), orçamento por documento e a pular, contando por classe de
erro, a página que não decodifica — até um quinto do livro, além do que ele
falha; as cópias decodificadas do pypdf são soltas entre páginas, porque a
memória somava as páginas. O upload dos Cadernos lê **abaixo** da guarda (4 MB
por fluxo, 32 MB por arquivo, páginas contadas antes) — endurecimento de
segurança da VM de 512 MB —, e desde a revisão do PR #100 o orçamento é
cobrado **a cada decodificação**, não entre páginas (uma página de 160 formas
chegava a 639 MB; agora é recusada com 76 MB de pico), e o que o pypdf lê de
uma vez, com formas aninhadas, não passa de 4 MB; na segunda rodada, um PDF
por vez no processo (os limites são por leitura), 30 s de relógio por upload
e o pypdf fixado em `<6.20`, com uma autoverificação que recusa todo PDF se os
medidores não forem alcançados. Na mesma revisão, a lista de
remoção passou a **falhar fechada**: um prefixo mal escrito
(`mantido-no-histórico:`, `SHA256:`) para ingestão, LFS, vetores, `prune` e
`status` com o número da linha, em vez de virar um caminho que não casa nada. Dos dois Ashby em português fica só o de 2012
(provavelmente a edição mais nova, não confirmado): o sem data e a cópia byte
a byte dele na raiz do Cérebro saíram do git, do manifesto e, pela lista de
remoção, do RAG — em linhas `mantido-no-historico:`, que a limpeza do histórico não lê, porque é uma edição
duplicada e não material a apagar ([D-101](DECISIONS.md), atualização de
06/10). A pendência operacional A7 foi quitada pelo autor em 07/10/2026 (Sessão 56): simulação de remoção, remoção definitiva das referências da ENG02016 e ingestão completa do Cérebro executadas diretamente no banco de produção Neon via GitHub Actions ([TODO](TODO.md) A7 quitado).

**O teste com usuários do §3.5** teve a rodada 1 no TCC (7 pessoas, monografia Seção 5.4), e as melhorias que ela
originou estão na seção 9 de `11-usabilidade.md`. A rodada 2 (etapa 9 do plano de UX, D-293) está pronta para aplicar e
depende de participantes reais, não de código.

**M4 (contrato de tipos) resolvido.** `packages/shared-types/index.ts` deixou
de ser cópia manual e passou a ser importado de verdade por `apps/web` via
npm workspaces + `transpilePackages` — a duplicação já tinha divergido em
produção (`x_quality`/`y_quality` não-nulos no arquivo canônico, corretos
como `| null` só na cópia que o typechecker de fato exercitava), exatamente o
modo de falha silenciosa que a decisão original ([D-16](DECISIONS.md)) já
previa. Ver M4 em [TODO.md](TODO.md).

**RAG sobre o Cérebro entregue.** O Cérebro, hospedado em `main` desde D-45
mas inerte até aqui — íntegro, mas sem nada em `app/ai/` que o lesse —,
passou a alimentar `interpret()`/`explain()` de verdade: busca híbrida
(léxica BM25 + semântica, fundidas por *reciprocal rank fusion*) em
`app/knowledge/retrieval.py`, ligada só quando o provedor não é o `mock`
(`provider.simulated`, não o nome do provedor — a mesma disciplina de
D-35/D-36), e citação **verificada** por índice em `explain()` — nunca
citação livre — via `guardrails.check_citations`. A garantia que mais
importava não foi só mantida, foi **provada**: `check_constraint` e
`ungrounded_numbers` nunca leem `context.retrieved`, então um número presente
só num trecho recuperado continua sendo recusado como restrição exatamente
como antes desta feature existir — teste dedicado cobre o caso, e dois
revisores confirmaram separadamente que nenhum caminho novo alcança essas
duas funções. Receita gratuita de embeddings (Jina AI, `api.jina.ai`, 1M
tokens grátis por mês, sem cartão) documentada em `.env.example`, sem padrão
de propósito (mesmo raciocínio de `AI_BASE_URL`, D-36); sem nada configurado,
a busca cai para léxico puro. 55 testes novos de backend. Ver
[D-47](DECISIONS.md) e [09-camada-ia.md](09-camada-ia.md).

**PR #26 (`fase-9-ia-e-laudo`) mesclada por reconciliação manual.** Depois que
esta sessão fechou a PR sem mesclar — seu conteúdo já estava em `main` por
outro caminho, ver acima —, o autor reabriu, reconciliou o branch contra o
`main` já atualizado e mesclou pessoalmente (commit `3ec451e`, 209 arquivos,
+7061/-176 — bem menor que a PR original de 363 arquivos, porque a maior
parte já estava presente). A mudança substantiva que restava: `Dialog.tsx` e
`Tabs.tsx` migraram de implementação própria para `md-dialog`/`md-tabs` do
pacote `@material/web` (commit `8b74799`), estendendo um padrão que já
cobria botões, checkbox, radio, select e chips desde a Fase 9
(`components/ui/material/elements.ts`, em `main` desde o PR #8, 18/08).
**Isso nunca tinha sido registrado em nenhum documento até esta sessão**,
tensionando textualmente [D-23](DECISIONS.md) ("sistema de design próprio,
sem biblioteca de componentes") e a proibição do §13 de
[REDESIGN.md](REDESIGN.md) ("nenhuma biblioteca de componentes"):
`@material/web` é a biblioteca de Web Components do Material Design 3 do
Google, com camada de tema própria (100 variáveis `--md-sys-*` em
`globals.css`, paralela aos tokens `--brand-*`/`--accent` de D-28).
Sinalizado ao autor e resolvido como [D-48](DECISIONS.md): exceção pontual
aceita a D-23, restrita a primitivas de baixo nível sem estado de aplicação.
A divergência entre as duas paletas de cor (`--brand-700` e
`--md-sys-color-primary` já não coincidem) fica como risco monitorado, não
como bloqueio.

**Backlog de baixa prioridade B1–B10 entregue por inteiro**, dirigido por
subagentes (um implementador por tarefa, revisão de tarefa a tarefa, revisão
final de branch inteira). As dez tarefas eram deliberadamente pequenas e
independentes; a revisão final ainda assim pegou dois bugs reais que as
revisões por tarefa (mais leves) tinham deixado passar: o botão "carregar
gráfico salvo" (B7) aplicava os dados da *lista* de gráficos salvos — que
omite `configuration` de propósito, por desenho — em vez de buscar o
registro completo, tornando o carregamento um no-op silencioso; e a troca
linear/log (B8) não eliminava o recarregamento como pretendia, por faltar
`placeholderData` no `useQuery` do React Query. Ambos corrigidos numa única
rodada de correção, com rerrevisão escopada confirmando. A revisão final
também confirmou, por leitura direta do código (não só pelos testes): a
cadeia das duas migrations novas (`SavedChart` de B7, `MaterialKeyword` de
B5) é linear; a correção de injeção SQL feita durante a revisão de B3
(escape de nome de tabela em `read_sqlite`) sobreviveu intacta; e nenhuma
geometria de gráfico (B6, B8) é calculada no frontend. Ver `docs/TODO.md`
para o resumo de cada item.

**M5 (TOPSIS, PROMETHEE II, AHP) e M6 (restrições aninhadas) entregues,
dirigidos por subagentes.** M5 estava registrado no backlog com a nota "só
faça se o orientador pedir" — dito sem meias palavras: nesta sessão o usuário
confirmou explicitamente que o orientador pediu, e só por isso o item saiu de
fora de escopo (ver TODO.md). Dez tarefas ao todo (M5: Tarefas 1–5; M6:
Tarefas 6–10), um implementador e um revisor por tarefa. `app/domain/ranking.py`
ganhou `rank_topsis` (proximidade a um ponto ideal/anti-ideal) e
`rank_promethee` (fluxo de saída líquido de comparações pareadas, função de
preferência "usual"), os dois reaproveitando a exclusão de dado ausente e a
renormalização de peso já existentes da soma ponderada; `app/domain/ahp.py`
ganhou `derive_weights` (matriz de comparação pareada, escala de Saaty,
rejeição dura acima de razão de consistência 0,1). `ConstraintGroup`
(`app/models/selection.py`) é uma árvore booleana AND/OR autorreferenciada por
`parent_group_id`, com migration (`6845a9523f17`, único head, cadeia linear
sobre `f8c93a1d8844` de M5) e backfill que prova, por teste, avaliar
**identicamente** ao `apply_constraints` plano de antes. A Tarefa 9 (editor
recursivo `ConstraintEditor.tsx`) teve um achado Crítico na revisão de tarefa
— dois geradores de id independentes (`page.tsx` e o editor), ambos zerados
em 0 e no mesmo formato `row-N`/`group-N`, podiam colidir e fazer a edição de
uma restrição afetar silenciosamente outra — corrigido numa única rodada,
unificando os dois num gerador só (`nextEditorId`), com teste de regressão
que reproduz o cenário exato do relato.

Depois das dez tarefas revisadas uma a uma, uma **revisão final de branch
inteira**, no modelo mais capaz disponível, achou 4 problemas Importantes que
nenhuma revisão de tarefa isolada poderia ter pego — todos do tipo "código
novo encontra código antigo intocado": o campo `method` (TOPSIS/PROMETHEE/
soma ponderada) não chegava a nenhuma superfície de saída, e duas telas
pré-existentes (o painel de proveniência dos resultados e a nota
"Contribuições" do relatório/laudo exportado) afirmavam algo **falso**
especificamente para TOPSIS — "Normalização: Min-máx" e a identidade
soma-das-contribuições-igual-à-pontuação que o próprio docstring de
`rank_topsis` nega; `AhpWeightsIn.matrix` aceitava `NaN`/`Infinity` (faltava o
`allow_inf_nan=False` que todo outro campo numérico do arquivo já tem),
derrotando silenciosamente a rejeição dura de matriz inconsistente e
produzindo 500 em vez de 422; um estudo PROMETHEE cujas restrições filtravam
para 0–1 candidatos derrubava a resposta inteira com erro, em vez de degradar
como `weighted_sum`/TOPSIS já faziam — interação genuína M5×M6, porque o
aninhamento de M6 torna esse funil bem mais alcançável; e o laudo de
engenharia (D-41) descrevia a lógica de um estudo aninhado como um único
combinador achatado, com linhas de subgrupo opacas. Os quatro foram
corrigidos numa única rodada — a nota de "Contribuições" ficou sensível ao
método (mantendo a identidade de soma só para PROMETHEE, onde ela é
verdadeira, verificado contra `_score_promethee` e o teste já existente que a
prova), e o laudo passou a renderizar a árvore real via
`SelectionService.describe_root_group` — e uma rerrevisão escopada confirmou
tudo limpo, sem achado novo. Commit `73eb4a2` sobre `0d00ee7`. Ver
`docs/07-selecao-deterministica.md` para a descrição de cada método e do
modelo de árvore.

**Plataforma de seleção — os quatro gargalos P0, o P1-1, o P1-2 e o P1-3 entregues.** Depois de
comparar a ferramenta com o modelo funcional dos manuais do Granta EduPack
([14-plataforma-selecao.md](14-plataforma-selecao.md): matriz de maturidade
sobre 32 capacidades e roteiro P0–P4), P0-1 a P0-4 saíram. **A
seleção deixou de ser de estágio único** ([D-56](DECISIONS.md)):
`SelectionStage` é entidade de primeira classe, ordenada, nomeável e
habilitável, com dois tipos — `limit` (a árvore do M6) e `tree` (seleção de
pastas da taxonomia, com descendentes). Migração aditiva com backfill: todo
estudo anterior vira um estágio e avalia exatamente como antes, funil incluído.
**A busca deixou de ser `LIKE`** ([D-55](DECISIONS.md)): analisador próprio com
AND/OR/NOT, frase, parênteses e curinga. Desde o [D-105](DECISIONS.md) (TM2)
ela pergunta também por composição química (`comp:Cr>=12`, lida por alcance em
lógica de três valores: sem o dado o material não passa, nem sob `NOT`, e a
resposta conta quantos ficaram de fora) e por designação (`norma:UNS`,
`designacao:S30400`), com `MaterialDesignation` e `MaterialCompositionEntry`
na ficha.

**E existe um segundo universo** ([D-57](DECISIONS.md), P0-2): `ProcessClass`
hierárquica, `Process` e a associação N–N `material_process` deram ao Tree Stage
a **junção entre tabelas** que o manual descreve. Um terceiro tipo de estágio,
`process`, mantém os materiais que *algum* processo selecionado serve — por
pasta ou por folha, com descendentes —, e a ficha do material passou a listar os
processos compatíveis, agrupados por família. A família do processo é a raiz da
taxonomia e não uma coluna enum, e o vínculo não carrega número nenhum: um valor
sobre o par precisaria da mesma proveniência de `MaterialPropertyValue`, e
inventá-lo violaria o princípio 1.

**E o estudo passou a escolher o universo do resultado** ([D-58](DECISIONS.md),
P0-3): `material` ou `process`, com **um motor só** para os dois
(`RecordSnapshot`), o estágio `material` fechando a junção inversa, e os
documentos declarando o universo.

**E processo passou a ter atributo** ([D-59](DECISIONS.md), P0-4), o que fecha o
exercício 11 do manual. `ProcessAttributeDefinition` e `ProcessAttributeValue`
carregam o trilho de proveniência inteiro de `MaterialPropertyValue` mais os dois
tipos de valor que o modelo não cobria: **envelope de capacidade**, comparado por
**alcance** — um processo que conforma peças de 0,1 a 10 kg atende "≥ 5 kg", e o
ponto médio erraria isso —, e **discreto**, por pertinência a um vocabulário
fechado. A regra de comparação chega ao leitor: o rótulo da restrição diz "alcance
do envelope" e a folha de proveniência tem a coluna *Tipo de valor*. Com isso a
recusa de ranqueamento do D-58 foi **retirada**, não reescrita: o que se recusa
agora é atributo inexistente e atributo discreto onde se exige magnitude.

**E o gráfico passou a reprovar** ([D-60](DECISIONS.md), P1-2): um quarto tipo de
estágio, `chart`, carrega o **plano** e o que foi desenhado nele — a caixa (um
limite por eixo, em coordenadas de dados) e a linha iso-índice no nível guardado.
Nada disso é geometria: o lado favorável de um contorno é uma comparação sobre o
valor do índice, a mesma que `ChartService._draw_levels` já faz para *desenhar* a
linha, de modo que a figura e o funil concordam por construção. O que o estágio
acrescenta ao de limites é um só e é real — **um eixo pode ser uma quantidade
derivada**, e um estágio de limites nomeia slug de propriedade. **Registro que não
pode ser posto no plano não passa**, mesmo onde a caixa não limita aquele eixo, o
que torna um estágio sem caixa e sem linha um critério com sentido: "tem de ser
plotável aqui". O relatório e o laudo redesenham **o plano em que a decisão foi
desenhada**, com a região como figura — e um estudo de processos pode ter um
estágio de gráfico, mas o plano dele não é desenhado, porque não existe mapa do
universo de processos ainda.

**E a taxonomia virou registro, e o segundo universo passou a se navegar**
([D-61](DECISIONS.md), P1-3). Uma pasta era rótulo — nome, slug e pai; agora
carrega `applications` e `characteristics`, texto editorial que fica **fora do
princípio 1 por construção** (aquele princípio governa valor de propriedade, e
uma frase sobre uma família não é um), preso pela regra oposta: NULL quer dizer
"ninguém escreveu" e a tela escreve isso (D-24). `GET /api/classes/{slug}` e
`GET /api/processes/classes/{slug}` devolvem a pasta como registro — prosa,
trilha e subpastas —, com o breadcrumb saindo de `app.domain.taxonomy.lineages`,
a mesma travessia do Tree Stage. Cinco rotas novas: `/app/processos`, a **ficha
do processo** (que a API devolvia desde o P0-4 sem ninguém renderizar), a família
de processo, a família de material e a árvore no próprio catálogo. Navegar e
filtrar convivem porque são perguntas diferentes. `process_count` passou a contar
só ativos — reversão de uma decisão anterior, com o raciocínio no D-61.

A cobertura de capacidades inspiradas no EduPack subiu de ~31% para **~81%**
(26 de 32 em nível ≥ 3), e o **denominador estava errado até o P0-4**: o parágrafo
anterior dizia "30 avaliadas" e publicava ~57%, mas a tabela sempre teve 32
linhas. Por **três marcos seguidos** o percentual não se moveu, e isso disse mais
sobre a métrica do que sobre a ferramenta: o P0-4 levantou duas capacidades
(banco de processos 3→4, Limit Stage 3→4) que já estavam acima do corte. O
documento passou a publicar também o **nível médio** — **3,03**, que cruza 3 pela
primeira vez; era 2,84 depois do P2, 2,56 depois
do P1-4, 2,44 depois
do P1-3, 2,25 depois do P1-2, 2,16 depois do P0-4 e 1,3 no começo —, onde
crescimento dentro da faixa aparece. O P1-3 move duas linhas de uma vez (Browse
2→4, Registro de família 0→3), e a leitura honesta é que o salto é grande porque
caiu sobre as duas capacidades **mais atrasadas da tabela** — uma delas a única
em zero — e quase tudo que precisou já existia no backend desde o P0-2 e o P0-4.

**A faixa P1 fechou com o P1-4** (`My Records` 0→3, Browse 4→5), e a leitura dele
é o contrário da do P1-3: aquele foi apresentação sobre modelo pronto, este teve
de abrir uma fronteira que não existia. Um registro que pertence a uma pessoa
obriga toda leitura de material do sistema a saber quem está perguntando —
quatro repositórios, seis serviços, o motor, o painel, as figuras e os dois
documentos. O percentual move pouco e o trabalho por baixo foi o maior da faixa.
**O P2 fechou em seguida** ([D-63](DECISIONS.md)), movendo três linhas de uma
vez (Find Similar 0→4, Registro de referência 0→3, Tabela de comparação 2→4).
As três são um fluxo só no manual — `Datasheet → Find Similar → Comparison
Table` —, então o que destrava uma destrava as três; e o que o percentual não
mostra é que a distância entre dois materiais não existia em lugar nenhum do
sistema, e decidir **em que espaço** medi-la é escolha de método.

**O P2 restante fechou a faixa** ([D-64](DECISIONS.md)), movendo as duas últimas
linhas que estavam em **zero** (Engineering Solver 0→3, Performance Index Finder
0→3) e levando a média acima de 3. O achado do desenho é que os dois itens são
**uma derivação só** lida de dois jeitos, e a forma que isso tomou —
`massa = fator estrutural / índice`, com o índice lido do catálogo e nunca
reescrito ao lado — é a mesma recusa de duas verdades que o D-60 e o D-63 já
tinham feito nas camadas deles. O que o percentual **não** mostra: o sistema
passou a responder em quilos e metros quadrados, com a unidade **derivada** pelo
Pint e o fator estrutural à vista, o que é a diferença entre ordenar materiais e
dimensionar uma peça.

**O P3 começou pelo Part Cost Estimator, e ele destravou o objetivo custo**
([D-65](DECISIONS.md)). São duas escalas da mesma pergunta: quanto custa
**fazer** esta peça (`POST /api/custo/estimar`, quatro termos à vista porque é
como cada um anda com o lote que decide algo) e que material a faz **mais
barata** (`objective` no solver). A segunda metade é literalmente a derivação do
D-64 lida outra vez — ρ vira ρ·Cm no agrupamento material, o fator estrutural não
se mexe —, e é por isso que um caso de carga passou a nomear dois índices em vez
de carregar duas derivações.

A consequência que atravessa tudo: **dinheiro não está em sistema de unidades
nenhum.** `custo_massa` é adimensional de propósito, então a análise dimensional
devolve a dimensão da massa nas duas execuções do solver. Ela continua provando a
álgebra e deixou de nomear a resposta — daí o objetivo, a unidade ("unidade
monetária não especificada") e a razão disso serem ditos em palavras, na API e na
tela. Imprimir "R$" seria inventar dado, que é o princípio 1 de outro chapéu.

**O Eco Audit fechou a segunda linha em zero da faixa** ([D-66](DECISIONS.md)):
cinco fases (material, manufatura, transporte, uso, fim de vida) em energia e
carbono, e a resposta **não é o total** — é qual fase domina, porque é nela que
esforço de projeto muda alguma coisa. A fase de uso tem **dois modelos que não
são variantes de um**: no estático a massa da peça não aparece, então aliviar a
peça economiza *exatamente nada* ali, e escolher errado inverte a auditoria. A
fase de material é cobrada sobre a **massa comprada** (`massa / (1 − f)`, a
fatoração do D-65), que é por que a auditoria exige um processo: auditar uma peça
é auditar *fazer* a peça.

A recusa que atravessa o item: faltando o dado de qualquer fase, o pódio **e o
total** são recusados com o motivo escrito, porque a fase que ninguém calculou
pode ser a que domina e uma soma sobre quatro das cinco é uma parcela que parece
um total. É o princípio 3 aplicado a uma estatística de resumo. Aterro e
incineração ficam declarados sem energia catalogada em vez de valerem zero — um
aterro grátis faria enterrar a peça parecer a coisa mais barata que se pode fazer
com ela.

Dados novos: quatro propriedades ambientais na categoria `AMBIENTAL` (que existia
sem uso), dois atributos de processo e `TransportMode` — nem material nem
processo, e o modelo diz por quê.

**O Synthesizer fechou a terceira** ([D-67](DECISIONS.md)): compósito de dois
constituintes e espuma de um sólido, com a receita gravada e o registro declarado
sintetizado. **Um valor sintetizado não é inventado; é calculado, e a diferença é
que ele carrega a derivação** — cada valor nomeia a lei e a base dela (exata, par
de limites, empírica), e a qualidade do dado é a pior dos pais que a regra leu.
A decisão que carrega o item é que **a regra de mistura é propriedade da
propriedade, não da receita**: densidade por volume, módulo como par de limites
porque a direção não está catalogada, grandezas por massa por fração mássica
(o que exige as duas densidades), temperatura de serviço pelo mínimo. E
**resistência de compósito não tem regra nenhuma**, porque quem a controla é a
interface — enquanto uma espuma, sendo o mesmo material com vazios, tem: a
diferença não está na fórmula, está no que se sabe. Um sintetizado é sempre
registro **próprio**, por `CheckConstraint`.

**Os Sandwich Panels fecharam a faixa P3** ([D-68](DECISIONS.md)): duas faces
sobre um núcleo, como terceiro tipo do Synthesizer. Densidade e grandezas por
massa saem pelas **mesmas regras do compósito** — massa é massa, o arranjo não a
move —, e o que o painel acrescenta é uma regra só: o **módulo de flexão
equivalente**. Ela não é mistura nenhuma, e isso é verificável em vez de
afirmado: nas mesmas frações volumétricas `E*` fica **2,7× acima do limite de
Voigt**, que é o teto de qualquer regra das misturas. Duas degenerescências
conferem a fórmula inteira (sem núcleo devolve `Ef`, sem faces `Ec`), e **só a
razão t/c decide** — escala self-similar não move nem `ρ*` nem `E*`, que é o que
torna legítimo plotar o painel ao lado de sólidos.

A recusa que o item carrega: **resistência é competição entre modos de falha, e
o mínimo sobre um subconjunto é um limite superior.** Escoamento da face é
calculável; cisalhamento do núcleo e enrugamento da face pedem dados que o
catálogo não tem. O painel não declara resistência, com o motivo escrito — a
recusa do D-66 aplicada a modo de falha em vez de a fase.

**O Battery Designer fechou a última linha em zero** ([D-69](DECISIONS.md)), e
o que decidiu o desenho dele foi uma pergunta só: *160 Wh/kg é argumento ou é
dado?* A contagem em série e em paralelo, os fatores de empacotamento e o custo
nivelado por ciclo são **álgebra** — moram em código, como as sete derivações do
D-64. A energia específica de uma química **não**: é medida sobre uma substância
real, e escrevê-la num literal Python seria a violação do princípio 1 que a
ferramenta inteira existe para não cometer. Daí `BatteryChemistry`: tabela
própria e semeada, na forma que o D-66 já aceitou para `TransportMode`, com
**cada linha nomeando a sua `Source`** (M1) e a sua citação própria — as nove não
saíram do mesmo lugar. Não vai em `Material` porque energia específica é
propriedade que nenhum outro registro pode ter: ficaria em ~0% de cobertura no
painel e subiria ao topo do ranking de lacunas, reportando como o maior buraco
do catálogo algo que não é buraco — o mesmo argumento pelo qual o D-68 recusou um
slug para o módulo de flexão.

Três regras acompanham. **Segurança térmica é rótulo ordinal, nunca número** (uma
escala numérica de "segurança" seria magnitude que as fontes não afirmaram). **A
moeda é dita em palavras**: os custos estão em dólares, que é a moeda em que a
literatura de custo de célula cota, e toda superfície diz isso — a regra do D-65
nunca foi "não imprima moeda", foi não *inferir* moeda de um símbolo. E **o
arquétipo carrega o requisito, não a premissa de oficina**: os três fatores de
empacotamento são entrada com valor visível, como a condição de apoio do D-64.

O módulo chegou por uma branch escrita fora da sessão (PR #56), com as nove
químicas num dicionário de código. A reconciliação foi exatamente mover esse
dicionário para o catálogo sem mexer numa vírgula da álgebra — e não trouxe as
122 exclusões de `Cérebro/`, o `submeter_pr.bat` nem a segunda implementação de
painel sanduíche que vinha junto.

**A unidade de leitura fechou a última linha** ([D-70](DECISIONS.md)), e o
desenho inteiro sai de uma assimetria: **ler não é guardar**. `to_canonical`
roda uma vez, quando um número entra, e devolve valor *mais trilha*;
`from_canonical` roda toda vez que alguém olha, e devolve só o número — ler não
cria fato nenhum sobre o material, e emitir uma trilha ali poria passos de
leitura num campo que promete descrever origem.

Duas coisas o dado impôs, as duas contra a hipótese inicial. **A unidade de
leitura é propriedade da propriedade, não da dimensão**: módulo, escoamento e
tração compartilham `[mass]/[length]/[time]**2` e se leem em GPa, MPa e MPa, e
mapear por dimensão daria "210000 MPa" ao lado de "250 MPa". E **a leitura é
acrescentada, nunca substitui**: `value_scalar` guarda o que a fonte disse, na
unidade dela, então os campos `display_*` saem ao lado e quem audita continua
vendo os dois. Um documento exportado carrega as **três** unidades de propósito
— a de leitura no cabeçalho, a canônica na folha de proveniência, a exata no
método de conversão.

A escolha do leitor vive na **URL** (D-63: senão a mesma URL desenharia duas
tabelas), e três coisas ela não toca: o avaliador de índices, a diferença
percentual (computada sobre o canônico, porque `is_ratio_scale` pergunta à
canônica — `temp_max_servico` lida em °C tornaria "o dobro da temperatura" uma
afirmação falsa) e a aritmética de uma incerteza, que é **diferença**: ±5 K
lidos em °C são ±5 °C, não ±268,15. No mapa converte-se **no fim**, porque toda
saída geométrica é um par de coordenadas — assim o fecho, a elipse, a linha de
índice e a comparação do Chart Stage continuam em canônico, e o D-60 fica de pé.
E uma unidade que não é puro fator de escala **não entra num mapa**, com a razão
escrita: `log(x − 273,15)` não é `log x` deslocado.

A matriz vai a **32 de 32 (100%)**, com nível médio **3,59**. **Nenhuma linha
fica abaixo de 3** — mas a métrica para de medir no 3, e toda linha continua
carregando a sua lista de "faltam". O número diz que nenhuma capacidade do
modelo funcional está ausente ou pela metade, não que cada uma esteja no seu
teto.

**Cadernos, fase 3 — fontes externas** ([D-97](DECISIONS.md)). O aluno traz
para um caderno o link de um site, um vídeo do YouTube (com a transcrição
colada) e resultados da pesquisa de artigos (OpenAlex), verbetes (Wikipédia) e
páginas da web (*grounding* do Gemini). Todo endereço escrito pelo aluno passa
por um portão só, `app/integrations/safe_fetch.py` (lista de bloqueio
explícita, IP fixado, cada redirecionamento conferido de novo). A cota diária
conta o que sai do servidor, falha e consulta ao DNS inclusive, e a origem e a
licença de cada fonte viajam até a citação e as exportações do Estúdio. Custo
zero: OpenAlex e web vêm desligadas até haver uma chave gratuita.

**Cadernos, fase 4 — o Estúdio visual e sonoro** ([D-98](DECISIONS.md)). Os
últimos quatro ladrilhos do Estúdio acenderam: **resumo em áudio** (dois
apresentadores, quatro formatos), **resumo em vídeo** (slides e narração numa
chamada só), **apresentação de slides** e **infográfico** (paisagem, retrato ou
quadrado). A voz é a do navegador (`speechSynthesis`), uma frase por vez — custo
zero, e por isso sem MP3 nem MP4: baixa-se o roteiro em DOCX/TXT e o deck em
PPTX, com a narração ou as notas nas notas do apresentador. O item conferido é a
fala, o slide inteiro e a cena inteira; o dado em destaque do infográfico segue
numa regra mais estrita que a do chat (sem a isenção de inteiros até 100, sem as
palavras do aluno, e com a unidade escrita no trecho, comparada com maiúsculas),
e a manchete — título e subtítulo do pôster, capa do deck e do vídeo — também.
Nenhum texto é partido dentro de um número, nem na quebra de linha nem no teto
de tamanho da leitura. O layout do infográfico é calculado no backend e
desenhado igual na tela e no SVG, marcas `[n]` e título renomeado incluídos; o PNG é rasterizado no navegador e o PDF dos slides é a impressão. Nenhuma
migração. A oferta de vozes pt-BR depende do aparelho do aluno, e a tela diz
quando não há.

**Cadernos — o lote de pendências das fases 3 e 4** (D-97/D-98). Nove itens da
baixa prioridade fechados num PR. No Estúdio: velocidade no resumo em vídeo, um
rasterizador só (`lib/rasterize.ts`, agora também para as figuras dos
gráficos), "Salvar como nota" que encurta numa quebra de linha sem partir
número e diz que encurtou, e as marcas `[n]` do infográfico na mesma tinta na
tela e no SVG. Nas fontes externas: o id mesclado de um artigo da OpenAlex
recusado antes da cota e da rede, a troca de provedor que limpa o resultado
anterior, a atribuição sob o excerto na citação da conversa e o extrator de HTML
que descarta texto oculto por **CSS inline** — qualquer declaração que oculta
conta, não só a última, e fonte minúscula ou tinta transparente só tiram o texto
que de fato não se lê. E as três cotas diárias passaram a ser **reservadas** por
um `UPDATE … WHERE contador < limite` atômico, com a devolução de uma geração
feita uma vez só, por quem a tira de `gerando`. A revisão final achou quatro
problemas importantes (uma declaração inválida que desfazia a ocultação,
`position: relative` fora da página, testes de corrida que passavam com o código
não atômico, e colunas visíveis descartadas sob um `font-size:0`), todos
corrigidos com teste. Uma segunda revisão achou o leitor de CSS inline sem teto
— uma página pequena que pedia gigabytes, um `var(--x,)` que dava 500 e um
escopo copiado a cada nó —, e ele ganhou orçamentos cujo excesso oculta o nó
(D-99). A terceira achou o *space toggle* (`--off: ;` com
`display:var(--off) none`) passando, porque a propriedade vazia era descartada,
e tetos que recusavam páginas com tokens de design inline no `<html>`: a vazia
passou a valer, e propriedade personalizada deixou de contar nas 64
declarações do atributo, com o escopo indo a 4096.

**Concorrência das cotas em PostgreSQL exercitada na CI** (D-97/D-99): quatro testes multithread contra PostgreSQL 16 (`test_notebook_quota_postgres.py`) validando o `UPDATE ... WHERE counter < limit` sob concorrência real (20 threads simultâneas em disputa na criação a partir do zero e na fronteira do limite, reserva e liberação concorrentes, e reserva com folga), sem estourar limites nem cair em race condition, executados na CI via contêiner de serviço PostgreSQL.

**Sessão 190 (D-233):** ficha, Admin, Cadernos e Meus registros — `source` ganha campos bibliográficos nuláveis e a ficha traz `sources` com o texto ABNT montado no backend ("Citar fonte (ABNT)", sem "s.d." nem autor inventado); `PATCH /api/classes/{id}` só com `parent_id` ("Mover para…", sem ciclo) e `PATCH /api/properties/{id}` (nome, descrição, unidade de leitura); `notebook_chunk.char_start/char_end` e a marca do trecho por posição (`?trecho=`), com a busca por palavras de recaída; "Duplicar com conversa"; arquivar e excluir registros próprios em lote (tudo ou nada, com confirmação e Desfazer); coluna própria `selection_stage.material_ids`. Uma migração (`d461fbef4da2`). Depois do merge: Deploy da API (o `release_command` roda `alembic upgrade head`).
**Sessão 192 (D-235):** Grupo D (qualidade) — o F6 virou D-232b/Sessão 189b; `lighthouserc.json` com limiares medidos (performance 0,9,
acessibilidade 0,95, boas práticas 0,9; números em `13-deploy.md`); passada escura de axe no E2E e um contraste corrigido no `/app/estilo`;
`assistente-projeto.spec.ts` espera o estado, não 5 s; `catalogue_report` em lotes e XLSX em fluxo (pico 82,4 → 33,4 MB no CSV e 93,8 → 22,0
MB no XLSX); `openpyxl`, `python-docx` e `python-pptx` sob demanda (RSS na partida 137,0 → 115,8 MB). Sem migração nem seed; depois do merge,
Deploy da API.

**Sessão 191 (D-234):** fluxos entre telas, parte 16 — `set_param` ganha `origin` e a faixa do pedido (um número que o modelo escolheu fica marcado "revise" e o painel só o aplica depois do `ConfirmDialog`; Sintetizar e a massa da Eco); a Eco ganha sugestões no A × B (`{comparison}`) e a cascata da diferença B − A por fase (total = totais auditados subtraídos); `POST /api/custo/curvas` com a curva de cada material comparado (envoltória do processo mais barato, quadro log-log comum, marcador do lote); a busca na web dos Cadernos recai no 429 para `WEB_SEARCH_FALLBACK_MODEL` e o workflow Provedor de IA grava `WEB_SEARCH_MODEL`; `POST /api/ai/interpret` removido. Sem migração. Depois do merge: Deploy da API.

**Sessão 193b (D-236b):** F8 da revisão das telas — landing com o método em três passos e capturas reais, "O que o app garante" e rodapé; Entrar e Assinatura em tela dividida (`EntryFrame`); Conta dentro do app (`/app/conta`: perfil, acesso, uso da IA de hoje, Aparência, Sair); "Barra lateral clara" na Aparência, só no tema claro; "Carregar exemplo" da Seleção espera o catálogo. Toca `apps/api` sem migração.
**Sessão 194 (D-237):** fluxos entre telas, parte 19 — CSV do catálogo em fluxo (`StreamingResponse`, lotes de 100; pico 33,3 → 13,2 MB), registro do `pint` criado no primeiro uso (`get_registry()`; RSS do boot 116,2 → 114,4 MB) e `check_property`/`check_chart` removidos dos guardrails. Sem migração nem seed; depois do merge, Deploy da API.
**Sessão 195 (D-238):** F9 da revisão das telas, a última do plano — Classes e Propriedades como tabelas editáveis (`EditableText`; nome e descrição de classe pelo `PATCH`, que nunca muda o slug nem a prosa da família), árvore que dobra, busca e filtro por categoria, criação atrás de um botão; `percent` escrito `%`. Toca `apps/api` sem migração.
**Sessão 196 (D-239):** modelo CSV do Importar — `GET /api/imports/modelo.csv` com os cabeçalhos que o mapeamento reconhece e uma linha de exemplo, que a validação recusa pelo nome; "Baixar modelo CSV" ao lado da área de envio. Toca `apps/api` sem migração.
**Sessão 197 (D-240):** resíduos da revisão das telas — a Seleção diz qual passo do funil tirou cada material reprovado e se ele estava sem o dado (`RunResultOut.eliminated`, "Reprovados, um a um" na aba Eliminados); a figura para relatório sai sempre no tema claro; a nota de um estudo salvo se edita em "Meus estudos" (`PATCH /api/selection/studies/{id}`, só a nota). Toca `apps/api` sem migração.

**Sessão 193 (D-236):** fluxos entre telas, parte 18 — `PATCH /api/sources/{id}` (curador, validado, nada inferido, auditado) e "Editar fonte" na ficha, que passa a citar também as fontes das curvas e das equivalências; arrastar uma classe para mover (HTML5, o mesmo `PATCH` do "Mover para…"; ciclo recusado e o motivo na tela); "Esvaziar o arquivo" dos cadernos (`DELETE /api/notebooks/archived?expected=N`, tudo ou nada, só do dono); E2E novos da curva Custo × Lote por material e da cascata B − A na Eco, com axe. Sem migração nem seed; depois do merge, Deploy da API.

**Sessão 192b (D-235b):** F7 da revisão das telas — Cadernos com modelos (Disciplina de Materiais, Revisão para prova, Projeto de TCC, Em branco; tabela em `app/domain/notebook_templates.py`, `GET /api/notebooks/templates`), notas do Estúdio em blocos com ordem na conta (`notebook_note.position`, migração `e575ea7c3f24`, `PUT /api/notebooks/{id}/notes/order`) e "/" para inserir (`SlashTextarea`), Estúdio monocromático e aviso do provedor como chip no cabeçalho. Toca `apps/api` **com migração**.
**Sessão 201 (D-244):** pendências do TODO, parte 4 — Administrar › Fontes (`/app/admin/fontes`: todas as fontes, só o curador edita; `PATCH /api/sources/{id}` leva também rótulo, referência e licença, rótulo não em branco nem repetido, auditado); arrastar a classe por eventos de ponteiro (mouse, caneta e dedo; "Mover para…" segue pelo teclado); o CSV do catálogo em streaming termina com `# ERRO: exportação interrompida…` e `logger.exception` quando falha no meio. Sem migração.
**Sessão 202 (D-245):** histórico de execuções do estudo salvo — tabela `selection_run` (com migração) e rotas `/api/selection/studies/{id}/runs`; nos resultados de um estudo executado de "Meus estudos", "Guardar no histórico" com nome da versão, a lista das versões e a comparação entre duas, feita no servidor sobre o que cada uma guardou.
**Sessão 203 (D-246):** pendências pequenas — a caixa "Comparar" de Processos em toda visão (galeria, lista e tabela, não só a matriz) e Alt + Shift + ← / → para trocar de passo na Seleção; a cascata da diferença A × B e a curva inteira por material já estavam na D-234. Só frontend.
**Sessão 205 (D-248):** Material 3 Expressive, parte 6 (só frontend) — molas expressivas como CSS `linear()` sob `@supports` (as 16 durações, `--m3-ease-emphasized`, `--state-disabled`), um gesto em CSS para cada ícone (72 do app e 34 do MSDS; hover, foco e toque; nada com movimento reduzido), raio de botão, botão de ícone, chip e FAB que muda no hover e ao pressionar, indicador ativo que desliza e estica (abas, trilho, gaveta, barra inferior), sobreposições com mola, troca de tela em *fade through*, seção "Movimento" em `/app/estilo`. Revê D-134/D-136; D-141 vale.
**Sessão 206 (D-249):** pendências do TODO, parte 7 — laudo (reenviar com um clique, `Reply-To` do engenheiro, anexo técnico no PowerPoint, memória do `laudo.html` 75,3 → 14,5 MB), fontes (criar, apagar a que ninguém cita e mesclar, auditadas), autoscroll ao arrastar a árvore, aviso na tela de CSV cortado, barra do Plotly a 44 px em toque, aparência na conta (`/api/me/appearance`, migração `13dda33de502`) e "Esvaziar o arquivo" em lotes de 50. Depois do merge: Deploy da API.

**Sessão 208 (D-251):** pendências do TODO, parte 9 — Eco com até quatro alternativas (cada uma contra A, com a cascata do servidor), Custo × Lote com o processo escolhido por material, proposta do assistente guardada na aba e com limite editável (origem anterior na nota), escala de propriedade ordinal editável pelo curador (`PUT /api/properties/ordinais/{slug}/escala`, auditada, recusando o nível em uso) e `python -m app.knowledge.chunk_positions` para a posição dos trechos de fontes antigas. Sem migração; depois do merge, Deploy da API.
**Sessão 209b (D-252b):** análise completa do `m3.material.io` contra o design system (inventário no doc 21) e o que faltava do M3 Expressive: os 15 estilos de tipografia enfatizada (aba ativa e assento escolhido sem empurrar os vizinhos), o menu vertical com item escolhido e a lista segmentada (visão Lista de Processos). Só frontend.

**Sessão 209 (D-252):** pendências do TODO, parte 10 — laudo: fila de reenvio por e-mail (envio que falha por motivo passageiro fica `na_fila` e é tentado de novo por uma thread da API, espera 5 min × 3ⁿ, até 5 tentativas; "Falhou após N tentativas"; "Cancelar envio"; migração `a7c3e19d5b42`) e Word/PowerPoint **da versão emitida**, lidos do HTML congelado, com a capa "Cópia editável da versão emitida N, código X"; IA: aviso discreto quando a busca por significado não veio (`retrieval_degraded` na resposta do caderno, no plano e na explicação), a sugestão da Eco conhece as alternativas C e D, `ptBR.ai` limpo dos textos do "Interpretar enunciado" e **Trafilatura** à frente do extrator de páginas dos Cadernos (sobre a página sem os nós ocultos; recaída para o embutido). Depois do merge: Deploy da API.

**Sessão 207 (D-250):** pendências do TODO, parte 8 — Painel com o catálogo por versão (`catalog_release_count`, migração `e62aba5c6884`, preenchida para as releases já importadas), várias subclasses no filtro e correlação por classe em pequenos múltiplos; no Comparar, "Do seu último estudo executado" lê a última execução guardada (D-245). Depois do merge: Deploy da API.

**Sessão 219 (D-262):** domínio oficial https://materialselect.com.br (DNS no Registro.br, segredos do Fly e cliente OAuth atualizados); o domínio antigo segue ativo por causa dos laudos. Só documentação.

**Sessão 280 (D-319):** a máquina ociosa da API é suspensa, não desligada, para o primeiro acesso ser mais rápido.

**Sessão 281 (D-320):** processo próprio: criar, duplicar, editar e excluir, com filtro de dono único no banco.

**Sessão 282 (D-321):** o Início abre mais rápido: `/api/my-records` lê só o que é do leitor, e o casco avisa que está abrindo.

**Sessão 283 (D-322):** fixados e recentes do menu acompanham a conta (`/api/me/navigation`).

**Sessão 284 (D-323):** desenho próprio das cinco famílias de materiais, na página da família e no glossário.

**Sessão 285 (D-324):** `jsdom` 29 nos testes; `npm audit` com zero achados.

**Sessão 289 (D-327):** primeiro lote do MIL-HDBK-5J transcrito: 39 chapas de alumínio e titânio. Falta importar em produção.

**Sessão 288 (D-326):** coletores de ensaios medidos (alumínio 6061-T651 e aços estruturais) e capa do MIL-HDBK-5J arquivada. Falta importar em produção.

**Sessão 287 (D-325):** animações 3D também nas fichas de extrusão, laminação, solda MIG e impressão 3D por filamento.

**Sessão 279 (D-318):** animações 3D nas fichas de fundição em areia, forjamento, injeção e torneamento.

**Sessão 278 (D-317):** os scripts de aparência saíram do `<head>`. A página não perde mais o tema na abertura.

**Sessão 277 (D-316):** SRD 144 do NIST lido e conferido com a tabela de pesos atômicos. Nada a importar.

**Sessão 276 (D-315):** ilustrações 3D no Glossário e no Sintetizar, com pausa e imagem parada para quem prefere menos movimento.
**Sessão 275 (D-314):** o Materials Project que está na Wikidata virou pacote calculado, com 293 materiais, em produção desde 27/12/2026. Pede o Deploy da API, para o filtro de cristais.
**Sessão 274 (D-313):** o nome lido pelo leitor de tela traz sempre o texto visível, como o axe-core 4.14 cobra.
**Sessão 273 (D-312):** o menu mostra o nível das ferramentas acima do escolhido, e Catálogo e Processos ficaram mais enxutos.
**Sessão 272:** `zod` 4, `katex` 0.19 e `@lhci/cli` 0.18 fecham os alertas de segurança. Sobra o `jsdom`, só nos testes.
**Sessão 271 (D-311):** Materials Project, SRD 144, MIL-HDBK-5J e CC BY-SA aprovados como fontes, ainda sem coleta. Glossário e notas de família revisados. Arquivos CAE lidos por programas abertos, sem solver. Sem migração. Pede o Deploy da API.
**Sessão 270 (D-310):** o app segue o jeito do Databricks: menu claro com "Novo" no topo, um só azul, Início com uma caixa e uma lista com abas, Catálogo com as famílias em árvore ao lado da tabela, e tabelas compactas. Sem migração. Pede o Deploy da API.
**Sessão 269:** o JARVIS está em produção desde 26/12/2026: 1881 cristais 3D e 1103 cristais 2D, com 15301 valores e 7914 composições. O e-mail digitado em Administração do banco deixa de aparecer no log público do GitHub. Sem migração e sem Deploy da API.
**Sessão 268 (D-309):** os cristais calculados do JARVIS ficam fora de listas, mapas, seleções e painel até alguém pedir. A Wikidata está em produção desde 24/12/2026 (101 itens, 234 valores). O JARVIS ainda não foi importado. Sem migração. Pede o Deploy da API.
**Sessão 267 (D-308):** os dados abertos do JARVIS e da Wikidata podem entrar ao lado da demonstração.
**Sessão 266 (D-306, D-307):** a falha da IA mostra uma frase para quem lê, e o detalhe do provedor vai só para o log. O app se chama "MaterialSelect", sem "AI". Sem migração. Pede o Deploy da API.
**Sessão 265 (D-305):** coletores do JARVIS-DFT e da Wikidata (pacotes prontos, importação do autor), CAE por temperatura para Nastran e LS-DYNA, XML do Workbench, busca em % atômica, Word e PowerPoint do laudo de projeto emitido. Sem migração. Pede o Deploy da API.
**Sessão 264 (D-304):** laudo do projeto emitido e versionado, com código, envio e PDF assinado. Migração `d304c5d6e7f8`, aditiva. Pede o Deploy da API.
**Sessão 263 (D-303):** comparação guardada com nome no Comparar, na conta. Sem migração. Pede o Deploy da API.
**Sessão 262 (D-302):** qualidade de dado "Calculado", para valores que a fonte publicou como simulação. Sem migração. Pede o Deploy da API.
**Sessão 261 (D-103, C0):** licenças da Wikidata e do JARVIS-DFT 3D e 2D lidas, arquivadas e aprovadas pelo autor. Só documentação.
**Sessão 260 (D-301):** checagem de sessão ou de assinatura que falha mostra o erro, em vez de recomeçar sem parar. Só frontend.
**Sessão 259 (D-300):** Mapas responde ao clique na hora: a figura só é redesenhada quando muda, e um render depois do controle. Só frontend.
**Sessão 258 (D-299):** fonte por linha em designações e curvas, cartão CAE por temperatura, % atômica e leitura de curva em arquivo, versões com designações e suplementares, "Ordenar por" em Cadernos e Meus registros. Pede o Deploy da API.

**Sessão 257 (D-298):** Oficina: ordem, anotações e esquema das peças, projeto levado ao Eco e ao Custo, ambiente na conta, propriedades no envelope e gavetas em Processos. Pede o Deploy da API, com migração.

**Sessão 256 (D-297):** os textos que a API manda (regras de busca e de versões, notas do Sintetizador e das famílias) passaram pelo guia de voz. Pede o Deploy da API.

**Sessão 255 (D-296):** os textos dentro dos blocos que abrem com um clique passaram pelo guia de voz; os que vêm do servidor ficam. Só frontend.

**Sessão 254 (D-295):** o nível do Mapas diz que só muda as opções de eixo e avisa o eixo acima dele; o aviso de rascunho espera o exemplo ser desfeito. Só frontend.

**Sessão 253 (D-294):** os textos que ficaram escritos depois da D-272 foram para o "i" ou encolheram. Só frontend.

**Sessão 252 (D-293):** a rodada 2 do teste de usabilidade pronta para aplicar (etapa 9 do plano de UX). Só documentação.

**Sessão 251 (D-292):** a seta "melhor para cá" no mapa, calculada pela API. Etapa 4 do plano de UX fechada.

**Sessão 250 (D-291):** última onda da A6, as mensagens do Estúdio, da IA e das fontes externas. A6 fechada.

**Sessão 249 (D-290):** quinta onda da A6, as mensagens de erro de curvas, composição e busca por campo.

**Sessão 248 (D-289):** quarta onda da A6, as mensagens de erro de materiais, propriedades, classes e bandeja.

**Sessão 247 (D-288):** terceira onda da A6, as mensagens de erro dos dois importadores (Importar dados e catálogo oficial).

**Sessão 246 (D-287):** segunda onda da A6, as mensagens de erro da Seleção no guia de voz.

**Sessão 245 (D-286):** primeira onda da A6. Os arquivos exportados (laudo, relatório, Estúdio, cartão CAE) seguem o guia de voz, menos cabeçalhos e frases sobre ausência. As mensagens de erro da API vêm nas próximas ondas.

**Sessão 244 (D-285):** estado em vez de aviso (A4). Frases que repetiam "nunca vira zero" onde a tela já mostra a ausência ficaram mais curtas, e três campos levam a unidade dentro deles. Só frontend.

**Sessão 242 (D-283):** o catálogo chega com a página de materiais do endereço no HTML (fim da C2). A leitura do endereço vive em `app/app/catalogo/question.ts` e `lib/urlCodecs.ts`, usados pelo servidor e pela tela. Só frontend.

**Sessão 243 (D-284):** A máquina da API no Fly desliga ociosa e liga na próxima requisição (`min_machines_running = 0`), para cortar custo; a primeira requisição leva alguns segundos. A defesa do TCC já aconteceu e o app está em manutenção; para uma apresentação futura, abrir o site 1–2 min antes ou voltar `min_machines_running = 1` (`docs/13-deploy.md`). Sem código de app.

**Sessão 241 (D-282):** Glossário, ficha de material, Processos e ficha de processo chegam com o conteúdo no HTML, e o casco do app (sessão, assinatura, registros, bandeja) chega pronto em toda tela; `e2e/hidratacao.spec.ts` guarda que nenhuma tela desencontra do HTML do servidor (etapa 7 do plano de UX, C2). Peça única em `lib/server/prefetch.tsx`; falha ou demora fazem a tela perguntar no navegador como antes. Só frontend.

**Sessão 240 (D-281):** React 19.3 (etapa 7 do plano de UX, C6), com uma cópia só do React na árvore e uma correção de tipo no `ExpressionBuilder`. Nada muda na tela. Só frontend.

**Sessão 239 (D-280):** rapidez, etapa 6 do plano de UX: bandeja e estrela respondem no toque e desfazem com aviso se o servidor recusar (C4); o resultado da Seleção pré-carrega as listas da tela de Mapas (C7); classificação e eliminados em partes de 100 (C5); catálogo e família mantêm a página anterior esmaecida e ocupada enquanto a próxima chega (C3). Só frontend.

**Sessão 238 (D-279):** medição de uso real, etapa 5 do plano de UX: `usage_event` sem quem (Web Vitals por tela, "i" lidos e "Conseguiu o que queria?" no fim da Seleção), `POST /api/usage/events` pública e estreita, resumo e limpeza no `admin-banco.yml`. Toca `apps/api` com migração (`d279b4c2e8a1`): **Deploy da API** depois do merge.

**Sessão 237 (D-278):** no resultado da Seleção, a faixa "Próximos passos" leva ao mapa, ao Dimensionar, ao Custo, ao Eco e ao laudo, e marca o passo aberto neste aparelho.

**Sessão 236 (D-277):** nos Mapas, a figura vem antes da busca e, no celular, as ferramentas da figura ficam em uma linha; a área visível do gráfico dobrou em 390×844.

**Sessão 235 (D-276):** a Seleção começa pelo campo: num estudo intocado, resumo, notas e barra de progresso só aparecem depois da primeira resposta.

**Sessão 234 (D-275):** etapa 2 do plano de UX. No Início, arrumar os blocos fica atrás de "Personalizar" e bloco vazio some; "Novo" vira menu no cabeçalho (a bolinha fica sozinha no canto); o guia fecha quando concluído. No menu, os destinos vêm antes de Fixados, Favoritos e Recentes; nada foi escondido.

**Sessão 233 (D-273, D-274):** tema Claro com página branca (o quadro se separa por borda e sombra, não mais pelo bege da D-90) e todos os textos da tela reescritos pelo guia de voz (`docs/23-guia-de-voz.md`): 736 textos, 5% menos palavras, sem "servidor", "canônico" nem travessão; `lib/voz.test.ts` guarda a regra. O merge pede **Deploy da API** por causa de `laudo_theme.py`.

**Sessão 232 (D-272):** menos texto na tela e bolinha livre nas bordas. A explicação de título, seção e campo vai para um "i" (`InfoTip`: ponteiro, foco ou toque; o texto segue no documento); `info` é explicação e `description` é dado nos cabeçalhos; nos campos, `hint` é o "i" e `note` é a linha escrita (unidade, origem, motivo). Erro, aviso, estado vazio, selo de demonstração, "Sugestão da IA, revise" e legenda de figura continuam escritos. A bolinha guarda `{ side, y }` e para em qualquer altura da borda esquerda ou direita. Só frontend: nada a implantar.

**Sessão 231 (D-266):** o agente de conversa ligado em produção (`AGENT_ENABLED=true` no Fly, 11/12/2026), com `semear_referencia` e a primeira exportação cifrada de curadoria rodadas; o servidor de E2E liga a bolinha como a produção, e `e2e/agente.spec.ts` cobre a CUJ 1 no navegador, a entrega do Início, pergunta de exemplo, ajuste pronto e o canto pelo teclado. Só testes e documentos: nada a implantar.

**Sessão 230 (D-271):** a D-269 repetida do Bloco 7 vira D-271; só texto.

**Sessão 229 (D-271, Bloco 7):** índices novos (placa por resistência, mola, eixo em torção, vaso de pressão e térmicos), três casos de carga com esquema no Solver, 19 formulações na galeria e cinco mapas prontos novos. Toca `apps/api` sem migração: **Deploy da API** e `semear_referencia` depois do merge.

**Sessão 228 (D-268, Bloco 6):** o registro dos pedidos que o agente não entendeu, em `agent_request` sem `user_id` nem conversa, com prazo (`AGENT_LOG_RETENTION_DAYS`, 180), limpeza e exportação cifrada pelo `admin-banco.yml`, e a linha fixa do painel que diz o que é guardado. Toca `apps/api` com migração: **Deploy da API** depois do merge; segredo `AGENT_EXPORT_PASSPHRASE` antes de exportar.

**Sessão 227 (D-267, Bloco 5):** os casos de carga alcançáveis pelo texto: cada caso de `load_cases.py` tem palavras e um exemplo, e `study_templates.py` gera uma formulação por caso (12 na galeria; a viga e o painel da D-210 mantêm o slug). Empate entre índices diferentes vira a pergunta "qual destes casos?" nas regras, nunca uma escolha pela ordem. Toca `apps/api`: **Deploy da API** depois do merge.

**Sessão 226 (D-266, Bloco 4):** a bolinha e o painel de conversa no frontend (`components/agent/`): montados uma vez no layout, só com `agent_enabled`; arrasto por ponteiro e setas até o canto mais próximo (guardado no aparelho); painel em `SidePeek` com exemplos, plano em `PlanView`, ajustes prontos, "Não é isso" e "Sugerir para esta tela"; uma chamada por vez, cancelável, com duas novas tentativas no 503 (`Retry-After`); conversa em `sessionStorage`. O `AISuggestPanel` registra a tela na bolinha e some com ela ligada; o Início manda o pedido para ela. `AGENT_ENABLED` segue `false`. Só frontend: nada a implantar na API.

**Sessão 225 (D-266):** a rota do agente de conversa, `POST /api/ai/agent/turn` (Bloco 3) — o gesto escolhe o caminho (texto vira plano, ajuste roda de novo, ferramenta sem texto vira sugestões); as regras respondem primeiro (`confident_rule_plan`: uma formulação sem empate e todo número com unidade virado limite), o modelo só quando elas não respondem ou com "Não é isso"; aviso que separa a cota do minuto, a do dia da turma e a do aluno; quatro ajustes prontos puros (`agent_adjustments.py`, `class_slugs` no plano); a fila só segura a seleção. `AGENT_ENABLED` (padrão `false`) e o teste de carga `scripts/agent_load_test.py`. Sem migração; **pede Deploy da API**.

**Sessão 224 (D-270):** Dimensionar recebe a bandeja — `SolveRequest.material_ids` (opcional, até 200, pelo filtro de visibilidade), `TrayStrip` e soltura na tela, lista em `?materiais=` — e o resultado da seleção abre Dimensionar, Custo e Eco já preenchidos (`lib/studyLinks.ts`: candidatos na ordem do ranking; em Dimensionar, o índice do estudo escolhe o caso de carga e o objetivo). Sem migração; **pede Deploy da API**.

**Sessão 223 (D-269):** as correções do teste de usabilidade do TCC (Bloco 2 do agente de conversa) — a linha de índice diz de que lado ficam os melhores (`IndexLine.better_side`, cálculo do servidor) e o mapa aberto de um estudo já a traz; busca de material no mapa; a ficha do candidato abre ao lado do resultado; "Exportar ▾" no resultado; erro com próximo passo; candidatos para a bandeja; guia de primeiros passos reabrível. Sem migração; **pede Deploy da API**. Dimensionar com a bandeja veio na D-270.

**Sessão 222 (D-265):** o selo "Dado de demonstração" volta à tela — `includes_demo`, calculado no servidor por `app/domain/demo_flag.py` a partir do `is_demo` dos materiais e das fontes usados, na ficha e na listagem, no resultado da seleção, no mapa e no plano do assistente; `DemoDataBadge` o mostra. Exportações sem aviso (D-138). Sem migração; **pede Deploy da API**.

**Sessão 221 (D-264):** tabelas de resultado mais leves — `DetailRow` mostra as colunas da resposta e guarda o resto em "Detalhes", por linha: Custo (7 → 4 colunas, a primeira linha já aberta), Dimensionar (6 → 5) e Baterias (8 → 5); nada sai da página. O laudo do projeto perde a caixa de avisos do topo (pedido do autor). Sem migração; **pede Deploy da API**.

**Sessão 220 (D-263):** o laudo do projeto — `GET /api/exports/projetos/{id}/laudo.{fmt}` (HTML, XLSX, CSV, DOCX) dispõe o projeto e o ensaio como um `Report`, sem calcular nada; figura ausente sai com o motivo, total recusado como "sem total" com a soma parcial dita à parte; não é guardado nem é o laudo emitido de um estudo. Na barra lateral, Projetos e Cadernos fecham o grupo "Estudar". Sem migração; **pede Deploy da API**.

**Sessão 218 (D-261):** o ensaio com caso de carga — a peça declara um caso do Dimensionar (`load_case_key`, `load_case_inputs`; migração `ba2af8a23955`) e o ensaio compara a massa informada com a massa mínima que o solver calcula para o material (`SolverService.required_mass`, `judge_load`); número ausente é "Sem dado". Na peça, `PartLoadCase`. **Pede Deploy da API** (migração).

**Sessão 217 (D-260):** o ensaio, camada 5 da Oficina (primeira parte) — `GET /api/assemblies/{id}/trial` confere o material de cada peça contra os requisitos do estudo ligado a ela, julgado pelo motor da Seleção (Passa, Não passa, Sem dado; ausência nunca aprova); o projeto só é "Solucionado" com todas as peças passando; nada é guardado. Na página do projeto, a seção "Ensaio" (`ProjectTrial`). Sem migração; **pede Deploy da API**.

**Sessão 216 (D-259):** a bancada, camada 4 da Oficina — a faixa "Da bandeja" (`TrayStrip`) em Mapas (destaca), Comparar (acrescenta), Custo (estima ou compara) e Eco (componente ou material de uma alternativa), com soltar (`useTrayDrop`) e o mesmo gesto em botão; no painel, o menu do material leva às quatro telas. Só muda a pergunta; a resposta é do servidor. Só frontend.

**Sessão 215 (D-258):** a bandeja, camada 3 da Oficina — `tray_item` na conta (um alvo entre material, processo e calculadora; compartimentos Materiais, Fixações e Ferramentas; migração `0ad472526206`), `/api/tray`; botão no topo com painel lateral (`components/tray/`), arrastar com HTML5 nativo e o comando "Levar para a bandeja" sempre ao lado (envelope, cartão, linha de Processos, fichas, barra dos marcados); na página do projeto, a faixa "Da bandeja" solta o material na peça, e o menu da peça faz o mesmo. Marcador, nunca número. **Pede Deploy da API** (migração).

**Sessão 214 (D-257):** projeto com peças, a camada 2 da Oficina — `Assembly`/`AssemblyPart` (na tela "Projeto"; `Project` continua sendo o contêiner do usuário), migração `bcea4470c5b0`, `/api/assemblies`; cada peça tem nome, papel, quantidade, massa de cada uma, material e estudo, os três últimos opcionais; a soma é só da fase de material (massa, custo do material, energia incorporada, CO₂), calculada em `app/calculations/assembly.py` a cada leitura, com a ausência dita em palavras e o total **recusado** quando falta dado em qualquer peça (soma parcial nomeada como parcial). Telas `/app/projetos` e `/app/projetos/[id]`. **Pede Deploy da API** (migração).

**Sessão 213 (D-256):** ambiente "Oficina", camada 1 (só frontend) — "Ambiente" em Aparência (Engenharia | Oficina, no aparelho, `lib/ambience.ts`); bancada, papel, papel milimetrado e aço como texturas SVG do navegador sob `[data-ambience="oficina"]`, com o contraste medido no token (`ambience.test.ts`); seis objetos no trilho (`NavIcon`); Catálogo como arquivo de gavetas (`FileCabinet`: gaveta = disclosure, envelopes da mesma busca do servidor, subfamílias como divisórias). Rumo e roteiro (projeto com peças, bandeja, bancada, ensaio) em `22-oficina.md`.

**Sessão 211 (D-254):** pendências do TODO, parte 11 (só frontend) — `useTableSort` (a D-131 era só do catálogo) ordena pelo cabeçalho Fontes, Processos em Tabela e o histórico do Importar (só rótulo e contagem; o ausente fica por último, nunca como 0); os cartões do catálogo e a Galeria ganham a caixa e a barra de selecionados (`SelectionBar`, uma só) no celular; o cartão de família de Processos com mais de 12 itens agrupa por subfamília em seções que dobram; todo controle que desbota usa `--state-disabled` (teste de varredura); `plotly.js` 4.3.0 fecha o `maplibre-gl` crítico (fora de todos os chunks) e `next` 16.4.6 o crítico do Next; o roxo `#6750A4` conferido (já histórico) e a cor de hoje no doc 21; TODO sem as entradas já feitas. Sem migração, sem seed, sem `apps/api`.

**Sessão 189 (D-232):** fluxos entre telas — a Seleção recebe uma lista de materiais (sexto tipo de estágio, `list`, só em estudo de materiais, 1 a 200 ids, `?materiais=` no endereço e no rascunho; guardado sem migração na coluna JSON `material_class_slugs`; fora do arquivo de estudo); o laço do Mapa, os candidatos do Dimensionar e a seleção do Catálogo (que agora atravessa páginas, `?sel=`) abrem a Seleção; o Comparar vazio ganha "top do último estudo" (executa o salvo mais recente) e o "Último mapa" do Início reabre o endereço inteiro. Depois do merge: Deploy da API; sem migração nem seed.

**Sessão 188 (D-231):** memória da API em produção — depois de quatro mortes por falta de memória (exit 137), VM de 1 GB, proxy do Fly com concorrência 5/8 e portão `HEAVY_REQUEST_CONCURRENCY` (2) nas rotas pesadas (503 com `Retry-After`); seleção, gráficos, calculadoras e catálogo deixam de montar um objeto ORM por valor (pico por requisição de 134–166 MB para 0,5–11 MB com o catálogo demo de 678 materiais; 10 clientes simultâneos, RSS de 1454 para 211 MB); `MALLOC_ARENA_MAX=2`; `test_memory_per_request.py` guarda o teto. Numeração: o painel "Sugestão da IA" das oito telas virou D-230b/Sessão 187b (os pares clássicos ficam com D-230/187).

**Sessão 187 (D-230):** os "Pares clássicos" do Comparar acham o material certo — termo como palavra inteira, lado restrito à classe (aço em Metais, PP em Polímeros, vidro em Cerâmicas) e nome que começa pelo termo antes do que só o menciona; "aço" deixou de achar a argamassa "Traço 1:3", "titânio" o aço estabilizado ao titânio e "PP" o compósito de cânhamo. Só frontend.

**Sessão 181 (D-224):** assistente de projeto com IA, etapa A (backend) — `POST /api/ai/plan` transforma um pedido em linguagem comum em partes de projeto com limites de origem declarada (texto do usuário, cenário da tabela curada `use_scenarios.py` com fonte, ou sugestão da IA conferida contra o catálogo e nunca aplicada sem confirmação) e os primeiros materiais pela seleção determinística; `POST /api/ai/plan/run` roda de novo com as escolhas; nunca vazio (regras locais quando o modelo falha); contexto sem `list_materials`, embedding com orçamento de 2 s, chamada do plano mais curta e cache do mesmo pedido sem gastar cota. A interface é a etapa B.

**Sessão 182 (D-225):** assistente de projeto com IA, etapa B (interface) — o `HomeComposer` do Início é o "Assistente de projeto" (`/ai/plan`, fases da espera, cartão de proposta com as partes, chip de origem em cada número, sugestão da IA desmarcada até confirmar, "Abrir na Seleção" pelo rascunho do D-139, "Comparar", "Ajustar"); o painel da Seleção usa o mesmo plano com `mode: "single"`, interpreta ao digitar (1,5 s, 15 caracteres, `AbortController`) e aplica ao estudo só no clique; o princípio 2 revisado entrou em `CLAUDE.md`, `docs/CLAUDE.md` e `.claude/rules/backend-ai-exporters.md`.

**Sessão 180 (D-223):** segurança e desempenho da API — token de sessão guardado como SHA-256, com as sessões antigas convertidas no primeiro uso (sem migração); limite por minuto em memória (login, IA, exportações, escritas dos Cadernos; 429 com `Retry-After`); `/docs` só fora de produção; `GET /api/health/db` à parte; `ETag` e `Cache-Control: private` nas listas estáticas, com `staleTime` de 5 min e sem `retry` em 4xx no front; criação e troca de valores sem N+1; deploy da API só com a CI verde na `main`.

**Sessão 179 (D-222):** Importar com erro por célula, Admin com validação, Início que retoma o trabalho, Entrar e Assinatura sem promessa.

**Sessão 189b (D-232b):** F6 da revisão das telas — Início em blocos móveis e ocultáveis com a arrumação na conta (`LayoutBlocks`, escopo `inicio` do `saved_view`, só layout), bloco vazio dito numa linha, "Favoritos" na barra lateral (registros com estrela, da conta), "Meus registros" com visões em `?visao=` e as portas "Novo material"/"Sintetizar" no vazio, sugestões do composer em linha no celular. Toca `apps/api` sem migração.

**Sessão 178 (D-221):** F5 da revisão das telas — Estudar: a Seleção é um documento (`PageDoc` com o nome do estudo como título vivo e função, objetivo, limites e variáveis como propriedades que levam ao passo), "Meus estudos" num `SidePeek`, `Stepper compact` no celular e estágios com `useReorder`; os Mapas têm um inspetor de seções que dobram (folha inferior padrão abaixo de `lg`), a legenda acima do desenho, arrastar que navega no toque e mapas salvos como visões fixáveis no Início (`lib/pinnedMaps.ts`, no aparelho, `?grafico=`); o Comparar oferece pares clássicos achados no catálogo pelo nome e uma barra de materiais e propriedades em chips. Só frontend. A F4 foi renumerada de D-218 para D-220 (a D-218 é a dos Cadernos; a D-219, a do #243).

**Sessão 177 (D-220):** F4 da revisão das telas por cima da D-216 — bancadas ao vivo: `useLiveResult`, unidade no campo, `InlineTable` no Eco, exemplo declarado por variável de projeto (aplicado só com o clique); Dimensionar, Custo, Eco e Sintetizar sem botão de calcular, Sintetizar com desenhos; backend 5538, frontend 1945. Depois do merge: **Deploy da API**.
**Sessão 172 (D-215):** F3 da revisão das telas por cima da ficha da D-214 — `UnitChip` (unidade no valor, D-70 na URL) no lugar do bloco "Ler os valores em outra unidade", sumário que marca a seção lida, cartão de propriedades empilhado no estreito, processo e famílias em `PageDoc` + `CollapsibleSection`/`SheetOutline`, novo/editar com cabeça de documento; frontend 1891; só frontend, sem migração.
**Sessão 171 (D-214):** Comparar e Ficha — `best_material_ids` e `all_equal` por propriedade no backend (`domain/spread.best_ids`), "Melhor" na tabela, "Só diferenças", `?visao=` e `?diferencas=1`, estado vazio com favoritos e vistos recentemente, radar que acima de 12 materiais sugere outra visão, `ComparisonFigures.tsx` dividido em `charts/figures/*`; ficha com uma ação primária e "⋯", resumo e sumário, seções longas dobradas e montadas só ao abrir, gráfico sob demanda; backend 5501 (+3), frontend 1886 (+43), +2 E2E; sem migração. Depois do merge: **Deploy da API**.
**Sessão 170 (D-213):** Mapas — página em painéis (eixos e universo com os mapas clássicos, personalização sempre aberta no largo, seleção), mapa inteiro, seleção e linha móvel na URL, caixa/laço/teclado que vira filtro (Comparar, só estes no mapa, Seleção), `POST /api/charts/index-line` e `GET /api/charts/presets`, lista acessível dos pontos e figura para relatório; backend 5498 (+24), frontend 1843 (+21), +1 E2E; sem migração. Depois do merge: **Deploy da API**.
**Sessão 169 (D-212):** padrões de página — `PageHeader` com secundárias, "⋯" e um `primary` por último (e a trilha dentro), `ParamsResultLayout` nas cinco calculadoras, `useUrlState` com o estado de Baterias, Dimensionar, Sintetizar, Custo e a escala do Painel na URL, skeletons por tipo, `StatTile` e `formatTyped` únicos e `lib/msds/msds.tsx` em 45 arquivos; só frontend, sem migração.
**Sessão 166 (D-209):** F2 da revisão das telas — visões salvas na conta (`saved_view`, migração `4947c5b5057d`, `/api/saved-views`); Catálogo e Processos como bases com `FilterBar` e abas Tabela/Galeria/Lista (D-50 revogada em parte); Painel com filtros em chips e blocos móveis com layout na conta; Glossário como wiki com índice e verbete ao lado (54 394 → 7 382 px no celular); backend 5430 (+7), frontend 1735. Depois do merge: **Deploy da API**.
**Sessão 164 (D-207):** shell e navegação — `GET /api/search` leve e por relevância (acento ignorado; "aço" acha os aços antes de "Traço"), paleta de comandos com ações e debounce, "?" com as teclas da paleta, menu com grupos recolhíveis, Fixados e Recentes (`localStorage` com `try/catch`), título da aba por página e migalhas no material e no caderno; backend 5433 (+18), frontend 1714 (+27), +1 E2E; sem migração. Depois do merge: **Deploy da API**.
**Sessão 163 (D-206):** F1 da revisão das telas — alvo de toque de 44 px como token, `text-xs`/`text-sm` como papéis, hover em véu, e oito peças novas (`Block`/`useReorder`, `FilterBar`, `PropertyList`, `PageDoc`, `EmptyState` com modelos, `SidePeek`, `Workbench`, barra do topo no celular) na vitrine; frontend 1706 (+19); sem backend.
**Sessão 162 (D-205):** F0 da revisão das telas — unidade de tempo em símbolo (`1/h`), custo de processo sem traço, unidade nos rótulos das baterias, ícone de enviar para cima, etapa bloqueada neutra, "Famílias" no catálogo, textos repetidos removidos, sobrescrito com o grupo da barra derivado da rota, índice em KaTeX em Dimensionar, unidade legível em Propriedades, "Ctrl K" fora do toque; backend 5415 (+4), frontend 1687 (+5); sem migração. Depois do merge: **Deploy da API**.
**Sessão 159 (D-202):** pequenos acertos de UI — rótulos da barra inferior em 12 px, token `--rail-eyebrow` (7,1:1) nos rótulos de seção, menu lateral compacto que cabe em 1280x800 e gaveta que rola só a lista, `/app/estilo` só para o curador em produção, resultados sem executar sem contradição nem truncamento, `<main>` em `/entrar` e `/assinatura`, chaves únicas no catálogo, vitrine `Landing.tsx` removida; frontend 1666 testes, sem backend, migração nem seed.
**Sessão 156 (D-199):** service worker honesto — `/offline.html` só quando `navigator.onLine === false`; online, o erro real do navegador; falha de cache na instalação não quebra o registro; cache `msai-offline-v3`; frontend 1635 (+3); sem backend nem migração.

**Sessão 157 (D-200):** erros humanos e com saída — `describeApiError` único para rede/401/403/404/409/422/429/5xx, `ErrorState` com `error` e "Tentar de novo", `error.tsx`/`not-found.tsx` na raiz, `AuthGate` mantém o menu e mostra "Redirecionando…", 404 distinto de falha em família e ficha; frontend 1648 testes (+16); sem backend nem migração.
**Sessão 155 (D-198):** login com Google à prova de falha — o callback nunca responde 500: rollback, traceback no log e 302 para `/entrar?erro=<código>`, que a página explica; `pool_pre_ping`/`pool_recycle` contra a suspensão do Neon; uma nova tentativa para conexão recusada com o Google e para `OperationalError`; tratador global de `Exception`; backend 5411 testes (+18), frontend 1632 (+7); sem migração. Depois do merge: **Deploy da API**.
**Sessão 154 (D-197):** ficha no celular — proveniência (e todo `Popover`) em folha inferior modal abaixo de 600 px, ações da ficha numa barra flutuante; fecha o plano M3 Expressive de D-181; frontend 1625 testes (+7); sem backend.
**Sessão 153 (D-196):** Aparência (`/app/aparencia`): cor do app escolhida entre paletas já verificadas, contraste médio e alto, movimento reduzido e densidade, guardados no aparelho; frontend 1618 testes (+19); sem backend.
**Sessão 152 (D-195):** Início que começa escrevendo ("O que a peça precisa fazer?" leva o texto à função do estudo) e o FAB "Novo"; frontend 1599 testes (+11); sem backend.
**Sessão 151 (D-194):** guia do TCC (`docs/TCC_GUIA.md`) e revisão dos `.md` que ficaram falsos depois do #213 a #219; só documentação, sem teste novo (backend 5393, frontend 1588, medidos em 02/11/2026).
**Sessão 150 (D-193):** Painel rico — cinco abas (Visão geral, Propriedades, Processos, Qualidade, Minha atividade) sobre filtros globais na URL (classe, subclasse, nível, demonstração); treemap, histograma, ranking por propriedade ou índice, matriz de Spearman, processos por família, qualidade por fonte e o uso de IA do próprio leitor, tudo calculado em `dashboard_service`; CSV por aba; backend +51 (5393), frontend +8 (1588); sem migração.
**Sessão 149 (D-192):** processos — todo o leque do Ashby (144 processos demo em 20 famílias, atributos estimados) e vínculo por subclasse com lista negra; `semear_demo` remove só vínculo demo implausível; backend +35 testes (5342); sem frontend nem migração.
**Sessão 148 (D-191):** calculadora visual de índice — gramática com ln, log10, exp, pow, mín, máx, x², 1/x, π e e; LaTeX amigável gerado do AST (`/api/expressions/describe` e `/palette`); `ExpressionBuilder` (cartões, fita, teclado, arrastar nativo, KaTeX) em Seleção, Mapas, Estágio de gráfico e Comparar; o slug some da tela e da prosa do servidor; backend 5258, frontend 1580.
**Sessão 146 (D-188, D-189):** catálogo ampliado — 33 propriedades numéricas e 12 ordinais novas, com nível, verbete e valor em todos os 678 materiais demo (física amarrando as derivadas); `semear_demo` aditivo e idempotente por decisão do autor; backend +49 testes (5241 com o merge de D-187 e D-190); sem frontend nem migração.
**Sessão 147 (D-190):** telas que se adaptam — indicador de aba ancorado, mapa sem colapso ao trocar de nível (altura no CSS do wrapper, `ResizeObserver`), "Materiais semelhantes" e mais dez telas sem trilha fixa, e `larguras` medindo corte por `overflow: hidden`; frontend 1542 testes (+1, mais 3 E2E); sem backend.
**Sessão 145 (D-187):** Barras, Radar e Paralelas desenham a seleção inteira (sem teto de materiais; API 60 para 5000); frontend 1562 testes (+21), backend +1.
**Sessão 144 (D-186):** Seleção com o funil de candidatos ao lado (painel de apoio M3) e "Executar seleção ▾"; frontend 1541 testes (+5); sem backend.
**Sessão 142 (D-184):** catálogo em lista e detalhe com a ficha ao lado e a barra flutuante dos marcados; frontend 1536 testes (+5); sem backend.

**Sessão 141 (D-183):** molas expressivas do M3 como token, grupo de botões conectado, `SplitButton`, `LoadingIndicator` e `FabMenu`; frontend 1531 testes (+15); sem backend.

**Sessão 140 (D-181, D-182):** rumo do M3 Expressive decidido pelo autor e base dos layouts adaptativos (`PaneScaffold`, breakpoints M3); frontend 1516 testes (+19) e +2 E2E; sem backend.

**Contagem medida na Sessão 137 (cota de IA fora dos Cadernos, D-179):** 5130 testes de backend coletados (5124 passam e 6 pulam sem `POSTGRES_TEST_URL`; +7 em `test_ai_quota.py`); frontend sem mudança. `/ai/interpret`, `/ai/explain` e a narrativa do laudo contam no mesmo contador diário dos Cadernos, com teto `AI_DAILY_REQUESTS`; `mock` não conta.

**Contagem medida na Sessão 130 (Eco Audit exportável, D-172):** 5122 testes de backend coletados (5116 passam e 6 pulam sem `POSTGRES_TEST_URL`; +19) e 1439 de
frontend (+7), medidos na branch com `pytest` e `vitest run`. O Eco Audit exporta em CSV, XLSX, HTML, DOCX e PPTX (`POST /api/eco/exportar.{fmt}`), por componente e por
trecho, com a razão escrita de cada ausência e a fonte, a qualidade, a licença e o `is_demo` de cada dado lido; limite conhecido: o A × B (`/api/eco/comparar`) não exporta.

**Contagem medida na Sessão 135 (upload e exportações, D-177):** 5140 testes de backend coletados (5134 passam e 6 pulam sem `POSTGRES_TEST_URL`; +17), medidos na branch com `pytest`; frontend inalterado. DOCX do Caderno e XLSX do importador passam por `app/domain/zip_guard.py` antes do parser; os renderizadores do `Report` tiram os caracteres proibidos em XML 1.0 (`app/exporters/xml_text.py`).

**Saúde do código:** 5054 testes de backend (Python 3.11 e 3.12, nenhum skip
na CI; sem `POSTGRES_TEST_URL`, 5048 passam e 6 pulam — os 4 das cotas e os 2
da ingestão do Cérebro contra PostgreSQL) e 1360 de frontend, todos
**Saúde do código:** 5049 testes de backend (Python 3.11 e 3.12, nenhum skip
na CI; sem `POSTGRES_TEST_URL`, 5043 passam e 6 pulam — os 4 das cotas e os 2
da ingestão do Cérebro contra PostgreSQL) e 1360 de frontend, todos
**Saúde do código:** 5061 testes de backend (Python 3.11 e 3.12, nenhum skip
na CI; sem `POSTGRES_TEST_URL`, 5055 passam e 6 pulam — os 4 das cotas e os 2
da ingestão do Cérebro contra PostgreSQL) e 1360 de frontend, todos
**Saúde do código:** 5041 testes de backend (Python 3.11 e 3.12, nenhum skip
na CI; sem `POSTGRES_TEST_URL`, 5035 passam e 6 pulam — os 4 das cotas e os 2
da ingestão do Cérebro contra PostgreSQL) e 1374 de frontend, todos
da ingestão do Cérebro contra PostgreSQL) e 1373 de frontend, todos
da ingestão do Cérebro contra PostgreSQL) e 1383 de frontend, todos
**Saúde do código:** 5123 testes de backend (Python 3.11 e 3.12, nenhum skip
na CI; sem `POSTGRES_TEST_URL`, 5117 passam e 6 pulam — os 4 das cotas e os 2
da ingestão do Cérebro contra PostgreSQL) e 1455 de frontend (contagens medidas
na merge das Sessões 129 e 130), todos
verdes. Desde o P0-1 a suíte também roda as migrações de
verdade, nos dois sentidos, contra um banco temporário que já contém dados —
`test_migration_selection_stage.py`, `test_migration_process_universe.py`,
`test_migration_selection_universe.py`, `test_migration_process_attributes.py`,
`test_migration_chart_stage.py` e `test_migration_synthesis.py`, os seis
conferidos por mutação. `ruff` limpo, `black
--check` limpo, typecheck estrito e build de produção sem avisos. CI no
GitHub Actions rodando em todo PR e push para `main`, com os checks
**obrigatórios**: o GitHub recusa o merge se qualquer um falhar
([D-22](DECISIONS.md)). Um quinto job, `Lighthouse`, mede desempenho e
acessibilidade nas 11 rotas principais (§12) e já está listado em
`scripts/protect-main.ps1` como obrigatório — falta confirmar que o script foi
de fato executado contra a ruleset viva no GitHub.

### A ferramenta está publicada e acessível

Até esta sessão o projeto rodava só em máquina de desenvolvimento. Agora está
no ar, com login pelo Google funcionando de ponta a ponta:

| Peça | Onde | Endereço |
|---|---|---|
| Frontend | Vercel | <https://materialselect.com.br> (domínio oficial, D-262); o antigo <https://material-select-ai-web.vercel.app> segue ativo por causa dos laudos já emitidos |
| API | Fly.io (`gru`) | <https://materialselect-ai.fly.dev> |
| Postgres | Neon (`sa-east-1`), plano Free desde 17/12/2026, compute fixo em 0,25 CU ([13-deploy.md §1](13-deploy.md)) | — |

O roteiro completo está em [13-deploy.md](13-deploy.md) e o desenho em
[D-52](DECISIONS.md). O que importa saber aqui:

- **A API é servida pela origem do frontend** (`rewrites()` no
  `next.config.mjs`). Sem isso o cookie de sessão `SameSite=Lax` não viajaria
  entre `…vercel.app` e `…fly.dev`, e o login entraria em laço **sem erro em log
  nenhum**.
- **O deploy é feito por dois workflows de disparo manual**
  (`deploy-api.yml` e `admin-banco.yml`), não por terminal — o operador deste
  projeto não tem shell disponível. Eles cobrem `fly deploy`, migrações, seed e
  a concessão de acesso — e um terceiro, `modo-acesso.yml`, abre a ferramenta
  a qualquer conta Google para uma turma e a fecha de novo ([D-83](DECISIONS.md)).
  O Cérebro tem o seu, **Base de conhecimento (Cérebro)** (`conhecimento.yml`),
  o único com execução agendada ([D-101](DECISIONS.md)).
- **Publicar exigiu corrigir cinco defeitos que nenhum teste pegava**, todos
  invisíveis fora de produção: a migração que não subia em Postgres, o
  `psycopg` não declarado, o `requirements.txt` que tinha derivado, o
  `NEXT_PUBLIC_API_URL` tratado como variável de runtime no cliente e as
  rotas do Next 16 que esperavam parâmetros assíncronos.
- **A IA foi verificada ao vivo** — o assistente de seleção funcionou com a
  Groq, com as restrições ancoradas no texto e um índice do catálogo
  escolhido por slug. Ligá-la custou mais dois defeitos que só existiam com um
  provedor real, e ambos deste mesmo feitio — **verde no deploy, quebrado na
  tela**: o `AIUnavailableError` que escapava sem tratador e virava 500 de corpo
  em texto puro, apagando a mensagem do provedor
  ([09-camada-ia.md](09-camada-ia.md)), e a requisição sem `User-Agent`, que a
  Cloudflare na frente da Groq barrava com `error code: 1010` — um 403 que a
  mensagem antiga atribuía à chave, que estava correta o tempo todo. Já
  `/billing/checkout` responde 503 porque `STRIPE_API_KEY` está vazio
  ([D-36](DECISIONS.md)): configuração, não defeito. Ver §9.

## 4. Funcionalidades concluídas

### Catálogo e dados
- CRUD de materiais, classes hierárquicas e propriedades configuráveis.
- Cada valor guarda **valor original + unidade original + valor normalizado +
  unidade canônica + método de conversão + qualidade + fonte**.
- Valores escalares, **intervalares** e **explicitamente ausentes**.
- Busca por nome, classe ou palavra-chave.

### Importação
Assistente de 4 etapas: upload CSV/XLSX → mapeamento com sugestões automáticas
de unidade → validação linha a linha → commit só das linhas válidas. Histórico
com **rollback lógico** por job. Templates de mapeamento. Sanitização de fórmula
na entrada.

### Seleção determinística (o núcleo sem IA)
- Restrições com 11 operadores, combináveis por AND/OR em **grupos aninhados**
  (M6, parênteses lógicos de verdade), com funil de eliminação e preservação
  fiel da árvore hierárquica ao reabrir estudos salvos (`StudyOut.root_group` e `StageOut.root_group`).
- Índices de desempenho com **parser seguro sem `eval`** e **dimensão derivada**
  por análise dimensional.
- Ranking por **três métodos** (M5): soma ponderada normalizada, TOPSIS
  (proximidade a um ponto ideal/anti-ideal) e PROMETHEE II (fluxo de saída
  líquido), com contribuição por critério, exclusão explícita de dados
  ausentes e análise de sensibilidade. Pesos de critério também derivam de
  AHP (matriz de comparação pareada, escala de Saaty).
- Estudos salvos e reexecutáveis, que reproduzem exatamente o mesmo resultado.

### Visualização
- Mapa de Ashby com escala linear/log, filtro por classe, envelopes por classe
  (fecho convexo), barras de erro por intervalo e por incerteza.
- **Linhas de índice com inclinação derivada da expressão**: `E/ρ`→1,
  `E^(1/2)/ρ`→2, `E^(1/3)/ρ`→3. Nível traçado por material escolhido ou valor
  livre, com o lado favorável reportado.
- Comparador: tabela com proveniência, barras, radar, coordenadas paralelas e
  heatmap. Exportação PNG/SVG.

### Camada de IA (opcional)
- Interface `AIProvider` com **quatro provedores**: `mock` (padrão,
  determinístico, sem chave e sem rede), `claude-api` (API da Anthropic, chave
  própria), `claude-cli` (o Claude Code instalado na máquina, pela assinatura já
  autenticada) e `openai-compat` (qualquer servidor que fale
  `/chat/completions`, escolhido por `AI_BASE_URL` — Groq no plano gratuito,
  Ollama local, OpenRouter, OpenAI). Trocar entre eles é trocar `AI_PROVIDER`. O
  sistema funciona integralmente com a camada desligada.
- Interpreta o enunciado em função/restrições/objetivo/variáveis livres,
  **citando o trecho de origem**; sugere propriedades e índices **do catálogo**;
  sugere o mapa em que o índice vira reta; explica estudos já calculados.
- **Guardrails executáveis** — ver [ARCHITECTURE.md §3](ARCHITECTURE.md).
- Com provedor real, o modelo escolhe um índice **pelo slug** e a expressão vem
  do catálogo; as ressalvas da explicação são escritas pelo backend
  ([D-35](DECISIONS.md)). Só o `mock` é determinístico, e a ressalva mostrada ao
  usuário diz isso.

### Exportação (Fase 7)
CSV, XLSX e **HTML imprimível** do catálogo e do **relatório de seleção
auditável** em 9 seções, incluindo proveniência de cada número. O HTML é
autocontido e traz folha de estilo de impressão — o PDF sai do navegador, sem
dependência de geração de PDF ([D-20](DECISIONS.md)). Cada formato neutraliza a
injeção que lhe cabe: fórmula na planilha, marcação no HTML. Nota de
reprodutibilidade; os avisos de limitação e de dados demonstrativos foram
retirados ([D-138](DECISIONS.md)).

**Cartão de material para CAE** ([D-104](DECISIONS.md)):
`GET /api/exports/materiais/{id}/cae?formato=&unidades=` e o "Exportar ▾" da
ficha. Ansys MAPDL, MatML 3.1, Abaqus, Nastran `MAT1` e LS-DYNA
`*MAT_ELASTIC`, num sistema de unidades consistente escolhido pelo usuário
(m-kg-s, mm-t-s, in-lbf-s) e convertido pelo Pint a partir do canônico.
Propriedade ausente é omitida com "não cadastrado", nunca 0; faltando o mínimo
do formato (E e ν; ρ também no LS-DYNA), a resposta é 422 com o que falta.
Desde o [D-171](DECISIONS.md) o diálogo da ficha oferece também os cartões
térmicos (`nastran-thermal`, `lsdyna-thermal`) e os elastoplásticos
(`*-plastic`, com a curva e a série escolhidas pela pessoa), e escreve o que cada
formato exige lendo `GET /api/exports/cae/formatos`.

### Autenticação (Fase 7 — A5)
Login exclusivamente por terceiros — **Google, OAuth 2.0** — sem senha em
lugar nenhum do sistema. Sessão em cookie `httpOnly` que é uma linha de banco
(`UserSession`), não um JWT: logout revoga de verdade. O catálogo continua
global e compartilhado entre todo usuário autenticado; só `SelectionStudy` é
privado, escopado por `Project` (um por usuário, criado automaticamente no
primeiro login). Ver [D-42](DECISIONS.md) e [ARCHITECTURE.md §7](ARCHITECTURE.md).
`AuthGate.tsx` no frontend é um portão de **dois estágios** desde
[D-46](DECISIONS.md): `/auth/me` primeiro (não autenticado → `/entrar`),
depois `/billing/status` (autenticado sem assinatura ativa → `/assinatura`).

### Auditoria (Fase 7 — M2)
`AuditEvent` registra quem mudou o quê e quando, para material, classe,
propriedade, índice de desempenho e estudo de seleção — as entidades que uma
pessoa edita à mão pelos serviços de catálogo e seleção. Cada linha guarda um
**retrato** de `user_email`/`entity_label`/`project_id`, não uma junção viva:
sobrevive à conta, à entidade ou ao estudo desaparecerem depois — inclusive a
exclusão do próprio estudo, o evento em que essa garantia mais importa.
`changes` é o diff só dos campos que de fato mudaram (por campo em
materiais/classes/propriedades, por slug de propriedade na troca de valores).
`GET /api/audit` lista por entidade, sob a mesma fronteira de projeto de todo
endpoint de estudo. A importação em lote fica de fora de propósito —
`ImportJob` já é a trilha desse fluxo. Ver [D-43](DECISIONS.md).

### Interface (Fase 8)
- **Sistema de design próprio, sem biblioteca de componentes**: primitivas em
  `components/ui/` sobre uma paleta de tokens única, lida também pela camada de
  gráfico, para que interface e figura não possam discordar
  ([D-23](DECISIONS.md), [D-28](DECISIONS.md)). A rota `/estilo` é a
  documentação viva — as figuras da monografia são capturas dela.
- **As quatro promessas da proposta ficaram visíveis na tela**: método de Ashby
  explícito no assistente de seleção, proveniência de cada valor a um clique,
  hipóteses do índice **antes** da escolha ([D-25](DECISIONS.md)) e aviso de
  limitação permanente, nunca um modal que se fecha.
- **Qualidade do dado em três canais** — rótulo escrito, glifo e cor, nessa
  ordem de confiabilidade —, com a ausência como quarto estado
  ([D-24](DECISIONS.md)).
- **Todo gráfico tem a tabela que o originou como alternativa textual**
  ([D-31](DECISIONS.md)). Nenhum cálculo foi para o cliente: inclinação,
  envelopes e escores continuam vindo do backend.
- **Acessibilidade medida no navegador, não só em teste**: contraste de texto e
  de não-texto nos dois temas ([D-29](DECISIONS.md), [D-34](DECISIONS.md)),
  375 px sem rolagem lateral, caminho de teclado completo com link de pular para
  o conteúdo.
- A repaginação visual final trocou **os tokens e só os tokens** — quatro
  arquivos, nenhuma primitiva tocada e nenhuma camada de animação importada
  ([D-33](DECISIONS.md), depois substituída por [D-38](DECISIONS.md), que trocou
  a família da paleta mantendo o método).

### Fase 9 — IA gratuita, painel, mapas personalizáveis e laudo
O pedido tinha seis frentes, e as seis foram entregues:

- **IA gratuita** — o provedor `openai-compat` ([D-36](DECISIONS.md)) é um
  *protocolo*, não um fornecedor: o mesmo código atende Groq no plano gratuito,
  um Ollama local (sem credencial nenhuma), OpenRouter ou a OpenAI. `AI_BASE_URL`
  não tem padrão de propósito, e chave vazia é configuração válida. Serviço,
  guardrails e interface não mudaram para acomodá-lo — a demonstração de que a
  camada é mesmo opcional e substituível.
- **Barra lateral** ([D-37](DECISIONS.md)) — fixa a partir de `lg`, gaveta modal
  abaixo, recolhível a 76 px. Ao recolher, o rótulo vira `sr-only` e **nunca** é
  removido, ou o link ficaria sem nome acessível.
- **Repaginação mais colorida e arredondada** ([D-38](DECISIONS.md)) — paleta,
  forma e movimento, tudo por token. O par mais apertado é `--brand-700` sobre
  `--brand-50` a 5,01:1. A paleta categórica de classes (Okabe–Ito) não é da
  marca e não se mexe: responde a daltonismo e a impressão monocromática.
- **Painel de indicadores** em `/painel` ([D-39](DECISIONS.md)) — cobertura
  geral, composição por tipo de evidência, cobertura por classe, ranking de
  lacunas e distribuição por propriedade com box-plot, tudo sobre quartis e
  percentuais computados no backend ([ADR 0004](adr/0004-geometria-de-graficos-no-backend.md)).
- **Mapas personalizáveis** ([D-40](DECISIONS.md)) — um eixo de `/mapas` pode
  ser um índice de desempenho (do catálogo ou expressão personalizada), não só
  uma propriedade cadastrada. A linha de índice sobreposta e o eixo-índice são
  mutuamente exclusivos por desenho.
- **Laudo de engenharia** ([D-41](DECISIONS.md)) —
  `GET /api/exports/estudos/{id}/laudo.html`, documento **distinto** do
  relatório de seleção da Fase 7: a mesma reexecução determinística e as mesmas
  oito seções de auditoria, mais o gráfico de barras do ranking renderizado em
  SVG no backend (`exporters/figures.py`) e, quando a camada de IA está ligada,
  a interpretação de `AIService.explain()`. Ausência de IA é declarada, nunca
  silenciosa; responsável técnico é texto livre, nunca validado.

> **As figuras da monografia que são capturas de `/estilo` precisam ser refeitas
> depois de D-38.**

### Camada de conhecimento e cobrança (Fase 9, integradas pelo PR #18)
Ficaram ~1.600 linhas da `fase-9-ia-e-laudo` que não chegaram a `main` junto do
resto da fase — trazidas depois, íntegras, verificadas caminho a caminho:

- **Ingestão do Cérebro** (`app/knowledge/`) — leitura de PDF (`readers.py`,
  extrai texto via `pypdf`, dependência principal desde o D-92; na época era o
  extra `knowledge`, e a CI ainda instala `.[dev,knowledge]`), *chunking*,
  *embeddings*, busca léxica e um `manifest` de proveniência por documento,
  mais 40 testes. Ficou pronta antes de ter consumidor — a busca abaixo é
  quem passou a usá-la.
- **Busca sobre o Cérebro (RAG)** ([D-47](DECISIONS.md)) —
  `app/knowledge/retrieval.py` funde busca léxica (BM25) e semântica
  (embeddings) por *reciprocal rank fusion*, alimentando `interpret()` e
  `explain()` da camada de IA com trechos numerados, só quando o provedor
  ativo não é o `mock` (`provider.simulated`). `explain()` pode citar a
  fonte: o esquema pede só o **índice** do trecho, verificado contra os
  trechos de fato recuperados naquela chamada
  (`guardrails.check_citations`) — nunca citação livre por título ou texto.
  A garantia mais importante da camada de IA ficou provada, não só mantida:
  `check_constraint`/`ungrounded_numbers` nunca leem `context.retrieved`,
  então um número presente só num trecho recuperado nunca vira restrição
  aceita — teste dedicado cobre exatamente isso. Receita gratuita de
  embeddings (Jina AI, 1M tokens grátis/mês, sem cartão) documentada em
  `.env.example`; sem nada configurado, a busca cai para léxico puro. Mais
  55 testes.
- **Cobrança com Stripe** — `Subscription`, `SubscriptionRepository`,
  `routers/billing.py`, `services/billing_service.py`, `require_active_subscription`.
  O código entrou inteiro, mas o portão ficou desligado até
  a arquitetura ser decidida entre dois desenhos concorrentes — resolvido
  em [D-46](DECISIONS.md): o portão binário do plano de 18/08 é o que está
  ligado hoje, aplicado a todo router exceto `health`/`auth`/`billing`. O
  plano Free/Pro de 21/08 fica registrado como alternativa não implementada.
  Sem `STRIPE_API_KEY` configurada (o padrão em dev e CI), `checkout` e
  `portal` respondem 503. Isso é o padrão do ambiente, não uma limitação do
  código: o autor configurou Stripe em modo de teste na própria máquina e
  **completou um checkout real de ponta a ponta** (login → checkout →
  pagamento de teste → webhook → assinatura ativa), o que expôs e corrigiu
  um bug real no processamento do webhook (PR #21, ver [D-46](DECISIONS.md)).
- **Modo de acesso aberto** ([D-83](DECISIONS.md)) — `ACCESS_MODE=open`
  deixa uma turma usar a ferramenta com qualquer conta Google, sem
  assinatura; login continua obrigatório e **escrever no catálogo
  compartilhado continua exigindo assinatura** (material compartilhado,
  classe, propriedade, importação, ingestão). O padrão é `subscription`, o
  D-46 intacto. Em produção a troca é o workflow **Modo de acesso**
  (`modo-acesso.yml`, `abrir`/`restaurar_assinatura`), que confere o modo em
  `/api/health` antes de ficar verde — [13-deploy.md §5-quater](13-deploy.md).

### Estudo de caso didático (A2)
O tirante leve e rígido ("light, stiff tie") de Ashby — o exemplo introdutório
mais citado da metodologia — reproduzido do enunciado ao relatório exportado,
executado contra a aplicação real: nove materiais reais de literatura
(rotulados como tal, `docs/estudo-de-caso/`, não o `sample-data/` fictício),
importados pelo assistente de importação, ranqueados pelo índice
`rigidez-especifica` (E/ρ) já semeado no catálogo. A ordenação resultante bate
com três pontos consolidados na literatura de Ashby: compósitos de fibra à
frente de qualquer metal, os três metais estruturais (aço, alumínio, titânio)
num platô de menos de 2% entre si em rigidez específica, e a cerâmica —
melhor índice bruto de todo o conjunto — corretamente excluída por uma
restrição de fragilidade, não por acaso do índice. Roteiro completo com as
respostas reais da API como evidência em
[`12-estudo-de-caso.md`](12-estudo-de-caso.md); regressão automatizada em
`test_case_study.py`.

### Triagem de licenciamento (Fase 7 — M1)
`Source` registra procedência e licença — nenhum campo é inferido, todos vêm
do que quem importa escreveu no mapeamento. Uma fonte **nova** sem licença é
recusada antes de qualquer linha ser escrita (`validate()` e de novo em
`commit()`, o portão que realmente importa); uma fonte marcada como
possivelmente contendo dado de terceiro exige uma segunda confirmação humana
explícita, não só a marcação. Reusar um `source_label` já registrado não
reabre a decisão a cada importação seguinte — ela foi feita uma vez, na
primeira. `GET /api/sources` lista toda fonte com sua licença e revisor,
mesma lógica de transparência de M2. O portão fica na importação — a mesma
escala de decisão humana que o cadastro manual de um material já exige linha
a linha; estendê-lo ao cadastro manual é extensão natural, não lacuna. Ver
[D-44](DECISIONS.md).

## 5. Em andamento

**Fase 7 concluída** — as exportações (planilha e imprimível), os testes
end-to-end de interface (A4/B11), a autenticação (A5) e a auditoria (M2) estão
entregues. Falta só a arquitetura para PPTX (B2, baixa prioridade,
explicitamente fora de escopo salvo pedido). A acessibilidade, que estava
nesta lista, foi entregue pela Fase 8; o **desempenho**, que também estava,
foi medido e tratado (seção 12).

**Teste de usabilidade (§3.5 da proposta)** — [11-usabilidade.md](11-usabilidade.md)
traz o roteiro, o formulário, a comparação entre rodadas e a tabela de melhorias. A rodada 1 (TCC, 7 pessoas) foi
feita, e a rodada 2 está pronta para aplicar (D-293). A coluna "Rodada 2" só recebe números de sessões observadas.

## 6. Pendências

Ver [TODO.md](TODO.md) para o backlog priorizado com impacto, dificuldade e
dependências (alta prioridade: C1, popular o catálogo oficial; C2, fechar o
portão de licença das fontes abertas; S3, CVEs sem correção publicada). O item
de teste com usuários, que um agente não fecha sozinho:

1. **Rodada 2 do teste de usabilidade** (etapa 9 do plano de UX, D-293), com o instrumento pronto em
   [11-usabilidade.md](11-usabilidade.md). Não é código: exige 5 participantes reais e é a pendência que um agente não fecha
   sozinho.

## 7. Principais fluxos

Ver os diagramas em [ARCHITECTURE.md §4](ARCHITECTURE.md). Em resumo:

- **Entrada de valor** → normalização por Pint → persistência com trilha completa.
- **Seleção** → filtro → índice → ranking → candidatos com justificativa.
- **Visualização** → backend calcula geometria → frontend desenha.
- **IA** → catálogo + texto → provedor → schema → guardrails → proposta revisável.
- **Exportação** → reexecuta o pipeline → relatório → escape conforme o formato
  (fórmula na planilha, marcação no HTML) → arquivo.

## 8. Decisões importantes

Registradas em [DECISIONS.md](DECISIONS.md) com alternativas consideradas. As
que mais afetam quem for mexer no código:

| Decisão | Onde |
|---|---|
| Cálculo determinístico só no backend | princípio nº 2 |
| Dado ausente nunca vira zero | princípio nº 3 |
| Pint para unidades, com trilha de conversão | [ADR 0002](adr/0002-pint-para-unidades.md) |
| IA desacoplada, opcional, sem produzir números | [ADR 0003](adr/0003-ia-desacoplada-do-calculo.md) |
| Geometria de gráfico calculada no backend | [ADR 0004](adr/0004-geometria-de-graficos-no-backend.md) |
| Parser de expressões sem `eval` | [DECISIONS.md](DECISIONS.md) |
| Números da IA ancorados no texto do usuário | [DECISIONS.md](DECISIONS.md) |
| Sistema de design próprio, sem biblioteca de componentes | [D-23](DECISIONS.md) |
| Qualidade do dado em três canais, nunca só cor | [D-24](DECISIONS.md) |
| Uma paleta só, compartilhada entre interface e gráfico | [D-28](DECISIONS.md) |
| A borda de um controle responde à WCAG 1.4.11 | [D-34](DECISIONS.md) |
| O provedor real escolhe índice por slug; expressão e ressalvas não são dele | [D-35](DECISIONS.md) |
| A IA gratuita é um protocolo, não um fornecedor | [D-36](DECISIONS.md) |
| A navegação é a barra lateral, e o rótulo recolhido vira `sr-only` | [D-37](DECISIONS.md) |
| O laudo de engenharia é um documento à parte do relatório de seleção | [D-41](DECISIONS.md) |
| Login só por terceiros (Google); catálogo compartilhado; um projeto por usuário | [D-42](DECISIONS.md) |
| A trilha de auditoria guarda retratos (quem/o quê/projeto), não junções vivas; importação em lote fica de fora | [D-43](DECISIONS.md) |
| A licença de uma fonte é decidida uma vez, no registro; reusar o rótulo não reabre a decisão | [D-44](DECISIONS.md) |
| Portão de assinatura: o desenho binário do plano de 18/08, não o Free/Pro do de 21/08 | [D-46](DECISIONS.md) |
| Trecho recuperado do Cérebro é vocabulário, nunca número; citação verificada por índice | [D-47](DECISIONS.md) |
| Fonte externa dos Cadernos: URL do aluno só pelo `safe_fetch`; a cota conta o que sai, DNS inclusive; a origem viaja com o texto | [D-97](DECISIONS.md) |
| Estúdio visual e sonoro: a voz é a do navegador (sem MP3/MP4); o dado em destaque não tem isenção e a unidade é comparada com maiúsculas; o layout do infográfico e a tipografia vêm do backend | [D-98](DECISIONS.md) |
| Cotas dos Cadernos reservadas por um `UPDATE` condicional e devolvidas uma vez, por quem tira a geração de `gerando`; CSS inline oculta por qualquer declaração, e fonte e cor são estado herdado | [D-99](DECISIONS.md) |
| Material de curso fora do Cérebro; `Cérebro/removidos.txt` é a fonte única do que saiu, por caminho e por conteúdo (`sha256:`), lida pela remoção do banco (simulação primeiro, que lista o que fica), pela ingestão e pela limpeza do histórico; a ingestão lê PDF e o Markdown declarado no manifesto (`Links.md`) | [D-100](DECISIONS.md) |
| O Cérebro é ingerido por um workflow do Actions (do LFS, só o que o banco não tem; sem IA); vetores de 768 dimensões com a sobra noturna da cota gratuita; uma identidade de vetor (modelo e dimensão) conferida em `/api/health`; a busca ranqueia num índice em memória, com BM25 igual bit a bit | [D-101](DECISIONS.md) |

## 9. Limitações atuais

- **Composição e designação só existem no demo.** Nenhum registro real as tem:
  dependem do bundle do D-102 ou de fonte aberta APROVADA. A edição à mão, o
  estágio de seleção por composição e a composição nas exportações já existem
  ([D-105](DECISIONS.md), [D-111](DECISIONS.md), [D-112](DECISIONS.md); o que
  resta de TM2 está no `TODO.md`).

- **O cartão CAE só sai para material com as propriedades que o formato exige.**
  Coeficiente de Poisson, expansão térmica e calor específico têm definição de
  referência desde o [D-124](DECISIONS.md), mas **valor só no demo**: material
  real sem ν continua recebendo 422 nos decks de MAPDL, Abaqus, Nastran e
  LS-DYNA (só o MatML sai). Os arquivos foram escritos a partir da documentação
  pública, sem rodar nenhum solver nem validar o XSD do MatML
  ([D-104](DECISIONS.md); TM5 no `TODO.md`).

- **A instância publicada usa um provedor real, e por isso não é reproduzível.**
  A IA oficial é o Gemini no plano gratuito, pelo provedor `openai-compat`
  ([D-93](DECISIONS.md); a Groq foi o primeiro provedor real, [D-36](DECISIONS.md)),
  configurado por `fly secrets set` — decisão de operação, não de código, e por
  isso o `fly.toml` continua sem `AI_PROVIDER`. Só o
  `mock` é determinístico ([D-35](DECISIONS.md)), e ele segue sendo o padrão do
  código e o que a suíte de testes exercita. Duas consequências: o que for
  digitado no painel de IA é enviado ao Google, e planos gratuitos costumam
  reservar o direito de treinar em cima (o autor aceitou isso para os livros do
  Cérebro, [D-101](DECISIONS.md)); e o RAG sobre o Cérebro
  liga junto ([D-47](DECISIONS.md)). Sem a ingestão do Cérebro
  ([D-101](DECISIONS.md)), a base está vazia e as explicações vêm
  **sem citações** — ausência que o backend declara em vez de esconder.
- **`/billing/checkout` responde 503 na instância publicada**, porque
  `STRIPE_API_KEY` está vazio ([D-36](DECISIONS.md)). O portão de assinatura
  ([D-46](DECISIONS.md)) continua valendo para todos, então **cada avaliador
  precisa de concessão**: um login pelo Google para a conta existir, e a ação
  `conceder` do workflow de administração depois ([13-deploy.md](13-deploy.md) §5).
- **Duas CVEs críticas em dependência de produção, medidas como inalcançáveis.**
  O `plotly.js` 3.7.0 arrasta `maplibre-gl` 4.7.1, atingido por um *XSS
  sanitizer bypass* ([GHSA-jrc7-96c5-q579](https://github.com/advisories/GHSA-jrc7-96c5-q579)),
  e **nenhuma versão do Plotly resolve**: a 4.1.0 pede `maplibre-gl ^5.24.0`,
  ainda na faixa vulnerável. O código não chega ao navegador porque o Plotly é
  montado à la carte e nenhum traço de mapa é registrado — numa build com 22
  chunks, `Plotly` aparece em 2 e `maplibre` em nenhum, verificado com controle
  positivo. **Isto deixa de valer se um traço de mapa for registrado.** Ver
  "S3" em [TODO.md](TODO.md).
- **Dados demonstrativos são fictícios.** 678 materiais `is_demo` no seed (em
  produção o autor viu 679 no catálogo, um a mais que o seed: origem a
  confirmar). Os 668 de `seed` + `seed_extended` são 5 de `app.db.seed`
  (exercitam conversão, intervalo, ausência e incerteza), 70 de
  `app.db.seed_extended` (cobertura mais ampla das cinco famílias) e, desde o
  [D-185](DECISIONS.md), os 593 do catálogo demo ampliado do TCC (nove lotes JSON
  em `app/db/demo_catalog/`, valores na ordem de grandeza da literatura aberta);
  somam-se os 10 das duas releases demo. Cada um tem valor ou ausência declarada
  nas 51 propriedades numéricas (48 do D-188 e três escalas Rockwell do D-255) e nos 12 níveis ordinais
  ([D-188](DECISIONS.md)) e está ligado a processos dos 144 processos demo
  ([D-192](DECISIONS.md)); o catálogo ampliado e os atributos de processo são
  `ESTIMADO`. Existem para exercitar o sistema, não para descrever materiais
  reais. Marcados com `is_demo`; a interface e as exportações não os avisam mais
  ([D-138](DECISIONS.md)). **Os dois módulos de seed ficaram meses sem chegar à
  produção** por um defeito de integração registrado no
  [D-71](DECISIONS.md#d-71) — corrigido, e `docs/15-dados-demonstrativos.md` é a
  regra para não repetir isso com o próximo dado de demonstração.
- **A base definitiva do orientador ainda não chegou.** A camada de importação
  genérica existe justamente para não depender disso. Quando chegar, a ação
  `excluir_demo` de `admin-banco.yml` apaga todos os materiais fictícios (os 593 do D-185 inclusive) num
  disparo só — não precisa de terminal, não deixa órfão, e não toca material
  nenhum que não seja `is_demo` ([D-72](DECISIONS.md#d-72)).
- **Sem multiusuário, sem colaboração.** Login com Google e projetos existem
  (A5), mas cada `Project` tem dono único e nenhuma tela troca entre dois
  projetos de um mesmo usuário ainda ([D-42](DECISIONS.md)).
- **A busca semântica do Cérebro chega aos poucos.** Os vetores são gerados com
  a sobra da cota diária gratuita do Gemini (~1 000 pedidos por dia, divididos
  com o próprio produto): de 1 a 2 noites se o endpoint aceitar lote, até 2 a 4
  semanas se não aceitar. Até lá, e sempre que a cota do dia acaba, a busca usa
  os vetores que existem e cai para as palavras no resto, sem erro na tela
  ([D-101](DECISIONS.md)). As fontes dos Cadernos embedadas antes do D-101
  (3072 dimensões) ficam só na busca por palavras até a ação
  `cadernos_reembedar` trocar os vetores ([D-255](DECISIONS.md)).
- **A primeira consulta de IA de cada máquina** depois de um deploy ou de uma
  ingestão constrói o índice do Cérebro: alguns segundos a mais e ≈75 MB lidos
  do Neon. Uma ingestão feita durante a aula reconstrói o índice a cada
  consulta — por isso `ingerir` roda fora do horário de aula.
- **Curvas só existem no demo.** Nenhum registro real as tem: dependem do bundle
  do D-102 ou de fonte aberta APROVADA. A edição à mão existe
  ([D-111](DECISIONS.md)); o valor lido numa curva é só o ponto que a fonte
  declarou, **nunca interpolado** ([D-110](DECISIONS.md), [D-175](DECISIONS.md)).
- **Busca por palavra-chave usa LIKE sobre JSON** — não escala.
- **Com provedor de IA real, a leitura do enunciado não é reproduzível.** Só o
  `mock` é determinístico, e é ele o padrão. O `claude-api` foi exercitado
  contra um cliente falso nos testes, mas ainda não contra a API de verdade —
  não há chave neste ambiente. O `claude-cli` e o `openai-compat` foram
  verificados ao vivo; o segundo contra a Groq (e depois o Gemini, D-93), e foi
  esse exercício que revelou os dois defeitos descritos no §3.
- **O portão de assinatura está ligado, e o checkout foi testado ao vivo.**
  `require_active_subscription` bloqueia toda rota (exceto
  `health`/`auth`/`billing`) sem `Subscription.status == "active"`
  ([D-46](DECISIONS.md)). `STRIPE_API_KEY` continua vazio por padrão em dev e
  CI ([D-36](DECISIONS.md); `checkout`/`portal` respondem 503 sem uma chave
  configurada), mas o autor configurou Stripe em modo de teste na própria
  máquina e completou um checkout real de ponta a ponta — login Google →
  checkout hospedado → pagamento de teste → webhook → `/assinatura` refletindo
  a assinatura ativa. A verificação achou e corrigiu um bug real que os 713
  testes não pegavam (todo webhook devolvia 500 contra o SDK de verdade da
  Stripe; PR #21). O que falta é só um plano de preço em **modo de produção**
  — nenhuma credencial `sk_live_...` foi configurada em lugar nenhum.
- **O Cérebro licenciado está no histórico de `main`, por decisão explícita
  do autor.** É a base de conhecimento da camada de IA; ele optou por manter
  o material hospedado sabendo da exposição, em vez de purgá-lo como foi
  feito em `fase-9-ia-e-laudo` antes daquela branch chegar a `main`. Ver
  [D-45](DECISIONS.md). **O material de curso da ENG02016 saiu do histórico**
  em 30/09/2026 (D-100), mas o GitHub ainda o serve pelas refs de PR (a do
  PR #56 guarda 65 dos arquivos), pelos objetos LFS órfãos e pelo cache, até o
  suporte do GitHub limpá-los — ação opcional de suporte (A7 quitado no banco de produção Neon pelo autor em 07/10/2026). Um clone
  anterior à reescrita também ainda o guarda.

## 10. Riscos conhecidos

| Risco | Mitigação em vigor |
|---|---|
| Base definitiva atrasar ou não vir | Importação agnóstica de formato + dados sintéticos desde a Fase 1. |
| Escopo grande para um semestre | Desenvolvimento em fases com entregável utilizável a cada uma. |
| Dependência de provedor de IA | Arquitetura desacoplada com provedor simulado; funciona sem chave. |
| Incorporação inadvertida de dado protegido | Triagem de licenciamento (M1, item 4.2 da proposta) — `Source` registra licença/procedência, e uma fonte nova sem licença ou marcada como possivelmente protegida sem confirmação humana é recusada antes de qualquer linha ser escrita ([D-44](DECISIONS.md)). |
| Resultado não reproduzível por interferência de IA | Cálculo determinístico + guardrails executáveis + confirmação do usuário. |
| Regressão silenciosa | CI com 5411 testes de backend e 1682 de frontend (medidos em 11/11/2026), **obrigatória para o merge**; canário de isolamento de testes. |
| Material licenciado do Cérebro exposto em `main` (repositório público) | Risco aceito por decisão explícita do autor, não mitigado — o Cérebro é a base de conhecimento da camada de IA ([D-45](DECISIONS.md)). |
| Texto dos livros do Cérebro enviado ao Gemini no plano gratuito, onde o Google pode usá-lo para melhorar os produtos | Risco aceito pelo autor ao escolher busca por vetores ([D-101](DECISIONS.md)); a alternativa sem envio é a busca só por palavras, que continua funcionando sozinha. Material na lista de remoção **nunca** é enviado: o `embed` lê `removidos.txt` e, sem conseguir lê-lo, não envia nada. |
| Texto dos livros do Cérebro num log público do Actions (um traceback do SQLAlchemy imprime SQL e parâmetros) | Aconteceu uma vez, na primeira `ingerir` de 06/10 (execução 37415600025). Os CLIs do Cérebro imprimem só a classe de um erro de banco, sem traceback, e o motor tem `hide_parameters=True` ([D-101](DECISIONS.md), atualização de 06/10). O log publicado foi apagado pelo dono em 06/10/2026, pela interface do Actions ([TODO](TODO.md), "Débitos já quitados"); apagar não desfaz uma cópia feita enquanto esteve público. |
| Banda de Git LFS do plano gratuito (1 GB/mês; passar dela bloqueia o LFS da conta inteira até o mês virar) | `ingerir` baixa só o que o banco não tem (`lfs_plan`); a primeira ingestão completa gasta ≈528 MB e não deve ser repetida no mesmo mês sem necessidade ([D-101](DECISIONS.md), [13-deploy.md §5-septies](13-deploy.md)). |
| Limites do Neon gratuito (100 CU-hora, 1 GB e 5 GB/mês de transferência por projeto, conferidos na documentação do Neon em 17/12/2026) e memória da VM de 512 MB | Vetores de 768 dimensões (≈96 MB de base a 18 mil trechos), índice em memória medido em ≈100 MB por processo, e o `status` avisa acima de 80% de 0,5 GB, abaixo do teto real de 1 GB. O compute fica fixo em 0,25 CU para as 100 CU-hora cobrirem o mês ([13-deploy.md §1](13-deploy.md)); se a cota acabar, o banco para até o mês virar. **O autor ainda confirma** a memória no painel do Fly depois da primeira consulta. |
| Cérebro sem execução noturna (D-203) | O `schedule` foi retirado de `conhecimento.yml` (cota do Neon estourada); os vetores só saem rodando `embeddings` à mão, e o `status` mostra quanto falta ([13-deploy.md §5-septies](13-deploy.md)). |
| Uso sem cobrança | Portão binário ligado ([D-46](DECISIONS.md)), checkout testado ao vivo em modo de teste — falta só configurar `STRIPE_API_KEY`/`STRIPE_WEBHOOK_SECRET`/`STRIPE_PRICE_ID` em **modo de produção** para vender de verdade. |

## 11. Próximos passos sugeridos

**Aplicar a rodada 2 do teste de usabilidade** de [11-usabilidade.md](11-usabilidade.md)
é o único item que depende só de participantes reais (os itens C1 e C2 do
[TODO.md](TODO.md) dependem de dado licenciado e de decisão do autor). O instrumento está pronto e a interface acabou de
ser refeita; é o momento em que a sessão rende mais, e o §4.1 cobra a análise
e as melhorias como entrega. Única pendência que exige um humano fora do
teclado — nenhum agente fecha sozinho.

Detalhamento em [TODO.md](TODO.md).

## 12. Desempenho — o que foi medido

Números obtidos nesta base, não estimados. A distinção importa: quase toda
suspeita de lentidão que a auditoria levantou não se confirmou na medição, e uma
das "otimizações" candidatas piorava as coisas.

| O que | Antes | Depois | Como foi medido |
|---|---|---|---|
| Maior *chunk* de JavaScript | 4,5 MB | **981 KB** (−79%) | `next build`; o Plotly completo era 79% de todo o JS da aplicação. Desde D-80 o chunk do Plotly é **865 KB** (864.731 B): só `scatter` continua registrado, as demais figuras são SVG próprio. |
| Total de `.next/static/chunks` | 5,7 MB | **2,2 MB** (−61%) | idem. |
| `GET /dashboard/distribution` | 43,0 ms | 33,4 ms (−22%) | catálogo sintético de 5 000 materiais e 60 000 valores. |
| Busca de materiais por classe | 0,83 ms | 0,54 ms (−35%) | idem. |
| `GET /dashboard/overview` | 183 ms | 183 ms | idem — **e não há o que otimizar com índice**: são três junções agregadas sobre o catálogo inteiro. |
| Avaliar um índice para um material | 33,7 µs | **6,7 µs** (−80%) | 20 000 avaliações de `sqrt(modulo_young) / densidade`; a análise sintática era 17,5 µs disso. |
| Índice sobre 5 000 materiais | 168 ms | **33 ms** | consequência do anterior: um mapa com eixo-índice avalia a mesma expressão uma vez por ponto. |

> **Remedido no Next 16 (S1).** O upgrade de segurança trocou o bundler padrão
> para Turbopack, o que obrigou a reconferir esta linha em vez de herdá-la: com
> `--webpack`, o maior chunk mede **980 KB** — a medição continua valendo. Com
> Turbopack ele sobe para 1136 KB (e o total de JS cai 10%); por que a build
> ficou no webpack está em [D-51](DECISIONS.md).

**A causa do bundle** era `react-plotly.js` exigir `plotly.js/dist/plotly`, a
build completa com 3D, WebGL, mapbox e geo, para as **cinco** famílias de traço
que estas figuras usam. `lib/plotly-custom.ts` monta o Plotly à la carte e o
`webpack.resolve.alias` do `next.config.mjs` aponta a exigência para lá — a
dependência continua original e atualizável. O alias vale **só para o cliente**:
toda figura carrega por `next/dynamic` com `ssr: false`, e aplicá-lo ao grafo do
servidor quebra o runtime de desenvolvimento com um erro que **não reproduz em
`next build`**.

**A expressão do índice** era reanalisada uma vez por material — `ast.parse`
mais a checagem da lista branca, a cada ponto de um mapa. `parse()` passou a ser
memoizada (`lru_cache`), o que só é seguro porque nenhum dos quatro chamadores
muta a árvore, porque `lru_cache` não guarda exceções (uma expressão recusada é
recusada sempre, nunca lembrada como aceita) e porque o cache é limitado —
expressões vêm do usuário, e um cache sem teto indexado por entrada do usuário
seria um vetor de memória, não uma otimização. As três invariantes têm teste em
`test_expressions.py`.

**O que foi medido e recusado:** índices de cobertura mais largos (13% no
`overview` por +33% de tamanho de arquivo), `ANALYZE` (deixa o `overview` **85%
mais lento**, porque o planejador passa a escolher um plano indexado para um
agregado que precisa varrer tudo) e **eliminar a dupla execução do pipeline no
laudo** — `AIService.explain()` recomputa o estudo em vez de aceitar um
resultado pronto, o que custa 10,3 ms dos 30,4 ms do documento. É o preço da
ancoragem numérica: um parâmetro de resultado é exatamente a porta pela qual
números fabricados chegariam já abençoados. Com um provedor real de IA, essa
segunda execução some abaixo de 1% da espera.

**O que foi medido e inocentado:** o `DashboardService` emite 7 consultas e
nenhum laço por material — o custo é do banco, não do serviço. O `.env.example`
já documentava todas as variáveis da camada de IA.

**Tempo até interativo — a metade do M8 que faltava.** O job `Lighthouse` da CI
mede as 13 rotas principais, autenticadas pela sessão fixa de E2E, e falha o
build se qualquer uma ultrapassar o orçamento (limiares do D-235, medidos):

| Métrica | Limite |
|---|---|
| Performance (categoria) | ≥ 0,90 |
| Acessibilidade (categoria) | ≥ 0,95 |
| Boas práticas (categoria) | ≥ 0,90 |
| Tempo até interativo | ≤ 4.000 ms |
| First Contentful Paint | ≤ 2.000 ms |
| Largest Contentful Paint | ≤ 3.000 ms |
| Cumulative Layout Shift | ≤ 0,05 |
| Total Blocking Time | ≤ 300 ms |

Configuração em `apps/web/lighthouserc.json`; os valores reais medidos por
execução ficam no relatório publicado como artefato da CI (`lighthouse-report`),
não neste documento. Uma medição local feita para o D-235 (13 URLs x 3 rodadas) está em
[13-deploy.md](13-deploy.md) ("Lighthouse"), com a ressalva de que o runner do GitHub é mais lento.

Ver também as correções de travamento em [CHANGELOG_SESSION.md](CHANGELOG_SESSION.md).
