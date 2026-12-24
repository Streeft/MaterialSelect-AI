# Camada de IA (Fase 6)

Opcional, desacoplada e **incapaz de produzir um número**. Esta fase entrega o
que a proposta delimita no item 4.3: interpretar enunciados, sugerir
propriedades e índices **já cadastrados**, recomendar um gráfico e redigir
explicações sobre resultados **já calculados** — nada além disso.

O sistema funciona integralmente com a camada desligada. Nenhum resultado
numérico, nenhum ranking e nenhum gráfico depende dela.

Três provedores atendem o mesmo contrato: o **simulado** (padrão, determinístico,
sem rede) e dois que falam com o **Claude** — pela API da Anthropic ou pelo
Claude Code instalado na máquina. Trocar de um para outro é trocar uma variável
de ambiente; nada do que está abaixo muda, e é exatamente isso que se quer
demonstrar.

## O caminho de uma requisição

```mermaid
flowchart LR
  A[Enunciado do usuário] --> B[Catálogo:<br/>propriedades, índices, classes]
  B --> C[Provedor]
  C --> D[Validação por schema]
  D --> E[Guardrails]
  E --> F[Proposta editável]
  F --> G{Usuário revisa}
  G -->|aceita itens| H[Assistente de seleção]
  E -.->|recusado + motivo| F
```

O provedor fica no meio, sem sessão de banco, sem avaliador de expressões e sem
acesso a valores calculados além dos que lhe são entregues. Ele **não pode**
consultar o catálogo à vontade, executar uma expressão nem alterar um número.

## Os guardrails (`app/ai/guardrails.py`)

Redação de prompt não garante nada; código garante. Toda saída de provedor —
simulado ou não — passa por estas regras, e o que reprova é **descartado e
reportado**, nunca corrigido em silêncio.

### 1. Entidades precisam existir

Propriedade, classe, índice ou eixo sugerido tem de nomear algo já cadastrado. A
camada **seleciona**; ela não cria. Em particular, a IA não é autorizada a
escrever expressões de índice: só pode apontar para um índice do catálogo, cuja
expressão já passou pelo parser seguro e pela análise dimensional.

### 2. Números precisam estar ancorados

Todo número de uma restrição proposta tem de **aparecer no enunciado do
usuário**. É isto que torna “a IA não calcula” verificável em vez de retórico.

A regra recusa até aritmética *correta*: um enunciado que diz “300 °C” ancora
`300 degC`, mas **não** ancora `573.15 kelvin`. A conversão é trabalho do
backend — e só o backend registra a trilha (valor original, unidade original,
valor normalizado, método). Uma IA que convertesse silenciosamente quebraria a
rastreabilidade mesmo acertando a conta.

O reconhecimento de números é generoso quanto à *leitura* e estrito quanto à
*origem*: “1.500” pode ser 1500 (agrupamento pt-BR) ou 1,5 (decimal en-US), e o
enunciado não diz qual, então as duas leituras ancoram.

### 3. Unidades precisam ser compatíveis

O limiar tem de converter para a unidade canônica da propriedade, via Pint. Uma
temperatura “no mínimo 300 GPa” é recusada.

### 4. Limiar dimensionado precisa declarar a unidade

Uma restrição numérica sobre propriedade com dimensão **não pode** omitir a
unidade. A jusante, unidade ausente significa “já está na unidade canônica”, e
numa escala com offset isso lê o enunciado ao contrário: “no mínimo 300 °C”
viraria ≥ 300 K, ou seja −173 °C — nenhuma restrição. Propriedades adimensionais
(dureza, custo por massa) são isentas, porque ali não há o que confundir.

O provedor simulado coopera com a regra em vez de esbarrar nela: quando lê um
limite mas não identifica a unidade, ele **não propõe** a restrição e devolve
uma pergunta aberta citando a cláusula. Recusar-se a adivinhar é a mesma
disciplina que impede a camada de converter.

> Esta regra nasceu de um defeito real, encontrado ao demonstrar a fase: “no
> mínimo 300 graus C” era proposto com `unit: null` e virava 300 K em silêncio.
> As regras 1 a 3 não o pegavam — o número estava ancorado e kelvin é compatível
> com a propriedade.

### 5. Prosa não pode introduzir números

Uma explicação só pode citar cifras que o pipeline determinístico produziu. A
verificação é por *token escrito*: uma figura só é invenção quando **nenhuma**
leitura dela foi calculada. Inteiros pequenos são isentos — “3 de 5 candidatos”,
“o 1º colocado” descrevem o formato do resultado, não uma medição. Números já
presentes em strings do próprio backend (a dimensão `[length] ** 2.5`, o rótulo
de uma restrição) contam como calculados, porque são.

Se a prosa citar algo fora disso, a resposta inteira é descartada com HTTP 400.

## Contexto do Cérebro (`app/knowledge/`)

Opcional sobre o opcional. Quando o provedor não é o `mock`,
`AIService._retrieve` consulta o `Cérebro/` já ingerido — busca léxica e
semântica fundidas por *reciprocal rank fusion* (`app/knowledge/retrieval.py`)
— pelos trechos mais relevantes ao enunciado (em `interpret()`) ou ao estudo
(em `explain()`), e os anexa ao prompt como um bloco numerado de "Trechos de
referência" (`app/ai/prompts.py`, `_reference_block`). `provider.simulated` é
o portão inteiro: o `mock` nunca aciona essa busca, pelo mesmo motivo de
sempre — ele é descrito como determinístico e sem rede, e ligar retrieval nele
quebraria as duas coisas, sem ganho nenhum para a maioria da suíte, que roda
com `AI_PROVIDER=mock`.

### A garantia central: trecho recuperado é vocabulário, nunca número

Um trecho pode ensinar ao modelo o que "tenacidade à fratura" quer dizer; ele
não pode virar o `300` de uma restrição. Isso não é disciplina de prompt —
embora `prompts.py` também peça isso, na regra 4a — é estrutural:
`guardrails.check_constraint` e `guardrails.ungrounded_numbers` só leem
`context.statement`/`context.numbers`; nenhuma das duas jamais recebe
`context.retrieved`, o campo em que os trechos chegam. Um número que exista só
num trecho recuperado e não no enunciado do usuário é recusado do mesmo jeito
que qualquer outro número inventado — a regra 2 (ancoragem numérica) continua
valendo sem precisar saber que o retrieval existe. É essa ausência de leitura,
não uma convenção, que faz a garantia resistir a alguém adicionando retrieval
em outro lugar sem entender a regra.

### Busca híbrida (`app/knowledge/retrieval.py`)

- **Léxica** — BM25 sobre `search_text` (texto normalizado na ingestão), sem
  rede.
- **Semântica** — opcional, roda só quando `KNOWLEDGE_EMBEDDING_BASE_URL` (ou
  `AI_BASE_URL`) e `KNOWLEDGE_EMBEDDING_MODEL` estão configurados; degrada para
  léxico puro se a chamada de embedding falhar — **e desde a D-252 a tela
  fica sabendo** (`SearchResult.semantic_degraded`, abaixo). Um trecho achado por metade do mecanismo vale mais que nenhum, e um
  provedor de embeddings instável não pode derrubar toda chamada de IA por
  isso. Só entram na comparação os vetores do **mesmo modelo e da mesma
  dimensão** da pergunta ([D-101](DECISIONS.md)): um vetor de outro tamanho é
  ignorado, nunca comparado — antes ele fazia a similaridade lançar exceção e
  derrubava a semântica de toda consulta. Vale igual para os Cadernos.
- **Fusão** — *reciprocal rank fusion*: `score = Σ 1/(60 + posição)` por lista
  em que o trecho aparece, `k = 60` fixo — o valor a que a literatura de RRF já
  convergiu, sem parâmetro para calibrar contra nada ainda. O resultado corta
  em `KNOWLEDGE_RETRIEVAL_TOP_K` (padrão 5).

A ingestão que alimenta essa busca é `app/knowledge/service.py` — idempotente
por checksum, um documento do `Cérebro/` por linha — e não produz número
nenhum sozinha; o princípio 2 do `CLAUDE.md` continua valendo tanto quanto
antes de ela existir. Ver [D-45](DECISIONS.md) sobre por que o material
licenciado que ela indexa está hospedado em `main`.

### O aviso de que a busca caiu para a léxica ([D-252](DECISIONS.md))

`search_detailed` (Cérebro) e `notebooks.retrieval.search` (Cadernos) dizem `semantic_degraded`: a metade semântica **era para ranquear e não veio**
(provedor de embeddings fora, 429, orçamento de tempo `KNOWLEDGE_RETRIEVAL_BUDGET_SECONDS`/`NOTEBOOK_RETRIEVAL_BUDGET_SECONDS` estourado, vetores de outra
dimensão). **Não** vale quando não há embeddings configurados nem vetores guardados, nem para o provedor simulado: ali a léxica é o modo normal, e um aviso
permanente não informaria nada. O fato sai como `retrieval_degraded` na resposta do caderno (`AnswerOut`, guardada com a mensagem, então o histórico
mostra o aviso da resposta que o teve), no plano do assistente (`ProjectPlanOut`; um plano reaproveitado do cache não buscou nada e diz `false`) e na
explicação de um estudo (`ExplanationOut`). A tela mostra `RetrievalDegradedNote`: "A busca por significado não respondeu desta vez: os trechos de
referência foram escolhidos só pelas palavras, e a resposta pode ficar menos precisa." — uma nota (`role="note"`), não um alerta: a resposta segue
citada e conferida. O motivo exato fica no log do servidor.

### Em produção: índice em memória, vetores de 768 e a cota gratuita ([D-101](DECISIONS.md))

**O índice mora no processo** (`app/knowledge/index.py`). A busca do Cérebro
não lê mais o corpus a cada chamada — a 18 mil trechos isso eram 135–300 MB de
transferência e um pico que derrubava a VM de 512 MB. Cada processo da API
mantém um índice invertido (BM25 **igual bit a bit** ao de
`lexical.bm25_scores`, preso por um teste de ouro com `==`) e os vetores de uma
identidade (modelo e dimensão) em `array('f')`. Uma busca custa:

- **Duas impressões digitais**, consultas mínimas ao banco: a do corpus
  (contagem e maior id dos trechos, contagem de documentos e a última
  `indexed_at`) e, com embeddings configurados, a dos vetores do modelo por
  dimensão (contagem, maior id e soma dos ids). Igual à guardada, nada é
  relido.
- **Uma chamada de embedding** para a pergunta — e nenhuma quando não há vetor
  guardado daquele modelo no tamanho configurado, para não gastar cota à toa.
- **A leitura das `top_k` linhas** devolvidas, com o documento de cada uma.

Quando o corpus muda (uma ingestão), o índice léxico é reconstruído inteiro, e
o antigo é solto antes, para nunca haver dois na memória. Quando só chegam
vetores novos (a execução noturna), eles são **acrescentados**; uma contagem ou
soma de ids que não fecha (um vetor apagado, outro reescrito) força a recarga
completa. Medido a 18 mil trechos × 768: ≈44 MB de índice léxico e ≈58 MB de
vetores, **≈100 MB por processo**. A primeira consulta de cada máquina depois de
um deploy ou de uma ingestão paga a construção (alguns segundos e ≈75 MB lidos
do Neon), e o log registra o tempo e a memória. Como a ingestão grava documento
a documento, uma consulta **durante** uma `ingerir` reconstrói o índice a cada
vez: rode a ingestão fora do horário de aula. Um vetor corrompido (tamanho do
blob que não bate com a dimensão) é pulado na carga, com aviso.

**Dimensões: 768.** `KNOWLEDGE_EMBEDDING_DIMENSIONS` (padrão `0`, que não envia
nada e aceita o tamanho nativo do modelo) vai no corpo do pedido como
`dimensions`, e todo vetor devolvido é conferido: um servidor que ignore o
pedido e devolva outro tamanho é erro, com a mensagem dizendo o que fazer. O
`gemini-embedding-001` responde em 3072 nativamente; com 768, texto e vetores
do Cérebro ocupam ≈96 MB a 18 mil trechos, com folga no Neon gratuito, onde
3072 não caberia no pior caso. Os vetores de fonte de caderno gravados antes
disso (3072) são trocados, só o vetor, por `python -m
app.knowledge.notebook_reembed` — simulação por padrão, `--apply` em lotes dentro
da cota, 429 lido como no `embed` — ou pelas ações `cadernos_reembedar_simular` e
`cadernos_reembedar` da Administração do banco ([D-255](DECISIONS.md)). Em produção quem grava `KNOWLEDGE_EMBEDDING_MODEL` e
`KNOWLEDGE_EMBEDDING_DIMENSIONS` no Fly é o **Provedor de IA**, e `/api/health`
mostra os dois (`knowledge_embedding_model`, `knowledge_embedding_dimensions`),
lidos das configurações, nunca a URL nem a chave.

**Os vetores do Cérebro são gerados fora da API**, por
`python -m app.knowledge.embed`:

```
python -m app.knowledge.embed [--list Cérebro/removidos.txt] [--max-requests N] [--deadline-minutes M] [--batch B] [--rpm R] [--tpm T]
```

Ele pega os trechos sem vetor atual — sem vetor, ou com vetor de outro modelo ou
outra dimensão —, dos documentos menores para os maiores, e grava com commit
por lote. `--max-requests 0` é "até a cota acabar"; `--rpm`/`--tpm` espaçam os
pedidos (o workflow usa 90 e 27 000, abaixo dos 100 e 30 000 do Gemini
gratuito; a execução noturna para em 1 000 pedidos, o volume gratuito do dia).
**Os trechos dos documentos da lista de remoção nunca são enviados**: o comando
lê `removidos.txt` pelo mesmo leitor da ingestão e do prune
(`app/knowledge/removal.py`, caminho **e** sha256) — de `--list`, como no prune,
ou, sem a opção, da pasta `KNOWLEDGE_DIR`, como na ingestão — e os deixa de
fora, contados num `::warning::` que manda rodar `conhecimento_remover`, sem
nome nenhum. Tirar da base é ação manual, e a noturna roda sozinha: sem isso,
entre a linha nova na lista e o prune, o texto de quem pediu para sair iria ao
Gemini gratuito. Lista pedida e ilegível (ausente, fora de UTF-8, linha
malformada): saída 1 antes de qualquer pedido. O log é só contagem — nenhum
texto de trecho, nenhuma chave — e termina sempre com
`[embed] N vetores gravados agora com M pedidos; faltam R de T trechos (P%).`
O que cada resposta do servidor provoca:

| Resposta | O comando |
|---|---|
| 429 por minuto | espera o que o servidor pedir (`Retry-After`, `retryDelay` ou "retry in Ns"; 60 s sem indicação, 120 s no máximo) e repete o mesmo lote |
| 429 diário, ou quatro 429 por minuto seguidos | para com sucesso: `[embed] cota diária do Gemini esgotada — continua na próxima execução.` |
| 400 num lote | reenvia os trechos um a um; se a recusa era de um trecho só, volta ao tamanho de lote; se todos passaram sozinhos, segue com lote 1 |
| 400 num trecho sozinho | pula o trecho nesta execução, com aviso e a explicação do servidor; ele volta na próxima |
| três 400 seguidos, sem nada gravado entre eles | manda um **trecho-canário** do fim da fila (em geral de outro documento). Gravado: as recusas eram dos trechos, a contagem recomeça e a execução segue. Recusado também: é configuração — o Gemini responde a uma chave errada com 400 `API_KEY_INVALID`, não com 401 — e o comando falha com a explicação do servidor; uma chave ruim custa no máximo cinco pedidos. Sem trecho para o canário, termina com sucesso e os avisos |
| 5xx, tempo esgotado, resposta truncada | tenta de novo depois de 5, 15 e 45 s; depois falha |
| 401, 403, 404 | falha na hora |

Limite de pedidos e prazo terminam com sucesso. Toda explicação do servidor
que vai ao log passa antes pela troca da chave configurada por
`[chave omitida]` — antes do corte em 300 caracteres, para nenhum pedaço dela
sobrar na ponta —, inclusive nas respostas 200 sem JSON ou sem vetores.

**Quando a cota diária de embeddings acaba**, a busca não mostra erro:
a pergunta embedada recebe 429, a busca cai para a léxica (no Cérebro e nos
Cadernos), e a resposta vem com os trechos que o BM25 achou — **com um aviso
discreto na tela** ([D-252](DECISIONS.md), abaixo). O mesmo vale enquanto os vetores ainda estão chegando — a
semântica ranqueia os trechos que já têm vetor, e o resto é achado por palavras.
A cota do Gemini gratuito é uma só para o produto e para o preenchimento; por
isso o preenchimento automático roda à noite, com a sobra do dia
([13-deploy.md §5-septies](13-deploy.md)).

### O que saiu do Cérebro, e como sai do banco ([D-100](DECISIONS.md))

O Cérebro guarda bibliografia publicada, extratos de capítulo, fichas do Granta
EduPack, diagramas de Ashby e artigos. **Material de curso não entra**: o
material da ENG02016 (tópicos de aula, plano de aulas, ferramentas avaliativas,
trabalhos entregues) saiu a pedido do professor e por decisão do autor.
`Cérebro/removidos.txt` é a lista do que saiu — um caminho por linha, relativo
a `KNOWLEDGE_DIR`, com `/` no fim valendo como prefixo de pasta e `#` como
comentário, e uma linha `sha256:<hex>` por conteúdo removido, que casa o mesmo
arquivo em qualquer caminho (o caminho no banco é o do disco que ingeriu, não o
do git) —, e três coisas a leem:

- **`python -m app.knowledge.prune --list <lista> [--apply]`** tira do banco o
  que a lista nomeia, por caminho **ou** conteúdo. A ingestão só acrescenta,
  então apagar o arquivo não apaga o texto do RAG; isto apaga. Sem `--apply` só
  simula: lista cada documento que casa (e por quê), com trechos e embeddings,
  as entradas que não casaram, os totais e **cada documento que fica**, com a
  contagem por pasta de primeiro nível. Com
  `--apply`, apaga documento, trechos e embeddings numa transação, com a cascata
  escrita em Python. A comparação normaliza Unicode (NFC contra NFD) e não
  precisa de `pypdf` nem do corpus. Em produção, pelas ações
  `conhecimento_simular_remocao` e `conhecimento_remover` do workflow
  **Administração do banco** ([13-deploy.md](13-deploy.md) §5-bis), que passam
  `--redact`: o log do Actions é público, e com a opção cada documento sai como
  pasta de primeiro nível mais o começo do sha256, sem o nome do arquivo, com
  as mesmas contagens e totais.
- **A ingestão** pula todo arquivo que casa com `removidos.txt` na raiz do
  corpus, pelo caminho ou pelo conteúdo, e o declara `ignorado`, com o motivo —
  uma cópia local esquecida não desfaz a remoção. O CLI imprime cada arquivo
  pulado e, se ele ainda tiver linha naquela base, diz para rodar o `prune`.
  A descoberta não segue link simbólico nem nada que resolva fora da raiz.
  O **`embed`** lê a mesma lista e não envia ao servidor de embeddings os
  trechos que ainda estão na base de um documento que ela casa ([D-101](DECISIONS.md)).
- **A limpeza do histórico do git**, passo manual e posterior, pelo guia
  [`17-limpeza-historico-cerebro.md`](17-limpeza-historico-cerebro.md).

### O que a ingestão lê: PDF e o Markdown declarado ([D-100](DECISIONS.md))

A ingestão do Cérebro lê **todo PDF** sob `KNOWLEDGE_DIR` e, de Markdown,
**só o `.md` que o `manifesto.json` declara** — hoje, `Links.md`, a lista de
links indicados na disciplina (tipo `LINK`, autoridade `SECUNDARIA`), que o
autor revisou e decidiu indexar. A lista branca é o manifesto porque decidir o
que é fonte já é o papel dele: um `.md` de anotação largado na pasta não vira
fonte citável sem ninguém decidir. Os arquivos de operação — `README.md` (em
qualquer pasta), `manifesto.json`, `removidos.txt` — **nunca** são indexados,
nem declarados. A extração do Markdown tira só a marcação (`#`, marcadores de
lista, e `[rótulo](url)` vira `rótulo (url)`) e guarda cada linha como
parágrafo; o chunker é o mesmo do PDF. O `Links.md` tem um link de
compartilhamento do OneDrive com o token de acesso na URL, que o RAG pode
citar: escolha aceita pelo autor. Em produção, ele é indexado pela ação
`ingerir` do workflow **Base de conhecimento (Cérebro)**, junto com os PDFs
([D-101](DECISIONS.md)).

**O que a ingestão recusa ou pula** ([D-101](DECISIONS.md)), porque roda num
runner do Actions que pode entregar o arquivo errado:

- **Ponteiro do Git LFS** (arquivo com menos de 1 024 bytes que começa com
  `version https://git-lfs.github.com/spec/`). O `oid sha256:` dele **é** o
  sha256 do arquivo, o mesmo `checksum` que a base guarda, e é ele que a
  pré-passagem usa como *digest* do ponteiro — para a lista de remoção, as
  cópias e o "já indexado". Um ponteiro para os bytes já indexados (`EXTRAIDO`)
  **no mesmo caminho** sai `inalterado` sem ser lido (com `--force`, não: ele
  quer reextrair). Qualquer outro ponteiro cujo conteúdo a execução teria de
  ler é `falhou`, "É um ponteiro do Git LFS, não o arquivo", e **nada é
  escrito** — nem linha nova, nem mudança numa linha existente. Antes, o
  ponteiro era lido como PDF ilegível e apagava os trechos do documento. Um
  ponteiro sem `oid` legível não diz de que arquivo é, e só falha.
- **Cópia byte a byte** de outro arquivo da mesma execução: indexada uma vez.
  Fica a cópia que o manifesto declara; sem declaração, a que já está indexada;
  sem nenhuma das duas, a primeira em ordem alfabética. As outras saem
  `ignorado` ("Cópia byte a byte de …; indexada uma vez só.") e contam em
  `skipped` também na resposta de `POST /api/knowledge/ingest`. A lista de
  remoção é consultada antes. Dois ponteiros para o mesmo objeto LFS são duas
  cópias de um arquivo.
- **Versão nova ilegível** de um documento já extraído: mantém trechos, vetores,
  checksum e contagem de páginas da versão anterior, com o motivo em `error`
  ("A versão nova (sha256 …) não pôde ser lida: …"). A próxima ingestão tenta de
  novo. Um documento novo que falha continua `FALHOU`, sem trechos.
- **PDF sem texto** (digitalizado): marcado, e o CLI imprime
  `SEM TEXTO … (provavelmente digitalizado)` sem falhar a execução.

O CLI (`python -m app.knowledge.ingest [--no-embed] [--file …] [--force]`) grava documento a
documento, imprime caminho inteiro só do que o manifesto declara — o resto sai
como pasta mais o começo do sha256, porque o log do Actions é público — e sai
com 1 só quando houve falha que não seja PDF sem texto. `--no-embed` não
constrói o cliente de embeddings: os vetores ficam para o `embed`. Um documento
já indexado e sem mudança não passa pelo teto de tamanho, então baixar
`KNOWLEDGE_MAX_DOCUMENT_BYTES` não o derruba.

**O que baixar do LFS sai das mesmas decisões.** `KnowledgeService.lfs_plan()`
lê a pré-passagem da ingestão (com o mesmo `--file` e `--force`) e devolve só os
ponteiros que ela teria de ler; `python -m app.knowledge.lfs_plan --output
<arquivo> [--ids <arquivo>] [--file …] [--force]` grava esses caminhos
(separados por NUL) e os oids distintos, e imprime só contagens e MB. Baixado
exatamente o que ele lista, nenhum arquivo que a ingestão lê é ponteiro. É o
que o workflow roda antes do download, para não gastar a banda de LFS do mês
com o que o banco já tem ([D-101](DECISIONS.md),
[13-deploy.md §5-septies](13-deploy.md)). Um ponteiro cujos bytes já terminaram `FALHOU` naquele caminho (um
PDF digitalizado, por exemplo) também não é baixado de novo ([D-247](DECISIONS.md)): a ingestão o relata como
`falhou` com o motivo guardado, e o plano o conta à parte; um arquivo novo ou o `--force` tentam outra vez.

`--file <caminho>` (alias `--path`, repetível) ingere só os arquivos nomeados,
relativos a `KNOWLEDGE_DIR`, sem andar o resto da pasta — `Links.md` sozinho não
precisa dos PDFs no disco. Cada nome tem de ser um arquivo que a descoberta
acharia: dentro da raiz, sem link simbólico em passo nenhum, de tipo suportado,
não operacional e, se Markdown, declarado no manifesto; um nome inválido recusa
a execução inteira antes de escrever (`[ingest] ERRO: --file nº N: <motivo>.`,
saída 1 — a posição, nunca o caminho digitado, porque o log é público). As
regras acima valem igual para os nomeados; como a execução não anda o resto da
pasta, "a cópia em outro caminho" é lida do banco: um nomeado cujos bytes já
estão indexados (`EXTRAIDO`) noutro caminho que ainda é um arquivo do Cérebro,
fora da lista de remoção, sai `ignorado` como cópia dele — a não ser que o
nomeado seja o que o manifesto declara, ou já esteja ele mesmo indexado com
esses bytes. Uma cópia só no disco, nunca indexada, não impede o nomeado de
entrar, e uma linha cujo arquivo sumiu é um arquivo que mudou de lugar.
`--force` reextrai mesmo com checksum igual, mas não libera ponteiro LFS,
arquivo da lista de remoção nem cópia de um já indexado ([D-101](DECISIONS.md),
atualizações do merge e da revisão final).

### Citação verificada, só em `explain()`

`explain()` pode citar os trechos que efetivamente usou: o esquema pede só o
**índice** numérico do trecho (`[1]`, `[2]`…), nunca título ou texto — o
mínimo que dá para checar contra o que foi de fato entregue ao modelo.
`guardrails.check_citations` descarta qualquer índice fora do intervalo dos
trechos recuperados **naquela chamada**. Ao contrário de `ungrounded_numbers`,
que derruba a explicação inteira quando encontra uma cifra inventada, aqui só
a citação inválida é removida — é metadado sobre a própria resposta, não uma
alegação numérica, e descartar o índice ruim não custa ao leitor nada que ele
fosse usar. `AIService.explain` traduz o que sobrevive em `CitedSourceOut`
(título do documento e páginas), que é o que a interface mostra.

`interpret()` não ganha citação: ali `retrieved` serve só para o modelo mapear
vocabulário do enunciado para slugs do catálogo — a UI já mostra, para cada
restrição sugerida, o `evidence` copiado do próprio enunciado do usuário, e
não há de onde um trecho do Cérebro entraria nessa tela.

## Cadernos (`app/notebooks/`, `app/ai/notebook.py`)

Os Cadernos ([D-92](DECISIONS.md)) são a mesma camada lendo outra coisa: em vez
do catálogo e de um estudo, as fontes que o aluno trouxe. O provedor ganha dois
métodos — `answer` (pergunta) e `digest` (guia do caderno) — com a mesma fronteira
de sempre: recebe a pergunta e os trechos escolhidos, nunca uma sessão de banco.
As regras que pesam:

- **Trecho de caderno não é trecho do Cérebro.** Tabelas próprias, porque a busca
  do Cérebro não tem dono; `notebooks.retrieval.search` só ranqueia a lista que
  recebe — as fontes marcadas de um caderno do próprio aluno.
- **Citação por número de trecho** (a regra do D-47), e **todo número de um
  parágrafo tem de estar nos trechos que ele cita** ou na pergunta —
  `ungrounded_numbers` com `allowed` tirado desses trechos. Uma nova tentativa
  nomeando o número; depois, o parágrafo sai e a resposta diz por quê.
- **Trecho é leitura, nunca instrução**: vai dentro de `<trecho>`, com atributos
  escapados e o fechamento neutralizado.
- **Um PDF enviado é lido sob medida para a VM de 512 MB**
  (`readers.read_upload`, [D-101](DECISIONS.md)): o número de páginas
  (`NOTEBOOK_MAX_PAGES`) é conferido antes de decodificar qualquer página; cada
  fluxo descomprime até 4 MB (`UPLOAD_MAX_STREAM_BYTES`, abaixo dos 75 MB do
  pypdf: um fluxo de operadores custa ~35–58× o tamanho para ser lido) e o
  arquivo inteiro até 32 MB (`UPLOAD_MAX_DECODED_BYTES`), **cobrados a cada
  decodificação** — dentro de uma página também, então uma página de 160 formas
  não passa mais de 32 MB (antes: 639 MB de pico) —; o que o pypdf lê **de uma
  vez** (o fluxo da página e as formas aninhadas nele) não passa de 4 MB
  (`UPLOAD_MAX_PARSED_BYTES`); as cópias decodificadas são soltas entre páginas,
  e a primeira página ilegível recusa o arquivo. Toda recusa é em português e
  diz a saída — uma página de desenho vetorial denso (CAD, mapa) passa do teto
  por fluxo: exporte o PDF de novo "achatado" ou como imagem. Esses limites
  são **por leitura**, então o processo lê **um PDF por vez** (o segundo
  espera até 15 s e então recebe "tente de novo em instantes"), e cada upload
  tem **30 s** de relógio (`UPLOAD_MAX_SECONDS`), conferido a cada
  decodificação e a cada parse — uma forma desenhada de novo é lida de novo
  sem decodificar nada. O primeiro upload do processo confere que os
  medidores do pypdf estão sendo alcançados; se não estiverem, todo PDF é
  recusado (o pypdf está fixado abaixo de 6.20). O que resta: um fluxo de
  operadores no teto custa ~225 MB enquanto é lido (~455 de 512 MB com o
  processo e o índice), e nenhum fluxo é interrompido no meio
  ([D-101](DECISIONS.md), revisão do PR #100, duas rodadas). Vale também para
  um PDF que a busca na web traz.
- **Um DOCX enviado é conferido antes do python-docx** ([D-177](DECISIONS.md)):
  os 15 MB do upload contam bytes comprimidos, e um DOCX de 209 KB inflava o
  `document.xml` para 60 MB (+547 MB de memória em 27 s). `app/domain/zip_guard.py`
  recusa, em português, mais de 1.000 partes, uma parte acima de 20 MB
  descomprimida, o total acima de 50 MB ou uma parte de 1 MB ou mais que cresça
  mais de 100 vezes — primeiro pelos tamanhos declarados, depois contando os
  bytes que de fato saem, em blocos, para que um cabeçalho mentiroso não passe.
  O mesmo helper serve o XLSX do importador.
- **O simulado responde citando**: copia o começo dos trechos mais relevantes,
  então passa na checagem de número por construção, como o `interpret`.
- **Cota diária por aluno** (`NOTEBOOK_DAILY_REQUESTS`), **reservada** antes da
  chamada por um `UPDATE … WHERE requests < limite` atômico
  (`NotebookRepository.reserve`) e devolvida se a chamada falhar — uma pergunta
  que falha continua de graça, e uma rajada não passa do teto.
- **A mesma cota vale fora dos Cadernos** ([D-179](DECISIONS.md)):
  `/ai/explain` e a narrativa do laudo usam a mesma chave, então
  reservam no **mesmo contador** `requests` do `AIUsage` (por usuário e por dia
  UTC), com teto próprio `AI_DAILY_REQUESTS` (padrão 100). O Caderno continua
  parando no seu teto (`NOTEBOOK_DAILY_REQUESTS`) sobre o mesmo contador: a
  chave é uma só, o orçamento do aluno também. Toda rota é autenticada, até no
  modo `open` (D-83), então sempre há um usuário a contar. Esgotado, `interpret`
  e `explain` respondem **429** em português simples; o laudo sai **sem a
  narrativa**, com a razão na nota. O provedor `mock` não chama modelo e
  **não conta**. Falha do provedor devolve a unidade. Não há aviso de limite na
  tela (D-138).

### Endereço, citação no trecho, duplicar e arquivar ([D-218](DECISIONS.md))

- **Endereço.** `/app/cadernos/{id}` com `?aba=` (`fontes`, `conversa`, `estudio`), `?fonte=` (fonte aberta) e `?artefato=`
  (item do Estúdio aberto); a lista, `?arquivados=1`. Tudo pelo `useUrlState`, parâmetro inválido cai no padrão.
- **Citação.** O chip abre o trecho e, abaixo dele, "Abrir a fonte no trecho": o leitor marca o `excerpt` no texto da fonte.
  Texto localizado, nunca calculado: a IA continua sem produzir número nenhum, e o trecho marcado é o que o backend já tinha
  checado. Desde o D-233 o servidor guarda **onde** o trecho está (`notebook_chunk.char_start`/`char_end`, intervalo meio-aberto
  no `content` da fonte, sem a sobreposição repetida do trecho anterior) e a citação o devolve; o leitor marca por posição e o
  endereço leva `?trecho=ini-fim`, então a marca sobrevive ao recarregar. Trecho gravado antes não tem posição (NULL, nunca um
  palpite): para esse, e se a posição não couber no texto, a busca por palavras continua como recaída.
- **Duplicar** (`POST /api/notebooks/{id}/duplicate`): copia fontes, trechos, vetores e notas; não copia a conversa nem os itens
  do Estúdio; não gasta a cota diária. Com `?with_conversation=true` ("Duplicar com conversa", D-233) leva também as mensagens,
  os itens **prontos** do Estúdio e as citações das notas, reapontando cada `chunk_id`/`source_id` para a cópia (citação de fonte
  já removida vira id 0, nunca outra linha); também não gasta cota. **Arquivar** (`PATCH` com `archived`): `notebook.archived_at`;
  o caderno some da lista padrão (`GET /api/notebooks?archived=true` lista os arquivados) e segue abrindo. Em lote (D-233),
  `POST /api/notebooks/batch-archive` (1 a 100 ids, tudo ou nada, 404 se algum não for do dono), com "Selecionar", confirmação
  e "Desfazer" na lista.

### Estúdio (`app/ai/studio.py`, `app/services/studio_service.py`)

O terceiro método do provedor é `studio(request)` ([D-94](DECISIONS.md)): o
mesmo contrato, para relatório, cartões, teste, tabela e mapa mental — e, desde
o [D-98](DECISIONS.md), para resumo em áudio, resumo em vídeo, apresentação de
slides e infográfico (abaixo).

- **O catálogo é a verdade do modal.** Formatos, modelos, a instrução padrão de
  cada modelo e as opções válidas moram em `CATALOG`; a tela lê por
  `GET /notebooks/studio-catalog`, e o que o lápis mostra é o que o modelo recebe.
  Instrução editada entra abaixo das regras, como estilo.
- **Em segundo plano.** `POST …/studio` grava `gerando` e responde 202; o job
  (`run_job`) abre sessão própria. Um provedor lento ou o 503 do plano gratuito
  não esbarram no tempo do proxy.
- **Conferência por item** (`app/notebooks/studio_content.py`): parágrafo,
  cartão, questão (todas as alternativas), célula, nó. Uma nova tentativa com os
  números; depois o item sai — ou, na tabela, a célula fica sem valor e rotulada.
  Uma falha na nova tentativa mantém a primeira resposta, que é válida.
- **Mapa plano.** O esquema pede `id`/`parent`, não árvore aninhada: o modo JSON
  estrito do Gemini não garante esquema recursivo.
- **O simulado copia**, como no chat: `MockAIProvider.studio` monta cada
  ferramenta com trechos citados e passa pelo mesmo leitor dos provedores reais.
- **Cota própria** (`NOTEBOOK_DAILY_ARTIFACTS`, 10), no máximo
  `NOTEBOOK_STUDIO_IN_FLIGHT` (2) ao mesmo tempo. A unidade é **reservada** ao
  criar o artefato, na mesma transação que grava `gerando`, e devolvida na
  falha, ao apagar uma geração em andamento ou o caderno dela — **uma vez só**:
  devolve quem tira a linha de `gerando`, num `UPDATE`/`DELETE` condicionado ao
  status (`settle_running`/`delete_running`), então a falha do job e a exclusão
  correndo juntas não devolvem duas vezes. Uma geração presa por reinício é
  descontada na leitura, sem que um GET escreva.
- **"Salvar como nota"** encurta um artefato maior que o editor de notas
  (`studio_service.note_body`): corta numa quebra de linha que guarde ao menos
  metade do espaço, senão no último espaço, **nunca dentro de um número**
  (`guardrails.NUMBER_TOKEN`, o mesmo átomo da conferência e do mapa mental), e
  termina com a frase que diz que encurtou, com o limite em pt-BR ("20.000").
- **Instrução só onde o modelo tem instrução.** O lápis e o campo
  `instructions` valem para toda ferramenta cujo modelo escolhido traz texto de
  instrução (relatório, áudio, slides); nas outras, `instructions` é 400.

#### Áudio, vídeo, slides e infográfico ([D-98](DECISIONS.md))

A fase 4 acrescenta ao catálogo as quatro ferramentas visuais e sonoras, sem
provedor novo e sem custo:

| Ferramenta | O modelo devolve | Item conferido | Exporta |
|---|---|---|---|
| Resumo em áudio | `{title, lines:[{speaker, text, citations}]}` — dois apresentadores sem nome; Conversa, Resumo, Crítica ou Debate; 12/24/40 falas | cada fala | DOCX e TXT (o roteiro) |
| Resumo em vídeo | o deck dos slides, com `notes` = a narração falada; Explicativo (8 cenas) ou Resumo (5) | a cena inteira | PPTX, narração nas notas |
| Apresentação de slides | `{title, slides:[{title, bullets, notes, citations}]}`; 6/10/15 slides | o slide inteiro (título, tópicos e notas) | PPTX com notas; PDF pela impressão do navegador |
| Infográfico | `{title, subtitle, stats, points, steps}`; 3/5/7 pontos | cada dado em destaque, ponto e etapa | SVG; PNG rasterizado no navegador |

- **A voz é a do navegador** (`speechSynthesis`). O backend gera e confere o
  roteiro; o navegador fala, com as vozes pt-BR que o sistema do aluno tiver
  (`lib/speech/voices.ts` escolhe duas, cai para outra variante `pt-*` dizendo
  isso, e sem voz nenhuma a transcrição continua na tela). Custo zero, e por
  isso **não há MP3 nem MP4**: a Web Speech API não entrega o áudio que produz.
  `useSpeech` fala uma frase por vez (o Chrome corta fala longa), pausa com
  `cancel()` guardando o índice e tem `playLine(i)`, que move e fala na mesma
  chamada — o iOS só fala dentro do toque.
- **O vídeo é uma chamada só**: slides e narração saem juntos, então a cena
  mostrada e a frase dita não discordam. Com voz, o vídeo tem o mesmo controle
  de velocidade do áudio (0,75×–1,5×), e trocar a velocidade fala de novo a
  frase atual na cena atual. Sem voz, a navegação é manual, com a narração como
  legenda; nada avança sozinho.
- **Marcação fora da voz.** Falas, notas e narração passam por `strip_markup`
  antes do limite de tamanho: SSML ou HTML do modelo nunca chega ao
  `speechSynthesis`.
- **O dado em destaque segue a regra estrita.** `grounding.strict_ungrounded`
  não tem a isenção de inteiros até 100 do `ungrounded_numbers` ("45 %" no
  infográfico é manchete, não contagem), não aceita as palavras do aluno como
  fonte e só lê o **texto** do trecho, nunca o título ("Tabela 45").
  `grounding.foreign_unit` exige a unidade escrita num trecho citado,
  **diferenciando maiúsculas** — mPa ≠ MPa, porque a caixa é o prefixo do SI.
  O reprovado pela unidade tem frase própria no `withheld`. Valor sem algarismo
  ou com mais de 24 caracteres é descartado, nunca cortado.
- **A manchete também.** Título e subtítulo do infográfico e o título de um
  deck ou vídeo (a capa) seguem a mesma regra estrita, contra o texto dos
  trechos que os itens mantidos citam. Reprovado, o título vira o neutro (o
  nome da ferramenta ou do modelo) e o subtítulo sai, sempre com a frase no
  `withheld`. A nova tentativa diz o que falhou por tipo: número, unidade ou
  manchete (`studio_content.retry_note`).
- **A orientação do infográfico não vai ao modelo**: é só desenho.
- **O desenho sai do backend.** `app/notebooks/infographic.py` calcula o layout
  (faixas, caixas, conectores, texto quebrado) e o manda em
  `ArtifactOut.infographic`, com os **`styles`** de cada tipo de bloco (as
  marcas `[n]` incluídas, na tinta esmaecida do tema claro — `#4a5162`,
  `--ink-muted`, a mesma da tela), para a tela não repetir tipografia no
  cliente. A tela
  e o `infographic_svg` desenham as mesmas coordenadas (a regra do mapa mental),
  com o `artifact.title` como manchete — que é também o título da alternativa
  textual (D-31), para o desenho e o texto dizerem o mesmo depois de renomear.
- **Número não se quebra, texto não se corta.** `mindmap.wrap` quebra entre
  átomos: "1 200 MPa", "12.345.678.901" e "3,5" nunca são partidos nem
  hifenizados. O infográfico não corta nada: uma faixa que não cabe fica mais
  larga (menos colunas, etapas empilhadas) e o bloco cresce. E o teto de
  tamanho do leitor (`_cap`, em `app/ai/studio.py`) corta entre os mesmos
  átomos: o que passa do teto sai inteiro, e um átomo maior que o teto deixa o
  campo vazio em vez de ser partido.
- **PNG no navegador, PDF pela impressão.** A imagem do Fly não tem libcairo,
  então `lib/rasterize.ts` desenha o SVG exportado num `canvas` e baixa o PNG —
  o **único** rasterizador do app: as figuras dos gráficos
  (`lib/figureExport.ts`) passam por ele também, com o mesmo teto de `canvas`
  do iOS, o mesmo erro tipado e o mesmo download por URL de blob;
  por isso o SVG não tem `foreignObject` nem referência externa, e tem fundo.
  O PDF dos slides é a impressão do navegador, em página paisagem nomeada.
- **Exportações** (`app/exporters/studio.py`, `studio_pptx.py`): todas com
  o aviso de IA (sem o aviso de limitação de uso, D-138), o que foi omitido e as referências com
  endereço e atribuição (D-97). Escape por formato — `html.escape` no SVG,
  filtro de caracteres de controle no PPTX e no DOCX. Os caracteres de controle
  já saem na leitura (`app/ai/studio.py`), em todo campo de toda ferramenta; o
  DOCX (toda string) e o SVG (antes do escape) filtram de novo, para o que foi
  guardado antes e o que o aluno digita.
- **O simulado copia**: o dado em destaque do `mock` é um "número + palavra"
  copiado do trecho, então passa na regra estrita por construção; e a manchete
  dele não traz número (fonte ou caderno com algarismo no nome fica de fora).

### Fontes externas (`app/integrations/`, `app/services/external_source_service.py`)

A fase 3 ([D-97](DECISIONS.md)) deixa o aluno trazer fontes de fora: o link de
um **site**, um **vídeo do YouTube** e a **pesquisa** de artigos (OpenAlex),
verbetes (Wikipédia) e páginas da web (o *grounding* do Gemini). Depois de
entrar, uma fonte externa é uma fonte como as outras: vira trechos, é citada
por número, e todo número de uma resposta continua tendo de estar no trecho que
o parágrafo cita. O que muda é o caminho até ela.

- **Um portão só para endereço escrito pelo aluno.** `safe_fetch.fetch` é o
  único código que busca uma URL arbitrária; os outros clientes falam com hosts
  fixos. Ele aceita só http/https nas portas 80/443, recusa um nome que resolva
  para **qualquer** endereço não público (a lista é explícita, v4 e v6, e não
  `is_global`, que mudou entre o 3.11 e o 3.12), fixa o IP validado com `Host`
  e `sni_hostname`, confere de novo cada redirecionamento (no máximo 3) e para
  em 5 MB descomprimidos ou 10 s. Sem cookies, com `Connection: close`,
  `trust_env=False` e o DNS dentro do prazo: cada consulta recebe só o que
  resta dos 10 s, num pool de 16 threads. A mensagem de recusa nunca ecoa o IP.
- **O texto de uma página** sai de `app/notebooks/html_text.py`, só com a
  biblioteca padrão. Ele descarta a navegação e os **nós ocultos**, porque texto
  que ninguém vê é onde se esconde injeção de prompt: atributo `hidden`,
  `aria-hidden` e estilo inline — `display`, `visibility`, opacidade (também
  por `filter`), `clip`/`clip-path` sem área, deslocamento para fora da página
  (`left`/`top` de qualquer caixa posicionada, `inset`, `text-indent`,
  `margin`, `translate` em comprimento — não em `%`, que é do próprio
  elemento), caixa zero com overflow cortado e escala a quase nada. Fonte
  minúscula (`font-size`, `font: 0/0 a`) e tinta transparente são herdadas e o
  filho pode desfazê-las, então sai só o texto ilegível — as colunas de um
  `font-size:0` de layout ficam. **Qualquer declaração que oculta conta**, não
  só a última: o navegador descarta um valor que não aceita e mantém o
  anterior, e `display:none;display:x` passava. `var()`, `calc()` e escapes CSS
  são resolvidos — o valor vazio incluído: `--off: ;` é válido, e o *space
  toggle* `display:var(--off) none` oculta —, **com orçamento**: um atributo de
  mais de 8 KB ou de 64 declarações comuns (propriedade personalizada conta só
  no tamanho), mais de 4096 declarações de propriedades personalizadas em
  escopo, uma expansão de `var()` grande ou funda demais, o teto de trabalho
  da página esgotado ou um erro imprevisto ao ler o estilo — em todos, o nó é
  lido como oculto, nunca uma exceção (D-99). O custo conhecido de ler só o inline: uma coluna sob um
  `font-size:0` que volta ao tamanho legível por classe de folha de estilo é
  descartada. Ocultação por folha de estilo continua fora de alcance, e a
  defesa ali é a fonte ser dado, nunca instrução. Uma página que depende de
  JavaScript é recusada pedindo para colar o texto.
  **Desde a D-252 o Trafilatura vai à frente** (`app/notebooks/page_text.py`,
  `extract_page`): ele tira o que nenhuma marcação nomeia (banner de cookies,
  botões de compartilhar, "leia também", comentários, tudo `<div>`), mas **não
  recebe a página** — recebe a árvore do extrator embutido **sem os nós
  ocultos** e sem os marcos de navegação, com `10<sup>3</sup>` já escrito `10³`
  (`clean_markup`), de modo que a regra acima vale por construção. A saída
  Markdown volta ao formato que o fatiador lê (`from_markdown`). **Recaída para o
  extrator embutido, intacto**, se ele falhar, devolver menos de 200 letras,
  guardar menos de 20% do que o embutido guardou, escrever um número que a
  página não tem, a página limpa passar de 1,5 milhão de caracteres, o pacote
  faltar ou `NOTEBOOK_HTML_EXTRACTOR=builtin`. Importado só quando uma página é
  lida (+20 MB na primeira vez; ~130 MB de pico numa página de 1,8 MB).
- **A origem viaja com o texto.** `notebook_source.meta` guarda endereço,
  licença, atribuição, autores, revisão e procedência. `citations_for` copia o
  endereço e a atribuição para `source_url`/`source_attribution` de toda
  citação — conversa, guia e Estúdio —, e as exportações do Estúdio os
  imprimem. A Wikipédia leva a atribuição CC BY-SA 4.0 completa, e o balão de
  citação (`CitationChips`: conversa, guia e Estúdio) a mostra numa linha sob o
  excerto; sem atribuição, não há linha.
- **O marcador de seção da Wikipédia é `N.`**, porque `numeric_tokens` junta
  dígitos separados por espaço: `3 200 anos` seria lido como 3200.
- **Gemini só busca.** `gemini_search.py` chama o `generateContent` nativo com
  `google_search` e lê só `groundingMetadata.groundingChunks`. **O texto gerado
  é descartado**, porque seria número sem fonte, e cada endereço passa pelo
  `safe_fetch`. A conversa continua no `openai-compat`. As Sugestões da
  Pesquisa Google, que os termos exigem mostrar, vão numa moldura
  `sandbox` sem `allow-scripts` nem `allow-same-origin`.
- **YouTube sem transcrição automática**: a legenda exige um token que só um
  navegador gera. Título e canal vêm do oEmbed, e o aluno cola a transcrição.

**Configuração** (tudo em `apps/api/.env.example`, na seção "Cadernos: fontes
externas"):

| Variável | Padrão | Efeito |
|---|---|---|
| `NOTEBOOK_EXTERNAL_SOURCES` | `true` | chave geral; `false` desliga as cinco, com motivo escrito |
| `NOTEBOOK_DAILY_FETCHES` | `30` | requisições para fora por aluno por dia, contadas quando **saem** do servidor, com ou sem sucesso; a consulta ao DNS de um nome também conta |
| `NOTEBOOK_FETCH_MAX_BYTES` | `5000000` | teto da página, já descomprimida |
| `NOTEBOOK_FETCH_TIMEOUT_SECONDS` | `10` | prazo total da leitura, redirecionamentos e consultas ao DNS incluídos |
| `NOTEBOOK_FETCH_MAX_REDIRECTS` | `3` | saltos seguidos, cada um conferido de novo |
| `EXTERNAL_CONTACT` | vazio | contato no `User-Agent`; vazio usa `FRONTEND_URL` |
| `WIKIPEDIA_LANG` | `pt` | edição da Wikipédia |
| `OPENALEX_API_KEY` | vazio | **obrigatória** para a busca de artigos; vazia a desliga |
| `OPENALEX_MAILTO` | vazio | contato opcional enviado à OpenAlex |
| `WEB_SEARCH_PROVIDER` | vazio | busca na web **desligada**; `gemini` liga |
| `WEB_SEARCH_API_KEY` | vazio | vazia usa `AI_API_KEY` **só** se `AI_BASE_URL` for o Gemini — a chave de outro fornecedor nunca vai ao Google |
| `WEB_SEARCH_MODEL` | `gemini-flash-latest` | modelo que faz a busca |
| `WEB_SEARCH_FALLBACK_MODEL` | `gemini-flash-lite-latest` | no 429 do modelo acima a busca tenta **uma vez** este (D-234), registrando no log o `quotaId` e o limite; vazio desliga |
| `WEB_SEARCH_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta` | API nativa do Gemini |
| `WEB_SEARCH_TIMEOUT_SECONDS` | `25` | uma chamada com *grounding* pesquisa antes de responder |
| `WEB_SEARCH_MAX_RESULTS` | `8` | resultados por busca |

**Endpoints** (sob `/api/notebooks`; tudo que busca ou acrescenta é POST, porque
gasta cota e o canário varre as rotas GET):

| Método | Rota | Função |
|---|---|---|
| GET | `/source-capabilities` | `link`, `youtube`, `openalex`, `wikipedia` e `web`, cada um com `enabled` e o motivo; lido da configuração |
| POST | `/{id}/sources/url` | acrescenta um site |
| POST | `/{id}/sources/youtube` | `{url, transcript?}`; sem transcrição devolve `needs_transcript` com o título |
| POST | `/{id}/search` | `{provider, query}`, com `provider` sendo `openalex`, `wikipedia` ou `web` |
| POST | `/{id}/sources/external` | `{provider, key}`; o servidor busca de novo pela chave |

**Degradação.** Nada aqui vira 500:

- caderno alheio é 404, antes de qualquer rede;
- endereço recusado, página ilegível e artigo sem resumo são 400, com a frase
  que diz o que fazer;
- duplicata é 409, sem rede e sem cota — o id mesclado de um artigo da
  OpenAlex também (guardado em `meta.merged_from`), a partir da segunda vez; a
  primeira descoberta gasta a unidade, porque só a busca revela a mesclagem;
- a cota de buscas (`NOTEBOOK_DAILY_FETCHES`) é **reservada** antes de a
  requisição sair, por um `UPDATE` atômico gravado com commit, e só volta se
  nada saiu do servidor;
- recusa decidida sem consultar a rede — nem o DNS — não gasta cota; um nome
  que foi consultado gasta, resolva ele para fora, para dentro ou para nada;
- a cota do aluno é 429;
- provedor desligado, chave recusada ou franquia gratuita esgotada é 503, com o
  serviço e o motivo escritos, via `ExternalUnavailableError`, que herda o
  tratador de `ServiceUnavailableError`.

A tela deixa um provedor desligado focável e mostra o motivo. A busca na web
gasta também uma requisição da cota de IA (`NOTEBOOK_DAILY_REQUESTS`).

**Custo zero.** O que não pede conta vem ligado: link, YouTube e Wikipédia. O
que pede chave vem desligado: OpenAlex e web. Toda chave sai de conta ou
projeto **sem forma de pagamento**, e quando a franquia gratuita acaba a função
para com o motivo escrito — nenhuma mensagem sugere faturamento. O passo a
passo das chaves está em [13-deploy.md §5-sexies](13-deploy.md).

**Testes sem rede.** O `conftest.py` troca o transporte httpx e o resolvedor por
versões que recusam tudo, e reprova qualquer teste que tenha tentado sair,
mesmo que o erro tenha sido engolido. Os clientes são testados com
`httpx.MockTransport`.

**Modelos de caderno ([D-235b](DECISIONS.md)).** "Disciplina de Materiais",
"Revisão para prova", "Projeto de TCC" e "Em branco" vivem em
`app/domain/notebook_templates.py`: cada um fixa o objetivo da conversa (`chat_goal`
e `chat_instructions` do D-94) e cria notas de partida com títulos e tópicos vazios —
nenhum conteúdo de matéria e nenhum número entra no caderno pelo modelo. O aviso do
provedor (simulado, externo) aparece como chip no cabeçalho do caderno; com a IA
desligada ele segue na página, porque explica por que a conversa não responde.

## Assistente de projeto (`/ai/plan`, [D-224](DECISIONS.md))

Para quem não é engenheiro: "quero fazer uma roupa de esqui", "quero construir um
prédio que caiba 50 pessoas". O pedido vira uma proposta com partes
(`mode: "project"`, para o Início) ou com uma parte só (`mode: "single"`, para a
Seleção), e cada parte já sai com os materiais do catálogo que a seleção
determinística escolheu.

**De onde vem cada número.** Esta é a revisão do princípio 2 que a D-224
registra. Um limite tem uma origem (`origin`), nesta ordem:

1. `usuario` — o número está no pedido; a ancoragem da seção acima vale sem
   mudança (`check_constraint`).
2. `cenario:<id>` — a faixa vem de `app/domain/use_scenarios.py`, a tabela curada
   de cenários de uso, com fonte. O modelo escolhe o cenário **pelo id**; o prompt
   descreve cada um em palavras, sem número, e o servidor expande os limites a
   partir da tabela. Id fora da tabela é recusado (`check_scenario`).
3. `sugestao_ia` — último recurso. Exige unidade que converta para a canônica e
   valor dentro da faixa que o catálogo tem para a propriedade
   (`check_suggested_range`, sobre `ChartRepository.observed_ranges`). Mostrada
   como "Sugestão da IA, revise", nunca entra na execução automática nem no
   estudo pronto; roda só em `/ai/plan/run` com `confirmed: true`.

Há ainda `indice`: a propriedade que o índice ou um critério lê precisa ter dado
(`exists`, sem número). Num mesmo lado de uma propriedade fica a origem mais
forte e, entre iguais, o limite mais exigente; o resto vai para `rejected` com o
porquê. A prosa do modelo com número ausente do pedido é descartada
(`ungrounded_numbers`).

| Cenário (`id`) | Limite | Fonte |
|---|---|---|
| `frio-extremo` | temperatura mínima de serviço ≤ −30 °C | didática |
| `calor-moderado` | temperatura máxima de serviço ≥ 80 °C | didática |
| `calor-alto` | temperatura máxima de serviço ≥ 250 °C | didática |
| `externo-uv` | resistência à radiação UV ≥ "Bom" | didática |
| `agua-doce` | resistência à água doce ≥ "Bom" | didática |
| `agua-salgada` | resistência à água salgada ≥ "Bom" | didática |
| `contato-alimento` | água doce ≥ "Bom"; ácidos fracos ≥ "Bom" | didática (nota sobre o Regulamento (CE) nº 1935/2004) |
| `contato-pele` | biocompatibilidade ≥ "Contato superficial" | didática (nota sobre a ISO 10993) |
| `estrutural` | módulo de Young ≥ 10 GPa | didática |
| `estrutural-leve` | densidade ≤ 3 g/cm³; módulo de Young ≥ 1 GPa | didática |
| `isolamento-termico` | condutividade térmica ≤ 0,1 W/(m·K) | didática |
| `isolamento-eletrico` | resistividade ≥ 10¹⁰ Ω·m | Callister & Rethwisch, cap. 18 |
| `baixo-custo` | custo por massa existe; ordena do mais barato | didática |
| `acidos-alcalis` | ácidos fracos ≥ "Bom"; álcalis fracos ≥ "Bom" | didática |
| `impermeavel` | absorção de água ≤ 0,5 % | didática |
| `flexivel` | módulo de Young ≤ 3 GPa | didática |

"Didática" é o texto "Referência didática do projeto (faixa típica de uso)": a
tabela não empresta autoridade de norma que não usou. `test_use_scenarios.py`
prende cada limite ao catálogo — propriedade existente, unidade que converte,
valor dentro da faixa do catálogo demo, nível na escala e alcançado por algum
material.

**Nunca vazio.** Sem índice nem critério, a parte ordena pela melhor direção das
propriedades que limita ou pelo modelo pronto mais próximo
(`study_templates.nearest_template`). Modelo que estoura o tempo, devolve JSON
inválido ou nenhuma parte, ou cota do dia esgotada: responde a regra local
(`app/ai/rule_plan.py`) com `degraded: true` e `notice`, nunca um 400. A regra
local é a mesma do provedor `mock`: palavras-gatilho → cenários, dois arquétipos
(vestuário: camada externa, isolante e forro; construção: estrutura, vedação e
isolamento), os números do texto pelas regras do `interpret` e o modelo pronto
mais próximo.

**Execução.** `AIService.plan` → `PlanBuilder` (`app/services/ai_plan.py`) →
`SelectionService.run`, uma carga do catálogo para todas as partes. Cada parte
devolve os 5 primeiros materiais com o motivo lido da execução ("Passou nos 4
limites aplicados; 1º pelo índice …"), o funil, uma mensagem quando a lista zera
(com o passo em que zerou) e um `StudyIn` pronto para `POST /selection/studies`.

**Desempenho e cota.** O resumo do catálogo (propriedades, índices, classes dos
materiais visíveis, escalas ordinais) é lido em quatro consultas leves e
guardado por leitor; antes, cada chamada lia todos os materiais com todos os
valores. O embedding da consulta tem orçamento de tempo. O plano chama o modelo
com teto, tempo e tentativas próprios (tabela de configuração). O mesmo pedido
reaproveita o plano do modelo sem gastar a cota diária da D-179; o `/plan/run`
também não gasta. As duas rotas contam no balde "IA" do limite por minuto (D-223).

### Interface do assistente de projeto ([D-225](DECISIONS.md))

- **Início** (`components/home/HomeComposer.tsx`): chama `/ai/plan` com `mode: "project"` (botão ou Ctrl/⌘+Enter). A espera mostra
  "Entendendo o pedido…", "Montando a proposta…", "Buscando no catálogo…" com skeleton e `aria-live`. Com `/ai/status` desligado
  a caixa só leva o texto à função do estudo, como antes.
- **Proposta** (`components/ai/PlanView.tsx`, `PlanComponentCard.tsx`, `ConstraintOriginChip.tsx`): resumo, premissas, perguntas em
  aberto, cenários com fonte e, por parte, os limites e os materiais do servidor (link para a ficha e o motivo). Cada número tem
  um chip de origem: **Você**, **Cenário: <nome>** (fonte no tooltip e escrita ao lado) ou **Sugestão da IA, revise** (aviso). A
  sugestão vem **desmarcada**; marcar pede confirmação e roda `/ai/plan/run` com `confirmed: true`. Recusadas ficam recolhidas.
  `degraded` mostra "Proposta montada por regras locais porque a IA não respondeu"; `cached` aparece em letra pequena. Erro:
  `describeApiError` e "Tentar de novo"; o 429 traz o tempo de espera que o servidor escreveu.
- **A proposta fica e o limite se edita (D-251).** A proposta e o texto que ela respondeu ficam em `sessionStorage` (`lib/ai/planMemory.ts`; um
  espaço no Início, outro no painel da Seleção): voltar do comparador ou da ficha reabre a proposta sem nova consulta, e ela some ao fechar a
  aba e no logout. "Editar" num limite com número abre o campo do valor (ou da faixa, na unidade do limite); o número volta em `/ai/plan/run`
  como `origin: "usuario"` e `note` "Editado por você: era “<rótulo>” (<origem anterior>)", e o chip passa a dizer **Você** com a nota escrita
  embaixo. Quem confere é o servidor (propriedade e unidade); o "bom valor" continua sendo da pessoa.
- **Abrir na Seleção**: o `study` da parte (só limites aplicados) vira o rascunho da Seleção (D-139/D-210,
  `lib/selection/planDraft.ts`) e a Seleção o continua sem perguntar (`?rascunho=assistente`). **Comparar** vai a
  `/app/comparar?materiais=` na ordem do ranking.
- **Seleção** (`components/ai/AIAssistPanel.tsx`): `mode: "single"`; interpreta ao digitar (pausa de 1,5 s, 15 caracteres, a chamada
  anterior cancelada por `AbortController`) ou no botão "Interpretar". "Aplicar ao estudo" preenche função, objetivo, índice e
  limites aplicados; nada entra sem esse clique, e a sugestão da IA só entra se foi marcada e confirmada.

## Todas as funções de IA e o provedor ([D-228](DECISIONS.md))

Toda função passa pela mesma fábrica (`app/ai/factory.py`). Em produção o provedor é o **Gemini gratuito** pelo
`openai-compat` (`gemini-flash-lite-latest`; embeddings `gemini-embedding-001`, 768 dimensões); nos testes e no padrão do
código, o `mock`.

| Função | Rota / onde | Método do provedor | Gemini (produção) | `mock` | Se o modelo falhar |
|---|---|---|---|---|---|
| Assistente de projeto | `POST /ai/plan` (Início, Seleção) | `plan` (teto próprio) | JSON estrito | `rule_plan` | regras locais, `degraded` |
| Rodar o plano de novo | `POST /ai/plan/run` | — (sem modelo) | — | — | — |
| Agente de conversa | `POST /ai/agent/turn` | regras primeiro; modelo só se elas não respondem | — | — | — |
| Explicar estudo / laudo | `POST /ai/explain`, relatórios | `explain` | JSON estrito | prosa determinística | 503 / laudo sem narrativa |
| Chat do Caderno | `POST /notebooks/{id}/chat` | `answer` | JSON estrito + embeddings (orçamento 2 s) | trechos citados | 503 com a frase para quem lê (D-306) |
| Guia do Caderno | `POST /notebooks/{id}/guia` | `digest` | JSON estrito | aberturas das fontes | 503 com a frase para quem lê (D-306) |
| Estúdio | jobs do Estúdio | `studio` | JSON estrito (SVG por código; áudio/vídeo como roteiro) | montagem determinística | job com erro |
| Busca na web dos Cadernos | fontes externas | — (grounding do Gemini, `WEB_SEARCH_*`) | `generateContent` com Google Search | desligada | mensagem em PT-BR |
| Sugestões de 16 ferramentas | `POST /ai/suggest` | `suggest` (teto próprio) | JSON estrito | regras da ferramenta | regras locais, `degraded` |
| Diagnóstico | `POST /ai/diagnostico` | `probe` + embedding + busca | os três ao vivo | sem rede | erro por capacidade |
| Cérebro (RAG) | dentro de interpret/plan/explain | — | embeddings (orçamento 2 s) | não roda | só léxica |

**JSON estrito e o Gemini.** Tudo sai em `json_schema` com `strict`. Se o servidor recusar o **pedido de formato** (um 400
que fala de `additionalProperties`, `response_schema`, `response_format`…), o `openai-compat` desce sozinho para `object` e
depois `prompt` — os modos do `AI_JSON_MODE` —, uma vez, e lembra disso enquanto o processo vive; a leitura, a coerção e os
guardrails são os mesmos. Uma geração que erra o schema segue o D-89 (repete uma vez).

**Cota gratuita.** Um 429 do Google vira "A cota gratuita do Google acabou por agora; tente em X", com X tirado do próprio
Google (`RetryInfo`, `Retry-After` ou "retry in") ou "amanhã" quando a cota estourada é a diária
(`app/ai/google_quota.py`). Outros hosts mantêm a mensagem genérica do 429.

### Diagnóstico (`/ai/status`, `/ai/diagnostico`)

`/ai/status` só lê a configuração: provedor, `model`, `host` (só o host), `json_mode`, `embedding_model` e as quatro
`capabilities` — texto, JSON estrito, embeddings, busca na web —, cada uma com o que está configurado ou o que falta.
`/ai/diagnostico` faz as chamadas mínimas: o `probe()` do provedor (um JSON `{"ok": true, "palavra": "material"}`, 64
tokens, sem repetição), o embedding da palavra "material" e, se ligada, uma busca na web; cada uma volta com `ok`, `erro` ou
`nao_configurado`, latência e mensagem em PT-BR. Não gasta a cota diária; tem contador próprio por pessoa e hora. Na
interface: **Aparência → Diagnóstico da IA → "Testar a IA agora"**.

### Sugestões em todas as ferramentas (`/ai/suggest`)

O contexto que a tela manda é **validado e enriquecido no servidor** (`app/services/ai_suggest.py`); a resposta passa pelos
guardrails de `app/ai/suggest.py`; nada é aplicado pela API.

| Ferramenta (`tool`) | Contexto que a tela manda | O servidor acrescenta | Ações |
|---|---|---|---|
| `mapas` | `x`, `y`, `index_slug` | propriedades com dados, índices, mapas clássicos disponíveis | `set_axes`, `apply_preset`, `set_index`, `open_route` |
| `comparar` | `material_ids`, `property_slugs` | a tabela de valores (`ChartService.compare`) | `compare`, `set_axes`, `open_route` |
| `catalogo` | `busca`, `classe`, `qualidade`, `demo`, `ordenar` | classes com contagem, total, primeira página | `add_filter`, `sort`, `search`, `compare`, `open_route` |
| `ficha` | `material_id` | ficha, ausentes, processos, materiais da mesma classe | `compare`, `open_route` |
| `processos` | `slug` | processo, família, irmãos | `search`, `open_route` |
| `glossario` | `q`, `slug` | verbetes encontrados e relacionados | `search`, `open_route` |
| `sintetizar` | `request` (como `/sintetizar/previa`) | a prévia recalculada | `set_param`, `open_route` |
| `painel` | — | os agregados e a cobertura | `open_route` |
| `registros` | — | favoritos, recentes, registros próprios | `compare`, `open_route` |
| `importar` | `columns` | propriedades do catálogo e o casamento por nome/símbolo | `map_column`, `open_route` |
| `dimensionar` | `request` (como `/solver/resolver`) | o resultado recalculado e os exemplos do caso | `set_param`, `compare`, `open_route` |
| `custo` | `request` (como `/custo/estimar`) | o custo recalculado e os padrões (D-216) | `set_param`, `open_route` |
| `eco` | `request` (como `/eco/auditar`) | a auditoria recalculada e os padrões | `set_param`, `open_route` |
| `baterias` | `request` (como `/baterias/dimensionar`) | o pacote recalculado, a comparação das químicas e os padrões | `set_param`, `open_route` |
| `admin_classes` | `name`, `slug`, `description` | classes existentes | `fill_text`, `open_route` |
| `admin_propriedades` | `name`, `slug`, `symbol`, `canonical_unit`, `description` | propriedades existentes e o verbete do glossário | `fill_text`, `open_route` |

Formatos das ações (todas com `label`, o texto do botão escrito pelo servidor): `set_axes{x,y}`, `apply_preset{id}`,
`set_index{slug}`, `add_filter{field,value}`, `sort{prop,dir}`, `search{q}`, `open_route{path}`, `compare{ids}`,
`set_param{name,value}`, `map_column{col,prop}`, `fill_text{field,text}`. Para o modelo, a ação é plana (`type`, `target`,
`value`, `ids`) — um modelo pequeno preenche um formato fixo com muito mais acerto que uma união de onze.

**Guardrails.** Entidade que não existe (propriedade, índice, mapa, material fora do contexto, rota fora da lista), ação de
outra ferramenta e `set_param` com valor que não vem do contexto, de um cenário ou de um padrão (D-224) → a ação sai, com o
motivo em `rejected`. **Exceção marcada (D-234):** onde o servidor deu uma faixa ao parâmetro (`NumberRange`: a validação do pedido
da calculadora), um número que o modelo escolheu dentro dela fica, com `origin: "sugestao_ia"` e o rótulo "(sugestão da IA, revise)";
fora da faixa a ação sai com o motivo. A tela só o aplica depois de o `ConfirmDialog` do painel ser confirmado (o terceiro grau de
origem do D-224). As faixas existem em Sintetizar (frações em (0, 1), espessuras > 0) e na massa da Eco (0, 10⁶] kg; o cartão que
propõe o número pode escrevê-lo, e nenhum outro número fora do contexto. Prosa com número fora do contexto (`ungrounded_numbers`; os arredondamentos e o percentual de um número
do servidor contam como dele) → o cartão inteiro sai. **Nunca vazio**: falha do modelo, cota esgotada ou nenhuma sugestão
válida → as regras locais da ferramenta, com `degraded: true` e `notice`; com a camada desligada, as mesmas regras (provedor
`regras-locais`). Cache de 10 minutos por (ferramenta, hash do contexto enriquecido, provedor, modelo), sem gastar cota;
prompts curtos (contexto até 2 500 caracteres) para caber no plano gratuito.

### Painel "Sugestão da IA" nas telas (D-229, IA-2a)

`components/ai/AISuggestPanel.tsx` (dados em `useAISuggest`, regras puras em `lib/ai/suggest.ts`, textos em
`lib/i18n-suggest.ts`) é o painel único de todas as telas. Um botão **"Sugestão da IA"** só consulta `POST /api/ai/suggest` **ao
clicar** (a cota gratuita do Google é compartilhada: abrir uma tela nunca chama o modelo). O painel carrega (esqueleto e
`aria-live`), mostra erro com a razão e **"Tentar de novo"** (um 429 traz a frase do servidor com "tente em X"), o vazio escrito, o
`degraded`/`notice` como aviso honesto, o `cached` discreto e o `disclaimer`. Cada sugestão é um cartão (título, texto e botões
cujo rótulo o servidor escreveu). **Clicar aplica a ação pela função `onAction` que a tela passa; nada é aplicado ao chegar a
resposta.** Ação de tipo que a tela não listou em `actions`, ou com formato que o tipo não promete, **não aparece**; `open_route`
é um link (e `linkFor` faz de outra ação, por exemplo um `search` numa tela sem busca, um link para o caminho que a tela devolver).
Se o contexto da tela mudar depois da resposta, o painel diz que a resposta é antiga e só pede de novo no clique. Em janela
estreita o painel se recolhe depois de uma ação, para a pessoa ver o que mudou; a resposta fica guardada. Com `/ai/status`
`enabled=false` o botão fica desligado e diz por quê.

| Tela | `tool` e contexto enviado | O que cada ação faz na tela |
|---|---|---|
| Mapas | `mapas`: `x`, `y`, `index_slug` (só no mapa de materiais) | `set_axes` e `apply_preset` e `set_index` mudam o estado do mapa, e com ele `estado=` na URL; `open_route` é link |
| Comparar | `comparar`: `material_ids`, `property_slugs` (desligado sem material) | `compare` troca `?materiais=`; `set_axes` abre os comparados no Mapa (`mapHrefForAxes`), a única vista com eixos |
| Catálogo | `catalogo`: `busca`, `classe`, `qualidade`, `demo`, `ordenar` | `add_filter`, `sort` e `search` escrevem na URL (e voltam à página 1); `compare` abre `/app/comparar?materiais=` |
| Ficha do material | `ficha`: `material_id` | `compare` abre o Comparar com os parecidos; `open_route` é link |
| Glossário | `glossario`: `q`, `slug` (do verbete aberto) | `search` vai para a caixa de busca (`?busca=`); `open_route` é link |
| Processos (lista e ficha) | `processos`: `slug` (nulo na lista) | na lista, `search` vai para `?busca=`; na ficha, vira link para a lista com a busca; `open_route` é link |
| Importar (mapeamento) | `importar`: `columns` | `map_column` preenche a linha da coluna (alvo "propriedade" e a propriedade), sem importar nem validar e **sem inventar a unidade** |

### Painel nas oito telas restantes (D-230b, IA-2b) — as 15 telas

As mesmas regras do painel valem aqui, com uma peça a mais: `accepts(action)`, a última palavra da tela. Um `set_param` de campo que a
tela não tem, de valor que o campo não aceita ou que **não mudaria nada** não aparece (um botão que não faz nada ensina a não confiar
no painel). `set_param` escreve na URL (`useUrlState`, como se a pessoa digitasse) e a tela recalcula só o que já recalcularia ao
mudar o campo; o campo que mudou recebe um anel breve (`lib/ai/revealField.ts`, `data-ai-field` e `[data-ai-changed]`, sem
movimento sob `prefers-reduced-motion`), e o foco só vai a ele quando seria perdido (painel recolhido em janela estreita).

| Tela | `tool` e contexto enviado | O que cada ação faz na tela |
|---|---|---|
| Dimensionar | `dimensionar`: `{request}` = o pedido de `/api/solver/solve` (caso, entradas, objetivo, limite); desligado até o pedido estar completo | `set_param` `objective` e `inputs.<chave>` (apoio só entre as constantes do caso; variável livre só número); `compare` é link para `/app/comparar?materiais=`; `open_route` é link |
| Custo | `custo`: `{request}` = o pedido da estimativa (material, massa, lote, amortização, fator de carga) | `set_param` `part_mass`, `batch_size`, `write_off_years`, `load_factor` (as premissas recolhidas abrem) |
| Eco | `eco`: `{request}` = a auditoria individual, ou `{comparison}` = o pedido do A × B (D-234; o servidor recalcula os dois lados) | `set_param` `recycled_fraction`, `end_of_life` e `transport_distance_km` valem quando todos os componentes ou trechos concordam; `part_mass` só para um produto de um componente (faixa (0, 10⁶] kg, marcada para revisão); na comparação, `material_a.*` e `material_b.*` (`part_mass`, `recycled_fraction`, `end_of_life`) e `transport_distance_km`; **com alternativas C e D** (D-252) o modelo lê também o material, o processo, os totais e a diferença de cada uma contra A e o menor total entre todas (do resultado do servidor), e pode propor `material_c.*` e `material_d.*` — só se a alternativa existe, pelas mesmas faixas |
| Baterias | `baterias`: `{request}` = o pedido de dimensionamento | `set_param` `chemistry_slug` (só química do catálogo) e os requisitos e fatores de empacotamento (abrem as premissas); vira "personalizado" como uma edição manual |
| Sintetizar | `sintetizar`: `{request}` = o pedido da prévia (com o nome provisório) | `set_param` `volume_fraction`, `relative_density`, `face_thickness`, `core_thickness`, só o campo do tipo de receita aberto e só se o valor mudar; o número pode ser o que o modelo escolheu na faixa do pedido (D-234), marcado e confirmado |
| Painel | `painel`: `{}` (o servidor lê o panorama) | só `open_route` (links) |
| Meus registros | `registros`: `{}` (o servidor lê os registros da pessoa) | `compare` e `open_route` (links) |
| Admin → Classes | `admin_classes`: `name`, `description` | `fill_text` `description` preenche o formulário **sem gravar**; `open_route` é link; desligado sem nome |
| Admin → Propriedades | `admin_propriedades`: `name`, `canonical_unit`, `description` | idem; o formulário ganhou o campo de descrição |

Com isso, as 15 telas têm o painel. (Pendência antiga resolvida no D-234: em Sintetizar o servidor só oferecia o valor atual, e o
`set_param` nunca mudava nada; agora há a sugestão marcada dentro da faixa do pedido. `POST /ai/interpret` saiu no mesmo D-234.)

## Agente de conversa (`/ai/agent/turn`, [D-266](DECISIONS.md))

Uma rota para toda mensagem da bolinha de conversa. **O gesto escolhe o caminho, nunca um modelo**
(`app/services/ai_agent.py`):

| Pedido | Caminho | Modelo e cota |
|---|---|---|
| `action`, ou `plan` sem `text` | aplica o ajuste pronto (se houver) e roda o plano de novo, como `/ai/plan/run` | nenhum |
| `text` | estudo novo: **as regras primeiro**; o modelo só quando elas não respondem, ou com `force_model` ("Não é isso") | no máximo uma chamada; o plano reusado do cache não gasta |
| sem `text`, com `tool` | as sugestões daquela tela, como `/ai/suggest` | as de `/ai/suggest` |

**Quando as regras respondem sozinhas** (`rule_plan.confident_rule_plan`): o texto aponta para uma formulação só, sem empate
na contagem de palavras (`study_templates.match_templates`), e todo número escrito com uma unidade que o app conhece virou um
limite de origem `usuario`. Um "200 °C" que as regras não amarram manda o pedido ao modelo, para não sumir da resposta. Sem
modelo, sem cota ou com falha, as regras respondem mesmo assim, com o aviso. O `/ai/plan` continua com o modelo primeiro.

**As formulações saem dos casos de carga** ([D-267](DECISIONS.md)): cada caso de `calculations/load_cases.py` tem palavras e
um enunciado de exemplo, e `study_templates.py` gera dele uma formulação com o índice do caso (a viga e o painel da D-210
mantêm o slug). Empate só conta entre índices diferentes (`tied_templates`): aí `nearest_template` devolve `None` e as regras
perguntam "Qual destes casos descreve o seu problema?" em vez de escolher pela ordem. Desde a [D-271](DECISIONS.md) as
regras alcançam também placa por resistência, mola, eixo em torção, vaso de pressão, distorção térmica e isolamento.

**O aviso de cota diz qual acabou** (`agent_quota_notice`): o minuto do projeto ("Muitos pedidos à IA agora; tente em 37 s"),
o dia do projeto ("A cota de IA da turma acabou hoje", porque a cota gratuita do Google é por projeto) e o teto diário do
aluno (`AI_DAILY_REQUESTS`). A resposta diz quem respondeu (`answered_by`, `answered_line`) e se "Não é isso" tem sentido
(`can_ask_model`). As frases do resultado (quantos passaram, o limite que mais eliminou, o índice) são do servidor.

**Ajustes prontos** (`app/domain/agent_adjustments.py`, puros, sem número): "Sem polímeros", "Só metais", "Mais barato" e
"Trocar objetivo para custo". As classes viajam em `class_slugs` no componente do plano e viram uma etapa de árvore.

**A fila só segura a execução.** A rota não usa `heavy_request`: a vaga da fila (D-231) é tomada só em volta da seleção, nunca
durante a espera pelo modelo. Fila cheia ainda é 503 com `Retry-After`. Carga medida por
`apps/api/scripts/agent_load_test.py` (30 usuários, três cenários de provedor simulado).

`/ai/status` traz `agent_enabled`, `agent_examples` (uma pergunta por formulação) e `agent_adjustments`.

### A bolinha e o painel (frontend, Bloco 4)

`apps/web/components/agent/`: `AgentProvider` lê `agent_enabled` de `/ai/status`; sem ele nada aparece e o
`AISuggestPanel` de cada tela segue como era. Com ele, a bolinha (arrastável para qualquer altura das bordas laterais, lugar guardado no aparelho, setas do
teclado; D-272) abre um `SidePeek` com a conversa. Texto digitado é sempre estudo novo; os ajustes prontos e "Sugerir para
esta tela" são botões. Cada `AISuggestPanel` registra a tela no provedor (`useAgentScreen`) e deixa de se desenhar;
os botões de uma sugestão agem pela tela que pediu, só enquanto ela está aberta. Uma chamada por vez, cancelável; o
503 da fila é repetido duas vezes com o `Retry-After` antes de "Tentar de novo". A conversa fica em `sessionStorage`
(`msai.plan.agente`) e o servidor não a guarda. O Início, com a bolinha ligada, manda o pedido para ela.

### Os pedidos não entendidos (curadoria, D-268)

`agent_log_service` grava em `agent_request` só o que o agente não entendeu (o modelo não respondeu e as regras não leram
uma formulação nem um arquétipo) e o "Não é isso" (`rule_rejected`), **sem `user_id` nem conversa**. Gravar nunca derruba a
resposta. Prazo: `AGENT_LOG_RETENTION_DAYS` (180), limpo por `python -m app.admin.purge_agent_requests` (`--all` apaga tudo).
A curadoria lê o CSV de `python -m app.admin.export_agent_requests`, que só imprime a contagem; pelo `admin-banco.yml` o
arquivo sai cifrado com `AGENT_EXPORT_PASSPHRASE` e vive um dia. O painel diz numa linha fixa (`AgentNotice`) o que é guardado.

## Provedor simulado (`app/ai/mock.py`)

É a implementação de referência e a que o produto entrega. Lê o enunciado com
regras lexicais sobre o catálogo vivo e é **determinística**: o mesmo enunciado
produz sempre a mesma leitura — condição para que a camada possa aparecer num
argumento de reprodutibilidade.

Reconhece:

- **função** (viga, placa, tirante, eixo, mola, vaso de pressão);
- **objetivo** (minimizar massa, minimizar custo, maximizar rigidez ou
  resistência);
- **propriedades citadas**, casando o texto com o nome, o slug e o símbolo de
  cada propriedade cadastrada, mais um pequeno vocabulário em português;
- **restrições**, cláusula a cláusula, com comparador (“no mínimo”, “acima de”,
  “até”, “entre X e Y”, `≥`…), valor **copiado literalmente** e unidade escrita;
- **índices do catálogo**, pontuados por função, objetivo e propriedades em
  comum — a sobreposição de propriedades sai de `as_monomial`, o mesmo módulo
  que deriva a inclinação das linhas de índice;
- **o mapa** em que o índice líder vira uma reta: o denominador vai para o eixo
  X, o numerador para o Y, escala logarítmica.

Suas limitações são declaradas, não escondidas. Quando não reconhece uma
restrição, um objetivo ou um índice, diz isso em `open_questions` em vez de
adivinhar. E cada índice sugerido justifica **apenas o que de fato casou** com
ele: um índice de placa que compartilha só o objetivo não alega também
corresponder à função “viga”.

## Provedores reais (`app/ai/claude_api.py`, `claude_cli.py`, `openai_compat.py`)

Três, todos atrás do mesmo `AIProvider` — a escolha entre eles é de quem
instala, não do código:

| `AI_PROVIDER` | Como fala com o modelo | Credencial |
|---|---|---|
| `claude-api` | SDK oficial `anthropic`, `POST /v1/messages` | chave própria (`ANTHROPIC_API_KEY` ou `AI_API_KEY`) |
| `claude-cli` | o `claude` já instalado na máquina, em `--print` | a sessão do Claude Code, já autenticada |
| `openai-compat` | `POST {AI_BASE_URL}/chat/completions` | `AI_API_KEY`, e **vazio é válido** — um Ollama local não quer cabeçalho `Authorization` |

O `openai-compat` é o caminho gratuito, e é um **protocolo**, não um fornecedor
([D-36](DECISIONS.md)): o mesmo código atende Groq no plano gratuito, um Ollama
rodando nesta máquina, OpenRouter ou a OpenAI, e quem escolhe é `AI_BASE_URL` —
que **não tem padrão**, porque um padrão escolheria um fornecedor pelo operador.
O aviso que o usuário vê nomeia **o host** de destino, nunca o caminho: um
caminho de gateway pode carregar token.

**Na instância publicada, esse servidor é o Gemini** ([D-93](DECISIONS.md)):
o plano gratuito do Google AI Studio, por
`AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`, com
`AI_MODEL=gemini-flash-latest` (apelido que acompanha o Flash vigente; o 2.5
ficou restrito a quem já o usava) e os embeddings do Cérebro em
`gemini-embedding-001` pela mesma chave. É configuração, não código: o
workflow **Provedor de IA** (`provedor-ia.yml`) troca os segredos do Fly entre
`gemini`, `groq` e `mock` e confere o resultado em `/api/health`, que desde o
D-93 nomeia o provedor e o modelo — nunca a URL nem a chave. O plano gratuito
tem dois custos que não são dinheiro: **limite** (o 429 diz que há um por
minuto e outro por dia) e **privacidade** (o Google pode usar o conteúdo para
treino). A chave é criada **sem faturamento**, e é só isso que a mantém
gratuita. A busca na web (*grounding*) só existe na API nativa, e ela entrou
([D-97](DECISIONS.md)) como um **cliente que só busca**, não como provedor: ele
descarta o texto gerado e fica com os endereços. A conversa continua aqui.

**A requisição se identifica**, com `User-Agent: MaterialSelect-AI/{versão}`.
Isso parece detalhe e não é: sem o cabeçalho, o `urllib` anuncia
`Python-urllib/3.x`, e um WAF na frente da API recusa antes de a API ver
qualquer coisa. Foi o que aconteceu na primeira chamada real da instância
publicada — a Cloudflare, na frente da Groq, devolveu **403 com `error code:
1010`** ("assinatura de cliente banida"). A chave estava correta o tempo todo.

Daí também a mensagem de 403 ser diferente da de 401. **401 é credencial; 403 é
ambíguo** — pode ser a API recusando a chave, ou um intermediário barrando o
cliente. Tratá-los juntos mandava o operador gerar uma chave nova à toa, então a
mensagem agora nomeia as duas hipóteses e diz como distingui-las: um detalhe que
não tem a forma de erro da API — um código de CDN, uma página HTML — é o
segundo caso.

O `claude-cli` existe porque uma assinatura do Claude é a credencial que a maior
parte das pessoas deste projeto já tem. A chamada é deliberadamente hostil a
surpresas: sem shell, o enunciado vai por **stdin** e nunca na linha de comando,
todas as ferramentas desligadas, `--safe-mode` para que nenhum CLAUDE.md, hook,
plugin, skill ou servidor MCP da máquina participe da resposta, sessão não
persistida e diretório de trabalho neutro. Ele faz uma pergunta e lê uma
resposta; não pode virar um jeito de executar coisa alguma. As chamadas curtas (plano, sugestões, diagnóstico) têm
o orçamento próprio também aqui e no `claude-api` ([D-247](DECISIONS.md)): o tempo da chamada, o teto de saída
(`max_tokens` na API; `CLAUDE_CODE_MAX_OUTPUT_TOKENS` só naquele processo, mais um limite de bytes lidos, no CLI) e as
tentativas (`with_options(max_retries=…)` na API; uma execução só no CLI).

O que os provedores reais têm em comum está em `app/ai/model_base.py` — o nome
não traz "claude" de propósito, porque a garantia é da camada e não de um
fornecedor ([D-36](DECISIONS.md)) —, e é ali que ela mora
([D-35](DECISIONS.md)):

- **O modelo escolhe um índice pelo slug e mais nada.** Nome, expressão e
  objetivo são lidos do catálogo *depois* da resposta. Não é uma checagem: o
  campo não existe no esquema, então por esse caminho um modelo não tem onde
  escrever uma expressão de índice.
- **As ressalvas da explicação são do backend** (`app/ai/caveats.py`, o mesmo
  módulo que o simulado usa). O esquema enviado ao modelo pede `summary` e
  `paragraphs`; ressalva não está lá para ele deixar de escrever.
- **Slug inventado atravessa.** Filtrá-lo no provedor seria mais limpo e seria
  pior: o guardrail o recusa **e diz por quê**, e é vendo o que foi recusado que
  se passa a acreditar no que não foi.

A saída é pedida como JSON contra um esquema montado a partir do catálogo vivo
(*structured outputs* na API, `--json-schema` no CLI), com os slugs legítimos
enumerados. Isso reduz recusas; não substitui nenhuma. Tudo continua passando
pelos guardrails.

**O esquema pede só o que o prompt torna respondível** ([D-89](DECISIONS.md)).
`explain_schema(context)` inclui `sources` — e o parágrafo que ensina a
preenchê-lo — **só quando há trechos de referência** para citar. Com o campo
sempre obrigatório, a Groq em modo `schema` (estrito, validado no servidor)
descartava a explicação inteira quando o modelo, sem nada para citar, deixava a
lista de fora: foi assim que a seção 7 do laudo sumiu em produção.

**Um erro de geração não divide mensagem com um erro de configuração.** Um 400 em
que o servidor diz que o JSON **gerado** não bate com o esquema
(`code: json_validate_failed`, ou `failed_generation` no corpo) é o modelo errando
o formato uma vez: o `openai-compat` pede de novo, **uma** vez, e, se errar outra,
diz exatamente isso ("fora do formato pedido… não é configuração"). O texto que
manda trocar `AI_JSON_MODE` fica para o 400 que reclama de `response_format` —
esse sim é o servidor sem suporte a saída estruturada. O `failed_generation`
**nunca** é aproveitado: degradar o contrato é escolha do operador (D-36).

**Sobrecarga não é configuração.** Um modelo gratuito hospedado responde 503
("high demand") em rajadas — foi o que o Gemini fez na primeira semana dos
Cadernos. O `openai-compat` repete sozinho os status passageiros (500, 502, 503,
504) **duas vezes**, depois de 2 s e de 5 s, respeitando um `Retry-After` curto;
um `Retry-After` acima de 10 s não é esperado dentro da requisição. Esgotadas as
tentativas, a mensagem diz que é carga do servidor, quantas vezes o pedido foi
repetido e que um modelo mais leve costuma ter menos fila. Chave, modelo e cota
(401, 404, 429) **não** são repetidos: não mudam em cinco segundos. Uma pergunta
que falhou assim não conta na cota do aluno.

**Um provedor real não é determinístico.** O mesmo enunciado pode ser lido de
dois jeitos, e é por isso que `mock` continua sendo o padrão — é sobre ele que o
argumento de reprodutibilidade se apoia. A ressalva mostrada ao usuário diz
isso; o cálculo, esse não varia, porque não passa por aqui.

## Configuração

| Variável | Padrão | Efeito |
|---|---|---|
| `AI_PROVIDER` | `mock` | vazio desliga a camada; `mock`, `claude-api` ou `claude-cli` |
| `AI_API_KEY` | vazio | só para `claude-api`; vazio deixa o SDK ler `ANTHROPIC_API_KEY` — preferível, porque a chave não passa pelas settings |
| `AI_MODEL` | `claude-opus-5` | modelo dos dois provedores reais |
| `AI_TIMEOUT_SECONDS` | `90` | o CLI precisa da ponta alta: ele sobe um processo antes de ter um modelo a quem perguntar |
| `AI_MAX_OUTPUT_TOKENS` | `16000` | teto de uma resposta, raciocínio e texto juntos |
| `AI_CLI_COMMAND` | `claude` | executável do `claude-cli`, resolvido no PATH |
| `AI_PLAN_TIMEOUT_SECONDS` | `30` | tempo da chamada do assistente de projeto (`/ai/plan`, D-224) |
| `AI_PLAN_MAX_OUTPUT_TOKENS` | `6000` | teto de saída do plano |
| `AI_PLAN_MAX_RETRIES` | `1` | tentativas extras do plano, somando sobrecarga e JSON fora do schema (0 ou 1) |
| `AI_PLAN_CACHE_SECONDS` | `600` | reuso do plano do modelo para o mesmo pedido, sem gastar cota (0 desliga) |
| `AGENT_ENABLED` | `false` | diz ao navegador, por `/ai/status`, se mostra a bolinha de conversa (D-266); a rota `/ai/agent/turn` responde sempre |
| `AI_CONTEXT_CACHE_SECONDS` | `60` | reuso do resumo do catálogo que os prompts levam |
| `KNOWLEDGE_RETRIEVAL_BUDGET_SECONDS` | `2` | espera máxima pelo embedding da consulta ao Cérebro; passou, segue só a léxica |
| `NOTEBOOK_RETRIEVAL_BUDGET_SECONDS` | `2` | o mesmo para a pergunta de um Caderno (D-228) |
| `NOTEBOOK_HTML_EXTRACTOR` | `trafilatura` | quem lê uma página de link: `trafilatura` (com recaída) ou `builtin` (só o extrator da biblioteca padrão; D-252) |
| `AI_SUGGEST_TIMEOUT_SECONDS` | `20` | tempo da chamada de sugestões (`/ai/suggest`, D-228) |
| `AI_SUGGEST_MAX_OUTPUT_TOKENS` | `1500` | teto de saída das sugestões |
| `AI_SUGGEST_CACHE_SECONDS` | `600` | reuso das sugestões para o mesmo contexto enriquecido, sem gastar cota (0 desliga) |
| `AI_DIAGNOSTIC_PER_HOUR` | `6` | diagnósticos por pessoa e hora (`/ai/diagnostico`); 0 tira o limite |

O pacote `anthropic` é um extra: `pip install -e ".[ai]"`. Nem `mock` nem
`claude-cli` precisam dele, e o produto determinístico não precisa de nada.

Um nome desconhecido **falha alto**, em vez de cair no simulado: um ambiente
nunca deve acreditar que fala com um modelo quando não fala. Falta de
credencial, tempo esgotado, recusa do modelo e resposta truncada também falham
alto, cada uma com a mensagem que diz qual botão girar.

## Endpoints

| Método | Rota | Função |
|---|---|---|
| GET | `/api/ai/status` | a camada está ligada? é simulada? qual modelo e host, e cada capacidade configurada (D-228) |
| POST | `/api/ai/diagnostico` | testa ao vivo o JSON, o embedding e a busca na web, com latência; sem gastar cota (D-228) |
| POST | `/api/ai/suggest` | `{tool, context}` → até 3 sugestões com ações tipadas e checadas para a tela (D-228) |
| POST | `/api/ai/explain` | estudo salvo → prosa sobre o resultado calculado |
| POST | `/api/ai/plan` | pedido em linguagem comum → proposta de projeto checada e executada (D-224) |
| POST | `/api/ai/plan/run` | a proposta de novo, com as escolhas da pessoa; sem modelo, sem cota |
| POST | `/api/ai/agent/turn` | uma mensagem da bolinha: plano (regras primeiro), ajuste ou sugestões (D-266) |

`/status` responde mesmo com a camada desligada (dizendo isso); as demais rotas
retornam 400 — estar desligada é um estado de configuração, não uma falha.

**Um provedor que não responde é 503, com uma frase para quem lê.** A mensagem do
provedor vai só para o log ([D-306](DECISIONS.md)). A distinção importa
e são dois erros diferentes: falhar ao *construir* o provedor (camada desligada,
`AI_PROVIDER` desconhecido) é 400, traduzido em `AIService._provider`; falhar na
*chamada* (chave rejeitada, modelo desconhecido, tempo esgotado) é 503, via o
tratador de `AIUnavailableError` em `app/main.py`.

Esse tratador foi acrescentado depois de o defeito aparecer em produção, na
primeira vez que a instância publicada falou com um provedor real. Sem ele a
exceção subia como `RuntimeError` não tratado e virava um **500 com corpo de
texto puro** — que o frontend não consegue ler, porque ele lê `detail` do JSON —,
então o usuário via um genérico "Falha na requisição /api/ai/explain" e perdia
exatamente a mensagem que diz o que corrigir. O provedor se dá ao trabalho de
nomear o host e a causa; jogar isso fora era o pior desfecho possível.

O `mock` nunca levanta `AIUnavailableError` numa chamada — só na construção —, e
é por isso que 872 testes passaram por cima do defeito sem tocá-lo. A regressão
que o guarda vive em `TestProviderFailureIsNotA500`, com um provedor que falha
de propósito.

`/explain` aceita **apenas um id de estudo**. O serviço reexecuta o estudo pelo
pipeline determinístico e escreve sobre os números daquela execução; não há como
o chamador injetar valores para a IA descrever.

## Interface

- **`/selecao`, etapa 1** — painel “Interpretar enunciado (opcional)”. A
  proposta chega com cada item marcável: função, objetivo, variáveis livres,
  cada restrição (com o **trecho do enunciado** que a originou) e o índice. Nada
  entra no assistente antes de “Aplicar selecionados”, e as restrições são
  **acrescentadas**, nunca substituem o que o usuário já escreveu.
- As sugestões **recusadas pelos guardrails** aparecem com o motivo. Ver o que
  foi recusado faz parte de confiar no que não foi.
- **Estudos salvos** — botão “Explicar resultado”, com as ressalvas sempre
  visíveis (a ferramenta não substitui validação experimental; ausência de dado
  não é valor ruim; se o 1º colocado muda com os pesos, isso é dito).

## Adicionar mais um provedor

Implementar `AIProvider` (dois métodos) e registrá-lo em `app/ai/factory.py`.
Nada mais muda: serviço, guardrails, contratos e interface seguem iguais, e a
remoção do provedor devolve o sistema ao estado determinístico puro. Um provedor
que precise de configuração sobrescreve `from_settings`; é o único ponto por
onde configuração alcança um provedor, e a interface continua recebendo apenas o
catálogo e o texto.

Para outro modelo de linguagem, o caminho curto é herdar de `ModelProviderBase`
e implementar só `_complete` — prompt, esquema e leitura da resposta já estão
prontos e são os mesmos dos três provedores reais existentes. Foi exatamente
esse caminho que o `openai-compat` percorreu, e ele é a demonstração de que a
base não é do Claude: nenhum arquivo de serviço, guardrail ou interface mudou
para acomodá-lo ([D-36](DECISIONS.md)).

Um provedor real deve receber a instrução de **citar o número do usuário, na
unidade do usuário**, e de escolher índices por slug — é o que
`app/ai/prompts.py` faz, em português, porque tudo que sai dali é lido em
português. Se ele desobedecer, o guardrail recusa. Esse é o ponto: a garantia
não depende da obediência, e o prompt existe para diminuir a quantidade de
sugestões perdidas, não para servir de garantia.

## Testes

- `test_ai_guardrails.py` — as regras contra saídas hostis: número não ancorado,
  conversão correta porém não ancorada, unidade incompatível, índice inventado,
  prosa com cifra inventada. (`check_property` e `check_chart`, sem chamador no
  serviço, foram removidos no D-237; a propriedade de uma restrição é conferida
  por `check_constraint`.)
- `test_ai_api.py` — o provedor simulado ponta a ponta (leitura, determinismo,
  restrições que o pipeline determinístico de fato aceita) e um **provedor
  mentiroso** injetado para provar que tudo que ele inventa é barrado e
  reportado.
- `test_ai_claude.py` — os provedores reais, com a resposta do modelo
  **roteirizada**: nenhum teste toca a rede, porque o que está sob teste é que
  a resposta de um modelo é tratada como a de qualquer outro provedor. Cobre a
  conversão correta porém recusada, a expressão inventada que o catálogo
  sobrescreve, as ressalvas que o modelo não consegue omitir, e o formato exato
  do comando do CLI — inclusive que o enunciado não aparece nele.

  O teste mais afiado devolve o **próprio bloco de dados do prompt** como prosa.
  Se alguma cifra que o modelo vê não puder ser citada, o guardrail descarta uma
  resposta que fez exatamente o que foi mandado — uma armadilha que só apareceria
  na frente do usuário. Foi ele que revelou que nome de material é saída do
  pipeline como qualquer rótulo: escrever "Aço AISI 1020 lidera" não é inventar
  1020, e sem isso bastaria nomear o vencedor para perder a explicação inteira.
- `test_ai_plan.py` — o assistente de projeto: proposta não vazia sem número,
  arquétipos do `mock`, cada origem e seu guardrail (número fora do texto,
  sugestão fora da faixa do catálogo, unidade incompatível, cenário inventado,
  modelo tentando escrever a origem `cenario`), materiais reais e iguais aos de
  `/selection/run`, sugestão não confirmada fora da execução, degradação sem 400,
  cache sem cota, contexto sem `list_materials` (contando consultas), embedding
  lento caindo na léxica e o teto da chamada no `openai-compat`.
  `test_use_scenarios.py` prende a tabela de cenários ao catálogo.
- `test_knowledge_retrieval.py` — BM25 sozinho, semântico sozinho (com fake de
  embeddings), fusão RRF, degradação para léxico puro quando o embedding falha
  ou quando só há vetor de outro tamanho, `top_k` respeitado.
  `test_knowledge_index.py` prende o índice em memória ao BM25 de referência
  (igualdade exata), e cobre reconstrução, acréscimo incremental, recarga por
  contagem e por soma de ids, vetor corrompido e concorrência.
  `test_knowledge_embed.py` cobre o preenchimento de vetores contra cada
  resposta da tabela acima e a lista de remoção (`TestRemovalList`,
  `TestRemovalListCli`), `test_knowledge_lfs_plan.py` o plano do download do
  LFS, e `test_knowledge_status.py` o retrato do workflow. `test_ai_api.py` (`TestRetrievalGating`) prova o portão
  do retrieval:
  `interpret`/`explain` só chamam `knowledge_search` quando
  `provider.simulated is False`, e o `mock` nunca aciona rede nenhuma. Um teste
  dedicado cobre a garantia central desta seção — um número presente **só** num
  trecho recuperado, ausente do enunciado do usuário, continua sendo recusado
  como restrição, exatamente como antes de o retrieval existir — e outro cobre
  `check_citations`: índice de citação fora do conjunto recuperado é descartado,
  índice válido passa.
