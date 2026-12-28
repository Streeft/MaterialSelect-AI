# Guia permanente para sessões do Claude Code

Memória de longo prazo do projeto. O `CLAUDE.md` da raiz é a versão curta que o
Claude Code carrega automaticamente; **este arquivo é a versão completa**. Se os
dois divergirem, o da raiz vence para o que ele cobre, e este expande o resto.

---

### Catálogo oficial licenciado

Antes de mexer na base oficial, leia D-102 e
[`18-catalogo-oficial-granta.md`](18-catalogo-oficial-granta.md). O corpus
licenciado não é seed nem arquivo de fixture: fica fora do Git. Qualquer carga
oficial precisa passar pelo bundle canônico, dry-run, limpeza do demo e
`CatalogImportRun`. Não deduplique por nome e não reduza curva/equação a
escalar para fazê-la caber no modelo existente. Fonte **aberta** só entra com
veredito APROVADA em [`catalogo/fontes.md`](catalogo/fontes.md), pelo mesmo
pipeline ([D-103](DECISIONS.md), rascunho;
[`20-catalogo-fontes-abertas.md`](20-catalogo-fontes-abertas.md)).

## 1. Decisões que NÃO devem ser alteradas

Estas não são preferências. São o que sustenta a alegação central do trabalho —
que a seleção é reprodutível e auditável. Mudar qualquer uma exige conversar com
o autor primeiro.

### 1.1 Não inventar propriedades de materiais
Só existem valores explicitamente cadastrados ou importados. Nenhum valor
estimado, interpolado ou "razoável" entra no sistema sem ser marcado como tal.

### 1.2 Todo cálculo numérico é determinístico e vive no backend
Nas camadas `calculations` e `domain`. **Inclusive o que parece apresentação**:
inclinação de linha de índice, vértices de envelope, escores normalizados.
Nunca calcule uma dessas grandezas num componente React
([ADR 0004](adr/0004-geometria-de-graficos-no-backend.md)).

### 1.3 Dado ausente nunca vira zero
`is_missing=True` com campos numéricos `NULL`. Centralizado em
`app/domain/data_quality.py`. Em gráficos, uma lacuna é uma lacuna: heatmap com
`hoverongaps: false`, coordenadas paralelas com `connectgaps: false`, radar que
omite o material incompleto e diz quem omitiu.

E não vale só para número: **nenhum campo opcional é preenchido na gravação com
um valor plausível**, porque o palpite depois se comporta como se tivesse sido
informado e passa à frente da fonte que ele deveria substituir
([D-21](DECISIONS.md)).

### 1.4 Rastreabilidade de unidades
Preserve **valor original + unidade original + valor normalizado + unidade
canônica + método de conversão**. Conversão só via `app/calculations/units.py`.

> Cuidado que já causou bug: `value_min`, `value_max` e `uncertainty` ficam
> gravados na unidade **original**. Limites convertem com `to_canonical`;
> incertezas com `to_canonical_delta` (±5 °C é ±5 K, não ±278 K).

### 1.5 A IA nunca produz números
Ela interpreta, sugere e explica. Ao mexer em `app/ai/`, não afrouxe (as três
regras abaixo valem para a origem `usuario`; no assistente de projeto, `/ai/plan`,
há duas outras origens de número, com as salvaguardas do parágrafo seguinte):
- **ancoragem numérica** — todo número de uma restrição proposta tem de aparecer
  no enunciado do usuário, *inclusive quando uma conversão estaria correta*;
- **unidade explícita** — limiar sobre propriedade dimensionada não pode omitir
  a unidade;
- **trechos recuperados são vocabulário, nunca número** — o que `app/knowledge/`
  traz do Cérebro (`ProblemContext.retrieved`/`ResultContext.retrieved`) pode
  ensinar terminologia ao modelo e, em `explain()`, ser citado; não pode virar
  o número de uma restrição. Isso é garantido por `guardrails.check_constraint`
  e `guardrails.ungrounded_numbers` nunca lerem `context.retrieved` — nenhuma
  das duas sabe que o campo existe —, não por convenção de prompt nem por
  disciplina do provedor.

**Assistente de projeto (`/ai/plan`, [D-224](DECISIONS.md), decisão do usuário em
12/11/2026).** Além do texto do usuário, um número pode vir de um cenário de
`use_scenarios.py` (o modelo escolhe o id; o servidor expande da tabela, que tem
fonte) ou ser `sugestao_ia`, que exige unidade compatível e valor dentro de
`observed_ranges`, aparece como "Sugestão da IA, revise" e não entra na execução
sem `confirmed`. Não afrouxe nenhuma das três checagens e não deixe o modelo
escrever a origem `cenario`. A interface (D-225) mostra a origem de cada número
num chip e deixa a sugestão desmarcada até a pessoa confirmar.

O provedor recebe só o catálogo e o texto. Nunca lhe passe uma sessão de banco
nem o avaliador de expressões.

Com provedor real (`claude-api`, `claude-cli`, `openai-compat`), duas coisas não
são negociáveis e já estão estruturadas em `app/ai/model_base.py`
([D-35](DECISIONS.md)) — o nome do arquivo não traz "claude" de propósito, porque
as garantias são da camada e não de um fornecedor ([D-36](DECISIONS.md)): o
modelo escolhe um índice **pelo slug** e a expressão vem do catálogo depois — não
peça esse campo ao modelo; e as ressalvas da explicação vivem em
`app/ai/caveats.py`, fora do esquema enviado. O padrão continua `mock`, o único
determinístico.

### 1.6 Nenhum `eval`/`exec`
Expressões passam por `ast.parse` + whitelist + interpretador manual em
`app/calculations/expressions.py`.

### 1.7 Não altere o tratamento de BEGIN em `app/tests/conftest.py`
O pysqlite emite BEGIN sozinho, e só antes de DML — nunca antes de SAVEPOINT.
Sem os listeners que tiram o BEGIN do driver, **um teste cuja primeira instrução
seja uma escrita escapa do rollback e vaza para todos os testes seguintes**.
`app/tests/test_isolation.py` é o canário que protege isso; se ele ficar
vermelho, o isolamento quebrou.

### 1.8 O arquivo exportado não leva aviso de limitação nem de dado demonstrativo
O compromisso do item 5 da proposta foi revogado em [D-138](DECISIONS.md), por
decisão do autor. Seguem em todo arquivo a fonte, a qualidade e a licença de
cada valor; o marcador `is_demo` segue no dado.

### 1.9 Sem segredos versionados
Configuração por variáveis de ambiente. Há `.env.example`.

### 1.10 Login é só por terceiros (Google). Nunca senha
Nenhum formulário de e-mail/senha, nenhum hash de senha para gerenciar. A
sessão é uma linha de banco (`UserSession`), não um JWT — logout precisa
revogar de verdade. O catálogo continua compartilhado entre todo usuário
autenticado; só `SelectionStudy` é escopado por `Project`. Ver
[D-42](DECISIONS.md).

### 1.11 Dado de demonstração: criar e apagar têm um caminho só
A regra completa está em [`15-dados-demonstrativos.md`](15-dados-demonstrativos.md)
— leia antes de escrever um seed novo, qualquer que seja a ferramenta ou
IDE. Resumo do que não muda:

- **Toda linha fictícia se declara por `is_demo=True`** no seu próprio
  modelo. Nenhuma outra convenção (nome de arquivo, comentário, prefixo no
  nome do registro) é lida por código nenhum.
- **Todo módulo de seed novo tem de estar ligado a `admin-banco.yml`**
  (ação `semear_demo`) e a `scripts/seed.ps1`, na sequência certa. Um módulo
  desconectado — mesmo idempotente, mesmo com o próprio `main()` — é
  invisível: `semear_demo` termina verde sem nunca o executar. Foi exatamente
  isto, com os 70 materiais de `apps/api/app/db/seed_extended.py`, que
  ficou fora do ar por dias ([D-71](DECISIONS.md)).
- **Apagar dado fictício usa `apps/api/app/db/clear_demo.py`**
  (`python -m app.db.clear_demo`, ação `excluir_demo`), que remove toda linha
  `is_demo=True` nos modelos marcáveis (material, processo, modal, química,
  índice, fonte e, desde o D-105, designação e linha de composição), não
  importa em qual módulo nasceu. Fonte demo ainda citada
  por linha real faz a limpeza abortar. É uma exceção estreita à regra geral do
  catálogo (dado real se preserva/desativa) válida só porque `is_demo=True`
  declara que aquela linha é fictícia ([D-72](DECISIONS.md), D-102).

### 1.12 Documentação anda junto do código, no mesmo PR
Toda mudança de código ou funcionalidade nova atualiza, **no mesmo PR**, o
texto que ela tornou falso. Documento desatualizado não é neutro: o próximo
agente o lê como regra e reintroduz o defeito que a mudança corrigiu — foi
assim que o `README.md` passou meses dizendo que a Fase 7 estava parcial e que
o seed carregava 5 materiais.

| Arquivo | Quando atualizar |
|---|---|
| `README.md` | Funcionalidade visível, comando, requisito, workflow ou configuração que o leitor de fora precisa conhecer. |
| `docs/DECISIONS.md` | Sempre que se escolhe um desenho entre alternativas: decisão nova (`D-NN`), com o porquê e o que foi descartado. Nunca reescreva uma decisão antiga para concordar com o código; registre a que a substitui. |
| `docs/TODO.md` | Item entregue, item novo descoberto, pendência que mudou de estado. |
| `docs/CHANGELOG_SESSION.md` | Toda sessão de trabalho, no topo. |
| `docs/PROJECT_CONTEXT.md` | Estado atual, a contagem de testes, funcionalidades, limitações e riscos que mudaram. |
| Documento da área | O de número que cobre o que foi tocado — `07-selecao-deterministica.md`, `09-camada-ia.md`, `10-relatorios.md`, `13-deploy.md`, `15-dados-demonstrativos.md`… |
| `docs/TCC_GUIA.md` | Porta de entrada de quem escreve a monografia: quando muda um número do §5 (materiais, propriedades, processos, testes), uma funcionalidade do §4 ou uma limitação do §6, atualize a linha e a data da medição ([D-194](DECISIONS.md)). |
| `docs/ESTADO_ATUAL.md` | Opcional: narrativa histórica, só quando houver decisão nova relevante. Não recebe contagem de testes. |
| `CLAUDE.md` (raiz) | Uma regra nova só se ela valer para toda sessão; o "Estado atual" ali é curto e não leva narrativa. |
| `.env.example` (`apps/api/`, raiz) | Toda variável de ambiente nova, renomeada ou com padrão novo, e a tabela do §6 deste arquivo. |

**Um PR sem isso está incompleto**, do mesmo jeito que um PR sem teste — e o
modelo em `.github/pull_request_template.md` pede a confirmação. Mudança
puramente mecânica (formatação, renomeação interna sem efeito visível) não
precisa tocar documento nenhum; na dúvida, ela precisa.

---

## 2. Idiomas

| Onde | Idioma |
|---|---|
| Interface e conteúdo para o usuário | **Português do Brasil** |
| Código: identificadores, funções, comentários, docstrings | **Inglês** |
| Mensagens de erro da API | **Português** (chegam ao usuário) |
| Mensagens de commit e documentação | **Português** |
| Rótulos de UI | Português, via `apps/web/lib/i18n.ts` |

Regra prática: se um humano lê na tela, é português; se um programador lê no
editor, é inglês.

---

## 3. Padrões de código

### Python
- SQLAlchemy 2.0: `Mapped[...]` / `mapped_column`.
- Pydantic v2. Campos numéricos com `allow_inf_nan=False`.
- Type hints em tudo. `from __future__ import annotations` no topo.
- `ruff` (E, F, I, UP, B) + `black`, ambos com `line-length = 100`.
- Docstrings explicam **por que**, não o que. O código já diz o que.

### TypeScript
- Modo estrito: `strict` + `noUncheckedIndexedAccess`. Indexar array devolve
  `T | undefined` — trate, não faça cast.
- Componentes acessíveis; estados de loading/erro/vazio **sempre** tratados.
- Nada de `any`. Se faltar tipo de biblioteca, declare em `apps/web/types/`.

### Nomenclatura
| Item | Convenção | Exemplo |
|---|---|---|
| Módulo Python | `snake_case` | `chart_service.py` |
| Classe Python | `PascalCase` | `ChartService` |
| Função/variável Python | `snake_case` | `to_canonical_delta` |
| Privado | prefixo `_` | `_draw_levels` |
| Componente React | `PascalCase.tsx` | `AshbyMap.tsx` |
| Rota Next | pasta em português | `app/mapas/page.tsx` |
| Slug de propriedade | `snake_case` | `modulo_young` |
| Slug de classe/índice | `kebab-case` | `viga-leve-rigidez` |
| Schema de saída | sufixo `Out` | `PropertyMapOut` |
| Schema de entrada | sufixo `In` ou `Request` | `ConstraintIn` |

---

## 4. Regras de arquitetura

- **Sem lógica de negócio nos routers.** Router valida HTTP e delega.
- **Só `repositories` toca o banco**, sempre parametrizado. Nunca SQL concatenado.
- **`domain` não importa SQLAlchemy nem FastAPI.** Se precisar, o desenho está
  errado.
- **Alembic é a fonte de verdade do schema.** Gere com
  `alembic revision --autogenerate` depois de alterar models. Nunca edite o banco
  à mão. `create_all` só no seed e nos testes.
- **Contrato de tipos: um arquivo só.** `packages/shared-types/index.ts` é
  canônico; `apps/web` o importa via npm workspace (`@materialselect/shared-types`,
  transpilado por `transpilePackages` em `next.config.mjs`), não mais por cópia
  manual. `apps/web/lib/types.ts` é um barril de reexportação — não escreva
  tipo novo ali (D-16/M4).

---

## 5. Testes

**Todo cálculo precisa de teste**: unidades, dado ausente, índices, ranking,
geometria, lei de potência, guardrails, exportação.

- Backend: pytest, SQLite em memória, isolamento transacional por teste.
- Frontend: Vitest para helpers puros; Testing Library para componentes.
- Ao corrigir um bug, **escreva o teste que falha antes da correção**. Vários
  testes atuais nasceram assim e o comentário diz qual bug guardam.

```powershell
cd apps\api; .\.venv\Scripts\Activate.ps1; pytest
cd apps\web; npm run typecheck; npm run lint; npm run test; npm run build
```

**End-to-end (A4):** `cd apps\web; npm run test:e2e` roda o Playwright
(`apps/web/e2e/`) — importar → selecionar → visualizar → exportar, contra API e
banco próprios (`apps/api/scripts/e2e_server.py`), em portas isoladas das de
desenvolvimento (8811/3011). É check obrigatório de CI (`E2E (Playwright)` em
`ci.yml`), que roda em três partes simultâneas (`--shard`), cada uma com servidor
próprio; rode localmente antes do PR para não descobrir uma falha só lá.

Toda rota exceto `/entrar` exige login (A5) — sem cliente OAuth de teste
utilizável em CI, a suíte não passa pelo Google: `playwright.config.ts` passa
`E2E_SESSION_TOKEN` para o processo da API, `app/db/seed.py`
(`seed_e2e_session`) grava uma sessão fixa com esse token só quando
`ENVIRONMENT=development`, e `apps/web/e2e/session.ts` injeta o mesmo token
como cookie `msai_session` no navegador antes da primeira navegação de cada
spec. Nenhuma rota de bypass é exposta pela API.

---

## 6. Como executar

### Backend
```powershell
cd apps\api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
copy .env.example .env
python -m alembic upgrade head
python -m app.db.seed
uvicorn app.main:app --reload      # http://localhost:8000
```

### Frontend
```powershell
cd apps\web
npm install
copy .env.local.example .env.local
npm run dev                        # http://localhost:3000
```

Atalhos em `scripts/`: `dev-api.ps1`, `dev-web.ps1`, `seed.ps1`. Há ainda
`protect-main.ps1`, que não é de desenvolvimento: aplica a *ruleset* de checks
obrigatórios no GitHub (seção 7).

### Variáveis de ambiente relevantes
A lista completa, com as receitas prontas de cada provedor, está em
`apps/api/.env.example` — ele é a fonte, esta tabela é o resumo.

| Variável | Padrão | Efeito |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./materialselect.db` | Banco. |
| `CORS_ORIGINS` | `http://localhost:3000` | Origens permitidas. |
| `ENVIRONMENT` | `development` | Rótulo livre de ambiente. |
| `APP_NAME` | `MaterialSelect` | Nome exibido nos metadados da API. |
| `UPLOAD_DIR` | `var/uploads` | Onde o arquivo espera enquanto o job de importação está aberto. |
| `MAX_UPLOAD_BYTES` | `5242880` (5 MiB) | Teto de um arquivo enviado. |
| `MAX_IMPORT_ROWS` | `5000` | Teto de linhas por importação; limita o tempo de validação e commit. |
| `AI_PROVIDER` | `mock` | `""` desliga a camada de IA por completo; `claude-api`, `claude-cli` e `openai-compat` ligam um modelo real ([09](09-camada-ia.md)). |
| `AI_API_KEY` | vazio | Token do `openai-compat`; no `claude-api` prefira exportar `ANTHROPIC_API_KEY`. Vazio é configuração válida (Ollama local). |
| `AI_MODEL` | `claude-opus-5` | O valor certo depende do provedor. |
| `AI_BASE_URL` | vazio, **sem padrão** | Raiz da API compatível com OpenAI, terminando em `/v1`. Sem padrão de propósito ([D-36](DECISIONS.md)). |
| `AI_JSON_MODE` | `schema` | `schema`/`object`/`prompt`. Degradar é decisão do operador, nunca queda silenciosa. |
| `AI_TIMEOUT_SECONDS` | `90` | O provedor de CLI precisa da ponta alta: ele sobe um processo antes de perguntar. |
| `AI_MAX_OUTPUT_TOKENS` | `16000` | Teto de uma resposta, pensamento e texto juntos. |
| `AI_CLI_COMMAND` | `claude` | Executável do `claude-cli`, resolvido no PATH. |
| `KNOWLEDGE_EMBEDDING_MODEL` | vazio | Liga a busca semântica do Cérebro e dos Cadernos (com `KNOWLEDGE_EMBEDDING_BASE_URL` ou `AI_BASE_URL`). Vazio: só léxica ([D-47](DECISIONS.md)). Em produção, `gemini-embedding-001`, gravado pelo workflow `provedor-ia.yml`. |
| `KNOWLEDGE_EMBEDDING_DIMENSIONS` | `0` | Tamanho pedido ao servidor (`dimensions`) e conferido em todo vetor devolvido; `0` não envia nada e aceita o tamanho nativo. Na receita do Gemini, **`768`** ([D-101](DECISIONS.md)), gravado junto com o modelo pelo `provedor-ia.yml` — a mesma identidade com que `conhecimento.yml` grava os vetores. Vetor de outro modelo ou dimensão fica fora da busca semântica. |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | URL da API no frontend. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | vazio | Login desligado (503) sem os dois. Sem padrão de propósito — não existe cliente OAuth que sirva para todo mundo ([D-42](DECISIONS.md)). |
| `ACCESS_MODE` | `subscription` | `open` libera a ferramenta a qualquer login Google, com o catálogo compartilhado ainda restrito a quem assina ([D-83](DECISIONS.md)). Em produção, trocado pelo workflow `modo-acesso.yml`. |
| `GOOGLE_ALLOWED_DOMAIN` | vazio | Vazio permite qualquer conta Google; setado, restringe por sufixo de e-mail (ex.: antes de hospedar para uma turma). |
| `BACKEND_BASE_URL` | `http://localhost:8000` | Monta o `redirect_uri` exato que o Google exige pré-registrado (`{BACKEND_BASE_URL}/api/auth/google/callback`). |
| `FRONTEND_URL` | `http://localhost:3000` | Para onde o navegador volta após o login. |
| `SESSION_COOKIE_SECURE` | `true` | Seguro por padrão (só HTTPS); dev local em HTTP precisa `false` explicitamente. |
| `SESSION_TTL_HOURS` | `336` (14 dias) | Vida fixa da sessão desde a criação, sem renovação deslizante. |
| `OAUTH_STATE_TTL_SECONDS` | `600` | Janela entre o redirect ao Google e o callback voltar. |
| `NOTEBOOK_EXTERNAL_SOURCES` | `true` | Chave geral das fontes externas dos Cadernos ([D-97](DECISIONS.md)); `false` desliga link, YouTube e pesquisa, com o motivo escrito na tela. |
| `NOTEBOOK_DAILY_FETCHES` | `30` | Saídas para fora por aluno por dia (página, título de vídeo, busca, resultado acrescentado), **reservadas** antes de sair, por um `UPDATE … WHERE fetches < limite` atômico gravado com commit, e devolvidas só se nada saiu do servidor — a consulta ao DNS de um nome conta, com ou sem sucesso. Só a recusa decidida sem consultar a rede é de graça. |
| `NOTEBOOK_FETCH_MAX_BYTES` | `5000000` | Teto de uma página, já descomprimida. |
| `NOTEBOOK_FETCH_TIMEOUT_SECONDS` | `10.0` | Prazo total de uma leitura, redirecionamentos e consultas ao DNS incluídos. |
| `NOTEBOOK_FETCH_MAX_REDIRECTS` | `3` | Saltos seguidos, cada um conferido de novo como se fosse o primeiro endereço. |
| `EXTERNAL_CONTACT` | vazio | Contato no `User-Agent` (a Wikimedia pede um); vazio usa `FRONTEND_URL`, nunca um e-mail pessoal. |
| `WIKIPEDIA_LANG` | `pt` | Edição da Wikipédia pesquisada e lida. Gratuita, sem chave. |
| `OPENALEX_API_KEY` | vazio | Obrigatória para a busca de artigos; vazia a desliga, com o motivo escrito. Só a chave gratuita, de conta sem forma de pagamento. |
| `OPENALEX_MAILTO` | vazio | Contato opcional enviado à OpenAlex junto da chave. |
| `WEB_SEARCH_PROVIDER` | vazio | Busca na web desligada; `gemini` liga o *grounding* com a Pesquisa Google. |
| `WEB_SEARCH_API_KEY` | vazio | Chave gratuita do AI Studio, de projeto sem faturamento. Vazia usa `AI_API_KEY` **só** quando o host de `AI_BASE_URL` é `generativelanguage.googleapis.com`; a chave de outro fornecedor nunca vai ao Google, e a busca fica desligada com o motivo escrito (`gemini_search.resolve_key`). |
| `WEB_SEARCH_MODEL` | `gemini-flash-latest` | Modelo que faz a busca; o texto gerado é descartado. |
| `WEB_SEARCH_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta` | API nativa do Gemini; só https. |
| `WEB_SEARCH_TIMEOUT_SECONDS` | `25.0` | Uma chamada com *grounding* pesquisa antes de responder. |
| `WEB_SEARCH_MAX_RESULTS` | `8` | Resultados por busca. |

As fontes externas estão descritas por inteiro em
[09-camada-ia.md](09-camada-ia.md), seção "Fontes externas".

---

## 7. Integração contínua

`.github/workflows/ci.yml` roda em todo push para `main` e em todo PR, com
**exatamente os comandos da seção 5**. Nenhum passo é informativo.

- Backend, matriz Python 3.11 e 3.12: `ruff`, `black --check`, `pytest`, e
  `alembic upgrade head` + seed num banco limpo. Este último existe porque os
  testes usam `create_all` em memória e **nunca exercitam as migrações**.
  Instala `pip install -e ".[dev,knowledge]"`. O extra `knowledge` era o que
  trazia o `pypdf` para os testes de ingestão do Cérebro; desde o D-92 o `pypdf`
  é dependência principal, e o extra ficou redundante, mas inofensivo.
- Frontend: `npm ci`, `typecheck`, `lint`, `test`, `build`.
- **Migrações (PostgreSQL)**: aplica `alembic upgrade head` + seed contra um
  Postgres 16 de serviço e confere o schema resultante. O passo equivalente do
  job `backend` roda em SQLite e por isso não pega incompatibilidade de
  dialeto — foi assim que uma migração que não subia em Postgres ficou
  invisível até a primeira tentativa de deploy.
- E2E: Playwright (`apps/web/e2e/`) contra API e banco próprios da suíte —
  Python + Node no mesmo runner, Chromium via `--with-deps`. Relatório HTML
  publicado como artefato quando falha.
- Lighthouse: build de produção, sobe API e frontend em portas isoladas
  (8811, as mesmas do E2E), sessão fixa via `E2E_SESSION_TOKEN` para que as
  11 rotas auditadas sejam as telas reais e não repetidamente `/entrar`, e
  limiares de desempenho/acessibilidade/boas práticas por rota
  (`apps/web/lighthouserc.json`). É a métrica de "tempo até interativo" que
  M8 deixava pendente — ver `TODO.md`.

Os checks `Backend (Python 3.11)`, `Backend (Python 3.12)`, `Frontend` e
`E2E (Playwright)` são **obrigatórios**: a ruleset `CI obrigatoria em main` faz
o GitHub recusar o merge, e não há ator de exceção (vale para o dono do
repositório também). A branch ainda precisa estar atualizada com `main` antes
do merge, para que a combinação testada seja a combinação mesclada.
`scripts/protect-main.ps1` já lista `Lighthouse` entre os nomes exigidos, mas
**isso só vale depois que o script for de fato executado contra o
repositório** — o arquivo é a intenção, não a prova de que a ruleset viva no
GitHub já a inclui. Confirme antes de contar com o Lighthouse como portão.

> **Ao acrescentar um job ao `ci.yml`, acrescente o nome em
> `scripts/protect-main.ps1` e rode o script.** A ruleset exige uma lista fixa de
> nomes; um job que não esteja nela roda, aparece vermelho no PR e **não impede
> o merge** — o pior dos mundos, porque parece um portão e não é. O inverso
> também trava: nome exigido que nunca é reportado bloqueia todo merge para
> sempre. Os nomes têm de bater exatamente com o `name:` de cada job.

---

## 8. Deploy

O roteiro completo está em **[13-deploy.md](13-deploy.md)**. Resumo: Postgres no
Neon, API no Fly (`fly.toml`, com `release_command` rodando as migrações antes
de a versão nova receber tráfego) e frontend na Vercel. O `docker-compose.yml`
continua servindo para reproduzir as três peças numa máquina só.

Três coisas que não são detalhe de configuração:

- **O cookie de sessão e o domínio.** `SameSite=Lax` só funciona se o navegador
  considerar frontend e API o mesmo site. Em domínios diferentes
  (`…vercel.app` chamando `…fly.dev`), o cookie deixa de ser enviado nas
  chamadas `fetch` e o login entra em laço **sem erro em log nenhum**. Um
  domínio próprio com `app.` e `api.` resolve na origem; `SESSION_COOKIE_SAMESITE=none`
  resolve com o custo de virar cookie de terceiros, que o Safari bloqueia.
- **`NEXT_PUBLIC_API_URL` é entrada de build, não de implantação.**
  `lib/api.ts` lê `process.env` em nível de módulo, então o valor vira literal
  no pacote. Trocar a URL exige reconstruir.
- **Ninguém entra sem concessão.** O portão de D-46 não tem exceção e o Stripe
  responde 503 sem chave (D-36): use
  `python -m app.admin.grant_subscription --email …` depois do primeiro login.
  A exceção deliberada é o **modo aberto** ([D-83](DECISIONS.md)), para uma
  turma: `ACCESS_MODE=open`, trocado pelo workflow **Modo de acesso**
  (`modo-acesso.yml`, `abrir`/`restaurar_assinatura`) — login continua
  obrigatório, e escrever no catálogo compartilhado continua exigindo
  assinatura. **Rota nova que escreve no catálogo compartilhado precisa de
  `require_catalog_curator`** (ou, no caso de material, do `can_edit_shared`
  do `MaterialService`); sem isso, no modo aberto, qualquer estudante a usa.
- **Há um caminho sem terminal.** `.github/workflows/deploy-api.yml` e
  `admin-banco.yml` fazem o `fly deploy` e as operações de banco (migrar,
  semear, conceder, revogar) por disparo manual na aba Actions (13-deploy.md
  §5-bis). São `workflow_dispatch` puros e **não** entram em
  `scripts/protect-main.ps1`: a regra do §7 vale para os jobs do `ci.yml`, que
  reportam em todo PR; exigir um job que só roda sob demanda travaria todo
  merge para sempre.
- **O Cérebro entra no banco por um workflow próprio** ([D-101](DECISIONS.md)):
  **Base de conhecimento (Cérebro)** (`conhecimento.yml`), com `status`,
  `ingerir` (baixa do LFS só os PDFs que o banco ainda não tem com aqueles
  bytes — `python -m app.knowledge.lfs_plan`, a mesma decisão da ingestão — e
  roda `python -m app.knowledge.ingest --no-embed`, sem chave de IA; com a
  entrada `arquivos`, só os nomeados por `--file=`) e `embeddings`
  (`python -m app.knowledge.embed`, com a `GEMINI_API_KEY`), mais uma execução
  **agendada** toda noite que gera vetores com a sobra da cota gratuita, até
  1000 pedidos. **O `embed` nunca envia trecho de documento que esteja em
  `Cérebro/removidos.txt`**, e com a lista ilegível falha antes de pedir: não
  afrouxe isso. A banda de LFS do plano gratuito é 1 GB/mês e a ingestão
  completa do Cérebro baixa ≈528 MB — uma que baixe tudo duas vezes no mês bloqueia o LFS da
  conta. É o
  único workflow com `schedule`, e por isso não é ação do `admin-banco.yml`, que
  promete só `workflow_dispatch`; divide com ele o grupo de concorrência (e a
  noturna pode cancelar uma ação de `admin-banco` que esteja na fila). O
  agendamento só roda do ramo padrão e o GitHub o desliga depois de 60 dias sem
  atividade no repositório. Passo a passo em 13-deploy.md §5-septies. **PR que
  toque `Cérebro/` ou `manifesto.json` pede `ingerir`**; a identidade dos
  vetores (`gemini-embedding-001`, 768) está no `env:` desse workflow e é
  repetida no `provedor-ia.yml`: mude os dois juntos.
- **E ninguém dispara esse caminho sozinho.** Mesclar um PR não implanta nada
  na API nem semeia o banco — só a Vercel publica o frontend automaticamente.
  13-deploy.md §5-ter é a regra fixa de quando disparar cada workflow depois
  de um merge; pular esse passo já deixou dado de seed fora do ar por dias
  com o deploy da API verde o tempo todo.
- **No Fly, um deploy verde não prova que a aplicação está no ar**
  ([D-52](DECISIONS.md)). Duas armadilhas já custaram tempo, com a mesma
  assinatura: o app sem IP público (o `flyctl deploy` só aloca um sozinho
  quando ainda não há máquinas — sem IP não há DNS, e o navegador devolve
  `NXDOMAIN` enquanto o job passa e imprime a URL) e o `flyctl ips allocate-v6`,
  que **aloca outro endereço a cada chamada** em vez de recusar. Daí o passo
  "Garantir endereço público" contar antes de alocar e **derrubar o job** se
  nada houver ao final: num passo de deploy, verde sem verificação é pior que
  vermelho.
- **Ligar a camada de IA em produção revelou dois defeitos que o `mock` não
  podia revelar.** O `AIUnavailableError` era capturado só na construção do
  provedor, nunca na chamada — sem tratador, virava o 500 padrão do Starlette,
  cujo corpo é **texto puro**, e o `res.json()` do frontend estourava, trocando
  a mensagem do provedor por um erro genérico. E a requisição do `openai-compat`
  não mandava `User-Agent`: o `urllib` se anuncia como `Python-urllib/3.x`, que
  a Cloudflare na frente da Groq barra com `error code: 1010` — um 403 que a
  mensagem antiga atribuía à chave. Ambos em [09-camada-ia.md](09-camada-ia.md).
  **Um provedor novo tem de se identificar**, e 401 (credencial) nunca deve
  compartilhar mensagem com 403 (ambíguo: credencial *ou* intermediário).

## 9. Práticas adotadas nesta base

- **Commits por fase**, com corpo estruturado em Backend / Frontend / Qualidade /
  Docs, explicando *por quê*. Veja `git log` para o padrão.
- **Mudança mecânica em commit próprio** (a formatação com black foi separada da
  CI justamente para manter esta revisável).
- **PR com corpo que argumenta**, não que lista arquivos.
- **Verificação ao vivo** além dos testes: subir a aplicação e conferir no
  navegador encontrou bugs que os testes não pegaram (a unidade nula na camada
  de IA foi um deles).
- **Documentar o defeito junto da regra que ele originou** — ver a regra 4 em
  `09-camada-ia.md`.
- **Documentação no mesmo PR que o código** (§1.12). O `README.md`, as decisões,
  o backlog, o registro de sessão e o documento da área são parte da entrega,
  não uma tarefa seguinte.

---

## 10. Cuidados importantes

| Armadilha | O que fazer |
|---|---|
| `value_min`/`max`/`uncertainty` estão na unidade original | Converter antes de plotar em eixo canônico. |
| `prettyUnit` recebe dimensões com `** 2.5` | Já tratado; não simplifique a regex. |
| Nome de material é texto livre e não confiável | Escapar no hover do Plotly (`escapeHover`) e em planilha (`cells.py`). |
| Fecho convexo em escala log | Calcular no espaço exibido; o fecho dos logaritmos não é o logaritmo do fecho. |
| Dois eixos com o mesmo símbolo no comparador | `axisLabels` já desambigua; não volte a usar `symbol ?? name`. |
| Campo opcional preenchido "por conveniência" na gravação | Deixe `NULL`. Um rótulo defaultado para a chave imprimiu `__index__` no relatório; uma direção defaultada para `"max"` inverteu o ranking de um estudo salvo ([D-21](DECISIONS.md)). |
| `black --check` faz parte do portão | Rode `black app` antes de commitar. |
| Campo em branco num cartão CAE | O solver preenche o branco com o padrão dele (ν = 0,3 no MAPDL, 0 no Abaqus, no Nastran e no LS-DYNA). Um formato novo em `app/exporters/cae/` declara `REQUIRED` e o registro recusa (422) o material que não tem; o que é parâmetro do **modelo** (TREF, amortecimento) fica em branco com comentário. Converta só por `units.from_canonical` a partir do canônico, num sistema de `quantities.py` ([D-104](DECISIONS.md)). |
| Testes que começam por escrita | Cobertos pelo conftest; não mexa nos listeners. |
| Texto extraído gravado no PostgreSQL | O SQLite guarda U+0000 e o PostgreSQL recusa o `INSERT` inteiro (`text fields cannot contain NUL`) — derrubou a primeira `ingerir` em produção. Todo texto que vem de arquivo, página, JSON colado ou mensagem de parser passa por `storable_text()` (`app/knowledge/readers.py`) antes de virar coluna; um leitor novo também. Teste com o caractere, não com o banco: `test_knowledge_ingest_postgres.py` só roda com `POSTGRES_TEST_URL` ([D-101](DECISIONS.md), atualização de 06/10). |
| Teto de descompressão do pypdf | O padrão do pypdf (75 MB por fluxo decodificado) é a guarda contra bomba de descompressão. O upload (`read_upload`) lê **abaixo** dele — 4 MB por fluxo, 32 MB por arquivo, páginas contadas antes de decodificar —, porque a API tem 512 MB e um fluxo de operadores custa ~35× o tamanho. Só o Cérebro (`extract_text`) lê acima, com `CORPUS_MAX_STREAM_BYTES` (200 MB), orçamento por documento, e pula página ilegível até um quinto do livro. O teto é **por fluxo**: o que limita o documento é o orçamento **cobrado a cada decodificação** (`readers._metered_decoding`, um medidor na frente de `pypdf.filters.decode_stream_data` que só existe dentro de `read_pdf`) — conferido só entre páginas, uma página de 160 formas chegou a 639 MB — e `readers._release_decoded`, que solta as cópias entre páginas; no upload, `UPLOAD_MAX_PARSED_BYTES` limita o que o pypdf lê de uma vez (formas aninhadas), `UPLOAD_MAX_SECONDS` (30 s) limita a CPU — conferido a cada parse, porque uma forma redesenhada não decodifica —, e `_UPLOAD_PDF_SLOT` lê um PDF por vez no processo, porque os limites são por leitura. O pypdf está fixado em `<6.20` e o primeiro upload confere os medidores (`_meters_work`): não suba o teto sem reler os dois caminhos que eles envolvem. A parada é uma `BaseException` de propósito: o pypdf engole `Exception` em cada forma. Um leitor de PDF novo passa por `read_pdf`. O teto se aplica pelo `ContextVar` do pypdf (`readers._pdf_limits`, `apply_configuration`), nunca por `pypdf.filters.ZLIB_MAX_OUTPUT_LENGTH` — o global é relido a cada `PdfReader` e levantaria o teto da API inteira. `0` no pypdf é "sem limite"; `read_pdf` o recusa ([D-101](DECISIONS.md), atualização do teto). |
| Erro de banco que escapa de um CLI do Cérebro | A mensagem do SQLAlchemy cita o SQL e os `[parameters: …]` — trechos de livro licenciado, caminhos não declarados —, e o log do Actions é público: a primeira `ingerir` em produção publicou assim ~1000 trechos. Todo `main` que fala com o banco (`ingest`, `embed`, `prune`, `status`, `lfs_plan`) captura `SQLAlchemyError` e imprime **só o nome da classe**, com saída 1 e sem traceback; um CLI novo também. Por baixo, o motor de `app/db/base.py` tem `hide_parameters=True`, para toda outra porta. Log de execução que falhou antes disso: quem apaga é o dono, na aba Actions ([D-101](DECISIONS.md), atualização de 06/10). |
| Ponto de salvamento no SQLite de desenvolvimento | O motor de `app/db/base.py` não tem a receita de BEGIN do conftest: o primeiro `SAVEPOINT` da ingestão sai fora de transação e cada `RELEASE` grava de verdade. Uma ingestão pela API no SQLite de dev fica por documento, não atômica; no PostgreSQL de produção nada muda. Não "conserte" mexendo no conftest (§1.7). |
| Migration que só foi exercitada em SQLite | O alvo de produção é Postgres. `recreate="always"` em `batch_alter_table` é contorno de SQLite e vira `DROP TABLE` no Postgres — recusado se outra tabela tiver FK para ela. Mas trocar por `"auto"` sem pensar é pior: onde havia `copy_from` para descartar uma constraint sem nome, ela **sobrevive** e o schema fica errado em silêncio. O job `Migrações (PostgreSQL)` da CI guarda os dois casos. |
| Invocar `next dev`/`next build` sem `--webpack` | Desde o Next 16 o padrão é Turbopack, e o alias que monta o Plotly à la carte muda de comportamento. Os scripts e o `playwright.config.ts` já passam o flag; se você chamar o `next` direto, repita-o ([D-51](DECISIONS.md)). |
| E2E parado em "Verificando sessão…" sem nenhuma requisição falhando | O Next 16 bloqueia recurso de desenvolvimento (`/_next/*`) vindo de outra origem, e `127.0.0.1` ≠ `localhost`. Sem `allowedDevOrigins` no `next.config.mjs` a página não hidrata — e não há requisição falhando para apontar, porque o bloqueado é justamente quem dispararia as requisições. |
| Clique interceptado por `md-select-option` no E2E | O menu do `md-outlined-select` fecha por animação. Use `selectMwcOption` (`e2e/mwc.ts`), que espera o listbox sumir antes de devolver o controle; não clique na opção "na mão". |
| `next-env.d.ts` apontando para `.next-e2e/` | Reverta (`git checkout -- apps/web/next-env.d.ts`). O Next 16 grava ali um `import` para o `distDir` que você usou por último, e este projeto tem *dois* (`.next` e `.next-e2e`, ver `next.config.mjs`). A versão commitada é a do `npm run build` (`.next/types/…`), para que o caminho comum deixe a árvore limpa; rodar o E2E troca para `.next-e2e` e isso é ruído, não informação. **Medido:** apontar para diretório inexistente **não** quebra o `typecheck` — o `tsc` tolera o import não resolvido num `.d.ts` —, então isto é higiene de diff, não armadilha. |
| `resolve.conditions` do `vitest.config.ts` deixando de valer | Desde o Vite 6 o pipeline de SSR — que é por onde o Vitest resolve `node_modules` — lê **as suas próprias** condições. Repita a condição em `ssr.resolve.conditions` e `ssr.resolve.externalConditions`; as listas têm de concordar. Sem isso o `lit-html` cai no build `node/` (`isServer` fixo em `true`), a delegação de ARIA do `@material/web` desliga em silêncio e nove testes de shadow DOM falham. |
| `npm audit fix` num monorepo de workspaces | Não use a versão cega. Ela re-hoista pacotes de forma assimétrica — já mandou o `vitest` para a raiz deixando o `jsdom` em `apps/web`, e o vitest resolve o jsdom a partir da própria localização: 24 arquivos de teste morreram com `Cannot find package 'jsdom'`. Declare as versões no `package.json` e deixe o npm re-resolver a árvore inteira. |
| `fixAvailable` do `npm audit` apontando versão **menor** | É downgrade de major, não correção: a versão sugerida é anterior à que introduziu a dependência vulnerável. Já aconteceu com `@lhci/cli@0.1.0` e com `plotly.js@2.34.0`. Confira o número antes de seguir a sugestão. |
| Lockfile sem `resolved`/`integrity` na maioria das entradas | O `npm audit` não consegue identificar esses pacotes e **subconta** — o lockfile antigo tinha 59 de 1095 entradas completas e escondia dois críticos. Um `npm audit` só é comparável entre máquinas com o lockfile completo. |
| Campo **obrigatório** no esquema de um provedor em modo `schema` que o prompt nem sempre torna respondível | O servidor (Groq) valida o JSON gerado e descarta a resposta inteira por um campo ausente. Monte o esquema por contexto, como `explain_schema`/`interpret_schema`: o campo só existe quando a pergunta existe ([D-89](DECISIONS.md)). |
| Pôr "soma dos pesos = 1" no `RunRequest` | Não. O laudo e "Executar" em "Meus estudos" reexecutam estudos salvos com pesos 1, 1, 1; o `/run` renormaliza e a regra vale na tela ([D-87](DECISIONS.md)). |
| Debounce de um objeto de requisição | Faça o debounce da **chave serializada** (`JSON.stringify`), nunca do objeto: um objeto novo a cada render é uma requisição nova a cada render. |
| `Tabs` e um id de seção que "sumiu" | `Tabs` renderiza só o painel ativo; um `#excluidos` só existe na aba Eliminados. O `ResultsView` abre a aba pelo hash ao montar ([D-85](DECISIONS.md)). |
| Provedor de IA real devolvendo 403 que acusa a credencial | `error code: 1010` no fim da mensagem é da Cloudflare, não da API: o cliente foi barrado antes. Verifique o `User-Agent` antes de trocar a chave. |
| `apps/web/AGENTS.md` e `apps/web/CLAUDE.md` aparecendo do nada | São gerados pelo próprio Next 16 (`node_modules/next/dist/server/lib/generate-agent-files.js`) a cada `next dev`, e por isso estão versionados: apagá-los só recria o arquivo não rastreado. O conteúdo é um aviso de que o Next 16 diverge do que um modelo "sabe" — útil, e não conflita com a hierarquia deste projeto: o `CLAUDE.md` da raiz continua sendo a versão curta e este arquivo a completa. |

---

## 11. Onde procurar o quê

| Pergunta | Arquivo |
|---|---|
| Escrever a monografia do TCC: o que o app é, método, arquitetura, funcionalidades com a D-NN, números e limitações | [TCC_GUIA.md](TCC_GUIA.md) |
| Estado do projeto, o que falta | [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) |
| Como o sistema é organizado | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Por que foi decidido assim | [DECISIONS.md](DECISIONS.md) e [adr/](adr/) |
| O que fazer a seguir | [TODO.md](TODO.md) |
| O que mudou na última sessão | [CHANGELOG_SESSION.md](CHANGELOG_SESSION.md) |
| Metodologia de Ashby | [04-metodologia-selecao.md](04-metodologia-selecao.md) |
| Unidades e proveniência | [05-tratamento-unidades.md](05-tratamento-unidades.md) |
| Detalhe de uma fase | `06-` a `10-` |
| Como começar, para quem chega de fora | [README.md](../README.md) |
| Ordem de leitura para qualquer agente de IA | [AGENTS.md](../AGENTS.md) — o padrão aberto; `GEMINI.md`, `.agents/rules/` e `.agent/rules/` (Antigravity, versões novas e antigas), `.cursor/rules/`, `.github/copilot-instructions.md`, `.windsurf/rules/`, `.clinerules/`, `.rules` e `CONVENTIONS.md` só apontam para ele e para os dois `CLAUDE.md`. Nenhum copia regra: uma regra nova entra aqui ou no `CLAUDE.md` da raiz, nunca num desses arquivos. |
| O que um PR tem de trazer | [.github/pull_request_template.md](../.github/pull_request_template.md) |
