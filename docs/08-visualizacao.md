# Visualização (Fase 5)

Mapas de propriedades no estilo Ashby e comparação multicritério. A regra que
organiza toda a fase é simples: **o servidor decide, o cliente desenha.**
Inclinações, extremos de linhas de índice, envelopes de classe, conversões de
unidade e escores normalizados são calculados no backend, em unidades canônicas;
o frontend recebe coordenadas prontas e apenas as traça.

## Por que o cálculo geométrico fica no backend

Uma linha de índice é um resultado numérico, não um enfeite. Se o frontend
"chutasse" a inclinação de `E^(1/2)/ρ` como 2, o número deixaria de ser
rastreável, não teria teste e divergiria silenciosamente da expressão caso ela
mudasse. Aqui a inclinação é **derivada da própria expressão**
(`app/calculations/powerlaw.py`) e testada. Ver
[`adr/0004-geometria-de-graficos-no-backend.md`](adr/0004-geometria-de-graficos-no-backend.md).

## Mapa de propriedades (`POST /api/charts/property-map`)

```mermaid
flowchart LR
  A[Materiais ativos, sem os cristais calculados: D-309] --> B{Tem valor nos dois eixos?}
  B -- não --> X[excluded + motivo]
  B -- sim --> C{Escala log e valor ≤ 0?}
  C -- sim --> X
  C -- não --> D[Ponto em unidade canônica]
  D --> E[Envelope convexo por classe]
  D --> F[Índice por material]
  F --> G[Linha de índice: inclinação + extremos]
```

### Pontos

Cada ponto carrega, além de `x`/`y` (valor representativo em unidade canônica):

- **Limites do intervalo** (`x_min`/`x_max`, `y_min`/`y_max`) **convertidos para
  a unidade canônica**. Os intervalos são gravados na unidade *original*; plotar
  40–60 MPa num eixo em Pa sem converter colocaria a barra de erro a nove ordens
  de grandeza do ponto. A conversão usa `to_canonical` (valor absoluto).
- **Incerteza** convertida como **diferença**, não como valor absoluto:
  `to_canonical_delta` converte as duas pontas e subtrai, de modo que ±5 °C
  continua ±5 K em vez de virar ±278 K.
- **Qualidade do dado** de cada eixo, exibida no tooltip.
- **Valor do índice** e, quando indefinido, o motivo.

### Exclusões

Nenhum material some em silêncio. Quem não pode ser plotado volta em `excluded`
com o motivo — "Sem valor para: Condutividade térmica." ou "Valor não positivo:
indefinido em escala logarítmica." — e a interface lista todos abaixo do gráfico.
O cabeçalho mostra sempre `plotados de considerados`.

### Envelopes por classe

O envelope é o **fecho convexo** dos materiais daquela classe
(`app/domain/geometry.py`, monotone chain). É a envoltória honesta de um conjunto
finito: não afirma nada sobre regiões onde não há dado cadastrado.

O fecho é calculado **no espaço exibido**. Num mapa log-log os pontos são
transformados por `log10`, o fecho é calculado ali e os vértices voltam por
`10^v` — porque o fecho convexo dos logaritmos não é o logaritmo do fecho
convexo. Casos degenerados são devolvidos como são: uma classe com um material
vira um vértice; com dois, um segmento.

### Linha de índice

Um índice `M = C · X^a · Y^b` tem, em escala log-log, contorno reto:

```
log M = log C + a·log X + b·log Y   ⟹   inclinação = −a/b
```

`app/calculations/powerlaw.py` reescreve a expressão já validada como um
**monômio** (coeficiente + um expoente por variável), percorrendo o mesmo AST
whitelisted usado pelo avaliador. Daí saem `a`, `b` e `C`.

| Índice | Eixos (y × x) | Inclinação |
|---|---|---|
| `E / ρ` | E × ρ | 1 |
| `sqrt(E) / ρ` | E × ρ | 2 |
| `cbrt(E) / ρ` | E × ρ | 3 |
| `σ / ρ` | σ × ρ | 1 |

A linha **não** é traçada — e o motivo é dito — quando:

- a expressão não é um monômio (`E + ρ`, `abs(E)`, expoente variável): não existe
  contorno reto;
- o índice depende de uma terceira propriedade: o contorno dependeria de um eixo
  invisível;
- o índice não depende de nenhum dos dois eixos, ou é identicamente nulo.

Nesses casos os **valores** do índice continuam sendo devolvidos por material —
só a reta é omitida.

Quando o índice não depende do eixo Y, o contorno é uma **reta vertical**
(`orientation: "vertical"`); quando não depende do eixo X, é horizontal
(inclinação 0), que o mesmo caso oblíquo já cobre.

#### Níveis

Um nível é um valor de `M`. Pode vir de um número informado ou, mais útil, do
**índice de um material escolhido** — a reta passa então exatamente por ele, que
é justamente a leitura de Ashby: deslocar uma reta de inclinação conhecida até
isolar os candidatos superiores. Para cada nível o backend devolve os dois
extremos do segmento e `superior_material_ids`, os materiais no lado favorável
segundo o objetivo (`maximize` → `M ≥ nível`; `minimize` → `M ≤ nível`).

Retas de índice vivem no quadrante positivo (uma lei de potência com expoente
fracionário não tem ramo real fora dele), então o segmento é traçado sobre a
faixa positiva dos pontos plotados.

## Comparação (`POST /api/charts/compare`)

Uma matriz (materiais × propriedades) que alimenta cinco leituras da mesma
verdade: tabela, barras, radar, coordenadas paralelas e heatmap.

- A normalização reutiliza `normalize_column` de `app/domain/ranking.py` — a
  mesma função do ranking, para que uma barra no comparador e um escore no
  ranking não possam divergir. Direção vem de `better_direction`.
- Propriedades **sem direção preferida** (`NEUTRAL`) são normalizadas por
  posição relativa, e isso é dito numa observação: a escala indica posição, não
  mérito.
- **Célula ausente permanece ausente.** `value` e `normalized` são `null`, e
  cada gráfico a representa como lacuna: o heatmap deixa o quadrado vazio
  (`hoverongaps: false`), as coordenadas paralelas quebram a linha
  (`connectgaps: false`) e o radar **omite o material inteiro**, listando quem
  ficou de fora. Um zero ali equivaleria a afirmar "é o pior", que é uma
  invenção.
- Cada célula carrega a proveniência completa: valor original, unidade original,
  método de conversão, incerteza, faixa, qualidade e fonte.
- A ordem pedida é preservada — ela pode carregar significado (um ranking).

### Coordenadas paralelas sem `parcoords`

O traçado `parcoords` do Plotly não sabe expressar uma coordenada ausente:
seria preciso inventar um valor. A visualização é feita como gráfico de linhas
sobre um eixo categórico com `connectgaps: false`, onde a falta simplesmente
interrompe a linha.

## Exportação de imagens

Botões **PNG** e **SVG** em cada gráfico, via `Plotly.toImage` sobre a instância
que o `react-plotly.js` já carregou (sem segunda cópia da biblioteca no bundle).
PNG sai em 2× para leitura impressa; SVG é vetorial e é a escolha certa para a
monografia. O nome do arquivo descreve a figura
(`mapa-modulo-de-young-densidade-log.svg`).

## Um eixo que é um índice (Fase 9, [D-40](DECISIONS.md))

Um eixo do mapa deixou de precisar ser uma propriedade cadastrada: ele pode ser
um **índice de desempenho** — do catálogo, pelo slug, ou uma expressão
personalizada avaliada pelo mesmo interpretador sem `eval`. É o que permite ler
"índice × custo" em vez de só "módulo × densidade".

Duas consequências que não são detalhe de implementação:

- **A linha de índice sobreposta e o eixo-índice são mutuamente exclusivos**,
  por desenho. Um contorno de índice constante sobre um eixo que já *é* aquele
  índice seria uma reta trivial se dizendo informativa — a interface impede a
  combinação em vez de desenhá-la.
- **Um material sem valor para alguma variável da expressão não vira ponto**,
  entra em `excluded` com o motivo escrito. É a mesma regra de dado ausente do
  resto do sistema: a lacuna é nomeada, nunca preenchida.

## O painel de indicadores (Fase 9, [D-39](DECISIONS.md); ampliado no [D-193](DECISIONS.md))

`/app/painel` nasceu respondendo "quanto do catálogo está preenchido, e com que
qualidade" em cinco figuras: cobertura geral, composição por tipo de evidência,
cobertura por classe, ranking de lacunas e distribuição por propriedade com
**box-plot**. Desde o D-193 essas figuras são só uma parte: o Painel tem **cinco
abas** (Visão geral, Propriedades, Processos, Qualidade e Minha atividade) sobre
filtros globais de classe, subclasse, nível e demonstração, que vivem na URL.
Acrescentou treemap de composição, histograma, ranking por propriedade ou índice,
correlação de Spearman, processos por família, qualidade por fonte, atividade
própria e CSV por aba; clicar numa marca leva ao catálogo, ao mapa ou ao
comparador. Os endpoints estão na tabela mais abaixo; a regra é a mesma — toda
agregação é do backend.

Desde o [D-250](DECISIONS.md): o filtro de subclasse aceita **várias** ao mesmo
tempo (`?subclasse=A&subclasse=B`, lidas como "qualquer uma"); a aba Propriedades
põe, abaixo da matriz do catálogo, **uma matriz de correlação por classe** lado
a lado (pequenos múltiplos com as mesmas propriedades, pelo mesmo
`app/calculations/correlation_matrix.py`; classe pequena fica sem ρ, nunca 0); e
a Visão geral ganhou o bloco **"Catálogo por versão"**, uma coluna por release
importada com os valores com número e as ausências declaradas empilhados, lidos
de `catalog_release_count` — as contagens que a própria importação guarda (e que
a migração `e62aba5c6884` preencheu para as releases anteriores). Só o filtro de
demonstração vale nesse bloco: as contagens são da release inteira.

Quartis, medianas, extremos e percentuais são computados no backend
(`app/calculations/statistics.py`), como manda o [ADR 0004](adr/0004-geometria-de-graficos-no-backend.md)
— um quartil é cálculo, e um quartil calculado no navegador poderia discordar do
que a exportação diz. E as **duas paletas não se confundem**: a ordinal de
qualidade do dado (medido → importado → estimado → ausente) não é a categórica
de classes (Okabe–Ito), porque uma responde a confiança e a outra a identidade.

Uma classe sem nenhum valor registrado para a propriedade escolhida é
**nomeada em texto**, não desenhada como caixa de altura zero.

## Curvas do material (D-106, TM4)

A seção **Curvas** da ficha (`MaterialCurves` + `CurveChart`) desenha as curvas
cadastradas de um material — tensão–deformação, dependência de temperatura ou de
taxa, fadiga (S–N) e fluência — como SVG próprio, sem Plotly. Regras:

- **A geometria é do backend** (ADR 0004): `GET /api/materials/{id}/curvas/{curva}`
  devolve as polilinhas e a faixa (polígono fechado) já na unidade de leitura,
  o domínio de cada eixo e a escala. O cliente só mapeia dado para pixel
  (`makeScale`) e põe os *ticks* (`figureKit`). Nada é interpolado; um ponto ≤ 0
  num eixo log sai da figura, fica na tabela marcado e uma nota diz quantos.
- **Unidade e escala** são escolha do leitor, vivem na URL
  (`?curva=&curva_x=&curva_y=&curva_escala=`) e só oferecem o que a API lista
  (`accepted_units`, `available_scales`); a recusa (400) aparece em português
  com as admitidas. Trocar de curva zera a escolha. O valor lido pelo leitor de
  valor vai junto (`curva_valor`, com ponto decimal, e `curva_valor_un`): o link
  reabre a leitura feita; valor que não é número ou unidade que o eixo não aceita
  são ditos sob o campo, nada é lido e eles saem do endereço (D-175).
- **Cada série se distingue por cor, traço e marcador** (assento da paleta,
  D-28), para ler em impressão cinza e por quem tem daltonismo; a legenda alterna
  séries. O resumo vem do `ChartTooltip`.
- **Tabela de pontos** (botão "Tabela", D-31) com os valores de leitura, a faixa
  ("Sem faixa declarada" quando a fonte não deu, nunca vazio nem 0) e o que a
  fonte escreveu. Sem curva: "Nenhuma curva cadastrada", com a contagem por tipo.
- **Exportar ▾**: PNG e SVG da figura mais os pontos em CSV e XLSX
  (`/api/exports/materiais/{id}/curvas/{curva}.{csv|xlsx}`), com aviso de
  limitação e proveniência. Curva fictícia leva a marca de demonstração.

## Mudanças entre releases (D-108, TM7)

A página `/app/catalogo/releases` (`ReleaseChanges` + `ReleaseRecordDetail`,
ligada ao catálogo por um link discreto, não ao menu lateral) mostra o que mudou
de uma release do catálogo oficial para outra. É uma leitura de manutenção, não
uma figura: tabela, sem gráfico. Regras:

- **Nenhum cálculo no cliente** (ADR 0004). O backend casa os registros pela
  identidade externa, compara no canônico e converte cada número; a tela
  escolhe, imprime em pt-BR (D-30) e escreve a ausência. `lib/releaseDiff.ts`
  só escolhe quais releases se comparam (mesma linha, ambas reais ou ambas
  fictícias) e monta a frase de cada mudança.
- **Tudo na URL:** `?base=&alvo=&tipo=&classe=&pagina=&tabela=&registro=`. O
  registro aberto é endereçado por (tabela externa, id externo), nunca pelo
  nome; se não está na página, a tela o busca em `…/diff/…/registro`. Sem
  `base`/`alvo`, abre a release mais recente contra a anterior (real antes de
  fictícia). Menos de duas releases comparáveis: mensagem em português, sem
  tela vazia.
- **Resumo** com a contagem dos quatro tipos (novo, alterado, desativado,
  inalterado — zero incluído) e a regra do casamento por extenso; filtros por
  situação e classe; lista paginada pela contagem de páginas do backend.
- **Detalhe campo a campo:** campo, natureza, antes e depois, na unidade de
  leitura, com "Fonte: …" quando a fonte escreveu em outra unidade. A natureza
  "**só a escrita da fonte**" (mesmo valor físico) tem etiqueta própria, contorno
  tracejado e linha esmaecida, para nunca ser lida como mudança de valor — nem
  escondida. **Dado que apareceu ou sumiu é escrito por extenso** ("declarado
  ausente pela fonte", "não cadastrado nesta release") e numa frase ("Passou de
  declarado ausente pela fonte para 0,25 W/(m·K)."); nunca `0`, `—` ou célula
  vazia (D-24). A tabela de mudanças é a alternativa textual.
- **Estados** de carregamento, erro (com a recusa do backend em português e um
  caminho de volta) e vazio. **Exportar ▾** com CSV e XLSX, que levam os filtros
  e não a página. Release fictícia leva o aviso de demonstração.

## Endpoints

| Método | Rota | Função |
|---|---|---|
| POST | `/api/charts/property-map` | pontos, envelopes, exclusões e linha de índice |
| POST | `/api/charts/index-line` | a linha de índice móvel: segmento, alça, lados e passos do controle (D-213) |
| GET | `/api/charts/presets` | os mapas clássicos de Ashby como dados: eixos, escala e índice (D-213) |
| POST | `/api/charts/compare` | matriz normalizada para as cinco visualizações |
| GET | `/api/dashboard/overview` | cobertura geral, por classe e por propriedade |
| GET | `/api/dashboard/distribution/{property_slug}` | quartis por classe para uma propriedade |
| GET | `/api/dashboard/composition` | materiais por classe e subclasse, com o treemap já disposto (D-193) |
| GET | `/api/dashboard/processes` | processos por família, materiais por processo e alcance por classe (D-193) |
| GET | `/api/dashboard/sources` | procedência (medido/importado/estimado/ausente) por fonte (D-193) |
| GET | `/api/dashboard/property/{property_slug}` | histograma (Freedman–Diaconis, log quando cabe), resumo e lacunas (D-193) |
| GET | `/api/dashboard/top` | os N melhores/piores por propriedade ou índice de desempenho (D-193) |
| GET | `/api/dashboard/correlation` | matriz de ρ de Spearman, pares completos, nulo abaixo de 5 pares (D-193) |
| GET | `/api/dashboard/correlation/by-class` | a mesma matriz, uma por classe (pequenos múltiplos, até 12 classes) (D-250) |
| GET | `/api/dashboard/releases` | o que cada release do catálogo trouxe, em ordem de importação, com a variação desde a anterior da mesma linha (D-250) |
| GET | `/api/dashboard/activity` | estudos, gráficos, cadernos, auditoria e uso de IA **do próprio leitor** (D-193) |
| GET | `/api/dashboard/export.csv` | as tabelas de uma aba do painel em CSV, com os filtros (D-193) |
| GET | `/api/materials/{id}/curvas` | curvas do material e contagem por tipo (D-106) |
| GET | `/api/materials/{id}/curvas/{curva}` | uma curva pronta para desenhar, na unidade de leitura |
| GET | `/api/catalogo/releases` | releases do catálogo oficial, por linha, com a anterior (D-108) |
| GET | `/api/catalogo/releases/{base}/diff/{alvo}` | o que mudou: contagens, filtros, página e mudanças por campo |
| GET | `/api/catalogo/releases/{base}/diff/{alvo}/registro` | um registro do diff pela identidade externa |

Os dois primeiros são POST porque a entrada é estruturada (par de eixos, filtro
de classes, conjuntos de materiais, expressão do índice e níveis) e não caberia
legivelmente numa query string. Os dois do painel são GET porque a entrada é um
slug ou nada.

## Interface

- **`/mapas`** — eixos, escala linear/log, filtro por classe, envelopes, barras
  de erro/intervalos, rótulos, linha de índice com nível por material, linha
  móvel, mapas clássicos, seleção por caixa, laço ou teclado, e exportação
  (também "para relatório"). Aceita `?materiais=1,2,3&destaque=1` para receber
  os candidatos de uma seleção; o resto do mapa vai e volta pelo endereço
  (`estado`, `sel`, `caixa`, `linha`, D-213).
- **`/comparar`** — seleção de materiais sem teto prático (D-187) e até 20 propriedades, alternância
  entre as cinco visualizações e escolha da normalização. Aceita
  `?materiais=1,2,3`, `?visao=` e `?diferencas=1` (D-214). Sem material, explica o que fazer e oferece favoritos e
  vistos recentemente; a tabela marca o melhor de cada propriedade (`best_material_ids`, do backend) e tem "Só diferenças".
- A tela de **Resultados** da seleção leva para as duas, preservando os
  candidatos e destacando o 1º colocado.

## Limites conhecidos

- Envelopes são fechos convexos, não elipses ajustadas; com poucos materiais por
  classe a forma é literal, e é isso que se quer numa base pequena.
- O radar exige materiais completos nas propriedades escolhidas.
- Comparação limitada a 12 × 12 (constantes em `app/schemas/charts.py`); acima
  disso a figura deixa de ser legível antes de ficar cara.
- Exportação de **dados** (CSV/XLSX/PDF) é da Fase 7; aqui só imagens.

## Comparador: limiar de destaque e propriedades computadas (D-128)

O comparador destaca, por escrito e com selo, as propriedades cuja dispersão
`(máx − mín) ÷ maior valor em módulo` passa do limiar escolhido (`?limiar=`,
0 < x ≤ 1000; inválido é descartado, nunca consertado) e mostra, numa seção
própria, índices do catálogo avaliados pelo backend em unidade canônica
composta. Tudo é calculado no backend; ausência vira texto com o motivo.

**Índice digitado e coluna calculada (D-153).** O campo "Expressão" aceita uma
expressão livre; ela passa pelo validador da Seleção (`POST /api/selection/index`)
antes de entrar, e a recusa aparece escrita sob o campo sem derrubar a tabela.
Toda coluna calculada leva o selo "Calculada" com ícone, a nota do que é
calculado, os insumos e, no backend, a própria dispersão e o selo de limiar —
só quando a expressão não soma nem subtrai e os insumos têm zero verdadeiro;
senão a ausência é escrita (`escala_sem_zero`).

O endereço do comparador é o link (D-163, D-174): `materiais`, `referencia`,
`limiar`, `calculadas`, `indice` (repetido), `propriedades` (slugs, na ordem da
tela) e `normalizacao` (só quando não é a padrão, `minmax`) são escritos a cada
mudança, e "Copiar link" entrega o conjunto. Uma expressão que chega no link passa
pelo mesmo validador antes de entrar; a recusada sai com a mensagem do servidor.
Propriedade que o catálogo não tem mais, pedaço sem forma de slug, excesso sobre
as 20 propriedades e normalização desconhecida são ditos no aviso "O que o link
trazia e ficou de fora" e saem do pedido e do endereço; a tabela espera o catálogo
de propriedades antes de pedir ao servidor.

## Comparar: o melhor, só diferenças e o radar com muitos (D-214)

`POST /api/charts/compare` devolve, por propriedade, `best_material_ids` (quem tem o melhor valor pela direção declarada,
empates incluídos; vazio para neutra, para menos de dois valores e para todos iguais) e `all_equal`. A tabela só marca e só
esconde; nenhuma comparação de "maior ou menor" acontece no componente. "Só diferenças" esconde as colunas com `all_equal` ou
sem valor em nenhum material e escreve quais; o link leva `visao` e `diferencas`. Acima de 12 materiais completos o radar
não desenha de entrada (`RADAR_READABLE_UP_TO`): sugere paralelas, heatmap ou tabela e oferece "Desenhar o radar mesmo
assim", sem cortar a seleção (D-187). As quatro figuras vivem em `components/charts/figures/`; `ComparisonFigures.tsx` só as
reexporta.

## Mapas: seleção, linha móvel, mapas clássicos e figura para relatório (D-213)

A página se divide em `AxesPanel` (universo, nível, mapas clássicos, eixos),
`CustomizePanel` (sempre aberto a partir de 840 px; recolhível abaixo disso),
`SelectionPanel`, `AshbyMap` e `PointList`. Tudo o que o leitor muda fica na
URL (`app/app/mapas/mapUrl.ts`, sobre o `useUrlState` do D-212).

- **Seleção.** Caixa, laço e a lista de pontos dão o mesmo conjunto de
  registros. O laço é o teste de pertinência do Plotly (os pontos que o evento
  devolve). "Comparar" leva os ids; "Mostrar só estes no mapa" restringe pelo
  `?materiais=`; "Abrir na Seleção" vale só para a caixa, que vira estágio de
  gráfico convertido para a canônica pelo backend (D-81).
- **Linha móvel (`POST /api/charts/index-line`).** Entrada: os eixos e filtros
  do mapa, o índice e *um* de `level` (M) ou `through` (ponto do mapa em
  unidades de leitura); sem nenhum, a linha nasce no índice mediano. Saída: o
  segmento em unidades de leitura, a alça (meio do segmento na escala do
  mapa), `better_ids`/`worse_ids`/`undefined_ids` e os `steps` do controle
  (geométricos entre o menor e o maior índice definido). O ponto vira M por
  `IndexLine.level_at` depois de voltar à canônica pela mesma regra do
  desenho. O cliente só lê o ponteiro em coordenadas de dado (`p2d` do eixo do
  Plotly, `components/charts/plotlyPointer.ts`).
- **Mapas clássicos (`GET /api/charts/presets`).** `domain/map_presets.py`:
  E × ρ, σy × ρ, E × σy, E × Cv, λ × α e KIc × σy, cada um com o índice de
  Ashby correspondente, e desde a D-271 placa por resistência, G × ρ, vazar antes de romper (KIc²/σy), λ × σy
  (trocador) e λ × a (isolamento), todos com o slug do índice do catálogo. Só eixos, escala e índice; o que o catálogo não define
  aparece desabilitado, com as propriedades que faltam.
- **Pontos pelo teclado.** `PointList` é uma tabela dos pontos visíveis com
  uma só parada de Tab: setas, Home/End e Page Up/Down andam, Espaço marca, e
  o ponto em foco ganha um anel no mapa e é anunciado com as duas coordenadas.
- **Figura para relatório.** No Exportar: o Plotly redesenha em 1200 × 800, o
  PNG sai em 3× e a descrição do cartão (cobertura) e o guia do índice entram
  sob o título (`REPORT_FIGURE` em `lib/figureExport.ts`).
