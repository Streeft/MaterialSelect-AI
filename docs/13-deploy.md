# Deploy

Como colocar a ferramenta no ar. Substitui a antiga seção "Não há deploy" do
[CLAUDE.md](CLAUDE.md) §8.

Três peças, em três provedores:

| Peça | Onde | Por quê |
|---|---|---|
| Postgres | **Neon** | Plano gratuito que não expira, e `sa-east-1` fica perto de quem apresenta. |
| API (FastAPI) | **Fly.io** | Aceita o `Dockerfile.api` como está, e deixa manter uma máquina acordada — ver "Sem hibernação" abaixo. |
| Frontend (Next) | **Vercel** | Zero configuração para Next, e não hiberna. |

---

## 0. Por que existe um proxy no meio

O navegador só manda o cookie de sessão para a API se considerar as duas
metades o **mesmo site**. Com os domínios gratuitos (`algo.vercel.app` chamando
`algo.fly.dev`) elas são sites diferentes, e um cookie `SameSite=Lax` — o
padrão, e o mais seguro — simplesmente não viaja nas chamadas `fetch`. O
sintoma é cruel: o login parece funcionar, o cookie é gravado, e toda
requisição seguinte volta anônima. Nada aparece em log nenhum.

A saída escolhida **não** foi afrouxar o cookie para `SameSite=None` (o que o
transformaria em cookie de terceiros, que o Safari bloqueia por padrão), e sim
eliminar o problema: o `rewrites()` do `next.config.mjs` serve `/api/*` a
partir da própria origem do frontend, repassando para o Fly. Do ponto de vista
do navegador existe **uma origem só** — cookie first-party, `SameSite=Lax`
correto, e nenhum CORS.

Duas consequências que não são detalhe:

- **O callback do OAuth também passa pelo proxy.** É isso que faz o cookie ser
  gravado no domínio do frontend. Por isso `BACKEND_BASE_URL` na API é a URL do
  **frontend**, e é esse o `redirect_uri` que se registra no Google.
- **`NEXT_PUBLIC_API_URL` fica vazio**, o que aqui é valor com significado e não
  ausência: `lib/api.ts` usa `??`, então `""` produz chamadas relativas
  (`/api/materiais`). Trocar por `||` mandaria o frontend publicado falar com o
  `localhost` de quem abrisse.

Verificado ao vivo antes de entrar aqui: com o proxy ligado, o navegador
contatou uma única origem e `/api/auth/me` e `/api/billing/status` responderam
200 — o cookie chegou à API através do proxy.

**Custo aceito:** todo o tráfego da API passa pela borda da Vercel, o que
acrescenta um salto de rede. Um domínio próprio com `app.` e `api.` no mesmo
registrável dispensaria o proxy e é o caminho a seguir se um dia houver
domínio — o `rewrites()` é condicional, então basta não definir
`API_PROXY_TARGET`.

## 1. Neon (banco)

1. Crie um projeto em <https://neon.tech>, região `AWS sa-east-1` (São Paulo).
2. Copie a *connection string*. Ela vem no formato
   `postgresql://usuario:senha@ep-xxx.sa-east-1.aws.neon.tech/neondb?sslmode=require`.
3. **Troque o esquema para `postgresql+psycopg://`** — é o driver que o
   `pyproject.toml` declara no extra `postgres`, e sem isso o SQLAlchemy tenta
   o psycopg2, que não está instalado.
4. **Apague o `-pooler` do host.** O Neon devolve por padrão o endpoint com
   pooler (`ep-xxx-pooler.…`), e o `DATABASE_URL` aqui é um só: o mesmo valor
   serve o `release_command`, que roda DDL, e a aplicação. O pooler (PgBouncer
   em modo de transação) serve bem ao tráfego normal e é exatamente o que não
   foi feito para intermediar migração. Nesta escala — uma máquina, um punhado
   de conexões — o endpoint direto não custa nada e evita o problema.
   `channel_binding=require`, se vier na string, pode ficar; o psycopg 3 o
   suporta.

Não rode as migrações à mão: o passo de release do Fly faz isso (§2), e é bom
que seja sempre pelo mesmo caminho.

**Conexões ociosas (D-227).** Fora do SQLite a API usa `NullPool` por padrão
(`DB_POOL_MODE=null`): cada requisição abre a conexão e a fecha ao terminar, então
nenhuma fica parada e o Neon consegue suspender a computação. Antes, o pool mantinha
até cinco conexões abertas numa API sempre ligada e o Neon nunca dormia (a cota de
computação acabou). O custo é um *connect* por requisição, aceitável nesta escala;
`DB_POOL_MODE=queue` volta ao pool de 5 + 5. A pré-checagem de conexão e a repetição
de `OperationalError` do D-195 continuam valendo. É variável do app: `fly secrets
set DB_POOL_MODE=queue`, se um dia for preciso.

**Plano e tamanho do compute (17/12/2026).** Em 17/12/2026 a organização voltou do
plano pago Launch para o **Free**. Na primeira quinzena de dezembro o compute tinha
ficado ativo quase o tempo todo (≈389 h em 16 dias), e o Launch cobra por CU-hora.
O Free dá **100 CU-hora por projeto por mês**, 1 GB de armazenamento por projeto e
5 GB de transferência, e suspende o compute depois de 5 minutos ocioso, sem opção
de desligar. Para isso caber no mês inteiro, o compute de leitura e escrita
(`ep-spring-thunder-b6o5gbbh`) ficou **fixo em 0,25 CU**, mínimo e máximo, quando
antes podia subir até 2 CU. Assim cada hora ativa gasta 0,25 CU-hora, e as 100 dão
≈400 h. O custo é velocidade: telas pesadas e ingestões grandes do Cérebro ficam
mais lentas. Se ficar lento demais, 0,5 CU dobra no máximo o gasto por hora. Se a
cota acabar, o Neon suspende o compute até o mês virar e a API para de responder,
então vigie o consumo no painel antes de uma ingestão longa. Os agentes podem
consultar e operar o projeto pelo servidor MCP do Neon (`.mcp.json`, login por
OAuth) e pelas skills `neon` e `neon-postgres` em `.claude/skills/`.

## 2. Fly.io (API)

> **Sem terminal?** O §5-bis faz este passo e o `fly deploy` abaixo por dois
> *workflows* do GitHub, sem instalar nada.

```bash
curl -L https://fly.io/install.sh | sh
fly auth login

# na raiz do repositório — o fly.toml já está lá
fly apps create materialselect-ai        # outro nome? ajuste o fly.toml
```

Você vai precisar da URL da Vercel antes de definir os segredos, porque três
deles apontam para ela. Crie o projeto na Vercel primeiro (§4, os dois
primeiros passos) e anote a URL atribuída.

> As URLs deste guia são as **desta instalação** — API em
> `materialselect-ai.fly.dev`, frontend em `materialselect.com.br` (o
> `material-select-ai-web.vercel.app` segue ativo; ver "Domínio oficial" abaixo).
> Numa instalação nova, troque as duas em todo o documento e ajuste `app` no
> `fly.toml`.

```bash
fly secrets set \
  DATABASE_URL='postgresql+psycopg://…neon…' \
  GOOGLE_CLIENT_ID='…' \
  GOOGLE_CLIENT_SECRET='…' \
  BACKEND_BASE_URL='https://materialselect.com.br' \
  FRONTEND_URL='https://materialselect.com.br' \
  CORS_ORIGINS='https://materialselect.com.br,https://www.materialselect.com.br,https://material-select-ai-web.vercel.app'
```

**`BACKEND_BASE_URL` é a URL do frontend, e não é engano.** Ele existe só para
montar o `redirect_uri` que o Google exige pré-registrado, e com o proxy esse
caminho é servido pela Vercel (§0). Apontá-lo para o `…fly.dev` faria o Google
devolver o usuário direto na API, que gravaria o cookie no domínio errado — e o
login voltaria a não firmar.

`SESSION_COOKIE_SAMESITE` fica no padrão `lax`: o proxy torna tudo mesma origem,
então não há por que afrouxar. `ENVIRONMENT` e `PORT` vêm do `fly.toml`, e
`SESSION_COOKIE_SECURE` é `true` por padrão e deve continuar assim.

```bash
fly deploy
```

O `[deploy] release_command` roda `alembic upgrade head` num contêiner à parte
**antes** de a versão nova receber tráfego. Se a migração falhar, o deploy é
abortado e a versão anterior continua servindo — é de propósito que as migrações
não rodem no startup da aplicação: isso executaria uma vez por máquina, e duas
máquinas subindo juntas competiriam pela mesma tabela.

Semeie o catálogo de demonstração uma vez:

```bash
fly ssh console -C "python -m app.db.seed"
```

### Suspende quando ociosa (D-284, D-319)

O `fly.toml` traz `auto_stop_machines = "suspend"`, `auto_start_machines = true` e
`min_machines_running = 0`: a máquina da API é suspensa sem tráfego e volta sozinha na
próxima requisição. Isso corta o custo do Fly (decisão do usuário, D-284, que revê
o "sempre ligado" anterior). Suspensa, ela volta com a API já na memória (D-319).
Desligada, cada retorno recarregava o programa: 7 a 9 s em "Verificando sessão…".

Ainda há partida completa depois de um deploy, de manutenção do Fly ou se a cópia da
memória se perder. O Fly recomenda até 2 GB de memória e exige que não haja swap. O relógio pode
voltar alguns segundos atrasado, e por isso o login aceita 30 s de diferença.

O sempre-ligado existia para a defesa do TCC, que já aconteceu; agora o custo pesa mais.

**Para uma apresentação futura.** 1–2 min antes, abra o site e faça login para
acordar API e banco. Se quiser garantia total, volte `min_machines_running = 1` e
`auto_stop_machines = false` no `fly.toml`, implante (`fly deploy`) e, depois,
reponha os valores de D-319.

### Memória da VM: 1 GB (D-231)

O `[[vm]]` do `fly.toml` pede `shared-cpu-1x` com **1 GB**, e o `fly deploy`
aplica esse valor a cada implantação (um `fly scale memory` feito à mão é
desfeito no deploy seguinte; mude o arquivo). Até 13/11/26 eram 512 MB: depois
do deploy das 11:49 UTC daquele dia a máquina única foi morta por falta de
memória (exit 137) quatro vezes em três minutos, e Seleção, Mapas, Comparar e
as calculadoras deixaram de abrir, enquanto `/api/health` respondia (o
processo reiniciava entre uma morte e outra). O processo serve com **um
worker** (`Dockerfile.api`), e continua assim: cada worker a mais é uma cópia
inteira do processo na mesma memória. Os números medidos por tela e o que foi
cortado no consumo estão no [D-231](DECISIONS.md).

Duas travas evitam que um pico de uso volte a matar a máquina:

- **No proxy:** `[http_service.concurrency]` com `soft_limit = 5` e
  `hard_limit = 8` (eram 40/60). Acima de 8 requisições em andamento o proxy
  do Fly segura a próxima na fila em vez de entregá-la.
- **No app:** só `HEAVY_REQUEST_CONCURRENCY` (padrão 2) requisições pesadas —
  funil e execução da seleção, mapas, calculadoras e o plano da IA — rodam ao
  mesmo tempo. A seguinte espera até `HEAVY_REQUEST_WAIT_SECONDS` (padrão 20)
  e então recebe 503 com `Retry-After`; a tela mostra o erro e a pessoa tenta
  de novo. Para mudar: `fly secrets set HEAVY_REQUEST_CONCURRENCY=3` (0
  desliga). Subir esse número exige memória para mais uma requisição pesada
  inteira ao mesmo tempo.

O consumo também caiu na origem. Medido localmente com o catálogo demo inteiro
(678 materiais, 32 395 valores, Postgres): cada tela pesada segurava de 134 a
166 MB por requisição (o catálogo, 53 MB) porque lia todos os valores como
objetos do ORM; depois do D-231 fica entre 0,5 e 11 MB. Dez clientes
simultâneos pelas telas pesadas levavam o processo a **1454 MB**; agora a
**211 MB**. O `Dockerfile.api` define `MALLOC_ARENA_MAX=2`, que impede cada
thread do pool de guardar a sua própria reserva de memória liberada. Com isso
1 GB sobra; a VM fica nesse tamanho como margem para o Cérebro (o índice e os
vetores são montados na primeira busca) e para picos que a medição não cobriu.

Para conferir em produção: `fly logs` sem `exit code 137` / `Out of memory`,
e `fly machine status <id>` mostrando a máquina de pé desde o último deploy.

**D-235 (partida e exportação do catálogo).** O processo recém-iniciado (`import app.main`) caiu de 137,0 para 115,8 MB de RSS porque
`openpyxl`, `python-docx` e `python-pptx` (com `lxml` e `PIL`) passaram a ser importados dentro das funções que os usam; a primeira
exportação de cada formato paga o import. A exportação do catálogo (`/api/exports/catalogo.{csv,xlsx}`) lê os materiais em lotes de
100 e o XLSX é escrito em fluxo: pico por requisição, com o catálogo demo inteiro, de 82,4 → 33,4 MB (CSV) e 93,8 → 22,0 MB (XLSX).
O ganho só vale depois do **Deploy da API**.

**D-237 (CSV em fluxo e `pint` sob demanda).** O CSV do catálogo deixou de montar o texto inteiro: é gerado por lotes de 100 materiais e
enviado à medida que sai (`StreamingResponse`; as seções de Composição, Designações e Proveniência passam por arquivos temporários, em
memória até 1 MB cada). Pico por requisição, com o catálogo demo inteiro: 33,3 → 13,2 MB. O registro de unidades do `pint` passou a ser
criado no primeiro uso. RSS logo depois de `import app.main` (três medições cada, `/proc/self/status`): antes 116,2 / 116,0 / 116,2 MB,
depois 114,4 / 114,5 / 114,4 MB (-1,8 MB); o `pint` 0.25 já adia as definições, e o `import pint` (~14 MB) continua na partida. A resposta
do CSV não traz `Content-Length`. Só vale depois do **Deploy da API**.

### Lighthouse: o que a CI exige e o que se mediu (D-235)

O job `Lighthouse` sobe a API (SQLite, sessão fixa) e o build de produção do frontend e mede 13 rotas (`/`, `/entrar`, catálogo, importar,
seleção, mapas, comparar, painel, cadernos, processos, estilo e as duas telas de Admin), 3 rodadas cada, com o preset `desktop`. Os
limiares ficam em `apps/web/lighthouserc.json`. Medição local de 13/11/26 com o `lhci` 0.15.1 do repositório (a mesma configuração, sem as
asserções), pior das 3 rodadas de cada rota:

| | Medido (pior rota) | Limiar antes | Limiar depois (D-235) |
|---|---|---|---|
| Performance | 0,99 | 0,7 | 0,9 |
| Acessibilidade | 1,00 | 0,9 | 0,95 |
| Boas práticas | 0,96 | 0,8 | 0,9 |
| SEO (aviso) | 1,00 | 0,8 | 0,9 |
| First Contentful Paint | 340 ms | 2500 ms | 2000 ms |
| Largest Contentful Paint | 992 ms | 4000 ms | 3000 ms |
| Tempo até interativo | 992 ms | 5000 ms | 4000 ms |
| Total Blocking Time | 66 ms | 500 ms | 300 ms |
| Cumulative Layout Shift | 0,001 | 0,1 | 0,05 |

Os limiares ficam bem acima do medido de propósito: o runner do GitHub é mais lento e mais ruidoso que a máquina da medição. Se o job
falhar por uma folga estreita, abra o artefato `lighthouse-report` (7 dias) e leia o valor antes de mexer no limiar. O `/app/painel` e as
telas que carregam o Plotly são as de maior TBT.

## 3. Google OAuth

No [Google Cloud Console](https://console.cloud.google.com) → *APIs e serviços*
→ *Credenciais* → *ID do cliente OAuth* (tipo: aplicação web):

- **URI de redirecionamento autorizado:**
  `https://materialselect.com.br/api/auth/google/callback`
  — a URL do **frontend**, porque é ela que serve o callback através do proxy.
  O Google compara caractere a caractere; um `/` a mais já derruba.
- **Origem JavaScript autorizada:** `https://materialselect.com.br` (só a
  origem, sem caminho).
- Os valores antigos (`material-select-ai-web.vercel.app`) ficam cadastrados
  junto com os novos; não remova (ver "Domínio oficial", abaixo).
- Copie o *client id* e o *secret* para os segredos do Fly (§2).

Se quiser restringir a uma turma ou instituição, `GOOGLE_ALLOWED_DOMAIN` filtra
por sufixo de e-mail.

### Domínio oficial (D-262)

O endereço público do app é **https://materialselect.com.br**. O
`material-select-ai-web.vercel.app` continua ativo: os QR codes e links dos
laudos já emitidos apontam para ele, então não o remova da Vercel, do Google
nem do CORS.

- **DNS (Registro.br):** registro `A` em `@` apontando para o IP que a Vercel
  mostra em *Settings → Domains*; `CNAME` em `www` apontando para o valor
  mostrado ali. Na Vercel, o `www` fica configurado para redirecionar (308)
  para o domínio raiz.
- **Segredos do Fly** (`fly secrets set`):
  `BACKEND_BASE_URL=https://materialselect.com.br`,
  `FRONTEND_URL=https://materialselect.com.br` e
  `CORS_ORIGINS=https://materialselect.com.br,https://www.materialselect.com.br,https://material-select-ai-web.vercel.app`.
- **Cliente OAuth do Google (§3):** origem autorizada
  `https://materialselect.com.br` (sem caminho) e redirect
  `https://materialselect.com.br/api/auth/google/callback`. Os URIs antigos
  permanecem.
- **Atenção:** o login começa e termina no host de `BACKEND_BASE_URL` (o cookie
  de *state* é por host). Um login iniciado no domínio antigo pode falhar;
  entre sempre pelo domínio novo.
- **Passo obrigatório na Vercel:** o botão de login usa
  `${NEXT_PUBLIC_API_URL}/api/auth/google/login` (`apps/web/lib/api.ts`). Se a
  variável ainda apontar para o domínio antigo, o login começa lá (o cookie de
  *state* fica nesse host) e volta no novo, terminando em `/entrar?erro=sessao`.
  Em *Settings → Environment Variables*, defina `NEXT_PUBLIC_API_URL` =
  `https://materialselect.com.br` (Production) e faça *Redeploy*: a variável é
  entrada de build (§4). Isso vale em vez do valor vazio citado na §4 enquanto
  houver mais de um domínio ativo.

## 4. Vercel (frontend)

1. *Add New → Project* apontando para o repositório; **Root Directory:
   `apps/web`**.
2. Anote a URL que a Vercel atribuir — ela é o que vai nos segredos do Fly (§2)
   e no Google (§3).
3. Variáveis de ambiente:

   | Variável | Valor | Por quê |
   |---|---|---|
   | `API_PROXY_TARGET` | `https://materialselect-ai.fly.dev` | Destino do `rewrites()`. Lida na configuração, então vale no build. Também é por onde o servidor do Next pergunta à API para montar as páginas de leitura ([D-282](DECISIONS.md)); sem ela, as telas só perguntam no navegador. |
   | `NEXT_PUBLIC_API_URL` | *(vazio)* | Vazio faz o cliente chamar `/api/...` na própria origem. Deixe a variável existir com valor vazio — ver §0. |

4. *Redeploy* depois de definir as duas. **`NEXT_PUBLIC_*` é entrada de build**:
   `lib/api.ts` lê `process.env` em nível de módulo e o valor vira literal no
   pacote, então editar a variável sem reconstruir não muda nada.

## 5. Destravar o acesso

Todo router de produto exige assinatura ativa ([D-46](DECISIONS.md)), e o
`/billing/checkout` responde 503 enquanto `STRIPE_API_KEY` estiver vazio
([D-36](DECISIONS.md)). Ou seja: recém-implantada, a ferramenta não deixa
ninguém entrar — nem você.

Entre uma vez pelo Google (para a conta existir), e então:

```bash
fly ssh console -C "python -m app.admin.grant_subscription --email voce@exemplo.com"
```

**Vários de uma vez.** Uma banca tem três avaliadores e uma sessão de
usabilidade tem de cinco a oito participantes, então `--email` aceita a lista
inteira, separada por vírgula ou espaço:

```bash
fly ssh console -C "python -m app.admin.grant_subscription --email 'ana@x.br, bruno@x.br carla@x.br'"
```

Cada endereço é aplicado por conta própria: **um erro de digitação não custa as
outras concessões**, e o comando sai com erro se qualquer uma falhar — um visto
verde nunca deve deixar você concluir que a turma toda entrou. `--revoke`
desfaz, com a mesma lista.

Cada pessoa precisa **entrar pelo Google uma vez antes**; este comando concede
acesso a quem já existe, não cria conta. Se você rodar cedo demais, a mensagem
diz exatamente isso. A concessão é uma linha no banco, feita por quem já tem
credencial de banco — privilégio bem menor e mais visível que uma variável que
desliga o portão inteiro. Ver o cabeçalho de
`app/admin/grant_subscription.py`.

**Para uma turma inteira, a concessão não serve** — a lista de e-mails não
existe antes da aula, e cada um precisaria ter entrado antes. Para isso há o
modo de acesso aberto, no §5-quater.

## 5-bis. Sem terminal: o mesmo deploy pelo navegador

Tudo acima pressupõe um shell com `flyctl` instalado. Quem não tem — máquina
emprestada, tablet, política de TI — faz o mesmo por dois *workflows* de
disparo manual em `.github/workflows/`, na aba **Actions** do repositório.

| Workflow | Faz o quê | Substitui |
|---|---|---|
| **Deploy da API (Fly.io)** | `flyctl deploy --remote-only` | o `fly deploy` do §2 |
| **Administração do banco** | `migrar`, `semear_referencia`, `semear_demo`, `excluir_demo`, `catalogo_oficial_validar`, `catalogo_oficial_importar`, ações do Cérebro, `conceder`, `revogar`, `limpar_pedidos_agente_vencidos`, `limpar_pedidos_agente_todos`, `exportar_pedidos_agente` (exige o segredo `AGENT_EXPORT_PASSPHRASE`; o artefato sai cifrado e vive 1 dia, D-268), `resumo_uso` e `limpar_uso_vencido` (medição de uso sem quem; o resumo vai ao log, D-279) | o `fly ssh console` do §2 e do §5 |
| **Modo de acesso** | `abrir`, `restaurar_assinatura` — grava `ACCESS_MODE` no Fly e confere em `/api/health` | o `fly secrets set` do §5-quater |
| **Base de conhecimento (Cérebro)** | `status`, `ingerir`, `embeddings`, só à mão (sem agendamento, D-203) — põe o Cérebro no banco (§5-septies) | a ingestão offline, que não tinha onde rodar |

Para as operações usuais, dois segredos em *Settings → Secrets and variables → Actions*:

- **`FLY_API_TOKEN`** — criado em <https://fly.io/dashboard> → *Tokens*.
- **`DATABASE_URL`** — a mesma string do §1, com `postgresql+psycopg://` e o
  host **sem** `-pooler`. O workflow recusa a execução se o esquema estiver
  errado, em vez de falhar lá dentro com `ModuleNotFoundError`.

Para a carga do catálogo oficial, um terceiro secret:

- **`OFFICIAL_CATALOG_BUNDLE_URL`** — URL privada/temporária de leitura do ZIP
  canônico. O bundle não fica no Git. `catalogo_oficial_validar` e
  `catalogo_oficial_importar` baixam o mesmo artefato e revalidam hashes e
  contagens antes de qualquer escrita.

Os **segredos da aplicação** (`GOOGLE_*`, `BACKEND_BASE_URL`, `FRONTEND_URL`,
`CORS_ORIGINS`, `DATABASE_URL`) continuam sendo do app no Fly, e a aba
*Secrets* do painel do Fly os define sem terminal nenhum. `FLY_API_TOKEN` e
`DATABASE_URL` no GitHub são outra coisa: servem ao runner, não à aplicação.

Três detalhes que não são arbitrários:

- **O deploy da API exige CI verde (D-223).** O primeiro passo recusa disparo
  fora da `main` e lê, com o `GITHUB_TOKEN` do próprio run (permissão
  `actions: read`, nenhum segredo novo), a execução do `ci.yml` naquele commit.
  Verde, segue; ainda rodando, espera até 45 min; vermelha, cancelada ou
  ausente, para sem implantar. Disparar logo depois do merge funciona: o job
  espera o E2E.
- **Só `workflow_dispatch`.** Um gatilho em `push` deixaria `main` vermelha
  enquanto os segredos não existissem, e um vermelho que não significa defeito
  é pior que sinal nenhum. Num repositório público isso também garante que
  nenhum evento vindo de *fork* alcance os segredos.
- **Os dois jobs não entram em `scripts/protect-main.ps1`.** A regra do §7 de
  [CLAUDE.md](CLAUDE.md) vale para os jobs do `ci.yml`, que reportam em todo PR;
  exigir um job que só roda sob demanda travaria todo merge para sempre.
- **As ações `semear_referencia` e `semear_demo` rodam `alembic upgrade head` antes do seed.** `app.db.seed`
  chama `create_all` por conveniência, e num banco vazio isso criaria as tabelas
  sem carimbo do Alembic — a migração seguinte quebraria.
- **`semear_demo` é aditivo e idempotente ([D-189](DECISIONS.md)).** Rodado num
  banco que já tem o demo, ele só acrescenta o que falta — definições, valores
  e níveis ordinais novos em materiais demo existentes — sem duplicar e sem
  alterar valor já gravado; rodado de novo, cria zero. O autor decidiu rodá-lo
  em produção depois do merge do [D-188](DECISIONS.md) (catálogo ampliado):
  **Deploy da API** primeiro, depois `semear_demo`, e conferir no log a linha
  `Catálogo ampliado (D-188)` (`extended_values_created`,
  `extended_missing_declared`, `extended_ordinal_values_created`). Num banco
  limpo a primeira rodada cria 17 741 valores, 4 633 ausências declaradas e
  8 136 níveis ordinais; a segunda, zero.
- **Processos por subclasse ([D-192](DECISIONS.md)).** O mesmo `semear_demo` cria os
  131 processos demo novos e seus atributos e acerta os vínculos: acrescenta os
  plausíveis e remove **só** vínculo de material demo com processo demo que a
  tabela rejeita (os que a migração `b7d219fa82de` gravou por classe). Conferir no
  log `material_process_links_removed` (linha `[seed]`) e a linha
  `Processos demo por subclasse (D-192)`; rodado de novo, zero.
- **`excluir_demo` é irreversível**, e não é algo para disparar depois de um
  merge comum — só no cutover. Apaga exclusivamente linhas `is_demo=True` em
  `Material`, `Process`, `TransportMode`, `BatteryChemistry`,
  `PerformanceIndex` e `Source`, com as dependências explícitas; uma fonte
  demo ainda citada por registro real faz o comando abortar. Depois do cutover,
  `semear_referencia` é o seed seguro; `semear_demo` acrescentaria dados
  fictícios e não deve ser usado naquele banco. Ver
  [`docs/15-dados-demonstrativos.md`](15-dados-demonstrativos.md) e
  [`18-catalogo-oficial-granta.md`](18-catalogo-oficial-granta.md).
- **`conhecimento_simular_remocao` antes de `conhecimento_remover`, sempre.**
  As duas leem `Cérebro/removidos.txt`, a lista do que saiu do Cérebro
  ([D-100](DECISIONS.md)), e rodam `python -m app.knowledge.prune`. A primeira
  só lê: imprime cada documento que casa — pelo caminho ou pelo conteúdo (as
  linhas `sha256:` da lista), e diz qual —, com trechos e embeddings, as
  entradas que não casaram nada, os totais e **cada documento que fica**
  (`[prune] ficaria: …`), com a contagem por pasta de primeiro nível. Leia essa
  parte: o caminho gravado é o do disco que fez a ingestão, e uma pasta que
  ninguém esperava (`_Duplicados-Para-Revisao (N)`, uma cópia renomeada)
  aparece ali, não nos acertos. A segunda apaga do banco, numa transação,
  esses documentos com os trechos e embeddings deles, e é **irreversível** — o
  que ela apaga só volta por uma nova ingestão, que a própria lista impede. O
  log da segunda contém `[prune] REMOVIDOS: N documentos, M trechos, K
  embeddings.` (seguida da lista do que fica e de `a base tinha X documentos;
  ficam Y.`), e é essa linha, não o ✅, que prova o que foi apagado (a lição
  do D-71). Existe porque a ingestão só acrescenta: tirar um arquivo do
  repositório deixa o texto dele no RAG. Um banco sem as tabelas do Cérebro
  para com a mensagem para rodar `migrar`, e uma linha da lista que é pasta sem
  a `/` final sai como `ATENÇÃO`. **As duas rodam com `--redact`**, porque o
  log do Actions é público como o repositório: cada documento sai como a pasta
  de primeiro nível e o começo do sha256 (`02-Material-de-Curso-ENG02016/…
  sha256:1a2b3c4d`), nunca pelo nome do arquivo — o de um trabalho entregue
  traz os nomes do grupo. Contagens, histograma e totais ficam. Copiados os
  totais, apague os logs das duas execuções (a execução → ⋯ → *Delete all
  logs*); o passo a passo está em
  [`17-limpeza-historico-cerebro.md`](17-limpeza-historico-cerebro.md) §1.
- **`cadernos_posicao_trechos_simular` e `cadernos_posicao_trechos` gravam a posição dos trechos de fontes de caderno anteriores ao D-233 (D-251)**:
  rodam `python -m app.knowledge.chunk_positions` (sem e com `--apply`). Refazem o corte sobre o texto guardado e só aceitam a posição do trecho
  de texto idêntico; o resto segue NULL e na busca por palavras. Idempotentes, saída só de contagens (o log é público). Rode a simulação, confira
  a contagem e depois a gravação, uma vez, depois do Deploy da API.
- **`cadernos_reembedar_simular` e `cadernos_reembedar` trocam os vetores antigos das fontes de caderno (D-255)**: rodam
  `python -m app.knowledge.notebook_reembed` (sem e com `--apply`) com a identidade do `conhecimento.yml` (`gemini-embedding-001`, 768).
  Só o vetor muda — nenhuma fonte, trecho ou nota é apagado. A simulação não usa chave; a gravação lê o secret `GEMINI_API_KEY` (o mesmo do
  workflow Cérebro), envia até 300 pedidos (lote 20, 90/min) e para com sucesso na cota do dia; rode de novo até a simulação dizer "nada a
  fazer". Log só de contagens.
- **`conhecimento_indexar_links` indexa o `Links.md` da base de conhecimento (D-100)**:
  roda `python -m app.knowledge.ingest --no-embed --file=Links.md` apontado
  para a pasta `Cérebro` do repositório no runner do GitHub Actions contra a
  base de produção (Neon). Como a ingestão de todo o Cérebro exige os PDFs do
  Git LFS, que este workflow não baixa, a ingestão direcionada indexa o
  arquivo declarado sem terminal local nem arquivo binário. Só o texto, e sem
  chave de IA no ambiente: o vetor do `Links.md` vem da execução noturna do
  **Base de conhecimento (Cérebro)**, que é quem grava a identidade de vetor
  única do [D-101](DECISIONS.md). É o mesmo comando de `ingerir` com
  `arquivos: Links.md` naquele workflow (§5-septies), que serve a qualquer
  arquivo do Cérebro; as garantias da ingestão (lista de remoção, ponteiro LFS
  recusado, versão anterior mantida) valem igual nas duas.
- **O passo "Garantir endereço público" conta antes de alocar.** `flyctl ips
  allocate-v6` **não é idempotente**: ele aloca outro endereço a cada chamada,
  em silêncio e com sucesso. Escrito como `allocate-v6 || true`, acumulava um
  IPv6 por deploy. E a asserção do fim — falhar o job se não houver endereço
  público — existe porque o desfecho contrário já aconteceu aqui: deploy verde,
  máquinas saudáveis, aplicação inalcançável.

## 5-ter. Depois de cada PR mesclado: o que disparar

Nenhum workflow do §5-bis dispara sozinho com um merge — mesclar um PR **não**
implanta nada por si. (A execução noturna do **Base de conhecimento
(Cérebro)** só gera vetores do que já foi ingerido; ela não ingere.) É regra
fixa, para qualquer agente ou pessoa que mesclar um PR nesta base:

| O PR tocou em… | Disparar | Por quê |
|---|---|---|
| `apps/api/**` (rotas, serviços, modelos, migração) | **Deploy da API** (`deploy-api.yml`, sem entrada nenhuma) | `flyctl deploy` constrói a imagem nova; o `release_command` aplica `alembic upgrade head` antes do primeiro tráfego. |
| `apps/api/app/db/seed.py` / `seed_extended.py` / `seed_demo_extended_props.py` para desenvolvimento/demo | **Administração do banco**, `semear_demo` | Acrescenta o demo que falta, sem duplicar nem alterar valor gravado (D-189); pode rodar no banco atual por decisão do autor. **Não usar depois do cutover oficial.** |
| `apps/api/app/db/seed_reference.py` ou referência real reutilizável | **Administração do banco**, `semear_referencia` | Mantém taxonomias/definições/dados reais sem recriar materiais, processos ou modais demo. |
| bundle oficial novo ou nova release do catálogo | `catalogo_oficial_validar` → conferir log → snapshot do banco → `excluir_demo` (somente no primeiro cutover) → `semear_referencia` → `catalogo_oficial_importar` | O dry-run prova hashes/contagens/referências; o import recusa enquanto houver demo e grava tudo numa transação. Ver `18-catalogo-oficial-granta.md`. |
| pacote de dados abertos da lista `open_packages.py` | snapshot do banco → `catalogo_aberto_validar_jarvis` → `catalogo_aberto_importar_jarvis`; o mesmo par para `ensaios` (D-326) e para `mil_hdbk` (D-327); o mesmo par para `wikidata`, com o ZIP em `OFFICIAL_CATALOG_BUNDLE_URL` | Entra ao lado da demonstração, sem `excluir_demo` ([D-308](DECISIONS.md)). O e-mail é o da conta revisora. O JARVIS levou 83 minutos em produção (26/12/2026). Se o Neon recusar o snapshot por limite do plano, crie um branch de `production`, que também guarda o estado de antes. |
| `Cérebro/**` ou `Cérebro/manifesto.json` (PDF novo ou trocado, entrada nova no manifesto; `removidos.txt` é a linha abaixo) | **Base de conhecimento (Cérebro)**, `ingerir` — fora do horário de aula | Nada no deploy lê o Cérebro: sem este passo o arquivo está no repositório e não no RAG. Os vetores dos trechos novos chegam na execução noturna ([D-101](DECISIONS.md), §5-septies). |
| `Cérebro/removidos.txt` (algo saiu da base de conhecimento) | **Administração do banco**, `conhecimento_simular_remocao`, conferir o log, depois `conhecimento_remover` | A ingestão só acrescenta: sem este passo o documento sai do repositório e continua sendo citado pelo RAG ([D-100](DECISIONS.md)). |
| Só `Cérebro/Links.md` (nenhum PDF mudou) | **Base de conhecimento (Cérebro)**, `ingerir` com `arquivos: Links.md` — ou **Administração do banco**, `conhecimento_indexar_links`, o mesmo comando | Reindexa os links úteis declarados na base de conhecimento (RAG) em produção sem baixar os PDFs do LFS. Um PR que mudou também um PDF ou o manifesto pede o `ingerir` inteiro da linha acima. |
| Só `apps/web/**` | Nada | A Vercel publica sozinha a cada push em `main` — não há workflow manual para o frontend. |

**Por que dois módulos de seed, e não um.** `app.db.seed` é a base que
`apps/api/app/tests/conftest.py` reexecuta antes de **todo** teste do backend
— dezenas de asserções contam materiais/classes/lacunas por número fixo, e
esse número parte de exatamente 5 materiais de demonstração. Um material
novo de exercício (os 70 de `seed_extended.py`, por exemplo) **não entra
ali**, propositalmente — entraria no baseline de todo teste e quebraria
essas contagens. `semear` roda os dois em sequência (`app.db.seed` depois
`app.db.seed_extended`, nessa ordem: o segundo lê a classe/propriedade/fonte
que o primeiro cria) para que a produção tenha tudo, sem que o teste tenha
mais do que o mínimo que precisa.

Os dois workflows sobre `apps/api/**` **não dependem um do outro**:
`admin-banco.yml` faz seu próprio checkout de `main` e fala direto com o
Postgres, sem passar pelo Fly. Por isso a ordem entre eles não importa. Na
dúvida sobre se um PR mexeu em algum dos dois módulos de seed, dispare o
`semear` de qualquer forma — os dois são idempotentes (não duplicam linha
existente por nome), então rodá-lo "por garantia" depois de qualquer merge
em `apps/api/**` não tem custo.

Passo a passo, sem terminal, pela aba **Actions** do repositório:

1. `github.com/Streeft/MaterialSelect-AI/actions/workflows/deploy-api.yml` →
   **Run workflow** → confirmar. Sem campos a preencher.
2. Se o PR tocou `seed.py` ou `seed_extended.py` (ou na dúvida):
   `github.com/Streeft/MaterialSelect-AI/actions/workflows/admin-banco.yml` →
   **Run workflow** → em "O que executar" escolher **`semear`** → **Run
   workflow**.
3. Acompanhar até o ✅ verde em cada um, na lista de execuções no topo da mesma
   aba — um ❌ aqui significa produção desatualizada até ser refeito, nunca
   "vai passar na próxima".

## 5-quater. Abrir para uma turma, e fechar depois

Para estudantes testarem com a própria conta Google, sem assinatura
([D-83](DECISIONS.md#d-83)). O login continua obrigatório; o que deixa de ser
exigido é a assinatura. **Acesso livre (D-208):** no
modo aberto, todo usuário logado usa todos os menus e ações, inclusive alterar
material compartilhado, classe e propriedade, importar planilha e ingerir
documento ([D-208](DECISIONS.md) revogou a restrição do D-83). Material oficial
e demo seguem protegidos, e a exclusão pede confirmação.

**Abrir** — pela aba **Actions**:

1. Garanta que a **sua** conta tem assinatura ativa (**Administração do
   banco** → `conceder` com o seu e-mail). É ela que deixa você entrar
   depois de fechar (durante a abertura, todo usuário logado já cura o catálogo, D-208).
2. Se a API publicada ainda não tem o D-83 (primeira vez), dispare **Deploy da
   API** antes.
3. **Modo de acesso** → **Run workflow** → `abrir`.
4. O job grava `ACCESS_MODE=open` no Fly (as máquinas reiniciam, sem deploy) e
   **só fica verde depois de ler `"access_mode": "open"`** em
   `https://materialselect-ai.fly.dev/api/health`. Se falhar dizendo que a API
   não informa o modo, é o passo 2 que faltou.

Opcional: para restringir a abertura a uma instituição, defina
`GOOGLE_ALLOWED_DOMAIN` (por exemplo `ufrgs.br`) nos segredos do app no Fly.

**Fechar (voltar a exigir o pacote)** — **Modo de acesso** → **Run workflow**
→ `restaurar_assinatura`. Mesmo mecanismo, mesma conferência. Os registros e
estudos que os estudantes criaram continuam no banco, só deixam de ser
alcançáveis por eles sem assinatura. Para dar acesso contínuo a alguém
específico depois disso, use `conceder` (§5).

A interface acompanha sozinha: ela lê o modo em `/billing/status`, então nada
na Vercel precisa ser refeito em nenhum dos dois sentidos.

## 5-quinquies. Trocar a IA: Gemini, de graça

A IA oficial do projeto é o **Gemini no plano gratuito do Google AI Studio**
([D-93](DECISIONS.md#d-93)), falando pelo mesmo `openai-compat` que antes
servia a Groq. Nada disso custa dinheiro — **desde que o faturamento continue
desligado**.

**Uma vez só — criar a chave:**

1. Entre em `aistudio.google.com` com a sua conta Google → **Get API key** →
   **Create API key**. Deixe o Google criar um projeto novo.
2. **Não** clique em "Set up billing", "Upgrade" nem ative crédito nenhum —
   nem o crédito do Google Developer Program que vem com a assinatura. Um
   projeto sem faturamento fica no plano gratuito para sempre: ao passar do
   limite, a API responde 429, nunca cobra.
3. Copie a chave (`AIza…`) e grave-a em **Settings → Secrets and variables →
   Actions → New repository secret**, com o nome `GEMINI_API_KEY`. Ela não vai
   para o código nem para `.env` versionado.

**Ligar** — pela aba **Actions**:

1. Se a API publicada ainda não tem o D-93 (primeira vez), dispare **Deploy da
   API** antes.
2. **Provedor de IA** → **Run workflow** → `gemini`. O modelo padrão é
   `gemini-flash-latest`, o apelido do Google que acompanha o Flash vigente; o
   `gemini-flash-lite-latest` aguenta mais pedidos por dia, útil numa aula
   cheia. Para um modelo específico, escreva o nome em "modelo_personalizado".
   O campo "modelo_busca_web" (D-234) fixa o `WEB_SEARCH_MODEL`, o modelo da busca
   na Web dos Cadernos (`manter` não mexe). Quando o Google responde 429 a essa
   busca, a API tenta sozinha, uma vez, o `WEB_SEARCH_FALLBACK_MODEL`
   (`gemini-flash-lite-latest`) e registra no log (`fly logs`) o modelo que estourou,
   o `quotaId` e o limite, sem chave.
3. **Antes de mexer no Fly, o job pergunta ao Google, com a própria chave, se
   o modelo responde.** Se não responder, o job falha com o motivo do Google e
   a lista dos modelos Flash que a chave enxerga — escolha um e rode de novo.
   Foi o que faltou na primeira troca: em 2026 o Google restringe o Gemini 2.5
   a quem já o usava, e uma chave nova recebia 404 com a URL certa.
4. O job grava os segredos no Fly (as máquinas reiniciam, sem deploy) e **só
   fica verde depois de ler o provedor e o modelo novos** em
   `https://materialselect-ai.fly.dev/api/health`. A mesma chave serve a busca
   semântica do Cérebro (`gemini-embedding-001`, com 768 dimensões — a
   identidade com que o §5-septies grava os vetores); o job grava
   `KNOWLEDGE_EMBEDDING_MODEL` e `KNOWLEDGE_EMBEDDING_DIMENSIONS` juntos e só
   fica verde depois de ler os dois em `/api/health`. Se esse modelo não
   responder, ou devolver outro tamanho, o job avisa, apaga os dois e a busca
   segue só léxica, sem falhar a troca. `groq` e `mock` também apagam os dois.
   Numa API anterior ao D-101, o job falha pedindo o **Deploy da API** antes.

**Voltar** — o mesmo workflow com `groq` (precisa do segredo `GROQ_API_KEY`)
ou `mock` (simulado, sem rede nem chave).

**O que o plano gratuito cobra em troca, e a tela diz:**

- **Limites.** Algumas requisições por minuto e algumas centenas por dia. Ao
  estourar, a mensagem diz qual dos dois limites pode ter sido e quando volta.
- **Privacidade.** No plano gratuito o Google pode usar o conteúdo enviado para
  melhorar os modelos, e revisores humanos podem lê-lo. Não envie material
  sigiloso nem dados pessoais.

Se a IA responder que o servidor recusou `response_format`/`json_schema`, rode
o **Provedor de IA** de novo com "Saída estruturada" em `object`. Desde o
[D-228](DECISIONS.md) a API já desce sozinha para `object` quando o Google recusa
o schema estrito — o log da máquina diz "O servidor recusou o modo JSON" — e o
workflow só é preciso para fixar o modo depois de um reinício.

**Conferir a IA em produção (D-228).** Depois do **Deploy da API** e de cada
troca de provedor ou modelo:

1. Entre no app, abra **Aparência** e, no cartão **Diagnóstico da IA**, clique
   em **Testar a IA agora**. O cartão mostra o modelo e o host (nunca a chave) e,
   para **Texto e JSON**, **Embeddings** e **Busca na web**, "Funcionando", "Com
   erro" ou "Não configurado", com a latência e a mensagem.
2. Sem navegador, o mesmo pelo terminal (com o cookie de sessão de quem está
   logado): `curl -X POST -b "msai_session=…" https://materialselect-ai.fly.dev/api/ai/diagnostico`.
   `GET /api/ai/status` mostra só a configuração, sem chamar o Google.
3. O diagnóstico **não gasta a cota diária** de quem testa; tem limite próprio de
   `AI_DIAGNOSTIC_PER_HOUR` (6) por pessoa e hora. "A cota gratuita do Google
   acabou por agora; tente em X" é o 429 do plano gratuito — espere o tempo
   dito, ou até o dia seguinte quando a mensagem disser "amanhã".
4. "Busca na web: Não configurado" é o esperado enquanto `WEB_SEARCH_PROVIDER`
   não for `gemini` (§5-sexies).
5. **Agente de conversa (D-266).** `POST /api/ai/agent/turn` responde sempre, pelas
   regras primeiro, e só pergunta ao Google quando elas não respondem: com a cota
   acabada, a turma segue recebendo planos das regras, com o aviso de qual cota
   acabou. `AGENT_ENABLED=true` (`fly secrets set AGENT_ENABLED=true`) só faz o
   navegador mostrar a bolinha, lido de `/api/ai/status` sem novo build do
   frontend; ligado em produção desde 11/12/2026. Antes de uma aula,
   `python -m scripts.agent_load_test` (em `apps/api`) mede 30 alunos ao mesmo tempo
   nesta máquina.

## 5-sexies. Fontes externas dos Cadernos: as chaves opcionais

As fontes externas ([D-97](DECISIONS.md#d-97)) chegam com o **Deploy da API**
(§5-ter): o `release_command` aplica a migração que elas trazem, e não há seed.
Sem nenhuma chave nova já funcionam o **link de site**, o **vídeo do YouTube**
(com a transcrição colada pelo aluno) e a **Wikipédia**, todos gratuitos e sem
conta. As outras duas buscas vêm **desligadas**, e a tela diz por quê.

**A regra de custo não tem exceção.** Toda chave desta seção sai de uma conta
ou de um projeto **sem nenhuma forma de pagamento cadastrada e sem faturamento
ligado**. É essa ausência que garante o custo zero: quando a franquia gratuita
acaba, a função para até a franquia voltar, com o motivo escrito na tela, e as
outras fontes continuam funcionando. Nada aqui se resolve contratando plano ou
comprando crédito.

Os segredos vão **no app do Fly**, não no GitHub, pela aba *Secrets* do painel
do Fly ou por `fly secrets set NOME='…'`. Gravar um segredo reinicia as
máquinas com a imagem que já está no ar. Por isso, na primeira vez, o **Deploy
da API** vem antes.

| Segredo | Liga o quê | Sem ele |
|---|---|---|
| `EXTERNAL_CONTACT` | Nada; é o contato que vai no `User-Agent` de toda requisição para fora. A política da Wikimedia pede um. | Vai o `FRONTEND_URL`, que já basta. Não ponha um e-mail pessoal que você não queira divulgado. |
| `OPENALEX_API_KEY` | A busca de **Artigos** (OpenAlex). | "Artigos" aparece desligado, com o motivo. |
| `OPENALEX_MAILTO` | Nada; é o contato opcional que a OpenAlex aceita junto da chave. | — |
| `WEB_SEARCH_PROVIDER=gemini` | A busca na **Web** (*grounding* do Gemini). | Vazio é o padrão: "Web" aparece desligado, com o motivo. |
| `WEB_SEARCH_API_KEY` | A chave dessa busca. | Com a IA oficial do §5-quinquies (`AI_BASE_URL` no Google), vale a própria `AI_API_KEY`. Com a IA em outro fornecedor, a busca fica desligada: a chave dele **nunca** é enviada ao Google. |

**OpenAlex — uma vez só:**

1. Crie uma conta gratuita em `openalex.org` e copie a chave em
   `openalex.org/settings/api`. Não cadastre forma de pagamento: a conta
   gratuita traz um crédito diário, e quando ele acaba a busca de artigos para
   até o dia seguinte.
2. Grave `OPENALEX_API_KEY` (e, se quiser, `OPENALEX_MAILTO`) nos segredos do
   app no Fly.

A chave nunca aparece em log nem em mensagem de erro: ela vai na URL, que é a
forma documentada, e os loggers do httpx ficam em WARNING justamente para não
registrá-la.

**Busca na web — só se for usar:**

1. Com a IA já no Gemini (§5-quinquies), basta gravar
   `WEB_SEARCH_PROVIDER=gemini`: a chave gratuita do AI Studio que já está em
   `AI_API_KEY` serve. Com a IA em outro fornecedor, crie uma chave no AI
   Studio **num projeto sem faturamento**, pelo mesmo passo a passo e com os
   mesmos cuidados do §5-quinquies, e grave-a como `WEB_SEARCH_API_KEY`.
2. O plano gratuito tem uma cota própria de buscas com *grounding*, e cada busca
   também gasta do limite por minuto e por dia **da mesma chave** que a turma
   usa na conversa. Numa aula cheia, a conversa e a busca disputam a mesma
   franquia.
3. **Confira ao vivo, uma vez, as "Sugestões da Pesquisa Google".** Os termos
   do *grounding* exigem mostrá-las junto dos resultados, e a tela as desenha
   numa moldura isolada, sem script. O formato foi deduzido da documentação,
   porque os testes não têm rede. Faça uma busca no modo Web e confirme que a
   faixa de sugestões aparece legível e que uma ficha abre a pesquisa do Google
   numa aba nova. Se não aparecer, é a pendência registrada em
   [TODO.md](TODO.md).

**Desligar** é apagar o segredo, ou deixar `WEB_SEARCH_PROVIDER` vazio. Para
desligar todas as fontes externas de uma vez, grave
`NOTEBOOK_EXTERNAL_SOURCES=false`: as telas continuam lá e dizem que está
desligado.

**Onde conferir:** no caderno, a caixa de pesquisa das Fontes mostra Artigos,
Wikipédia e Web. Um provedor desligado continua visível e diz o motivo, que é
exatamente o texto de `GET /api/notebooks/source-capabilities`.

## 5-septies. O Cérebro em produção: ingerir e gerar os vetores

O RAG da camada de IA lê o Cérebro do banco ([D-47](DECISIONS.md)), e quem o
põe lá é o workflow **Base de conhecimento (Cérebro)**
(`.github/workflows/conhecimento.yml`, [D-101](DECISIONS.md)). A API não precisa
de `KNOWLEDGE_DIR`: ela só lê o banco.

| Ação | Faz o quê | Recebe a chave do Gemini? |
|---|---|---|
| `status` | Só lê: documentos, trechos, vetores por modelo e dimensão, quanto falta, tamanho do banco, cópias órfãs, documentos sem arquivo no repositório — e compara a identidade de vetor da API com a do workflow ("API vs vetores"). | Não |
| `ingerir` | Planeja o download (`python -m app.knowledge.lfs_plan`: só os PDFs que o banco ainda não tem com aqueles bytes), baixa só esses do Git LFS (com cache) e roda `python -m app.knowledge.ingest --no-embed`: extrai o texto e grava os trechos. A busca léxica funciona a partir daqui. Com `arquivos` (caminhos dentro de `Cérebro/`, separados por `;`), só esses arquivos, e o mesmo plano decide se algum precisa ser baixado. Com `forcar` marcado **e** `arquivos`, esses arquivos são baixados e reextraídos mesmo inalterados (`--force` no plano e na ingestão). `arquivos` ou `forcar` com outra ação, e `forcar` sem `arquivos`, são erro. | **Não** |
| `embeddings` | Gera vetores agora, até `limite_pedidos` pedidos (padrão 300) com `lote` trechos por pedido (padrão 20), por no máximo 120 min. Os trechos de documentos em `Cérebro/removidos.txt` nunca são enviados. | Sim |
| noturna (sozinha) | O mesmo, toda noite às 05:07 UTC (02:07 em Brasília), só entre 21h e 23h50 do Pacífico, com a sobra da cota do dia: até a cota acabar ou 1000 pedidos, o que vier antes. | Sim |

Toda ação termina com o **Retrato** (o `status`), mesmo quando a ingestão ou
a geração de vetores falhou (só não quando o job parou antes do Python, como na
conferência dos ponteiros LFS): é ele, e não o ✅, que prova o que ficou no banco (a lição do
[D-71](DECISIONS.md#d-71)). O log é público, então os comandos imprimem caminho
inteiro só do que `Cérebro/manifesto.json` declara, o resto como pasta mais o
começo do sha256, e nunca texto de trecho nem chave.

**Só o `Links.md`, agora** — o atalho, sem os ≈528 MB do LFS e sem depender
dos passos abaixo: **Base de conhecimento (Cérebro)** → `ingerir`, com
`arquivos` = `Links.md`. O log diz `1 arquivo(s) pedido(s).` e, no plano,
`[lfs] nada a baixar do Git LFS.`; pula os passos do LFS e termina com
```
[ingest] 1 criados, 0 atualizados, 0 inalterados, 0 falharam (0 sem texto), 0 ignorados pela lista de remoção, 0 cópias idênticas ignoradas, T trechos, 0 embedados.
```
(`1 inalterados` se ele já estava na base, por exemplo pela ação
`conhecimento_indexar_links`; `1 atualizados` se o arquivo mudou). A busca
léxica já o acha; o vetor vem na noite seguinte, como o de qualquer trecho.
Mais de um arquivo: `Links.md; Pasta/livro.pdf` — um caminho dentro de
`Cérebro/` (o prefixo `Cérebro/` é aceito), sem `..`, nunca link simbólico; o
erro diz a posição do caminho recusado, não o nome (no shell e no
`[ingest] ERRO: --file nº N: …`). Um PDF nomeado só é baixado se o banco ainda
não o tem com aqueles bytes, e a conferência de ponteiros olha os baixados. Um
arquivo nomeado cujos bytes já estão indexados em outro caminho do Cérebro sai
como cópia dele (`ignorado`), a não ser que o nomeado seja o que o manifesto
declara; uma cópia só no disco, nunca indexada, não conta, e dois nomeados
idênticos entram uma vez só.

**A primeira vez, depois do merge do PR do D-101** — pela aba **Actions**:

0. **Segredos.** `DATABASE_URL` (§5-bis) e `GEMINI_API_KEY` (§5-quinquies) já
   existem em *Settings → Secrets and variables → Actions*. Nada novo, nada a
   pagar.
1. **Deploy da API**, sem entrada nenhuma (não há migração nova). Tem de vir
   **antes** do passo 2: o Provedor de IA confere os campos novos de
   `/api/health` e, numa API anterior ao D-101, falha com
   `A API publicada não informa o modelo de embedding: ela é anterior ao D-101. Dispare 'Deploy da API' e rode este workflow de novo.`
2. **Provedor de IA** → `gemini`. No log, `O gemini-embedding-001 respondeu com 768 dimensões.`
   e, no fim, `A API publicada usa openai-compat (…); embeddings: gemini-embedding-001 (768 dimensões).`
   `https://materialselect-ai.fly.dev/api/health` passa a mostrar
   `"knowledge_embedding_model": "gemini-embedding-001"` e
   `"knowledge_embedding_dimensions": 768`.
3. **Base de conhecimento (Cérebro)** → `status`. É o retrato de antes. Procure
   a linha `[status] cobertura de gemini-embedding-001 (768 dimensões): …` e
   `[status] API vs vetores: ✔ a API consulta com gemini-embedding-001 (768 dimensões), a mesma identidade dos vetores gravados por este workflow.`
   Um ✘ ali quer dizer que o passo 2 não pegou: repita-o.
4. **Base de conhecimento (Cérebro)** → `ingerir`, **fora do horário de
   aula** — a ingestão grava documento a documento, e cada consulta de IA feita
   no meio dela reconstrói o índice da API. A primeira vez leva de 20 a 40 min
   e baixa ≈528 MB do LFS — **mais da metade da banda de LFS do mês** (1 GB no
   plano gratuito); não a repita no mesmo mês sem necessidade. O plano diz
   ```
   [lfs] 239 ponteiro(s) LFS entre os arquivos desta execução: 0 já indexado(s) com os mesmos bytes, 120 cópia(s) de outro caminho, 0 na lista de remoção — nenhum desses é baixado.
   [lfs] baixar 119 arquivo(s), 503,1 MB: 119 novo(s) na base, 0 com versão nova ou que falhou antes (tentado de novo).
   ```
   o download, `LFS: 0 objeto(s) já no cache, 119 a baixar.`, e a conferência,
   `Nenhum dos 119 arquivo(s) baixado(s) ficou ponteiro: os PDFs estão inteiros.`
   As 120 cópias continuam ponteiros no disco de propósito: a ingestão as conta
   como cópias sem lê-las. O resumo da ingestão, numa base vazia:
   ```
   [ingest] N criados, 0 atualizados, 0 inalterados, F falharam (S sem texto), 0 ignorados pela lista de remoção, 120 cópias idênticas ignoradas, T trechos, 0 embedados.
   [ingest] vetores não gerados nesta execução (--no-embed): rode `python -m app.knowledge.embed`.
   [ingest] CÓPIAS em (raiz): 17 idênticas a arquivos indexados em outro caminho.
   [ingest] CÓPIAS em Fichas descritivas de materiais - Granta Edupack - Nível 2/: 103 idênticas a arquivos indexados em outro caminho.
   ```
   `N` fica perto de 120 (os 119 PDFs e o `Links.md` que o manifesto declara),
   menos o que falhar — ou perto de 119 com `1 inalterados`, se o `Links.md`
   já entrou pela ação direcionada (`arquivos: Links.md` ou
   `conhecimento_indexar_links`). As contagens de cópias são as da árvore de
   hoje. Uma `ingerir` seguinte, com o Cérebro igual, diz
   `[lfs] nada a baixar do Git LFS.` e dá tudo como `inalterados` — menos os
   documentos que falharam, que são baixados e lidos de novo.
   - `[ingest] SEM TEXTO … (provavelmente digitalizado)` é **aviso**: o PDF não
     tem texto extraível e o job continua verde.
   - `::warning::[ingest] PÁGINAS IGNORADAS …: K de N não puderam ser lidas (LimitReachedError ×2, error ×1); o resto do documento foi indexado. Para reextrair depois de uma correção: …`
     também é **aviso** — uma anotação, que o GitHub mostra como "Warning" no resumo
     da execução, não só no log —, e o job continua verde: K páginas do PDF
     não decodificaram e ficaram de fora; as outras foram indexadas com o
     número de página certo (um trecho ainda pode atravessar a página que
     faltou, e é citado como `1–3`). O parêntese diz **por quê**, pelo nome da
     classe do erro e quantas páginas — nunca a mensagem, que pode citar a
     página: `LimitReachedError` é o teto de 200 MB por fluxo (um parêntese só
     com ele aponta para o teto, e uma versão nova do pypdf não ajudaria);
     `error` é o `zlib.error` de um fluxo corrompido; `DocumentBudgetExceeded`
     são as páginas que sobraram quando o documento gastou o orçamento dele
     (16 GB decodificados ou 15 min de leitura); outros nomes são defeitos do
     pypdf, que uma versão nova pode resolver.
   - `[ingest] FALHOU …: Não foi possível ler o PDF: K de N páginas não puderam ser lidas (até a página P; LimitReachedError ×K) — mais que 20% do documento.`
     deixa o job **vermelho**: mais de uma página em cinco ficaram de fora — e
     ao menos duas, ou metade de um documento curto; uma página só nunca
     derruba um documento de três páginas ou mais —, e um índice com esse buraco responderia sobre o livro
     como se o tivesse inteiro. A leitura para assim que a conta fecha (o
     resto não é decodificado). Um livro novo não grava nada; um já indexado
     mantém os trechos da versão anterior. Como toda falha, a próxima
     `ingerir` tenta de novo — desde o D-247, só se o arquivo mudou ou com `forcar`: um ponteiro LFS cujos bytes já falharam naquele caminho não é baixado de novo (a linha `[lfs]` conta quantos). Um `FALHOU …: Limit reached while decompressing`
     sozinho não deveria mais aparecer no Cérebro — era o teto de 75 MB do
     pypdf, que derrubou os dois Ashby em português na `ingerir` de 06/10
     ([D-101](DECISIONS.md), atualização do teto de descompressão); o upload
     dos Cadernos tem um teto ainda menor, de propósito (4 MB por fluxo, 32 MB
     por arquivo cobrados a cada decodificação, 4 MB lidos de uma vez, sob
     medida para a VM pequena, hoje de 1 GB). O orçamento de 15 min é conferido a cada
     decodificação e entre páginas, nunca no meio da leitura de um fluxo.
   - **Reextrair um livro indexado com páginas de fora**, depois de uma
     correção (pypdf novo, teto novo): o livro está `inalterado` para a
     ingestão — os bytes não mudaram —, e o plano nem o baixa. **Base de
     conhecimento (Cérebro)** → `ingerir`, `arquivos` = o caminho do livro
     dentro de `Cérebro/` (o que o `status` mostra se ele é declarado no
     manifesto) e **`forcar` marcado**. O plano baixa só esse arquivo, e a
     ingestão o relê com `--force`. `forcar` sem `arquivos` é recusado de
     propósito: reextrair o Cérebro inteiro baixaria os ≈528 MB do LFS de
     novo, mais da metade da cota do mês. No `status`, um livro assim aparece
     como `[status] PÁGINAS IGNORADAS <caminho> (K de N páginas de fora, T
     trechos): …`, e a linha `[status] páginas ignoradas: D documentos …` soma
     todos — nunca mais como `VERSÃO ANTERIOR`, que é só a versão nova que não
     pôde ser lida (uma nota de truncamento sai como `AVISO`). Se a releitura
     forçada dos mesmos bytes falhar, o livro aparece como `[status] RELEITURA
     FALHOU <caminho> (T trechos mantidos): A releitura forçada (sha256 …) …` —
     os trechos que já estavam continuam respondendo.
   - **`::error::[status] lista de remoção (Cérebro/removidos.txt) inválida:
     Linha N …`** (e `[ingest] ERRO: Linha N …`, `[lfs]`, `[embed]`, `[prune]`):
     uma linha da lista começa com um prefixo desconhecido — `sha256:` e
     `mantido-no-historico:` só valem escritos exatamente assim (minúsculas,
     sem acento, sem espaço antes dos dois-pontos). Nada foi ingerido, baixado
     nem enviado; corrija a linha N e repita.
   - **Vermelho no download** (`O download do arquivo nº N do plano falhou`),
     na conferência (`… ainda são ponteiros do Git LFS`) ou com
     `FALHOU …: É um ponteiro do Git LFS, não o arquivo`: o LFS não trouxe tudo
     — banda ou cota de LFS. **Nada foi escrito no banco.** Repita a ação; o
     que já baixou foi guardado em cache (por 7 dias).
   - `[ingest] FALHOU …: O banco de dados recusou a gravação deste documento (DataError); …`
     (ou `IntegrityError`, ou outra classe): o Neon recusou aquele documento.
     Ele voltou ao que era — novo, fica `FALHOU` sem trechos; já indexado,
     mantém os trechos e vetores anteriores — e **a execução seguiu com os
     outros**, que foram gravados. O job fica vermelho porque isso é defeito
     de código, não do arquivo: abra uma issue com a linha do log (ela só
     nomeia a classe do erro, sem SQL nem texto). Em 06/10/2026 o NUL do pypdf
     foi uma recusa dessas, e ainda derrubava a execução inteira com um
     traceback; já não derruba ([D-101](DECISIONS.md), atualização de 06/10).
   - `::error::[ingest] ERRO: o banco de dados recusou ou perdeu a conexão (OperationalError); …`
     (ou outra classe): o erro veio de fora do ponto de salvamento por
     documento — conexão do Neon cortada no meio de um livro grande, ou o
     commit por documento recusado. Os documentos já gravados ficam; repita a
     ação, que a ingestão é idempotente. A linha também só nomeia a classe.
   - Qualquer outro `[ingest] FALHOU` deixa o job vermelho com o motivo; os
     outros documentos foram gravados.
   - **Um traceback do SQLAlchemy no log** (`[SQL: …]`, `[parameters: …]`) é
     texto de livro licenciado num log público, e a execução de 06/10
     (**37415600025**) imprimiu exatamente isso: ~1000 trechos, antes desta
     correção. Desde ela, `ingest`, `embed`, `prune`, `status` e `lfs_plan`
     só imprimem a classe do erro e o motor da API esconde os parâmetros — mas
     o código não apaga um log já publicado. **Quem apaga é o dono:** Actions
     → a execução → ⋯ → **Delete all logs** (ou `DELETE
     /repos/Streeft/MaterialSelect-AI/actions/runs/<id>/logs`). O log da de
     06/10 foi apagado pelo dono no mesmo dia (TODO, "Débitos já quitados") —
     o que não desfaz uma cópia feita enquanto esteve público; faça o mesmo
     com qualquer execução que falhe com
     traceback, e confira o log de uma execução vermelha antes de compartilhar
     o link.
   A **busca léxica já está ativa** a partir daqui, para toda pergunta à IA.
5. **Vetores.** Chegam sozinhos toda noite. Para começar já:
   **Base de conhecimento (Cérebro)** → `embeddings`, com `limite_pedidos` 300
   (deixa o resto da cota diária para a turma). O log mostra
   `[embed] N vetores gravados agora com M pedidos; faltam R de T trechos (P%).`
   — a razão entre `N` e `M` diz se o Gemini aceita lote: perto de 20 vetores
   por pedido, a cobertura sai em uma ou duas noites; perto de 1, em duas a
   quatro semanas. `[embed] cota diária do Gemini esgotada — continua na próxima execução.`
   é sucesso, não erro.
6. **`status` uma vez por semana** até `faltam 0`. Enquanto isso, a semântica
   usa os vetores que já existem, e o resto é achado pela léxica.

**Depois, só quando o Cérebro mudar:** um PR que mexa em `Cérebro/` ou em
`Cérebro/manifesto.json` pede `ingerir` (os vetores dos trechos novos vêm na
noite seguinte); um que mexa em `Cérebro/removidos.txt` pede as ações de
remoção do §5-bis (D-100), porque a ingestão só acrescenta.

**O que o `embed` faz com cada resposta do Gemini** está em
[09-camada-ia.md](09-camada-ia.md). O que interessa aqui: cota diária, limite
de pedidos e prazo terminam **verdes**; um job vermelho em `embeddings` é
configuração (401/403/404, ou recusas 400 que nem o trecho-canário passa —
chave, modelo ou `dimensions`, com a explicação do servidor no `::error::`;
o Gemini responde a uma chave errada com 400, não 401) ou o servidor fora do ar
depois de três novas tentativas. Um trecho que o servidor sempre recusa
aparece como `::warning::` em toda execução e fica pendente, sem travar os
outros; tirá-lo de vez é tirar o documento pela lista de remoção.

**Desativado por decisão do autor (24/12/2026).** A ingestão consome demais a cota diária do
Neon: não reativar nem rodar sem pedido dele. O texto abaixo fica como referência.

**Só manual (D-203).** O `schedule` foi retirado de `conhecimento.yml`: a execução
noturna fazia até ~1000 pedidos ao Gemini por dia contra o banco e puxava banda
de Git LFS (1 GB/mês no plano grátis), e o Neon grátis antigo estourou a cota
("exceeded the quota"), sendo trocado por um projeto novo. Para rodar: *Actions →
Base de conhecimento (Cérebro) → Run workflow*, ação `embeddings` com
`limite_pedidos` baixo (ex.: 300), ou `ingerir`/`status`. Vigie o armazenamento e
as horas de computação do Neon e a banda de LFS antes de rodar de novo, e não use
`forcar` sem necessidade. Voltar ao agendamento pede decisão nova. O que segue
vale **só se o agendamento for reposto**:

**O agendamento tem regras do GitHub que o código não controla:**

- roda só a versão do workflow que está no ramo padrão (`main`);
- pode atrasar, e por isso o passo *Janela noturna* confere a hora do
  Pacífico e sai verde, sem fazer nada, fora de 21h–23h50;
- é **desligado depois de 60 dias sem atividade no repositório** — religue em
  *Actions → Base de conhecimento (Cérebro) → Enable workflow*;
- divide o grupo de concorrência com o **Administração do banco**, e um grupo
  guarda **uma** execução pendente só — nos dois sentidos. Uma noturna na fila
  pode ser trocada por uma execução de `admin-banco` disparada depois (a noite
  seguinte repete). E a noturna das 05:07 UTC (02:07 em Brasília) **cancela**
  uma ação de `admin-banco` (`conhecimento_remover`, `semear`, `conceder`…)
  que esteja na fila atrás de uma execução longa — um `embeddings` manual de
  até 120 min, uma primeira `ingerir`. **Enfileirou uma ação à noite? Confira
  de manhã que ela rodou.**

**O que está em `removidos.txt` nunca vai ao Gemini.** O `embed` lê
`Cérebro/removidos.txt` (o workflow passa `--list` e exporta `KNOWLEDGE_DIR`)
e deixa de fora os trechos dos documentos que a lista casa, por caminho ou
sha256, até a ação `conhecimento_remover` tirá-los da base — o log diz
`::warning::[embed] N trechos de D documento(s) na lista de remoção (removidos.txt) não foram enviados…`.
Lista ilegível ou com linha malformada: o job falha antes de qualquer pedido.

**Custos que ficam em zero, e por quê.** A chave do Gemini é a do projeto sem
faturamento (§5-quinquies): cota esgotada devolve 429, nunca cobra — e a
noturna para em 1000 pedidos, o volume gratuito do dia: é esse teto que segura
uma chave que um dia passe a ter faturamento (sem 429 diário, ela iria até o
prazo). A banda de LFS do plano gratuito é **1 GB por mês**, e passar dela
bloqueia o LFS da conta inteira até o mês virar, envio inclusive (ver o
[README do Cérebro](../Cérebro/README.md)). Por isso `ingerir` baixa só o que o
banco não tem: o `oid` de um ponteiro é o sha256 do arquivo, o mesmo checksum
da base. A primeira ingestão completa gasta ≈528 MB; as seguintes, só os PDFs
novos ou mudados e os que falharam antes (o plano imprime os MB antes de
baixar). O `actions/cache` só poupa a repetição dentro de 7 dias. O `status`
avisa acima de 80% de 0,5 GB de banco, a referência do Neon gratuito.

### 5-octies. Catálogo oficial licenciado

O catálogo oficial usa um pipeline separado do importador de planilhas do
usuário. O corpus licenciado fica fora do Git; o repositório contém apenas o
extrator, normalizador, contrato canônico e importador. O procedimento completo,
incluindo extração Access, SHA-256, identidade externa/GRUID, dry-run, cutover e
rollback transacional, está em
[`18-catalogo-oficial-granta.md`](18-catalogo-oficial-granta.md).

No primeiro cutover, a ordem é obrigatória: **Deploy da API →
`catalogo_oficial_validar` → backup/snapshot → `excluir_demo` →
`semear_referencia` → `catalogo_oficial_importar`**. O campo **E-mail** da
última ação é a conta MaterialSelect que revisou a fonte/licença e já precisa ter
entrado pelo Google ao menos uma vez.

## 5-nonies. Enviar o laudo por e-mail: configurar o SMTP no Fly (D-242)

O botão **Enviar ao cliente** da tela do laudo ([D-242](DECISIONS.md#d-242)) chega com o
**Deploy da API** (§5-ter): o `release_command` aplica a migração da tabela `report_delivery`, e não há
seed. Sem nenhuma variável nova o e-mail fica no `mock`: o envio é só **simulado**, o histórico diz
"Simulado" e a tela avisa "envio por e-mail não configurado neste servidor". Para o laudo sair de verdade
é preciso uma caixa SMTP, e isto é decisão de operação, feita no Fly, como a IA (§5-quinquies).

**O que existe, e o que é segredo.** Só `SMTP_PASSWORD` é segredo; as outras são configuração. Como o
`fly secrets set` serve às duas, grave todas de uma vez:

| Variável | Para quê | Exemplo |
|---|---|---|
| `EMAIL_PROVIDER` | `smtp` liga o envio; ausente ou `mock`, só simula. | `smtp` |
| `SMTP_HOST` | Servidor de saída do serviço de e-mail. | `smtp.gmail.com` |
| `SMTP_PORT` | `587` (STARTTLS) ou `465` (TLS implícito). Padrão `587`. | `587` |
| `SMTP_USERNAME` | Usuário do servidor SMTP. | o endereço Gmail |
| `SMTP_PASSWORD` | **Segredo.** A senha de app, a chave SMTP ou a chave de API do serviço. | — |
| `SMTP_STARTTLS` | `true` (padrão) liga o TLS na 587. A 465 já é TLS e ignora. | `true` |
| `EMAIL_FROM` | Endereço remetente, no domínio verificado no serviço. | `laudos@seudominio.com.br` |
| `EMAIL_FROM_NAME` | Nome ao lado do endereço. Padrão `MaterialSelect`. | `Laudos MaterialSelect` |
| `EMAIL_REPLY_TO` | Opcional: para onde vão as respostas quando o envio não leva o e-mail do engenheiro. Desde a D-249 cada envio leva, por padrão, o e-mail da **conta que envia** em `Reply-To`, e esse prevalece; a pessoa pode desmarcar no diálogo. | `engenharia@seudominio.com.br` |

Opcionais, com padrão: `SMTP_TIMEOUT_SECONDS=10`, `RATE_LIMIT_EMAIL_PER_HOUR=10` (envios por conta e por
hora, 429 ao estourar), `EMAIL_SEND_CONCURRENCY=2` (envios simultâneos por processo) e, desde a D-252, a **fila de
reenvio**: `EMAIL_RETRY_MAX_ATTEMPTS=5` (tentativas contando a primeira; `1` desliga), `EMAIL_RETRY_BASE_SECONDS=300`
(a espera da primeira nova tentativa; triplica a cada falha, no máximo 6 h) e `EMAIL_RETRY_POLL_SECONDS=30` (a cada
quanto a thread da API olha a tabela). Um envio que falha por motivo passageiro (servidor de e-mail fora, tempo
esgotado) fica "Na fila" e é tentado de novo sozinho; **nada a gravar no Fly**: com `EMAIL_PROVIDER=smtp` a fila já
liga, e a thread vive no processo da API (uma máquina, sempre de pé). O limite por hora é gasto uma vez, ao apertar
Enviar. Com usuário e **sem**
TLS o envio é recusado antes de conectar (a senha não viaja aberta), exceto em `localhost`.

**Opção A — Gmail com senha de app (a mais curta; serve a uma turma ou a poucos laudos).**

1. Use uma conta Google **só para isto** (não a pessoal): a senha de app dá acesso ao envio de e-mail da conta.
2. Ligue a **verificação em duas etapas** na conta; sem ela o Google não oferece senha de app.
3. Em `myaccount.google.com/apppasswords` crie uma senha de app ("MaterialSelect") e copie as 16 letras.
4. Grave no Fly (as máquinas reiniciam, sem deploy):

```bash
fly secrets set -a materialselect-ai \
  EMAIL_PROVIDER=smtp SMTP_HOST=smtp.gmail.com SMTP_PORT=587 SMTP_STARTTLS=true \
  SMTP_USERNAME='conta.dedicada@gmail.com' SMTP_PASSWORD='xxxxxxxxxxxxxxxx' \
  EMAIL_FROM='conta.dedicada@gmail.com' EMAIL_FROM_NAME='Laudos MaterialSelect'
```

O Gmail só envia **como a própria conta** (ou um alias "Enviar como" já confirmado nela), então `EMAIL_FROM` é
o mesmo endereço. SPF e DKIM do `gmail.com` já vêm certos, por isso este caminho dispensa DNS; em troca, o
remetente é um `@gmail.com`, o limite diário de uma conta é baixo e o Google pode suspender uma conta que
mande muito para desconhecidos.

**Opção B — serviço SMTP transacional (Brevo ou Resend; o caminho para uso de verdade).** O remetente é do
seu domínio, e o limite e a reputação são do serviço.

- **Brevo** (`brevo.com`, plano gratuito com cota diária — confira a vigente): em *SMTP & API* copie o
  servidor, o *login* e crie uma **chave SMTP** (a senha de envio, que não é a da conta). Valide o remetente
  ou o domínio. `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=587`, `SMTP_USERNAME=<login SMTP>`,
  `SMTP_PASSWORD=<chave SMTP>`.
- **Resend** (`resend.com`, plano gratuito com cota — confira a vigente): em *Domains* adicione e verifique
  o domínio, em *API Keys* crie uma chave com permissão de envio. `SMTP_HOST=smtp.resend.com`,
  `SMTP_PORT=465` (TLS implícito; a 587 também serve), `SMTP_USERNAME=resend` (literal),
  `SMTP_PASSWORD=<a chave re_…>`.

```bash
fly secrets set -a materialselect-ai \
  EMAIL_PROVIDER=smtp SMTP_HOST=smtp.resend.com SMTP_PORT=465 \
  SMTP_USERNAME=resend SMTP_PASSWORD='re_…' \
  EMAIL_FROM='laudos@seudominio.com.br' EMAIL_FROM_NAME='Laudos MaterialSelect' \
  EMAIL_REPLY_TO='engenharia@seudominio.com.br'
```

**SPF, DKIM e DMARC — sem eles o laudo cai em spam, ou é recusado.** Com domínio próprio, o serviço mostra
os registros DNS a criar; cria-se exatamente o que ele mostra, no painel de quem hospeda o DNS do domínio:

- **SPF** (`TXT` na raiz): autoriza o serviço a enviar pelo domínio, em geral `v=spf1 include:<serviço> ~all`.
  **Um** registro SPF por domínio: se já existe um (de um e-mail corporativo), acrescente o `include:` a ele em vez de criar outro.
- **DKIM** (`TXT` ou `CNAME`, o nome vem do serviço): a assinatura do e-mail. É ele que o Gmail e o Outlook
  conferem primeiro.
- **DMARC** (`TXT` em `_dmarc`): comece com `v=DMARC1; p=none; rua=mailto:engenharia@seudominio.com.br` e
  endureça para `quarantine` só depois de uma semana de relatórios limpos.
- O `EMAIL_FROM` tem de estar **no domínio verificado**; com outro domínio o serviço recusa ou o SPF/DKIM não alinha.
- Depois de publicar, espere o DNS propagar (de minutos a horas) e use o botão "verificar" do serviço antes de enviar.

**Conferir, uma vez:**

1. `curl -s https://materialselect-ai.fly.dev/api/health` deve trazer `"email_provider":"smtp"` e
   `"email_configured":true`. Nunca traz host, usuário, remetente nem senha. `"mock"`/`false` é o e-mail ainda desligado.
2. No app, abra um laudo emitido → **Enviar ao cliente** → mande para o **seu próprio** endereço. O aviso
   amarelo do `mock` não aparece mais, e o histórico da versão mostra "Enviado". Abra o e-mail, o botão
   "Abrir o laudo" e o anexo `.html` (imprimir em PDF: Ctrl+P). Olhe também a pasta de spam.
3. "Falhou" no histórico traz o motivo em português (credencial recusada, remetente recusado, tempo esgotado,
   conexão). O log da máquina (`fly logs`) registra só a classe do erro e o código SMTP, nunca a senha.

**Desligar:** `fly secrets unset -a materialselect-ai EMAIL_PROVIDER` (ou `EMAIL_PROVIDER=mock`).

**O que sai do servidor, e o que fica.** O e-mail leva o resumo (material recomendado, estudo, engenheiro), o
link de leitura e o anexo `.html`, que é o laudo inteiro, com os dados do cliente. O app guarda **quem enviou, para
quem, quando e como terminou** (`report_delivery`) e o hash do token do link, nunca o token. O link
`/api/laudos/enviados/<token>` é público, só de leitura e não adivinhável (256 bits); como
as demais rotas públicas, passa pela Vercel (§0), então o `BACKEND_BASE_URL` precisa ser o endereço público do app.

### 5-decies. PDF assinado, validade do link e Word/PowerPoint do laudo (D-243)

- **Nada a configurar para funcionar.** `REPORT_LINK_TTL_DAYS` (padrão 90, de 1 a 3650) é quantos dias o link do e-mail abre o laudo, contados
  do envio; cada envio guarda o seu vencimento, então mudar o valor (`fly secrets set REPORT_LINK_TTL_DAYS=30`) só vale para os envios seguintes.
  `SIGNED_PDF_MAX_BYTES` (padrão 10 MB) limita o PDF assinado, que fica **no banco** (`issued_report_pdf`): um PDF de 10 MB ocupa ~10 MB do
  Neon, por versão e por substituição (o histórico não se apaga).
- **Dependência nova: `resvg-py`** (roda de Rust abi3, ~3 MB, sem biblioteca de sistema) e **duas fontes** (DejaVu Sans regular e negrito, 1,4 MB) em
  `apps/api/app/exporters/fonts`. A imagem `python:3.12-slim` não tem fonte nenhuma, e é por isso que elas vão no repositório. Nada novo no
  `Dockerfile.api`: o `pip install .` já lê o `pyproject.toml` e o `COPY apps/api/app` leva as fontes.
- **Migração `5e2405bef18d`, aditiva** (tabela nova e colunas novas em `report_delivery`), aplicada pelo `release_command` do deploy.
- **Memória (medida, catálogo demo inteiro, SQLite, Linux, `test_memory_per_request.py`).** O `laudo.html` já reexecutava o estudo e segura
  **75 MB** de Python por requisição (`tracemalloc`) — **até a D-249**, que baixou isso para **14,5 MB**: 66 dos 75 MB eram os ~50 valores ORM de
  cada candidato, carregados para uma tabela de proveniência que mostra só as propriedades da decisão; agora os candidatos vêm sem os valores
  (`list_materials(with_values=False)`) e as linhas do anexo vêm de `ChartRepository.value_rows`. `laudo.docx` e `laudo.pptx` **não somam nada visível a isso**
  (14,5 MB os três: o pico é o documento, e a imagem PNG vive no Rust). Pela memória residente, amostrada durante o pedido: Word **+12,2 MB** e PowerPoint
  **+1,4 MB** (o anexo técnico entrou na D-249) sobre o processo aquecido. Os imports, medidos à parte depois de `import app.main` (118,2 MB): `python-docx` e `python-pptx` com `lxml` **+14,8 MB** (já
  eram pagos pelos DOCX da D-235) e `resvg` com 21 figuras **+3,2 MB** (+1,6 MB só de importar; pico transitório de ~14 MB). A primeira
  requisição de um processo frio (imports mais a primeira execução do estudo): **+77,0 MB** (eram +81,5 MB antes da D-249). Para comparar: redesenhar os gráficos com matplotlib
  custaria **+55 MB só para importar** e ~65 MB para o primeiro gráfico. O pedido passa pelo portão pesado (D-231), então no máximo
  `HEAVY_REQUEST_CONCURRENCY` (2) rodam juntos. Importados sob demanda (D-235): o processo que nunca gera um Word não paga nem o `resvg` nem o
  `python-docx`.
- **Rotas públicas** (a de D-242 mais duas): `GET /api/laudos/enviados/{token}` responde **410** com página em português quando o link foi
  revogado ou venceu (sem nada do laudo), e `GET /api/laudos/enviados/{token}/pdf` serve o PDF assinado com as mesmas regras. Aberturas são
  contadas sem guardar IP, user agent nem pixel.

## 6. Conferir que está de pé

Nesta ordem, porque cada uma isola uma camada:

```bash
# Direto na API, para saber se ela está viva:
curl https://materialselect-ai.fly.dev/api/health

# E o banco, de ponta a ponta (D-223): 200 com a latência, ou 503 em português.
curl https://materialselect-ai.fly.dev/api/health/db

# E através do proxy, que é o caminho que o navegador usa:
curl https://materialselect.com.br/api/health
curl -i https://material-select-ai-web.vercel.app/api/materiais   # deve dar 401, não 500
```

As duas primeiras devem devolver o mesmo corpo. Se a direta funciona e a
proxiada não, o problema é `API_PROXY_TARGET` na Vercel.

Um **500** no passo 2 é banco: `DATABASE_URL` errada ou migração que não rodou.
Um **401** é o esperado — o portão funcionando.

Depois, no navegador:

3. Abra `https://materialselect.com.br` — a vitrine pública carrega sem login.
4. Entre pelo Google. **Se voltar para a tela de login em laço**, confira se
   `BACKEND_BASE_URL` é a URL da Vercel e não a do Fly (§2): é o erro mais
   provável, porque o cookie acaba gravado no domínio errado.
5. Depois de rodar o §5, `/app/catalogo` deve listar os materiais do seed.
6. Exporte um estudo e confirme que o arquivo abre com a fonte e a nota de
   reprodutibilidade (o aviso de limitação de uso foi retirado, D-138).

### Segurança da superfície pública (D-223)

- **`/docs`, `/redoc` e `/openapi.json` não existem em produção** (`ENVIRONMENT=production`
  no `fly.toml`). Para abrir num ambiente de teste, `API_DOCS_ENABLED=true` nos
  segredos do app.
- **Limite por minuto, em memória, por máquina.** Os valores padrão são 20 logins
  por IP, 30 pedidos à IA, 30 exportações e 60 escritas nos Cadernos, por sessão.
  Quem passa recebe 429 com `Retry-After`. Ajuste com `RATE_LIMIT_*_PER_MINUTE`
  (0 desliga um balde) ou desligue tudo com `RATE_LIMIT_ENABLED=false`. Com
  duas máquinas, cada uma conta a sua.
- **Token de sessão como hash.** O banco guarda o SHA-256 do cookie. As sessões
  abertas antes do D-223 continuam valendo e são regravadas no primeiro uso. Não
  há migração nem é preciso sair e entrar de novo.
- **Cache das listas.** Propriedades, classes, processos, glossário e padrões
  respondem com `ETag` e `Cache-Control: private, max-age=300`. Um 304 é o
  esperado no log quando nada mudou.
- **Verificação de laudo é a única rota pública de dados (D-241).**
  `GET /api/laudos/verificar/{código}` responde sem login a quem escaneou o QR de
  um laudo emitido: estudo, versão, data e engenheiro, nada do cliente nem do
  conteúdo. O QR aponta para `{BACKEND_BASE_URL}/api/laudos/verificar/…` — em
  produção, a Vercel, que repassa `/api/*` ao Fly (§0); por isso não há
  variável nova. A emissão cria a tabela `issued_report` (migração aplicada pelo
  `release_command`) e a imagem passa a instalar `segno` (QR em SVG, puro Python,
  MIT), declarado no `pyproject.toml`.
- **O laudo enviado tem uma segunda rota pública, de leitura (D-242).**
  `GET /api/laudos/enviados/{token}` abre, sem login, o HTML congelado do laudo para quem
  recebeu o link no e-mail: token de 256 bits, só o hash guardado, `noindex`, sem cache e com a
  mesma CSP `default-src 'none'`. Um envio que falhou não abre nada. Configuração do e-mail: §5-nonies.

## Falhas comuns

| Sintoma | Causa provável |
|---|---|
| `DNS_PROBE_FINISHED_NXDOMAIN` em `…fly.dev`, com o deploy verde e as máquinas saudáveis | O app não tem endereço público. Ver abaixo — é a falha mais desnorteante das listadas aqui. |
| Volta para `/entrar?erro=…` depois de escolher a conta Google | Ver a tabela de códigos em "Login com Google" logo abaixo; o traceback está no `flyctl logs`. Uma API anterior ao D-198 mostrava "Internal Server Error" em texto puro no lugar disso: rode o **Deploy da API**. |
| Página "Sem conexão" com a internet funcionando (app instalado, service worker antigo) | O `sw.js` anterior ao D-199 servia `/offline.html` em qualquer falha de navegação. A versão atual (`msai-offline-v4`) só a serve com `navigator.onLine === false`; online, o navegador mostra o erro real (DNS, servidor fora do ar). O worker novo assume no próximo carregamento; se o aparelho continuar preso, "Limpar dados do site" resolve. |
| Login em laço, sem erro em log nenhum | `BACKEND_BASE_URL` apontando para o Fly em vez da Vercel (§2), ou `API_PROXY_TARGET` ausente. |
| `ModuleNotFoundError: psycopg` | `DATABASE_URL` com `postgresql://` em vez de `postgresql+psycopg://`. |
| Job "E2E (Playwright)" falha em "Instalar o Chromium do Playwright" com `Temporary failure resolving 'archive.ubuntu.com'` e `E: Unable to fetch some archives` | DNS transitório do runner, não do código. O passo de apt (`install-deps`) é melhor esforço: 2 tentativas e, se falhar, aviso e segue com as bibliotecas da imagem do runner; o download do navegador (CDN da Microsoft) é obrigatório, com 4 tentativas e cache (D-204). Se faltar biblioteca, os testes falham e mostram; plano B: contêiner `mcr.microsoft.com/playwright:v<versão>-noble`. Se ainda falhar, reexecute o job; não marque `continue-on-error` nem pule o E2E. |
| Frontend chamando `localhost:8000` | `NEXT_PUBLIC_API_URL` **ausente** (não é o mesmo que vazio) no build. Defina-a vazia e reconstrua. |
| `redirect_uri_mismatch` do Google | O URI registrado não é exatamente `{BACKEND_BASE_URL}/api/auth/google/callback`. |
| Toda rota em 403 mesmo logado | Falta a concessão do §5. |
| Primeira requisição demorando segundos | Esperado logo após um deploy ou manutenção do Fly: a máquina faz uma partida completa. Fora disso ela volta suspensa, bem mais rápido (D-319). Para uma apresentação futura, abra o site 1–2 min antes ou use `min_machines_running = 1`. |
| Painel de IA em `403` acusando a credencial, com `error code: 1010` no fim da mensagem | **Não é a chave.** `1010` é da Cloudflare, que fica na frente da Groq: ela barrou a assinatura do cliente antes de a API ver a requisição. Ver [09-camada-ia.md](09-camada-ia.md). |
| No caderno, a busca de Artigos ou da Web diz que a cota gratuita acabou, ou que está desligada | Nenhum defeito. É a franquia gratuita do dia que acabou, ou a chave que não está configurada (§5-sexies). Espere a franquia voltar, ou configure a chave. **Não** ligue faturamento. |
| No `status` do Cérebro, `API vs vetores: ✘` | A API embeda a pergunta com outra identidade (modelo ou dimensão) que a dos vetores gravados, e a busca semântica os ignora: rode **Provedor de IA** → `gemini` (§5-septies, passo 2). Se o aviso diz que a API é anterior ao D-101, o **Deploy da API** vem antes. |
| Explicações da IA sem citação do Cérebro, com o provedor real ligado | O Cérebro não foi ingerido em produção: **Base de conhecimento (Cérebro)** → `ingerir` (§5-septies). O `status` diz quantos documentos e trechos a base tem. |
| Painel de IA com erro genérico ("Falha na requisição …") em vez do texto do provedor | Versão da API anterior ao tratador de `AIUnavailableError`. Reimplante — um *secrets deploy* não basta, porque reusa a imagem. |
| PR mesclado em `main`, `deploy-api.yml` verde, mas o dado novo (material, química de bateria, modo de transporte) não aparece na tela | Duas causas possíveis, nessa ordem de verificação. (1) `admin-banco.yml` (`semear`) não foi disparado depois do merge — o deploy da API só roda a migração, nunca o seed. Ver §5-ter. (2) O `semear` rodou mas o log da execução (aba Actions → a execução → job `semear`) mostra a contagem certa em `Concluído: {...}` — se o campo relevante (`materials_created`, `battery_chemistries`, `transport_modes`, …) ficou em `0` quando deveria ter subido, o dado novo não está chegando a nenhum dos dois módulos de seed que `semear` executa (`app.db.seed` e `app.db.seed_extended`, §5-ter): confira se o PR de fato adicionou o dado a um dos dois, e não a um terceiro arquivo nunca importado por nenhum — foi exatamente isso que aconteceu com os 70 materiais do PR #59, que viveram meses em `seed_extended.py` sem que `semear` soubesse que esse módulo existia. |

### Login com Google: o que diz o `?erro=` e como ler o log

Desde o [D-198](DECISIONS.md) o callback do Google **nunca** responde 500.
Qualquer falha desfaz a transação, grava o traceback no log da API e manda o
navegador para `/entrar?erro=<código>`, onde a página explica o que houve e
mostra o botão de novo. Antes disso, a mesma falha aparecia como
"Internal Server Error" em texto puro, sem nada no log.

| `?erro=` | O que significa | O que fazer |
|---|---|---|
| `sessao` | O `state` não bateu com o cookie, o cookie expirou (10 min), quem testava cancelou a escolha da conta ou o Google voltou sem `code`. | Tentar de novo. Se repetir sempre, confira `BACKEND_BASE_URL` (§2): o cookie do `state` pode estar ficando no domínio errado. |
| `dominio` | A conta não termina em `@GOOGLE_ALLOWED_DOMAIN`. | Use uma conta do domínio, ou esvazie `GOOGLE_ALLOWED_DOMAIN` no Fly. |
| `email` | O Google diz que o e-mail da conta não está verificado. | A pessoa verifica o e-mail na conta Google. |
| `indisponivel` | O Google ou o banco não responderam, mesmo depois de uma nova tentativa feita pelo servidor: tempo esgotado ou conexão recusada com o Google, resposta que não é JSON, certificados inacessíveis, `OperationalError` do banco duas vezes seguidas ou pool esgotado. | Tentar de novo: com o Neon acordando, a segunda tentativa costuma passar. Se persistir, leia o log. |
| `falha` | Qualquer outra coisa (código recusado pelo Google, valor que não coube na coluna, defeito). | Leia o log: o traceback está lá. |

O log, pelo terminal:

```bash
flyctl logs -a materialselect-ai             # acompanha ao vivo
flyctl logs -a materialselect-ai --no-tail   # só o que já está guardado
```

Sem terminal, o mesmo log está no painel do Fly, em **Apps → materialselect-ai
→ Live Logs**. Procure a linha `ERROR app.routers.auth: Login com Google falhou
(erro=<código>)`: o traceback logo abaixo diz a causa. Uma linha `WARNING` com
"nova tentativa" antes dela mostra que o servidor já repetiu uma vez. Uma
exceção fora do login aparece como `ERROR app: Erro sem tratamento em <método>
<caminho>`, e a resposta ao navegador é um JSON com `detail` em português.

O pool de conexões testa cada conexão antes de usá-la (`pool_pre_ping`) e as
renova a cada 5 minutos (`pool_recycle=300`). O plano grátis do Neon suspende o
banco ocioso e derruba as conexões; sem isso, a primeira requisição depois da
pausa pegava uma conexão morta.

### O app sem endereço público

Vale a explicação porque nenhum sinal aponta para ela. O `<app>.fly.dev` só
existe no DNS enquanto o app tem um IP público, e o `flyctl deploy` **só aloca
um sozinho quando o app ainda não tem máquinas**. Um app criado pelo painel — ou
que já recebeu um *secrets deploy*, que reinicia as máquinas com a imagem
existente — chega ao primeiro `deploy` com máquinas de pé e nenhum endereço.

O resultado é o pior tipo de falha: o deploy termina verde, as duas máquinas
passam nos health checks, o `release_command` roda as migrações, e o próprio
flyctl imprime *"Visit your newly deployed app at https://…fly.dev/"* — porque
ele imprime essa linha sempre, tenha ou não IP. Do lado de fora, o navegador
devolve `NXDOMAIN`: o endereço nunca existiu.

O passo **"Garantir endereço público"** do `deploy-api.yml` (§5-bis) aloca o
IPv4 compartilhado e o IPv6 e **falha o job** se ao final não houver nenhum —
sem essa asserção o workflow seguiria verde com a aplicação inalcançável, que é
exatamente o que já aconteceu uma vez aqui. Um `private_v6` sozinho não conta:
não é endereço público.

Um *secrets deploy* também não roda o `release_command`. Se as migrações
precisarem correr sem um deploy de código, use a ação `migrar` do workflow de
administração (§5-bis).

## O que este deploy não cobre

- **Stripe em produção.** `STRIPE_API_KEY` vazio mantém `/billing` em 503; a
  cobrança de verdade exige configurar chave, preço e webhook.
- **Backup do banco.** O Neon tem *point-in-time restore* no plano pago; no
  gratuito, exporte com `pg_dump` antes de qualquer coisa importante.
- **O Cérebro, dentro do contêiner.** A imagem da API não leva os PDFs e o
  `KNOWLEDGE_DIR` do Fly fica vazio: a API só **lê** o Cérebro do banco, e o
  RAG só liga com provedor de IA real. Quem ingere é o workflow **Base de
  conhecimento (Cérebro)**, num runner do Actions (§5-septies,
  [D-101](DECISIONS.md)) — os PDFs e o Markdown que o `manifesto.json` declara,
  hoje o `Links.md` ([D-100](DECISIONS.md)). O `Links.md` sozinho, sem baixar
  os PDFs, entra pela mesma ação `ingerir` com `arquivos: Links.md`, ou pela
  ação `conhecimento_indexar_links` do workflow de administração (§5-bis). O
  deploy também não gera vetor nenhum: eles chegam pela ação `embeddings` e
  pela execução noturna. A **remoção** tem ação no workflow de administração
  (`conhecimento_simular_remocao` e `conhecimento_remover`, §5-bis), porque ela
  é o que a ingestão não faz; e uma base local ou de desenvolvimento que já
  recebeu ingestão precisa do mesmo `prune`, rodado à mão contra ela.
