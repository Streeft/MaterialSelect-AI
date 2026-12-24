# Relatórios e exportação (Fase 7)

A exportação é onde o trabalho sai da ferramenta e passa a circular sozinho.
Um arquivo entregue a um orientador, anexado à monografia ou aberto meses
depois precisa carregar consigo tudo o que sustenta seus números — e precisa
dizer o que **não** é.

## O que todo arquivo exportado carrega

Uma nota, sempre (`app/exporters/report.py`): a **reprodutibilidade** — os números
vieram de cálculo determinístico no backend sobre valores cadastrados; reexecutar
reproduz o mesmo resultado.

Os avisos de **limitação de uso** (compromisso do item 5 da proposta) e de
**dados demonstrativos** foram retirados dos arquivos por decisão do autor
([D-138](DECISIONS.md)). O marcador `is_demo` continua no dado; só o texto saiu.
O risco de um relatório com valor fictício viajar sem sinal é do autor.

## Injeção de fórmula

Um CSV não é inerte. Excel e LibreOffice executam qualquer célula que comece com
`=`, `+`, `-`, `@`, TAB ou CR. Um material chamado `=HYPERLINK("http://…")` —
perfeitamente armazenável neste sistema, e alcançável pelo assistente de
importação — rodaria ao abrir o arquivo, numa máquina que o exportador nunca vê.

O importador já retira esses prefixos na entrada
(`app/importers/parsing.sanitize_text_cell`). `app/exporters/cells.py` fecha a
outra ponta, porque as duas protegem coisas diferentes: o importador protege os
dados *deste* sistema; o exportador protege a *planilha de quem recebe* — e um
dado pode chegar ao banco por caminhos que o importador nunca viu (o formulário
manual, um cliente futuro da API, um backup restaurado).

O escape é **visível, não destrutivo**: o valor mantém seus caracteres e ganha
um apóstrofo à frente, a convenção de planilha para "trate como texto". Nada
exportado é silenciosamente alterado.

Números negativos são exceção deliberada: saem como célula **numérica**, que
nenhuma planilha interpreta como fórmula. Escapá-los inviabilizaria aritmética
na planilha exportada sem ganho de segurança.

## Caracteres que o XML não aceita (D-177)

XLSX, DOCX e PPTX são XML, e o XML 1.0 proíbe os caracteres de controle C0
(menos TAB, LF e CR), os substitutos soltos e U+FFFE/U+FFFF. Um nome de material
com um deles (`"Aço\x0b1020"`) fazia o XLSX e o DOCX darem 500 — e, num material
do catálogo compartilhado, derrubava `catalogo.xlsx` para todo mundo. Todo
renderizador do `Report` passa agora por `app/exporters/xml_text.py`: no
`cells.safe_text` (CSV/XLSX, e também no nome da aba) e na entrada de
`to_docx`, `to_pptx` e `to_html`. Isto **não** substitui o escape do formato: na
planilha a limpeza vem **antes** do teste do apóstrofo (senão `"\x01=cmd"`
viraria `=cmd` sem escape), e no HTML o `html.escape` continua em todo valor. O
dado gravado não muda; só o que sai no arquivo.

## Injeção de marcação (o caso do HTML)

O relatório imprimível corre um risco **diferente**, e por isso tem escape
próprio em `app/exporters/html.py`. Nada ali executa fórmula; o que é perigoso é
marcação: o mesmo nome de material que chegaria à planilha chega ao documento,
e um `<script>` não escapado roda ao abrir a página — servida, ainda por cima,
na origem da própria API.

Aplicar aqui o escape da planilha seria errado nas duas direções. Um `=` à
frente é inerte em HTML, então o apóstrofo do `cells.py` não protegeria de nada
e ainda apareceria na tela como corrupção visível do dado exportado. O que vale
é `html.escape` em **todo** valor — célula, cabeçalho, título de seção e nota.

Como segunda camada independente, o router serve o documento sob
`Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`: mesmo
que o escape falhasse, a página não pode carregar nem executar nada. As duas
proteções são deliberadamente independentes — uma erra sem levar a outra junto.

## O relatório de seleção

`GET /api/exports/estudos/{id}.{csv|xlsx|html|docx|pptx}` reexecuta o estudo pelo pipeline
determinístico e organiza o resultado em seções:

| Seção | O que responde |
|---|---|
| Aviso | a nota de reprodutibilidade (aba própria no XLSX; cabeçalho no CSV, no HTML e no DOCX; slide no PPTX) |
| Problema | função, objetivo, variáveis livres, contagens |
| Notas do autor | a nota do estudo e a de cada estágio, **como foram escritas** (D-161); sem nenhuma, a seção diz que não há |
| Restrições e funil | qual restrição eliminou o quê |
| Candidatos | ordenação, índice e pontuação |
| Índice de desempenho | expressão, objetivo e **dimensão derivada** |
| Contribuições | por critério: valor bruto, normalizado, peso, contribuição |
| Excluídos por dado ausente | quem não foi ranqueado, e por falta de qual dado |
| Sensibilidade | se o 1º colocado muda ao variar os pesos |
| Proveniência | origem de cada número usado na decisão |

A aba de proveniência é o ponto do exercício. Uma tabela de ranking sozinha é
uma afirmação; a mesma tabela ao lado de "este 69 GPa foi informado como 69 GPa
e convertido por `pint:GPa->Pa`, estimado, do dataset demonstrativo" é um
argumento que outra pessoa pode conferir.

O serviço **nunca calcula**: ele reexecuta o pipeline e arruma o que volta. Uma
exportação tem de mostrar os mesmos números que a aplicação mostra, e a única
forma de garantir isso é haver um único lugar que os produz.

## Notas do autor (D-122, D-161)

O estudo e cada estágio podem ter uma nota em texto puro (até 2.000 caracteres). A
seção **Notas do autor** (logo depois de *Estágios*; no relatório em CSV, XLSX, HTML,
DOCX e PPTX e no laudo em HTML, DOCX e PPTX) é uma tabela `Onde | Nota`: "Estudo" e
"Estágio N — tipo — rótulo". Só entram os que têm nota, e a seção diz isso; sem nenhuma,
escreve "Nenhuma nota foi escrita neste estudo, nem em seus estágios." — a ausência de
nota é um estado escrito, não uma seção que some. A nota passa pelo escape do **seu**
formato: apóstrofo à frente em CSV/XLSX quando uma planilha a leria como fórmula,
`html.escape` no HTML (que preserva as quebras de linha com `white-space: pre-line`) e o
escritor de XML em DOCX/PPTX. O texto da nota nunca é interpretado nem calculado.

## O relatório imprimível

`…{id}.html` e `…catalogo.html` renderizam **o mesmo `Report`** que alimenta CSV,
XLSX, DOCX e PPTX — não uma versão resumida. CSV e XLSX são formatos para planilha; o que
se anexa a uma monografia é um documento que alguém lê, e o "imprimir para PDF"
do navegador transforma este arquivo exatamente nisso. É por isso que o projeto
**não** carrega uma dependência de geração de PDF.

Três propriedades que não são detalhe:

- **Autocontido.** Estilo embutido, sem script, sem requisição externa. Um
  relatório auditável tem de abrir igual numa máquina que nunca ouviu falar
  deste sistema — offline, anos depois, a partir de um anexo de e-mail.
- **Servido inline**, único formato que não é download: ele existe para o
  navegador abrir e imprimir.
- **Sem carimbo de data/hora**, de propósito. O relatório reexecuta o pipeline
  determinístico, então o mesmo catálogo tem de produzir os mesmos bytes; uma
  leitura de relógio quebraria isso sem acrescentar nada ao aviso de
  reprodutibilidade que já vai no topo.

A folha de impressão repete o cabeçalho da tabela a cada página
(`table-header-group`) e evita quebrar uma linha ao meio ou deixar um título
órfão no pé da página — as duas formas de uma tabela impressa deixar de ser
legível. As seções são numeradas para que se possa citar "seção 4" sem depender
da paginação, que é do navegador e não nossa.

## O relatório em DOCX (Word)

`…{id}.docx` e `…catalogo.docx` renderizam **o mesmo `Report`** em documentos
Word (.docx) formatados nativamente através de `python-docx` (`app/exporters/docx.py`),
sem necessidade de bibliotecas C pesadas (alinhado a D-20).

Três propriedades de formatação documental:

- **Tabelas estruturadas e paginação:** repete a linha de cabeçalho da tabela a cada
  página (`w:tblHeader`) e impede a quebra de linhas no meio entre páginas (`w:cantSplit`).
- **Nota destacada:** a nota de reprodutibilidade abre o documento com formatação visual
  destacada (os avisos de limitação de uso e de dados demonstrativos saíram, D-138).
- **Formatação de células e ausência explícita:** números formatados com os mesmos 12 dígitos
  significativos de `cells.py`, e dados ausentes impressos com o texto `"ausente"` explícito (D-24).

## O relatório em PPTX (PowerPoint)

`…{id}.pptx` e `…catalogo.pptx` renderizam **o mesmo `Report`** (o `…laudo.pptx` parte do `LaudoDocument`, D-243) em
apresentações de slides widescreen 16:9 nativas através de `python-pptx` (`app/exporters/pptx.py`).

Três propriedades de formatação para apresentação:

- **Paginação de tabelas em múltiplos slides:** tabelas com mais de 10 linhas são
  divididas automaticamente em blocos sequenciais com numeração de continuação `(1/N)`.
  A quebra conta a **altura impressa** (100 caracteres por linha), não só as linhas:
  uma nota de 2.000 caracteres ocupa um slide inteiro em vez de sair do slide (D-161).
- **Interpretação técnica e laudo executivo:** no laudo, a interpretação gerada pela IA
  ganha slide dedicado com layout tipográfico refinado e indicação clara de disponibilidade/degradação.
- **Nota de engenharia:** slide final com a nota de reprodutibilidade (sem os avisos de
  limitação de uso e de dados demonstrativos, D-138).

## O laudo de engenharia (Fase 9, repaginado na D-241)

`GET /api/exports/estudos/{id}/laudo.{html,docx,pptx}` é **um documento distinto** do relatório de seleção ([D-41](DECISIONS.md)).
Desde a [D-241](DECISIONS.md) o HTML é um laudo visual desenhado para **A4**, na ordem de leitura de um cliente:

1. **Capa** — estudo, cliente e projeto (opcionais), responsável técnico, registro, ART, local e data, material recomendado e os
   números-chave.
2. **Resumo executivo** — recomendado em destaque, até cinco cartões (candidatos aprovados, pontuação, índice, custo por peça,
   CO₂ da peça), **semáforo** dos requisitos e verificações (cada linha com cor, glifo e a palavra), rosca das verificações,
   mini-ranking, "Por que este material" (frases montadas do resultado, nunca pela IA) e o escopo do laudo.
3. **Comparação dos finalistas** — tabela, radar dos valores normalizados do ranking (com três critérios ou mais) e o mapa de seleção.
4. **Custo** — custo por peça no lote e curva por lote dos finalistas, pelo estimador (`PartCostService`, D-234).
5. **Impacto ambiental** — energia e CO₂ de material, fabricação e fim de vida em cascata (`EcoService.part_footprint`); transporte
   e uso não entram, porque o estudo não os declara.
6. **Fabricação** — processos compatíveis do recomendado, por família, e o custo de cada um no lote.
7. **Interpretação técnica (IA)**, curta, e **assinatura** (o engenheiro assina o PDF; o laudo traz o código e o QR).
8. **Anexo técnico** — as mesmas tabelas de auditoria de sempre (problema, estágios, funil, candidatos, índice, contribuições,
   excluídos por dado ausente, sensibilidade, proveniência).

Custo e impacto precisam da **massa da peça** (`?massa=`, kg) e usam o **lote** (`?lote=`, padrão 1.000). Sem a massa, as duas
seções saem "Não avaliado" com o motivo. Os demais campos do formulário também vão por query na pré-visualização: `responsavel`,
`titulo`, `registro`, `art`, `cidade`, `data`, `cliente`, `projeto`. DOCX e PPTX deixaram de ser o documento da D-41: desde a [D-243](DECISIONS.md) são as cópias editáveis deste mesmo laudo (abaixo).

O que isso obriga:

- **Toda figura é do backend.** SVG de `figures.py` (mapa, barras, radar, rosca, cascata, curvas, semáforo), nas cores de
  `laudo_theme.py` — os tokens do tema claro de `globals.css`, que um teste compara —, nunca uma captura de tela
  ([ADR 0004](adr/0004-geometria-de-graficos-no-backend.md)).
- **O serviço não calcula.** `LaudoService` só escolhe e ordena o que o pipeline, o estimador de custo e a auditoria eco já
  responderam.
- **Ausência é declarada.** Seção, cartão, barra e fase sem dado dizem "não avaliado", "ausente" ou "não calculada", com o motivo;
  a IA desligada degrada só a sua seção.
- **Responsável técnico é texto livre e nunca validado**, como na D-41, e escapado como todo o resto.

### Laudo emitido

`POST /api/exports/estudos/{id}/laudo/emitir` (corpo `LaudoInputs`) exige nome, título profissional, registro, cidade e data
(a ART é opcional) e **congela** uma versão em `issued_report`: o HTML renderizado, as entradas e o SHA-256 do documento com os
espaços do selo vazios (`laudo_digest`). A versão é 1, 2, 3… por estudo e nunca é reescrita; para corrigir, emite-se outra.
`GET …/laudo/versoes` lista; `GET …/laudo/versoes/{n}.html` devolve os bytes guardados, mesmo que o catálogo mude. Só o dono do
estudo emite e lê (os outros recebem 404). A pré-visualização (`laudo.html`) tem a marca "RASCUNHO — não emitido" em toda página.

`GET /api/laudos/verificar/{código}` é **público** e só leitura: aceita o SHA inteiro ou o código impresso (12 hex, com ou sem
hífens) e devolve estudo, versão, data, hora da emissão, engenheiro, título e registro — nunca o cliente nem o conteúdo. Navegador
recebe uma página; o resto, JSON. É para lá que aponta o QR do laudo (`{BACKEND_BASE_URL}/api/laudos/verificar/{sha}`).

### Laudo enviado ao cliente por e-mail (D-242)

`POST /api/exports/laudos/{issued_id}/enviar` manda uma versão **emitida** ao cliente (só o dono; rascunho não tem id emitido
para enviar, e um id que não é de laudo emitido é 404 com a razão). Corpo: `recipients` (1 a 5), `cc` (até 5, sem repetir quem já
está em "Para"), `subject` (em branco: "Laudo de engenharia — {estudo} (versão N)") e `message` (até 1.000 caracteres). Endereço é
`local@dominio.tld` em ASCII (`app/domain/email_address.py`); quebra de linha no assunto, vírgula, espaço ou segundo `@` são
recusados com 400 escrito. `POST …/enviar/previa` devolve o e-mail como sairia, sem token, sem linha e sem envio; `GET …/envios`
lista o histórico da versão.

O e-mail (`exporters/laudo_email.py`) tem saudação, três linhas (material recomendado, estudo e engenheiro), o botão **Abrir o laudo**,
o código e o link de verificação, e o **laudo em anexo** (`laudo-<estudo>-vN.html`, o HTML congelado byte a byte, em base64, para abrir
e imprimir em PDF; com PDF assinado anexado à versão, vai ele no lugar, D-243). Estilos **inline** com os tokens de `laudo_theme.py` (cliente de e-mail ignora `<style>` e variáveis CSS); todo
texto de pessoa passa por `html.escape`, e a mensagem do remetente vira `<br>` depois do escape. Há alternativa em texto puro.

O botão aponta para `GET /api/laudos/enviados/{token}`, **público e só de leitura**: devolve os bytes guardados, com CSP
`default-src 'none'`, `noindex`, `Referrer-Policy: no-referrer` e sem cache. O token tem 256 bits (`secrets`), é **um por envio** e só o
SHA-256 dele fica no banco; envio que falhou não abre nada.

Cada tentativa vira uma linha de `report_delivery` (laudo, destinatários, cópia, assunto, mensagem, quando, quem, provedor, situação
`enviado`, `simulado` ou `falhou`, erro resumido em português) e uma entrada na auditoria (`report_delivery`, visível só ao projeto, com
a contagem e nunca os endereços). Provedor `mock` (padrão) grava `simulado`: **nada sai**, e a tela avisa. Provedor `smtp`:
`smtplib` com timeout curto, STARTTLS (587) ou TLS implícito (465), erro traduzido sem eco da exceção, segredo fora de log e resposta.
Limite de `RATE_LIMIT_EMAIL_PER_HOUR` (10) envios por conta e por hora. `/api/health` traz `email_provider` e `email_configured`.
Configuração no Fly: `13-deploy.md` §5-nonies.

**Reenviar e `Reply-To` (D-249).** `POST /api/exports/envios/{id}/reenviar` repete um envio do histórico com um clique (inclusive um que
falhou): mesmos destinatários, cópia, assunto e mensagem, pelo mesmo caminho do primeiro envio — vale o limite por hora, a auditoria
(`reenvio_do_envio`, só o id) e o anexo é o que a versão tem **agora**. É um envio novo, com link e validade próprios; o link antigo continua
como estava (o dono o revoga à parte). O corpo do envio aceita `reply_to_engineer` (padrão `true`): o cabeçalho `Reply-To` leva o e-mail da
conta que envia, que prevalece sobre `EMAIL_REPLY_TO`; desmarcado, vale `EMAIL_REPLY_TO` ou nenhum cabeçalho. A prévia devolve `reply_to`
para o diálogo mostrar onde a resposta chegaria.

**Fila de reenvio (D-252).** Um envio que falha por motivo **passageiro** — servidor de e-mail que desconectou ou recusou a conexão, tempo esgotado,
nome que não resolveu, resposta `4xx` — não se perde: a linha fica `na_fila`, com `attempts`, `next_attempt_at` e o motivo em `error`, e a resposta do
`POST …/enviar` é **201** com esse estado (a tela diz "o envio ficou na fila e será tentado de novo em …"). Falha **permanente** (senha, endereço ou
remetente recusado, `5xx`) continua `falhou` na hora, com 503. A fila é uma thread da API (`delivery_retry_worker`), ligada só com `EMAIL_PROVIDER=smtp`:
a cada `EMAIL_RETRY_POLL_SECONDS` (30) ela pega os envios vencidos, no máximo três, e tenta de novo com espera `EMAIL_RETRY_BASE_SECONDS` (300) × 3ⁿ⁻¹ — 5 min,
15 min, 45 min, 2 h 15 min, nunca mais de 6 h — até `EMAIL_RETRY_MAX_ATTEMPTS` (5) tentativas contando a primeira; esgotadas, a linha vira `falhou` e a lista
diz **"Falhou após N tentativas"**. `EMAIL_RETRY_MAX_ATTEMPTS=1` desliga a fila. O limite `RATE_LIMIT_EMAIL_PER_HOUR` é gasto **uma vez, ao apertar Enviar**; a
nova tentativa é a mesma mensagem. Um envio na fila **não tem link** (`sem_link`; o token da tentativa que consegue é novo, porque o primeiro nunca saiu) e
o anexo é o PDF assinado que a versão tem **na hora em que sai**. Só uma instrução `UPDATE` condicional (`claim_due`, com concessão de 10 min) leva uma
tentativa, então dois ciclos ou duas máquinas não mandam duas vezes; o portão de envio cheio não conta como tentativa. **"Cancelar envio"** (`POST
…/envios/{id}/revogar` numa linha na fila) a tira da fila; reenviar uma linha na fila é 400. A tela atualiza a lista a cada 30 s enquanto houver envio na fila.
Limite: a entrega é "pelo menos uma vez" (tempo esgotado depois de o servidor aceitar a mensagem pode mandá-la duas vezes).

### PDF assinado, validade do link e aberturas (D-243)

**PDF assinado.** O engenheiro imprime o HTML emitido em PDF, assina (à mão, gov.br ou certificado) e **anexa o arquivo à versão**:
`POST /api/exports/laudos/{id}/pdf?nome=arquivo.pdf` com o PDF como corpo (`Content-Type: application/pdf`). Só o dono; só PDF, conferido
pelos **bytes** (`%PDF-`), nunca pelo nome; no máximo `SIGNED_PDF_MAX_BYTES` (10 MB), imposto enquanto o corpo é lido (413 escrito).
Guarda-se o arquivo (tabela `issued_report_pdf`), o **SHA-256**, o tamanho, quem enviou e quando. O HTML congelado e o código do laudo
**não mudam**: o PDF é um anexo da versão. Enviar outro PDF o **substitui como atual** e mantém o anterior no histórico
(`GET …/pdf/versoes`, `GET …/pdf/{id}`); não há exclusão. O app **não abre o PDF nem confere a assinatura**: ela se confere no leitor de PDF
ou no gov.br. `GET /api/laudos/verificar/{código}` diz se há PDF assinado e dá o hash dele (nunca o arquivo nem o nome).

**No envio ao cliente, o PDF assinado vai anexado no lugar do `.html`** (`laudo-<estudo>-vN-assinado.pdf`); sem PDF, o anexo é o HTML
como antes. O link do cliente ganha uma faixa **"Baixar PDF assinado"** (acrescentada ao servir; o documento guardado não muda) e
`GET /api/laudos/enviados/{token}/pdf`, que serve o PDF **atual**.

**Validade e revogação.** Cada envio guarda o seu vencimento: o dia do envio mais `REPORT_LINK_TTL_DAYS` (padrão 90; `.env.example`).
Mudar a variável não mexe nos links já enviados. O dono revoga um envio com `POST /api/exports/envios/{id}/revogar` (idempotente; envio
que falhou não tem link). Link **revogado ou vencido** responde **410** com uma página em português que não traz nada do laudo; token que não
existe continua 404. O e-mail diz até quando o link vale.

**Aberturas.** O link conta quantas vezes abriu o laudo: primeira vez, última vez e um número. **Privacidade:** não se guarda IP, nem
parte dele, nem user agent; **não há pixel nem imagem no e-mail**; só a abertura **do link** conta, e só a página do laudo (não o
download do PDF). Não contam `HEAD`, pré-busca, requisição sem user agent nem robôs de escaneamento e de pré-visualização conhecidos.
É heurística: um escaneador que finja ser navegador ainda conta, por isso a tela diz "aberturas do link", não "leituras".

**Tela** (`/app/selecao/laudo`): coluna "PDF assinado" e botão "PDF assinado" (arrastar ou escolher, progresso, erro, histórico com hash),
coluna "Envios" com "Aberto 3× · última em …" e botão "Envios" (estado do link, validade, anexo e "Revogar link" com confirmação).

### Word e PowerPoint do laudo (D-243)

`laudo.docx` e `laudo.pptx` saem do **mesmo documento** do HTML (`LaudoDocument`), com os mesmos tokens, e recebem os mesmos campos do
formulário por query. **Word**: capa; resumo executivo com os cartões e o semáforo como **tabelas de células coloridas** (estado em
palavra e glifo); seções com os gráficos como imagens (texto alternativo = título e descrição do gráfico); interpretação; assinatura;
anexo técnico completo; rodapé "página N de M". **PowerPoint**: capa, **um slide de resumo**, **um slide por seção** (mais um de
continuação, de tabela ou de processos quando há mais figuras ou uma tabela), interpretação, assinatura, o **anexo técnico** (D-249: um slide
"Anexo técnico" e as tabelas `A1`, `A2`…, até 60 linhas cada, com "(primeiras 60 de N linhas)" no título quando há mais; a tabela inteira
fica no Word e no laudo emitido) e avisos. São **cópias editáveis, não o laudo emitido**: sem selo, código nem QR,
e a capa diz "Versão editável — não emitida". Os gráficos são o mesmo SVG de `figures.py`, rasterizado para PNG por `resvg`
(`exporters/svg_png.py`, fonte DejaVu Sans embarcada); um que não desenha vira uma linha dizendo qual falta.

**Da versão emitida (D-252).** `GET /api/exports/estudos/{id}/laudo/versoes/{n}.docx|.pptx` faz o Word e o PowerPoint **do que foi congelado**, não do
estudo de hoje. O congelado é o HTML (`IssuedReport.html`); `exporters/laudo_frozen.py` o lê de volta num `LaudoDocument` — cartões, "por que este material",
escopo, semáforo (lido dos `<text>` do SVG), seções, interpretação, anexo — e os mesmos escritores o desenham. Os gráficos são os SVG do HTML, byte a byte;
quem assina, o cliente, a versão e a data vêm das colunas da linha. Nada é recalculado: mudar o catálogo depois da emissão não muda o arquivo. A capa diz **"Cópia
editável da versão emitida N, código X"** (e o assunto do `.docx` também); segue sem selo e sem QR, porque o que se assina e se verifica é o PDF. O que o HTML
não guarda, a cópia não inventa: um rótulo do semáforo cortado em 72 caracteres no desenho vem cortado, e uma tabela sem linhas não imprime cabeçalho. Só o
dono; versão que não existe é 404; um HTML sem capa nem resumo é 400. Na tela, os botões do cabeçalho viram **"Baixar Word do estudo atual"** e **"Baixar PowerPoint do
estudo atual"** (os dados de hoje, com os campos do formulário) e **cada versão ganha "Word" e "PowerPoint"** na linha.

## O Eco Audit (D-172)

`POST /api/eco/exportar.{fmt}` recebe o corpo de `/api/eco/auditar`, **reexecuta** a auditoria no servidor e devolve o arquivo; o `Report` e os cinco
renderizadores são os mesmos dos outros relatórios, com o escape de cada formato (fórmula nas planilhas, marcação no HTML). Sete seções: *Resumo*, *Fases do
produto*, *Componentes*, *Componentes por fase*, *Trechos de transporte*, *Premissas de uso* e *Proveniência*.

- **Ausência escrita.** Valor ausente sai `ausente`, com a situação e a razão do cálculo (que nomeia o componente e o slug que faltou); total e pódio recusados saem
  `ausente` e `recusado` com a razão. Nunca zero, nunca célula vazia.
- **Unidades.** Energia em MJ, carbono em "kg de CO₂" (a nota do porquê está no Resumo), massas em kg, distâncias em km; a proveniência traz a unidade canônica, o valor
  e a unidade originais e o método de conversão de cada fator.
- **Proveniência por valor lido:** qualidade, fonte, licença, `is_demo` (coluna sim/não) e se o registro é próprio. Dado não cadastrado vira linha `ausente`.
- **Transporte e uso são do produto**, não repartidos por componente (D-121).
- Na tela, "Exportar ▾" no resultado; o HTML é salvo como arquivo (não aberto de um *blob*) para imprimir ou salvar em PDF.

## Catálogo

`GET /api/exports/catalogo.{csv|xlsx|html|docx|pptx}` exporta todos os materiais ativos em
unidade canônica, com uma seção de proveniência completa. Dado não cadastrado
sai como `ausente` — nunca célula vazia, que um leitor poderia confundir com
zero.

## Cartão de material para CAE (D-104)

`GET /api/exports/materiais/{id}/cae?formato=…&unidades=…` gera o cartão de
**um** material para um solver ou para o formato aberto MatML
(`app/exporters/cae/`, [D-104](DECISIONS.md)). Na tela, é o item "Cartão de
material para CAE…" do "Exportar ▾" da ficha.

O diálogo lista os onze formatos em três grupos (elástico, térmico,
elastoplástico) e escreve o que o formato escolhido exige lendo
`GET /api/exports/cae/formatos` (D-171; chave, rótulo, `plastic`, `required` e
`plastic_max_points`, do mesmo registro de onde a recusa 422 lê). Nos
`*-plastic`, pede a curva tensão–deformação do material e, com mais de uma
série, a série (`curva`, `serie`); não escolhe nenhuma, e sem curva
tensão–deformação o diálogo escreve que o material não tem e não oferece o
arquivo. A recusa 422 aparece com a frase do servidor.

| `formato` | O que sai | Exige |
|---|---|---|
| `mapdl` | Ansys MAPDL: `/UNITS`, `MP,DENS/EX/PRXY/ALPX/KXX/C` | E e ν |
| `abaqus` | Abaqus `.inp`: `*MATERIAL`, `*ELASTIC`, `*DENSITY`, `*EXPANSION`, `*CONDUCTIVITY`, `*SPECIFIC HEAT` | E e ν |
| `nastran` | Nastran `MAT1` em campo largo (E, NU, RHO, A) | E e ν |
| `lsdyna` | LS-DYNA `*MAT_ELASTIC_TITLE` (RO, E, PR) | ρ, E e ν |
| `workbench` | Ansys Workbench, XML do Engineering Data, sempre em SI (D-305) | E e ν |
| `matml` | MatML 3.1 (XML) | ao menos uma propriedade |
| `nastran-thermal` | Nastran `MAT4*` (D-112) | condutividade e calor específico |
| `lsdyna-thermal` | LS-DYNA `*MAT_THERMAL_ISOTROPIC_TITLE` (D-112) | calor específico e condutividade |
| `mapdl-plastic` | MAPDL com `TB,PLAS` MISO (D-119) | E, ν, `curva` (`serie`); até o teto de pontos do formato |
| `abaqus-plastic` | Abaqus com `*ELASTIC` e `*PLASTIC` (D-119) | E, ν, `curva` (`serie`) |
| `nastran-plastic` | Nastran `MAT1`, `MATS1` e `TABLES1` (D-119) | E, ν, `curva` (`serie`) |
| `lsdyna-plastic` | LS-DYNA `*MAT_024` e `*DEFINE_CURVE` (D-119) | ρ, E, ν, `curva` (`serie`) |
| `workbench-plastic` | Workbench com `Isotropic Hardening` multilinear (D-305) | E, ν, `curva` (`serie`) |
| `mapdl-plastic-temp`, `abaqus-plastic-temp` | todas as temperaturas da curva (D-299) | E, ν, `curva` |
| `nastran-plastic-temp` | `MATT1`, `TABLEM1` e `TABLEST`, dialeto do OptiStruct (D-305) | E, ν, `curva` |
| `lsdyna-plastic-temp` | `*MAT_106` e `*DEFINE_TABLE`; curvas cortadas na mais curta, sem cruzamento (D-305) | ρ, E, ν, `curva` |
| `workbench-plastic-temp` | Workbench, todas as temperaturas (D-305) | E, ν, `curva` |

`unidades` é o **sistema consistente** do modelo, sem padrão: `m-kg-s` (Pa),
`mm-t-s` (t/mm³, MPa) ou `in-lbf-s` (lbf·s²/in⁴, psi, °F). Não é a unidade de
leitura por propriedade do D-70 — um solver multiplica os números que recebe, e
precisa de um sistema inteiro. A conversão sai do valor canônico pelo Pint
(`units.from_canonical`); nenhum fator em literal.

Regras que não se afrouxam:

- **Ausente nunca vira 0.** Propriedade não cadastrada é omitida e o arquivo diz
  "não cadastrado" em comentário. Quando falta o mínimo do formato a resposta é
  **422** com a frase que nomeia o que falta — um campo em branco seria
  preenchido pelo padrão do solver (ν = 0,3 no MAPDL; 0 no Abaqus, no Nastran e
  no LS-DYNA), nunca pelo catálogo.
- **Faixa sai pelo ponto representativo**, e o arquivo diz isso e traz os
  limites convertidos.
- **G, K e Tm ([D-255](DECISIONS.md)).** Módulo de cisalhamento, módulo
  volumétrico e temperatura de fusão do catálogo ampliado saem no cartão quando
  cadastrados. Sem linha de G ou K e com E e ν cadastrados, eles são
  **derivados** (G = E/2(1+ν), K = E/3(1−2ν), sólido isotrópico), marcados como
  derivados, sem fonte própria e com a pior qualidade de E e ν; **ausência
  declarada nunca é sobrescrita** pela relação. Tm só cadastrada, como
  temperatura absoluta. Nenhum *deck* os põe num campo (o material isotrópico é E
  e ν): vão nos comentários, com valor e proveniência; o MatML os leva como
  `PropertyData` (o derivado com a nota "Derivado, não cadastrado").
- **Todo arquivo carrega** a fonte, a qualidade e a licença de cada valor. Não leva
  mais aviso de limitação de uso nem de fictício (D-138). Registro próprio (D-62) é declarado.
- **Escape por formato.** MatML é escapado como XML (e os caracteres que o XML
  1.0 não carrega saem); nos decks o nome nunca quebra linha, vira rótulo
  `[A-Za-z0-9_-]` de até 80 caracteres no `*MATERIAL, NAME=` do Abaqus, perde
  `$`/`*` iniciais no título do LS-DYNA e `$` nos comentários do MAPDL. Os
  comentários dos decks saem em ASCII, porque Nastran e LS-DYNA leem por
  coluna.
- **Três slugs são contrato, não seed:** `coef_poisson`,
  `coef_expansao_termica` e `calor_especifico` não existem no catálogo de
  demonstração. Até alguém que cura o catálogo criá-los (ou o bundle oficial do
  D-102 trazê-los), os quatro decks recusam todo material e só o MatML sai.
- Sempre `attachment`, com `nosniff`; o MatML não é renderizado na origem da
  API.

## A ficha técnica do material (Frente A, D-125)

`GET /api/exports/materiais/{id}.{html,csv,xlsx}?unidades=…` exporta a ficha
técnica completa e detalhada de **um** material em formato standalone HTML (para
visualização e impressão nativa em PDF via Ctrl+P), CSV ou planilha Excel (XLSX).
Na interface, é acionada pelo item "Ficha técnica completa (PDF)" no menu
"Exportar ▾" da ficha do material (`apps/web/components/CaeExportDialog.tsx`).

### As nove seções canônicas

O exportador (`ExportService.material_report`) organiza todas as informações
cadastradas do material em nove seções (no HTML/CSV) ou abas dedicadas (no XLSX),
respeitando rigorosamente o limite de **31 caracteres** por nome de aba no Excel:

1. **Identificação** — nome, categoria/classe, descrição geral, palavras-chave e metadados.
2. **Propriedades** — valores escalares, faixas e condições de medição.
3. **Proveniência propriedades** — fontes bibliográficas, método de conversão e grau de qualidade (D-24).
4. **Composição** — composição química elementar (% em massa), condições e limites.
5. **Composição atômica** — teores atômicos derivados segundo IUPAC 2021 (D-117).
6. **Designações** — normas, códigos de mercado e designações comerciais (D-105).
7. **Equivalências** — grupos de equivalência declarados por normas e literatura (D-115).
8. **Curvas características** — catálogo e parâmetros de curvas dependentes de temperatura/taxa (D-106).
9. **Processos compatíveis** — processos de fabricação compatíveis organizados por família (D-57).

### Regras de engenharia e auditoria

- **Impressão nativa e zero dependências pesadas (D-20):** o HTML é autocontido,
  sem JavaScript externo e sem carregar WeasyPrint ou Chromium no servidor. A folha de estilo
  embutida define `@media print` com margens `@page { margin: 18mm 14mm; }`,
  repetição obrigatória de cabeçalhos de tabela (`thead { display: table-header-group; }`) e
  prevenção de quebra de linhas entre páginas (`tr { break-inside: avoid; }`).
- **Segurança e isolamento:** o router serve o HTML sob política estrita de conteúdo
  `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`,
  impedindo qualquer execução de script ou carregamento externo na origem da API.
- **Preservação de unidades (D-70):** o parâmetro `?unidades=` propaga as escolhas
  do usuário na interface diretamente para o exportador, convertendo valores canônicos para
  as unidades de leitura solicitadas com indicação explícita da conversão.
- **Ausência explícita (D-24):** campos e propriedades não preenchidos são sinalizados
  com o texto `"ausente"` ou justificativa contextualizada, nunca com células vazias ou valor zero.
- **Visibilidade (D-62, D-125):** a ficha sai para todo registro que o leitor
  pode abrir — demo, próprio, do catálogo compartilhado e do catálogo oficial
  licenciado (D-102, com "Registro oficial: Sim"). Registro inexistente e
  registro de outra pessoa respondem o **mesmo** 404 escrito em pt-BR
  ("Material … não encontrado"), nunca 403.
- **Rota inexistente (D-125):** um caminho que nenhuma rota atende responde 404
  com mensagem escrita ("Endereço não encontrado na API: …"), e não o
  `{"detail": "Not Found"}` cru do Starlette. Esse era o sintoma em produção
  quando a interface (Vercel, publicada no merge) já linkava a ficha e a API
  (Fly, implantada só pelo workflow manual) ainda não tinha a rota.

## Quantos dígitos, e com que nome

Duas escolhas de renderização que o relatório compartilha com CSV, XLSX, DOCX e PPTX, porque
os cinco saem do mesmo `Report`.

**Dígitos.** Uma densidade informada como `3.9 g/cm**3` normaliza para
`3899.9999999999995 kg/m**3` — o valor exato do `double`, não um erro do
sistema. Imprimir os dezessete dígitos afirmaria uma precisão que a medida nunca
teve, que é a mesma fabricação recusada em todo o resto do projeto. Coluna de
texto sai com doze dígitos significativos (`cells.SIGNIFICANT_DIGITS`), muito
além dos dois a quatro de qualquer propriedade medida e o bastante para absorver
o resíduo da conversão. O valor guardado não muda, e `safe_number` continua
escrevendo o `float` inteiro na célula **numérica** da planilha, onde o leitor
pode fazer conta com ele.

**Nomes.** Chave é identificador, não palavra: `__index__` e `modulo_young`
nunca aparecem onde cabe um nome. O rótulo de um critério vem do índice ou da
propriedade ([D-21](DECISIONS.md)); a tabela de excluídos usa `missing_labels`,
não `missing_keys`; e a linha de proveniência de uma propriedade que o material
sequer possui busca o nome no catálogo, em vez de lê-lo no valor que está
faltando.

## Detalhes que costumam passar batido

- **BOM UTF-8 no CSV.** Sem ele o Excel no Windows abre o arquivo como Latin-1 e
  transforma "Módulo" em "MÃ³dulo". O relatório é em português, então não é
  opcional.
- **Nome de arquivo.** O cabeçalho `Content-Disposition` leva a forma ASCII
  saneada *e* a forma RFC 5987 (`filename*`), para que acentos sobrevivam onde
  houver suporte e degradem limpo onde não houver.
- **`X-Content-Type-Options: nosniff`.** Impede o navegador de reinterpretar um
  CSV como HTML, o que transformaria nomes de material em marcação.
- **Nomes de aba do Excel.** Máximo de 31 caracteres, sem `: \\ / ? * [ ]`, e
  únicos. Saneados na escrita.
- **DOCX e PPTX sem dependências em C.** Os formatos DOCX e PPTX são gerados inteiramente em Python
  puro via `python-docx` (`app/exporters/docx.py`) e `python-pptx` (`app/exporters/pptx.py`),
  permitindo edição posterior ou conversão nativa em PDF no leitor de documentos do usuário sem exigir
  dependências complexas do sistema operacional.

## Endpoints

| Método | Rota | Função |
|---|---|---|
| GET | `/api/exports/catalogo.{csv,xlsx,html,docx,pptx}` | catálogo ativo com proveniência |
| GET | `/api/exports/estudos/{id}.{csv,xlsx,html,docx,pptx}` | relatório completo de um estudo |
| GET | `/api/exports/estudos/{id}/laudo.{html,docx,pptx}` | laudo de engenharia; o HTML é a pré-visualização visual em A4 (D-241) |
| POST | `/api/exports/estudos/{id}/laudo/emitir` | emite e congela uma versão do laudo (D-241) |
| GET | `/api/exports/estudos/{id}/laudo/versoes` e `…/versoes/{n}.html` | versões emitidas; o HTML guardado, sem reprocessar |
| GET | `/api/laudos/verificar/{código}` | verificação pública de um laudo emitido (sem login) |
| POST | `/api/exports/laudos/{id}/enviar` e `…/enviar/previa` | envia ao cliente por e-mail uma versão emitida / mostra o e-mail sem enviar (D-242) |
| GET | `/api/exports/laudos/{id}/envios` | histórico de envios de uma versão emitida (D-242) |
| GET | `/api/laudos/enviados/{token}` | cópia só de leitura do laudo congelado, pelo link do e-mail (sem login, D-242); 410 se revogado ou vencido (D-243) |
| GET | `/api/laudos/enviados/{token}/pdf` | o PDF assinado atual, pelo mesmo link e as mesmas regras de validade (sem login, D-243) |
| POST | `/api/exports/laudos/{id}/pdf?nome=` | anexa o PDF assinado a uma versão emitida: corpo = o PDF, até 10 MB, só pelos bytes `%PDF-` (D-243) |
| GET | `/api/exports/laudos/{id}/pdf`, `…/pdf/versoes`, `…/pdf/{pdf_id}` | PDF atual, histórico de envios do PDF e um deles, só o dono (D-243) |
| POST | `/api/exports/envios/{id}/revogar` | revoga o link de um envio; dali em diante responde 410 (D-243) |
| GET | `/api/exports/projetos/{id}/laudo/versoes/{n}.{docx,pptx}` | o mesmo para a versão emitida de um projeto (D-305) |
| GET | `/api/exports/estudos/{id}/laudo/versoes/{n}.{docx,pptx}` | Word e PowerPoint de uma versão emitida, lidos do HTML congelado: cópia editável, sem selo (D-252) |
| POST | `/api/exports/envios/{id}/reenviar` | reenvia um envio com um clique: mesma mensagem e pessoas, link novo, mesmo limite de e-mails por hora (D-249) |
| GET | `/api/exports/materiais/{id}.{html,csv,xlsx}?unidades=` | ficha técnica detalhada do material (D-125) |
| GET | `/api/exports/materiais/{id}/cae?formato=&unidades=` | cartão de material para CAE (D-104) |
| POST | `/api/eco/exportar.{csv,xlsx,html,docx,pptx}` | auditoria ambiental de um briefing (corpo de `/api/eco/auditar`), por componente e por trecho (D-172) |
| GET | `/api/exports/catalogo/releases/{base}/diff/{alvo}.{csv,xlsx}?tipo=&classe=&universo=&pagina=&por_pagina=` | mudanças entre versões do catálogo oficial (D-108); paginado por `pagina`/`por_pagina` (D-162) |

O `html` é o único servido `inline`; os outros formatos — o cartão CAE incluído — baixam. O laudo aceita
os campos declarados da D-241 (`?responsavel=`, `?titulo=`, `?massa=`…) — texto livre, escapado, opcional. O diff entre versões sai inteiro por padrão;
com `?pagina=` e/ou `?por_pagina=` (1–5000, padrão 1000) o arquivo traz **uma página dos
registros** e só as alterações de campo desses registros. O título ganha "(página N de M)" e o
resumo diz "Página N de M: registros a a b de T"; os totais do resumo seguem os das duas versões
inteiras. Página fora do resultado ou tamanho fora da faixa é 400 escrito, e a recusa de comparar
versões de catálogos diferentes (fictício com real) vale antes de qualquer página. A tela segue
com o teto de 200 por página.
| GET | `/api/exports/materiais/{id}/curvas/{curva}.{csv,xlsx}?unidade_x=&unidade_y=&unidade_parametro=` | pontos de uma curva na unidade de leitura escolhida (D-106, TM4-e) |

O `html` é o único servido `inline`; os outros formatos — o cartão CAE incluído — baixam. A exportação de curva lê o parâmetro da
família na unidade de `?unidade_parametro=` (a mesma da tela: convenção da grandeza se omitida;
400 escrito para unidade que a grandeza não admite e para curva sem família); o cabeçalho
`Parâmetro (unidade)` nomeia a unidade lida e as colunas "original" seguem como a fonte escreveu.

## Ainda fora desta fatia

Autenticação por projeto (A5), auditoria (M2), os testes end-to-end de
interface (A4 — Playwright cobrindo importar → selecionar → visualizar →
exportar, `apps/web/e2e/`, check obrigatório de CI em `ci.yml`), a exportação
nativa em DOCX (P4 restante), a exportação nativa em PPTX (B2) e o cartão para
CAE (TM5, D-104) já foram entregues; ver "Débitos já quitados" no `TODO.md`.
Do cartão CAE ficaram de fora a família de temperaturas num cartão só
(TM5-b1), o XML do Engineering Data do Workbench (TM5-c) e a validação num
solver (TM5-e); a curva plástica (D-119) e os cartões térmicos (D-112) saíram,
e o diálogo os oferece desde o D-171.
