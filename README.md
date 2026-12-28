# MaterialSelect

[![CI](https://github.com/Streeft/MaterialSelect-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/Streeft/MaterialSelect-AI/actions/workflows/ci.yml)

Plataforma web para **ensinar e praticar a seleção de materiais de engenharia**
pelo método de Michael Ashby — mapas de propriedades, índices de desempenho e
seleção em etapas. Trabalho de Conclusão de Curso em Engenharia de Materiais
(UFRGS).

A contribuição não é um catálogo de materiais: é tornar o método
**reprodutível e auditável**. Todo número que aparece na tela ou num documento
exportado sai de um cálculo determinístico do backend, com a trilha de onde
veio. A IA interpreta, sugere e explica — e nunca produz um número.

> Os dados de demonstração são fictícios e ficam marcados no banco (`is_demo`).
> A interface mostra o selo "Dado de demonstração" onde eles aparecem
> ([D-265](docs/DECISIONS.md)); as exportações não trazem aviso sobre isso nem
> sobre limite de uso ([D-138](docs/DECISIONS.md)).

No ar: frontend em <https://materialselect.com.br> (login pelo
Google; o endereço antigo, `material-select-ai-web.vercel.app`, segue ativo — [D-262](docs/DECISIONS.md)). Estado detalhado em [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md).

**Quem escreve a monografia do TCC** começa por [`docs/TCC_GUIA.md`](docs/TCC_GUIA.md):
o que o app é, o método, a arquitetura, as funcionalidades com a decisão D-NN de
cada uma, os números medidos e as limitações (incluindo o que é demonstrativo).

## O que a ferramenta faz

**Estudar**

- **Seleção** — um assistente guiado, um passo de cada vez: Função → Objetivo →
  Restrições → Resultados. Por trás, a seleção é uma **pilha de estágios**
  (limites com AND/OR aninhados, árvore de classes, processo compatível, região
  de um gráfico), e o resultado é a interseção deles. Um limite pode pedir
  **nível mínimo aceito** numa propriedade ordinal (escala do pior ao melhor,
  como durabilidade por agente; material sem nível nunca passa). Ranking por soma
  ponderada, TOPSIS ou PROMETHEE II, pesos por AHP, funil de eliminação (com
  o passo em que cada material reprovado caiu, e se caiu por falta de dado),
  excluídos por dado ausente e análise de sensibilidade. Estudos salvos
  reexecutam para a mesma resposta, levam notas por estágio e por estudo (a
  do estudo se edita direto em "Meus estudos"), guardam um histórico de
  execuções com nome para comparar duas versões, e
  saem como arquivo JSON versionado que outra pessoa importa (o arquivo é só
  dado: nada nele é executado). A tabela de resultado se copia como TSV, e um
  registro próprio se duplica como cópia editável.
- **Paleta de comandos e desfazer** — a barra do topo (Ctrl/Cmd+K ou `/`) leva a qualquer tela, material, processo,
  caderno ou estudo salvo, e executa ações (nova seleção, mapa E × ρ, comparar favoritos, alternar tema, fixar a página,
  ver atalhos; D-207). Os registros vêm de `GET /api/search`, leve e ordenado por relevância ("aço" acha os aços antes de
  "Traço"), sem baixar o catálogo. O menu lateral recolhe grupos, guarda **Fixados** e **Recentes** neste aparelho, e a aba do
  navegador leva o nome da tela ou do registro; fichas de material e cadernos ganharam trilha. Excluir um estudo, uma fonte, uma nota ou um caderno mostra um aviso com
  **Desfazer** (o servidor só apaga quando o aviso vence). O catálogo vem em **páginas de 50** (D-217): busca sem
  acento e por relevância, chips de classe, subclasse, qualidade e demonstração com a contagem que cada opção deixaria,
  ordem por nome, classe ou valor de uma propriedade (sem valor por último), colunas escolhidas e tudo isso no endereço;
  `GET /api/materials/busca` aceita `limit`/`offset`/`facetas` e `GET /api/materials` aceita `limit`/`offset` e responde
  `X-Total-Count` (sem `limit`, ambos devolvem tudo, como antes). A tabela permite marcar linhas para **Comparar selecionados**. A página inicial cumprimenta pelo nome e
  traz uma caixa para perguntar ou buscar e uma lista com abas: Sugeridos, Recentes, Favoritos, Estudos e Novidades. No catálogo, as
  famílias ficam em árvore ao lado da tabela.
- **Mapas** — mapas de Ashby com escala log, envelopes por classe e linhas de
  índice cuja inclinação é derivada da própria expressão (`E/ρ` → 1,
  `E^(1/2)/ρ` → 2). Um eixo pode ser uma propriedade ou um índice.
- **Comparar** — tabela com proveniência de cada valor, gráficos, comparações
  guardadas com nome na conta ([D-303](docs/DECISIONS.md)), busca de
  **materiais semelhantes** a uma referência, com peso e critério por
  propriedade e uma tolerância de ±x% ("dentro da faixa" conta como igual),
  geral ou própria de cada propriedade, e
  **índices calculados** (os do catálogo ou uma expressão montada na
  calculadora, validada e calculada no servidor, com a coluna marcada como
  "Calculada").
- **Calculadora de índice** — em Seleção, Mapas, Estágio de gráfico e Comparar:
  cartões das propriedades (lidos da API, por categoria, com busca sem acento)
  que se arrastam ou se clicam para a fita, teclado científico (√, ∛, xʸ, x²,
  1/x, |x|, ln, log, eˣ, mín, máx, π, e) e um visor em KaTeX que mostra
  "Módulo de Young / Densidade" como fração, com validade, dimensão e unidade
  vindas do servidor. O nome interno da propriedade nunca aparece; o modo
  "Digitar" guarda a sintaxe para quem prefere escrever.
- **Projetos com peças** — o que se está fazendo, peça por peça (a mesa é o tampo, as pernas e os pregos): cada peça tem papel, quantidade, massa, material do catálogo e o estudo de seleção que o decide; o servidor soma massa, custo do material, energia incorporada e CO₂ da fase de material, diz o motivo de cada ausência e recusa o total quando falta dado ([D-257](docs/DECISIONS.md)).
- **Ensaio do projeto** — confere o material de cada peça contra os limites do estudo ligado a ela (Passa, Não passa ou Sem dado, julgado pelo motor da Seleção) e só carimba "Solucionado" quando todas passam ([D-260](docs/DECISIONS.md)). Uma peça também pode declarar um **caso de carga** do Dimensionar: passa quando a massa informada chega à massa mínima calculada para o material ([D-261](docs/DECISIONS.md)). O projeto e o ensaio saem como **laudo do projeto**, para imprimir ou em planilha, CSV e Word ([D-263](docs/DECISIONS.md)).
- **Laudo do projeto emitido** — a versão fixa do projeto e do seu ensaio, com número, código de verificação, QR, envio por e-mail e PDF assinado, como no laudo de um estudo ([D-304](docs/DECISIONS.md)).
- **Bandeja** — o que você separou para o trabalho, guardado na conta: materiais, fixações e ferramentas (processos e calculadoras). Entra arrastando um envelope da gaveta ou pelo botão "Levar para a bandeja", e o material levado vai para a peça de um projeto com um arrasto ou pelo menu ([D-258](docs/DECISIONS.md)). Na **bancada**, a faixa "Da bandeja" leva esses materiais ao mapa (destaque), ao comparador, ao Custo e ao Eco, arrastando ou pelo botão ([D-259](docs/DECISIONS.md)).
- **Cadernos** — o NotebookLM dentro do app: cadernos privados com fontes
  próprias (PDF, DOCX, TXT, MD, texto colado, ficha de material, estudo salvo)
  e **fontes externas** (link de site, vídeo do YouTube com a transcrição
  colada, Wikipédia, artigos da OpenAlex, busca na web). Conversa com citação
  por trecho e um **Estúdio** que gera, a partir das fontes:
  - **relatório**, **cartões didáticos**, **teste**, **tabela de dados** e
    **mapa mental** (DOCX, CSV/XLSX, SVG e PNG);
  - **resumo em áudio** — dois apresentadores lidos pela voz do navegador, com
    transcrição e velocidade (roteiro em DOCX e TXT);
  - **resumo em vídeo** — os slides avançam com a narração, com legenda e
    velocidade (PPTX com a narração nas notas);
  - **apresentação de slides** — com notas do apresentador e tela cheia (PPTX,
    e PDF pela impressão do navegador);
  - **infográfico** — dados em destaque, pontos e etapas em paisagem, retrato
    ou quadrado (SVG e PNG).

  Todo número de uma resposta ou de um item tem de estar no trecho que ele
  cita, e todo arquivo exportado leva as referências.

**Ferramentas**

- **Dimensionar** — sete casos de carga padrão (tirante, viga, placa, coluna);
  a massa sai como `fator estrutural / índice`, e o objetivo custo reaproveita
  a mesma derivação. Mostra o esquema do caso (que muda com o apoio) e o
  resultado em barras (D-216).
- **Custo** — custo por peça sobre os processos compatíveis, termo a termo
  (material, ferramental, operação, capital), com a curva custo × lote e a
  comparação de até 5 materiais (D-216).
- **Eco** — auditoria ecológica em cinco fases (material, manufatura,
  transporte, uso, fim de vida), em energia e carbono, de um produto com vários
  componentes e vários trechos de transporte, e sete rotas de fim de vida
  (D-121). **Exportável** em CSV, XLSX, HTML, DOCX e PPTX (menu "Exportar"):
  por componente e por trecho, com a razão escrita de cada ausência e a fonte,
  a qualidade e a licença de cada dado lido (D-172). Produto, cenários A × B e
  premissas ficam no endereço, as premissas ficam sempre à vista, e a **cascata
  por fase** (contribuição acumulada, fase sem dado como lacuna) vem do
  servidor (D-216).
- **Sintetizar** — compósito de dois constituintes, espuma e **painel
  sanduíche**, cada valor com a lei que o produziu e a sua base; e a
  **varredura de família** (seção "Varrer"), que mostra como um índice anda ao longo da
  razão núcleo/face do painel ou da fração do compósito, sem gravar nada.
- **Baterias** — dimensionamento de um pack a partir de químicas de célula
  catalogadas, cada uma com a sua fonte.
  Inclui o **gráfico de Ragone** (energia × potência específicas, com linhas
  de iso-tempo calculadas no servidor; a base da potência não é declarada no
  catálogo e a figura avisa), com a química escolhida em destaque (D-216).

Nas cinco ferramentas os parâmetros ficam à esquerda e o resultado à direita (embaixo, no celular), e em
Dimensionar, Custo, Eco, Sintetizar e Baterias o que se digitou vai para o endereço: recarregar não perde nada e
"Copiar o link desta configuração", no menu "⋯" do cabeçalho, entrega a mesma conta a outra pessoa (D-212). Os
números com que cada uma abre vêm do servidor (`GET /api/padroes`, D-216): a tela não guarda cópia deles.

**Dados**

- **Catálogo** e **Processos** — materiais e processos em taxonomias
  navegáveis, com ficha e proveniência de cada valor.
- **Glossário** — o que cada propriedade significa e como se mede, em
  verbetes autorais com fonte, licença e estado de revisão (sem valores típicos).
  A dica "?" aparece na ficha, na Seleção guiada, no comparador e nos mapas.
  A aba **Famílias** (`/app/glossario/familias`) traz uma nota conceitual por
  família de materiais — o que ela é, por que se comporta assim, quando escolher
  e o que conferir —, que também aparece dobrada na ficha do material, sob a classe, e na página da
  família (`/app/catalogo/{slug}`). Metais, Cerâmicas e dois verbetes têm ilustrações 3D,
  com pausa e fora de escala (D-315). O Sintetizar tem a do painel sanduíche,
  e as fichas de oito processos mostram o processo em movimento, da fundição em areia à impressão 3D (D-318, D-321).
- **Meus registros** — registros próprios de cada pessoa, ao lado do catálogo
  compartilhado; favoritos e recentes.
- **Painel** — cinco abas sobre filtros de classe, subclasse, nível e demonstração (D-193): cobertura e
  composição (treemap), histograma, caixas, ranking por propriedade ou índice, correlação de Spearman,
  processos por família, qualidade por fonte e a sua própria atividade e uso de IA; clique leva ao
  catálogo, ao mapa ou ao comparador; CSV por aba.
- **Buscar por composição e designação** — no catálogo, `comp:Cr>=12`,
  `comp:Ni:8-10`, `norma:UNS` e `designacao:S30400` se combinam com AND/OR/NOT;
  a faixa de composição é lida por alcance, material sem o dado não passa e a
  busca diz quantos ficaram de fora. A ficha mostra composição (% em massa, com
  fonte) e designações (D-105), com a equivalência entre designações
  **declarada por fonte** (D-115), nunca inferida.
- **Curvas do material** — na ficha, tensão–deformação, dependência de
  temperatura ou de taxa, fadiga (S–N) e fluência como gráfico SVG próprio:
  uma série por parâmetro (cor, traço e marcador), faixa declarada, unidade de
  leitura e escala escolhidas na URL, tabela de pontos como alternativa textual
  e pontos em CSV/XLSX. Nada é interpolado nem reduzido a um valor único; sem
  curva, a ficha diz "Nenhuma curva cadastrada" (D-106). Abaixo da figura, "Ler
  um valor da curva" pergunta ao servidor o ponto que a fonte declarou
  exatamente naquele x (ausência escrita, nunca interpolada; a leitura feita vai no endereço e o link a refaz, D-175); uma trajetória
  (laço de histerese) leva setas no sentido do caminho, anel no início e losango
  no fim, e não oferece leitura num x. A ficha também traz as **propriedades
  ordinais** (escala cadastrada, nível do material, fonte e ausência escrita)
  (D-157).
- **Mudanças entre versões** — em `/app/catalogo/releases` (link discreto no
  catálogo), duas releases do mesmo catálogo oficial lado a lado: contagem de
  registros novos, alterados, desativados e inalterados, filtros por situação e
  classe, lista paginada e, por registro, cada campo "antes → depois" com a
  unidade e a natureza da mudança — valor, presença do dado, ou **só a escrita da
  fonte** (mesmo valor físico em outra unidade). Dado que apareceu ou sumiu é
  escrito por extenso ("declarado ausente pela fonte", "não cadastrado nesta
  release"), nunca como 0. Releases, filtros e registro aberto vivem na URL;
  CSV/XLSX no "Exportar ▾". O backend compara e converte; a tela só mostra
  (D-108). O seed demo traz duas versões de exemplo para ver tudo isso.
- **Importar** — CSV/XLSX com mapeamento de colunas, validação linha a linha,
  licença da fonte e reversão por lote; "Baixar modelo CSV" dá um arquivo com
  os cabeçalhos que o mapeamento reconhece e uma linha de exemplo, recusada na
  validação.
- **Catálogo oficial licenciado** — pipeline administrativo separado, com identidade externa/GRUID, SHA-256 por artefato, dry-run, proveniência de release e preservação lossless de valores que ainda não cabem no motor numérico. Os bytes licenciados ficam fora do Git; ver [`docs/18-catalogo-oficial-granta.md`](docs/18-catalogo-oficial-granta.md). Fontes abertas (Materials Project, Wikidata, JARVIS…) entram pelo mesmo pipeline, só com veredito APROVADA no portão de licença — [`docs/20-catalogo-fontes-abertas.md`](docs/20-catalogo-fontes-abertas.md) e [`docs/catalogo/fontes.md`](docs/catalogo/fontes.md); Wikidata e JARVIS-DFT estão aprovadas e têm coletor (`python -m app.catalog.collectors`, D-305).

**Documentos** — CSV, XLSX e HTML imprimível do catálogo e de cada estudo; o
**laudo de engenharia** de um estudo, em A4 para o cliente — capa, resumo executivo
com semáforo e gráficos, comparação, custo, impacto ambiental, fabricação e o anexo
técnico, tudo desenhado no backend — que o engenheiro **emite** numa versão congelada
com código de verificação e QR (D-241) e **envia ao cliente por e-mail**, com link só de leitura (com validade, revogável e com contagem de aberturas) e o laudo em anexo —
o PDF que o engenheiro assinou, quando anexado (D-242 e D-243, SMTP configurável, `mock` por padrão); o laudo também sai em **Word e PowerPoint** editáveis (D-243); e o **cartão de material para CAE** de cada material
(Ansys MAPDL e Workbench, Abaqus, Nastran `MAT1`, LS-DYNA `*MAT_ELASTIC` e MatML 3.1, mais
os cartões térmicos e os elastoplásticos com a curva e a série que o usuário
escolhe), no sistema de unidades que o usuário escolhe, com propriedade não
cadastrada omitida e nunca zerada ([`docs/10-relatorios.md`](docs/10-relatorios.md), D-104).

## Princípios que não se negociam

São o que sustenta a alegação de que a seleção é reprodutível. Detalhe e
motivo de cada um em [`CLAUDE.md`](CLAUDE.md) e [`docs/CLAUDE.md`](docs/CLAUDE.md).

1. **Não inventar propriedades de materiais.** Só existe o valor cadastrado ou
   importado, com fonte.
2. **Todo cálculo numérico é determinístico e vive no backend** — inclusive o
   que parece apresentação, como a inclinação de uma linha de índice.
3. **A IA não calcula e não inventa número.** Toda saída dela passa por
   guardrails. No assistente de projeto, cada limite diz de onde veio o número
   ([D-224](docs/DECISIONS.md)): do texto do usuário, de um cenário de uso da
   tabela curada (com fonte) ou, em último caso, de uma faixa sugerida pela IA,
   conferida contra o catálogo, marcada "Sugestão da IA, revise" e nunca
   aplicada sem confirmação.
4. **Ausência nunca vira zero** — nem no banco (`is_missing=True`, campos
   `NULL`), nem na tela, onde ela tem rótulo escrito.
5. **Rastreabilidade de unidades:** valor e unidade originais, valor
   normalizado, unidade canônica e método de conversão, sempre pelo Pint.
6. **Sem segredos versionados.** Tudo por variável de ambiente; há
   `.env.example`.
7. **Dados de demonstração são marcados** (`is_demo`) e criados ou apagados só
   pelo caminho de [`docs/15-dados-demonstrativos.md`](docs/15-dados-demonstrativos.md).

## Arquitetura

Monorepo com backend e frontend desacoplados e um contrato de tipos único:

| Pasta | O quê |
|---|---|
| `apps/api` | FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, Pint. SQLite em desenvolvimento e nos testes; PostgreSQL em produção. |
| `apps/web` | Next.js 16 (App Router, build com `--webpack`), React 19, TypeScript estrito, Tailwind, TanStack Query. Sistema de design próprio (MSDS), sem biblioteca de componentes; Plotly só para os mapas. |
| `packages/shared-types` | O contrato de tipos canônico, importado por `apps/web` via npm workspace. |
| `docs/` | Documentação, decisões ([`DECISIONS.md`](docs/DECISIONS.md)) e ADRs. |

No backend o fluxo é `routers` (HTTP fino) → `services` (regras e orquestração)
→ `repositories` (único acesso ao banco, sempre parametrizado) → `models`.
Regras puras em `domain`, cálculo em `calculations`, e ainda `importers`,
`exporters`, `ai`, `knowledge`, `notebooks` e `integrations` (a única porta de
saída para a rede, por `safe_fetch.py`). Visão completa em
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Como rodar localmente

Pré-requisitos: **Python 3.11+**, **Node.js** com npm (a CI usa Node 22) e git.

### Backend

```powershell
# Windows / PowerShell
cd apps\api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"            # extras: postgres, billing, ai, knowledge
copy .env.example .env
python -m alembic upgrade head
python -m app.db.seed              # base de demonstração
python -m app.db.seed_extended     # opcional: +70 de exercício e +593 do catálogo demo ampliado (D-185), com designação, composição e curva (668 materiais; com os 10 das releases de exemplo, 678 `is_demo`), 51 propriedades numéricas (D-188; três escalas Rockwell no D-255) e 144 processos (D-192)
python -m app.db.demo_coverage     # quem tem (e quem não tem) designação, composição e curva
uvicorn app.main:app --reload      # http://localhost:8000/docs (só fora de produção, D-223)
```

```bash
# Linux / macOS
cd apps/api
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
python -m alembic upgrade head
python -m app.db.seed
python -m app.db.seed_extended
uvicorn app.main:app --reload
```

### Frontend

```powershell
cd apps\web                        # bash: cd apps/web
npm install
copy .env.local.example .env.local # bash: cp .env.local.example .env.local
npm run dev                        # http://localhost:3000
```

Atalhos para Windows em [`scripts/`](scripts/): `seed.ps1`, `dev-api.ps1`,
`dev-web.ps1`.

**Login.** Toda tela da ferramenta exige login pelo Google — não existe senha
em lugar nenhum do sistema. Para entrar localmente, crie um cliente OAuth e
preencha `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` e `SESSION_COOKIE_SECURE=false`
no `apps/api/.env` (o passo a passo está comentado no próprio `.env.example`).
Depois, ou use `ACCESS_MODE=open`, ou conceda a assinatura à sua conta com
`python -m app.admin.grant_subscription --email voce@exemplo.com`.

## Testes e integração contínua

```powershell
cd apps\api; .\.venv\Scripts\Activate.ps1   # bash: source .venv/bin/activate
ruff check app; black --check app; pytest

cd apps\web
npm run typecheck; npm run lint; npm run test; npm run build
npm run test:e2e                            # Playwright, API e banco próprios
```

Os testes do backend rodam em SQLite em memória e **não têm rede** — o
`conftest.py` reprova quem tentar sair. Pelo último registro em
[`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) (medido em 02/11/2026), são **5393 testes de backend** (190 arquivos) e **1588 de frontend** (144 arquivos), fora os de E2E.

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda em todo PR e em
todo push para `main`: **Backend** (Python 3.11 e 3.12: ruff, black, pytest com
serviço PostgreSQL e SQLite em memória, migrações e seed num banco limpo),
**Migrações (PostgreSQL)** (com testes de concorrência multithread de cotas),
**Frontend** (typecheck, lint, test, build), **E2E (Playwright)** e
**Lighthouse**. Nenhum passo é informativo; os checks obrigatórios impedem o
merge.

## Deploy

| Peça | Onde |
|---|---|
| Frontend | Vercel — publica sozinho a cada push em `main` |
| API | Fly.io — `release_command` aplica as migrações antes do tráfego |
| Postgres | Neon |

**A API é servida pela origem do frontend** (`rewrites()` no
`next.config.mjs`): com `…vercel.app` chamando `…fly.dev` direto, o cookie de
sessão `SameSite=Lax` não viajaria e o login entraria em laço sem erro em log
nenhum.

Mesclar um PR **não** implanta a API nem semeia o banco. As operações são
workflows de disparo manual na aba *Actions*:

| Workflow | Quando |
|---|---|
| **Deploy da API** (`deploy-api.yml`) | Depois de todo merge que toque `apps/api/**`. Sai só da `main` e espera a CI daquele commit ficar verde (D-223). |
| **Administração do banco** (`admin-banco.yml`) | `semear_referencia` para referência real; `semear_demo` para o catálogo fictício, aditivo e idempotente (D-189: só acrescenta o que falta); também `migrar`, `excluir_demo`, `catalogo_oficial_validar`, `catalogo_oficial_importar`, `conceder` e `revogar`. |
| **Provedor de IA** (`provedor-ia.yml`) | Trocar a IA (`gemini`, `groq`, `mock`); confere em `/api/health`. |
| **Modo de acesso** (`modo-acesso.yml`) | `abrir` para uma turma, `restaurar_assinatura` depois. |
| **Base de conhecimento (Cérebro)** (`conhecimento.yml`) | `ingerir` depois de um PR que mexa em `Cérebro/` ou no manifesto — baixa do LFS só o que o banco ainda não tem (com `arquivos: Links.md`, só ele, sem baixar nada); `embeddings` para gerar vetores já; `status` para o retrato. **Sem execução noturna** (D-203): os vetores só saem rodando `embeddings` à mão. Nunca envia trecho de documento da lista de remoção. |

`/api/health` responde sem tocar no banco (é o que o Fly sonda); `/api/health/db`
confere o banco com um `SELECT 1`. Em produção não há `/docs`, `/redoc` nem
`/openapi.json` (`API_DOCS_ENABLED` força). Login, IA, exportações e escritas dos
Cadernos têm limite por minuto (`RATE_LIMIT_*`, 429 com `Retry-After`), e o
token de sessão fica no banco só como SHA-256 (D-223).

Roteiro completo, com o porquê de cada passo, em
[`docs/13-deploy.md`](docs/13-deploy.md).

## IA a custo zero

- **O padrão do código e dos testes é o `mock`**: determinístico, sem rede e
  sem chave. `AI_PROVIDER=` (vazio) desliga a camada, e o resto do sistema
  funciona igual.
- **A IA oficial é o Gemini no plano gratuito do Google AI Studio**, pelo
  provedor `openai-compat`. A chave sai de um projeto **sem faturamento**: ao
  passar do limite a API responde 429, nunca cobra. **Nunca ligue o
  faturamento** — nem crédito promocional.
- O **áudio e o vídeo do Estúdio falam pela voz do navegador**
  (`speechSynthesis`), sem TTS pago — por isso não há MP3 nem MP4 para baixar,
  só o roteiro e o deck. As vozes em português dependem do sistema do aluno; a
  tela avisa quando não há voz pt-BR e a transcrição continua lá.
- A **busca na web** e a **OpenAlex** dos Cadernos vêm **desligadas** até haver
  uma chave gratuita de conta sem forma de pagamento. Esgotada a franquia, a
  função para com o motivo escrito na tela.
- O **RAG sobre o Cérebro** (livros, fichas Granta, artigos e o `Links.md`)
  junta busca por palavras (BM25) e por vetores do `gemini-embedding-001` com
  768 dimensões, gerados à noite com a sobra da cota gratuita. Esgotada a
  cota, a busca cai para as palavras, sem erro na tela. No plano gratuito o
  Google pode usar o texto enviado — o autor aceitou isso para os livros do
  Cérebro ([D-101](docs/DECISIONS.md)).
- O **assistente de projeto** (`POST /api/ai/plan`, D-224) entende pedidos em
  linguagem comum ("quero fazer uma roupa de esqui") e devolve as partes do
  projeto, os limites de cada uma com a origem do número e os primeiros
  materiais do catálogo pela seleção determinística. `POST /api/ai/plan/run`
  roda de novo com as escolhas da pessoa. O mesmo pedido reaproveita a resposta
  sem gastar a cota; se o modelo falhar, as regras locais respondem. No Início
  ele é o "Assistente de projeto" (D-225): a proposta mostra, em chips, de onde
  veio cada número (Você, Cenário com fonte, ou "Sugestão da IA, revise", que
  fica desmarcada até a pessoa confirmar), e "Abrir na Seleção" leva a parte
  para o estudo. Na Seleção, o mesmo plano interpreta o texto enquanto se digita.
- **Sugestões da IA em todas as ferramentas** (`POST /api/ai/suggest`, D-228):
  `{tool, context}` para 16 ferramentas (Mapas, Comparar, Catálogo, Ficha,
  Processos, Glossário, Sintetizar, Painel, Meus registros, Importar,
  Dimensionar, Custo, Eco, Baterias e as duas telas de Admin) devolve até três
  sugestões com ações tipadas (`set_axes`, `apply_preset`, `compare`,
  `set_param`, `map_column`, `fill_text`…). O servidor valida o contexto e o
  completa a partir do banco ou do próprio cálculo; os números da resposta só
  vêm daí; nada é aplicado sem o clique; se o modelo falhar, as regras locais
  respondem. `GET /api/ai/status` diz o modelo, o host e as capacidades
  configuradas, e `POST /api/ai/diagnostico` testa texto/JSON, embeddings e
  busca na web ao vivo — na interface, em Aparência → "Testar a IA agora".
  Na interface (D-229, D-230b), o botão **"Sugestão da IA"** de Mapas, Comparar, Catálogo,
  Ficha do material, Glossário, Processos, Importar, Dimensionar, Custo, Eco,
  Baterias, Sintetizar, Painel, Meus registros e das duas telas de Admin (as 15
  telas) só consulta o modelo ao clicar; cada sugestão é um cartão e cada botão
  dele aplica a ação na tela (eixos do mapa, filtro do catálogo, coluna do
  arquivo, um parâmetro do cálculo, o rascunho de uma descrição…) só quando você
  clica — e o campo que mudou fica marcado por um instante.
- Outros provedores (`claude-api`, `claude-cli`, Groq, Ollama local) são troca
  de variável; serviço, guardrails e interface não mudam.

Detalhes em [`docs/09-camada-ia.md`](docs/09-camada-ia.md) e
[`docs/13-deploy.md`](docs/13-deploy.md) §5-quinquies e §5-sexies.

## Contribuir

Todo PR atualiza, **no mesmo PR**, o texto que a mudança tornou falso: este
README, as decisões, o backlog, o registro de sessão e o documento da área
tocada. PR sem isso está incompleto — a regra completa está em
[`docs/CLAUDE.md`](docs/CLAUDE.md) §1.12, e o modelo de PR em
[`.github/pull_request_template.md`](.github/pull_request_template.md).

## Para agentes de IA

Leia [`AGENTS.md`](AGENTS.md) antes de escrever qualquer código: ele dá a ordem
de leitura obrigatória. As regras vivem em [`CLAUDE.md`](CLAUDE.md) e
[`docs/CLAUDE.md`](docs/CLAUDE.md); os arquivos de instrução de cada ferramenta
(`GEMINI.md`, `.cursor/rules/`, `.github/copilot-instructions.md`,
`.windsurf/rules/`, `.clinerules/`, `.agent/rules/`, `.rules`,
`CONVENTIONS.md`) apenas apontam para eles.

## Documentação

**Comece por [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md)** (ou, para escrever a monografia, por [`docs/TCC_GUIA.md`](docs/TCC_GUIA.md)).

| Documento | Para quê |
|---|---|
| [`docs/TCC_GUIA.md`](docs/TCC_GUIA.md) | Porta de entrada da monografia: método, arquitetura, funcionalidades com a D-NN, números e limitações. |
| [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) | Estado do projeto, o que falta, riscos. |
| [`docs/CLAUDE.md`](docs/CLAUDE.md) | Guia de desenvolvimento: regras, armadilhas, o que não alterar. |
| [`docs/REGRAS_POR_AREA.md`](docs/REGRAS_POR_AREA.md) · [`docs/ESTADO_ATUAL.md`](docs/ESTADO_ATUAL.md) | Regras operacionais por área; histórico narrativo detalhado. |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Módulos, dados, APIs, banco. |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) · [`docs/adr/`](docs/adr/) | Por que foi decidido assim, com as alternativas. |
| [`docs/TODO.md`](docs/TODO.md) | Backlog priorizado. |
| [`docs/CHANGELOG_SESSION.md`](docs/CHANGELOG_SESSION.md) | O que mudou em cada sessão. |
| [`docs/01-visao-geral.md`](docs/01-visao-geral.md) · [`04`](docs/04-metodologia-selecao.md) | Problema e metodologia de Ashby. |
| [`docs/03-modelo-de-dados.md`](docs/03-modelo-de-dados.md) · [`05`](docs/05-tratamento-unidades.md) | Modelo de dados; unidades e proveniência. |
| [`docs/06-importacao.md`](docs/06-importacao.md) | Importação e segurança. |
| [`docs/07-selecao-deterministica.md`](docs/07-selecao-deterministica.md) | Estágios, índices, ranking. |
| [`docs/08-visualizacao.md`](docs/08-visualizacao.md) | Mapas, linhas de índice, comparador. |
| [`docs/09-camada-ia.md`](docs/09-camada-ia.md) | Camada de IA, guardrails, Cadernos, o Estúdio e as fontes externas. |
| [`docs/10-relatorios.md`](docs/10-relatorios.md) | Exportação, relatório e laudo. |
| [`docs/11-usabilidade.md`](docs/11-usabilidade.md) | Instrumento do teste com usuários. |
| [`docs/12-estudo-de-caso.md`](docs/12-estudo-de-caso.md) | O tirante leve e rígido, do enunciado ao relatório. |
| [`docs/13-deploy.md`](docs/13-deploy.md) | Deploy e operação pelos workflows. |
| [`docs/14-plataforma-selecao.md`](docs/14-plataforma-selecao.md) | Comparação com o modelo funcional do Granta EduPack. |
| [`docs/15-dados-demonstrativos.md`](docs/15-dados-demonstrativos.md) | Como criar e apagar dado fictício. |
| [`docs/18-catalogo-oficial-granta.md`](docs/18-catalogo-oficial-granta.md) | Pipeline, identidade, bundle e cutover do catálogo oficial licenciado. |
| [`docs/19-inventario-instalacao-granta.md`](docs/19-inventario-instalacao-granta.md) | Inventário auditado dos bancos, ProductConfig, Templates, Attribute Notes, Exporters e módulos da instalação. |
| [`docs/20-catalogo-fontes-abertas.md`](docs/20-catalogo-fontes-abertas.md) · [`docs/catalogo/fontes.md`](docs/catalogo/fontes.md) | Portão de licença do catálogo complementar: fontes abertas, bases comerciais recusadas e vereditos por fonte (D-103, rascunho). |
| [`docs/22-oficina.md`](docs/22-oficina.md) | Ambiente "Oficina" (D-256): o método como um local de trabalho — regras das texturas, arquivo de gavetas e o roteiro das próximas camadas (projeto com peças, bandeja, bancada, ensaio). |
| [`docs/23-guia-de-voz.md`](docs/23-guia-de-voz.md) | Guia de voz dos textos da tela (D-274): regras, trocas de palavras, glossário e verbos dos botões |

## Licença

MIT — ver [`LICENSE`](LICENSE).
