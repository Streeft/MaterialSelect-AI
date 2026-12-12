# Agente de conversa e uso sem atrito no MaterialSelect AI

*   **Author:** Francisco de Almeida Lemos
*   **Status:** Proposed
*   **Date:** 2026-12-08

--------------------------------------------------------------------------------

## Overview

O MaterialSelect AI apoia a seleção de materiais pelo método de Ashby. O TCC foi
entregue e o teste de usabilidade mostrou que as pessoas entendem o resultado,
mas têm dificuldade para operar a ferramenta.

Este desenho muda a forma de usar o aplicativo, sem trocar o motor de cálculo.
A referência é o Databricks: o usuário escreve o que precisa, o sistema monta e
executa a consulta sobre uma base de dados, e a resposta chega com tabela,
gráfico e os passos usados, abertos para conferência.

Este desenho cobre a fase 1, que termina num teste com alunos da UFRGS: um
agente de conversa presente em todas as telas, na forma de uma bolinha
flutuante que o usuário arrasta e abre. O agente usa os serviços de IA que já
existem (`/ai/plan` e `/ai/suggest`): o modelo interpreta o pedido, e o motor
de cálculo do servidor executa a seleção, calcula e desenha.
Junto entram o selo de dado de demonstração na tela, as correções dos problemas
medidos no teste do TCC, o registro dos pedidos que o agente não entendeu, para
o autor melhorar o agente, e a ampliação do que o agente resolve sem modelo de
IA.

A fase 2 (menos texto na tela, com as explicações atrás de um ícone "i", e um
funil de seleção animado) ganha um desenho próprio, escrito depois do teste da
fase 1, com o resultado desse teste em mãos. O modo aula também fica para
depois (Future Improvements).

A base de dados deste desenho é o catálogo atual, como está hoje. Os valores
dele são de demonstração e continuam marcados como tal.

## Glossário

| Termo | Significado neste desenho |
| :-- | :-- |
| Estudo | Uma seleção de materiais salva ou aberta na tela de Seleção: função, restrições, objetivo, índice e resultado. |
| Plano | O pedido estruturado que o agente monta a partir do texto (componentes, limites, índice). O servidor confere o plano e o executa como um estudo. |
| Caso de carga | Um caso padrão de Ashby já calculado pelo servidor (`load_cases.py`), por exemplo viga leve e rígida. Cada um tem derivação, fonte e um índice. |
| Índice de desempenho | A combinação de propriedades que ordena os materiais para um caso de carga, por exemplo (E^(1/2))/ρ para a viga leve e rígida. |
| Formulação | A ligação entre palavras do enunciado e um caso de carga (`study_templates.py`). É o que a interpretação por regras usa. |
| Interpretação por regras | O caminho sem modelo de IA: liga o texto a uma formulação por palavras e monta o plano. No código, `rule_plan.py`. No agente, é a primeira tentativa de todo texto digitado (seção 3). |
| Origem de um limite | De onde veio o número de uma restrição (D-224): `usuario` (escrito no pedido), `cenario` (tabela curada de situações de uso, com fonte) ou `sugestao_ia` (sugerido pelo modelo, só aplicado depois de confirmado). |
| Rota de plano, rota de sugestão | Os dois destinos de um pedido ao agente. Texto digitado vai sempre para o plano e monta um estudo novo; o clique em "Sugerir para esta tela" vai para a sugestão de ações sobre a tela aberta. |
| Bandeja | A faixa que leva materiais de uma ferramenta para outra (D-258, D-259). |
| SUS | System Usability Scale: questionário de dez itens com nota de 0 a 100; 68 a 70 é a referência usual de "aceitável". |

## The Problem

O teste de usabilidade do TCC teve sete participantes (quatro professores,
dois pós-graduandos e um profissional que leciona), nenhum de graduação.
A nota SUS foi 63,6, abaixo
da referência de 70. Os números por trás dela:

| Medida | Resultado |
| :-- | :-- |
| Clareza do resultado (por que o primeiro colocado venceu) | média 4,57 em 5 |
| Notas de operação da interface | 2,86 a 3,71 em 5 |
| Traçar a linha de índice no mapa | 4 não concluíram, 2 com dificuldade |
| Saber de que lado da linha ficam os melhores | 2 de 7 |
| Exportar relatório ou laudo | 2 não concluíram, 3 com dificuldade |
| Perceber pela ferramenta que o dado é fictício | 3 de 7 |
| Utilidade das mensagens de erro | média 2,86 em 5 |

Os participantes pediram, com as próprias palavras: não redigitar dados entre
uma seção e outra; um tutorial curto e opcional; achar onde se exporta o laudo;
voltar à ficha do material a partir do resultado; buscar um material por nome
na tela de mapas; e mais contexto no botão "Sugestão da IA".

Três causas aparecem nesses dados:

1.  **O usuário precisa saber qual ferramenta usar e levar os dados de uma para
    a outra.** O aplicativo tem 20 destinos no menu. Selecionar, dimensionar,
    comparar e exportar são telas separadas, e o que foi digitado numa não
    acompanha o usuário até a outra.
2.  **A ajuda de IA está espalhada e sem contexto.** Hoje há a caixa do Início,
    um painel de sugestão em algumas telas, a explicação do resultado e a
    conversa dos Cadernos. Cada uma funciona de um jeito.
3.  **O estado do dado não aparece.** O catálogo é de demonstração e o
    aplicativo guarda essa marca, mas quase nenhuma tela a mostra.

Há uma quarta causa, que não é de interface. **Sem modelo de IA, o aplicativo
reconhece pouco.** A IA usa só a cota gratuita, e uma turma inteira divide o
limite diário de um único projeto do Google. Quando a cota acaba, o agente cai num plano
por regras que conhece 4 formulações de problema, das quais 2 chegam a um
índice de desempenho. O servidor já sabe resolver 10 casos de carga, mas o
plano por regras não os alcança. Um aluno que pergunta sobre um eixo ou um
vaso de pressão recebe critérios soltos e nenhum índice, que é a parte que a
disciplina avalia.

Limite da evidência: são sete pessoas, nenhuma de graduação, e a interface mudou
durante a coleta. Nenhum participante pediu um chat, menos texto ou um funil
animado. Esses três itens vêm da visão do autor para o produto, não do teste.
Por isso o chat entra aqui junto com as correções medidas e termina num teste
com alunos, e os outros dois esperam o resultado desse teste.

## Goals

*   **G1. Um ponto de entrada para a IA presente em todas as telas.** O agente
    em bolinha flutuante recebe o pedido em texto e devolve o estudo
    executado, com ranking, gráfico e as quatro etapas do método (função,
    restrições, objetivo, índice) abertas e editáveis. Ele substitui o painel
    de sugestão (`AISuggestPanel`) das 17 páginas que o usam. Continuam onde
    estão: a caixa do Início, que passa a abrir a bolinha; o `AIAssistPanel`
    da etapa de função da Seleção; a explicação do resultado; e a conversa dos
    Cadernos.
*   **G2. O agente funciona sem modelo.** Com a cota esgotada ou a IA desligada,
    o agente continua respondendo por perguntas de exemplo, ajustes prontos e
    plano por regras, e diz ao usuário que está nesse modo. As regras são
    também a primeira tentativa de todo texto digitado; o modelo só entra
    quando elas não resolvem (seção 3).
*   **G3. O plano por regras chega ao índice certo nos casos clássicos.** Os 10
    casos de carga que o servidor já resolve ficam alcançáveis pelo texto do
    enunciado. Depois entram os índices que faltam: placa por resistência,
    mola, vaso de pressão, térmicos e eixo em torção.
*   **G4. O dado de demonstração fica visível na tela.** O resultado da
    seleção, a ficha do material, os mapas e toda resposta do agente mostram o
    selo "dado de demonstração" quando o que está na tela usa dado marcado com
    `is_demo`. Os arquivos exportados não mudam.
*   **G5. Os problemas medidos no teste são corrigidos:** linha de índice no
    mapa, caminho para exportar o laudo, mensagens de erro, volta do resultado
    para a ficha, busca de material por nome nos mapas e reaproveitamento dos
    dados entre ferramentas.
*   **G6. O autor consegue melhorar o agente com o uso real.** O servidor
    guarda, sem identificar o aluno, os pedidos que o agente não entendeu. O
    autor os exporta em CSV por um workflow, agrupa pelo texto normalizado
    numa planilha e os transforma em novas regras.
*   **G7. O teste com alunos mede conclusão e aprendizado por tarefa.** Mesmas
    tarefas do teste do TCC (T1 a T6 de `docs/11-usabilidade.md`; a T7 era
    opcional), mais uma tarefa nova de linha de índice, com anotação
    de por onde o aluno entrou, se concluiu e em quanto tempo.

**Critérios de sucesso**

| Medida | Teste do TCC | Alvo no teste com alunos |
| :-- | :-- | :-- |
| Conclusão das tarefas | 76 % | ≥ 85 % no total, e nenhuma tarefa abaixo de 70 % |
| Linha de índice concluída sem dificuldade (tarefa nova) | sem tarefa própria; 2 de 7 souberam de que lado da linha ficam os melhores | ≥ 2/3 dos alunos |
| Perceber que o dado é de demonstração | 3 de 7 | ≥ 90 % dos alunos |
| Notas de operação (O1 a O5, escala de 1 a 5) | médias de 2,86 a 3,71 | média de cada item ≥ 4,0 |
| Notas de clareza do resultado (C1 a C5, escala de 1 a 5) | médias de 4,14 a 4,57 | nenhum item com média abaixo de 4,14 |

Os números da coluna "Teste do TCC" vêm da Seção 5.4 e da Tabela 10 da
monografia (decisão do autor em 08/12/2026). A conclusão de 76 % conta as
tarefas T1 a T6 de `docs/11-usabilidade.md` (32 de 42 tentativas); a T7 era
opcional e fica fora da conta. O TCC não tinha tarefa de linha de índice: a
linha correspondente compara a tarefa nova com a pergunta sobre o lado dos
melhores materiais, que é a evidência mais próxima.

Limiares decididos pelo autor em 08/12/2026. Com uma turma pequena, um aluno
muda vários pontos percentuais; o relatório do teste dá o número absoluto ao
lado de cada porcentagem.

O SUS é registrado, mas não serve de prova de causa: o teste do TCC foi
respondido principalmente por professores e este desenho junta várias
mudanças.

**Ordem de corte**, se a data do teste apertar. Sai primeiro o que está mais
abaixo:

1.  Selo de dado de demonstração e correções do teste (G4, G5).
2.  Agente em bolinha com regras primeiro e casos de carga ligados ao
    enunciado (G1, G2, primeira parte de G3). Entram ou saem juntos: com
    regras primeiro, a bolinha sem os casos de carga reconhece só as 4
    formulações de hoje e manda o resto ao modelo, o que a cota do projeto
    não cobre (decisão do autor em 08/12/2026).
3.  Registro de pedidos não entendidos (G6).
4.  Índices novos (segunda parte de G3).

A medição do teste (G7) não entra na ordem de corte: ela usa o protocolo de
`docs/11-usabilidade.md` e não depende de código novo.

## Non-Goals

*   **Agente de vários passos encadeados.** O agente atende um passo por
    pergunta. Ele não encadeia sozinho "compare, depois dimensione, depois
    exporte".
*   **IA paga.** Nenhuma parte do desenho depende de orçamento de IA.
*   **O modelo produzir número.** Valor de propriedade, resultado de cálculo e
    confirmação de limite continuam fora do alcance do modelo. O modelo também
    não escreve consulta ao banco: ele devolve um pedido estruturado, que o
    servidor valida e executa.
*   **Aprendizado automático.** O agente não muda de comportamento sozinho. Toda
    regra nova passa pela revisão do autor.
*   **Catálogo oficial.** A troca do catálogo de demonstração por dados
    licenciados (Granta EduPack) ou de fonte aberta aprovada segue em trilha
    própria e não bloqueia este desenho.
*   **Remover a marca de dado de demonstração.** O catálogo é usado como está,
    e continua marcado.
*   **Mudar o menu.** Os 20 destinos continuam, sem exceção. A curadoria não
    tem página: é uma exportação em CSV pelo workflow `admin-banco.yml`
    (seção 4, decisão do autor em 08/12/2026).
*   **Fase 2: ícone "i" e funil animado.** Ficam para um desenho próprio,
    escrito depois do teste deste.
*   **Modo aula, turma, matrícula e papel de professor.** Ficam para depois
    (Future Improvements).
*   **Marca, componentes e infraestrutura do Databricks.** A referência é a
    experiência de uso. Next.js, FastAPI, PostgreSQL e o design system próprio
    ficam.
*   **Biblioteca externa de componentes**, enquanto a D-23 valer.

## Open Questions

*   **Q3. O que significa "catálogo validado".** O TCC verificou o cálculo com
    três casos analíticos (tirante, viga e placa). Isso valida as contas, não
    os valores de propriedade, que são fictícios por definição do projeto
    (`docs/15-dados-demonstrativos.md`). O desenho trata o catálogo como
    adequado para ensinar o método e inadequado para decisão de projeto real, e
    por isso mantém a marca. Se o autor tiver feito outra validação dos
    valores, ela precisa ser citada aqui.
*   **Q4. Lista de exercícios da disciplina.** Ainda não disponível. Até
    chegar, a cobertura do plano por regras é medida contra os casos clássicos
    do livro de Ashby.
*   **Q5. Licença do Granta EduPack.** Depende da UFRGS e da Ansys. O item C1 de
    `docs/TODO.md` diz que a autorização não é pendência e o item C2 diz que é.
*   **Q6. Data do teste e tamanho da turma.** Sem a data, a ordem de corte
    não vira cronograma. O limite do projeto já foi lido (tabela "Números da
    cota e da carga", 08/12/2026); falta o tamanho da turma e os pedidos
    esperados por aluno numa aula, para confirmar a conta de que a aula
    normal usa as regras e não o modelo.
*   **Q7. Versão fixa do modelo durante o teste.** O padrão hoje é o apelido
    `gemini-flash-latest`, que o Google pode apontar para outro modelo. O
    teste precisa de uma versão fixa. **Decidido pelo autor em 08/12/2026:**
    `gemini-3.5-flash-lite` (500 pedidos por dia, contra 20 do
    `gemini-3.8-flash`). Antes do teste, o workflow `provedor-ia.yml`, que já
    aceita um nome livre, grava esse nome no lugar do apelido.
*   **Q8. Prazo de retenção dos pedidos não entendidos.** O desenho propõe
    apagar ao fim do período de testes, com prazo configurável de 180 dias.
    **Decidido pelo autor em 09/12/2026:** 180 dias como teto.

## Critical User Journeys (CUJs)

### CUJ 1: Aluno resolve um exercício pelo agente

*   **Given**: Um aluno autenticado, em qualquer tela, com cota de IA
    disponível e o catálogo de demonstração carregado.
*   **When**: Ele abre a bolinha e escreve "preciso de um material leve e
    rígido para a viga de um quadro de bicicleta, módulo mínimo de 70 GPa".
*   **Then**: O agente mostra função, restrições, objetivo e índice
    (E^1/2/ρ), o ranking, o mapa com a linha de índice já traçada e a marca
    "dado de demonstração". O limite de 70 GPa aparece com a origem "escrito no
    seu pedido". O servidor respondeu pelas regras, sem chamada de modelo,
    porque o texto casa com uma única formulação e o único número tem
    unidade. A resposta diz qual formulação reconheceu e traz o controle "Não
    é isso", que manda o mesmo texto ao modelo. Um botão abre o mesmo estudo
    na tela de Seleção, com os dados já preenchidos. O resultado é o mesmo em
    qualquer tela, inclusive em Mapas e Dimensionar.

### CUJ 2: A cota de IA acabou no meio da aula

*   **Given**: O projeto atingiu o limite de pedidos do dia.
*   **When**: O aluno envia o mesmo pedido da CUJ 1, e depois um pedido fora
    das formulações ("material para a carcaça de um secador de cabelo"); em
    seguida, em Mapas, clica em "Sugerir para esta tela".
*   **Then**: O primeiro pedido tem a mesma resposta da CUJ 1, porque as regras
    respondem sem gastar cota; o controle "Não é isso" não aparece. O
    segundo segue a CUJ 3 e avisa em uma linha que a cota de IA da turma
    acabou no dia. A sugestão de Mapas vem das regras locais da ferramenta,
    com o mesmo aviso. Nenhuma tela mostra erro. As perguntas de exemplo e os
    ajustes prontos continuam funcionando.

### CUJ 3: Pedido que o agente não entende

*   **Given**: O aluno escreve um enunciado fora das formulações conhecidas.
*   **When**: O agente não chega a um índice.
*   **Then**: O agente diz o que entendeu e o que faltou, oferece as
    formulações mais próximas para o aluno escolher, e o pedido fica
    registrado como "não entendido" para a exportação de curadoria do autor.

### CUJ 4: Limite sugerido pela IA

*   **Given**: O pedido não traz número, não casa com nenhuma formulação (por
    isso as regras não respondem e o pedido vai ao modelo), e nenhuma
    situação de uso da tabela curada se aplica.
*   **When**: O modelo sugere uma faixa para uma propriedade.
*   **Then**: O servidor executa primeiro sem esse limite. A sugestão aparece
    como pendência, marcada "Sugestão da IA, revise", com um controle para
    aplicar. Só o clique do usuário aplica o limite. Escrever "ok" no chat não
    aplica.

### CUJ 5: Autor melhora o agente

*   **Given**: Uma semana de uso em aula, com pedidos não entendidos
    registrados.
*   **When**: O autor dispara a ação `exportar_pedidos_agente` do workflow
    `admin-banco.yml`, baixa o artefato e o decifra com a senha guardada como
    segredo do repositório.
*   **Then**: Ele abre um CSV com os pedidos não entendidos, sem
    identificação do aluno, e agrupa pela coluna de texto normalizado. A partir deles, acrescenta palavras-gatilho,
    formulações ou situações de uso, que entram por alteração de código
    revisada e passam a valer também sem modelo.

## Technical Plan (Architecture)

### Visão geral

O agente é uma camada de tela nova sobre o motor de IA que já existe. O modelo
continua fazendo uma coisa só: ler o texto e devolver um pedido estruturado. O
servidor confere esse pedido contra o catálogo, executa a seleção ou monta as
ações, e devolve dados prontos para desenhar.

```text
 Navegador                                   Servidor (FastAPI)
+----------------------------+              +--------------------------------------+
| Bolinha do agente          |  POST        | /ai/agent/turn                       |
| (em todas as telas)        | -----------> |  1. roteia por regra fixa            |
|  - texto do usuário        |  texto +     |     texto digitado -> plano          |
|  - estado da tela atual    |  ferramenta  |     clique na tela -> sugestão       |
|                            |  + contexto  |  2. regras primeiro; modelo só se    |
+----------------------------+              |     elas não resolvem (máx. 1 vez)   |
        ^                                   |  3. guardrails: confere entidades,   |
        |  resposta: etapas do método,      |     números e unidades               |
        |  ranking, funil, ações,           |  4. executa (seleção, ações)         |
        |  pendências, marca de dado        |  5. grava o pedido, se não foi       |
        |  de demonstração                  |     entendido (agent_request)        |
        +---------------------------------- |  6. responde                         |
                                            +--------------------------------------+
 Caixa do Início --abre a bolinha com o pedido-->      |             |
                                                       v             v
                                              PostgreSQL        Provedor de IA
                                              (catálogo,        (Gemini gratuito,
                                               estudos,          um projeto)
                                               agent_request)
```

### 1. Rota única do agente

Rota nova `POST /ai/agent/turn`. Ela não cria um motor novo: chama o
`AIService` (`services/ai_service.py`), que hoje atende `/ai/plan`,
`/ai/plan/run` e `/ai/suggest` e guarda os caches e o contador diário. Hoje
esse serviço tenta o modelo e cai nas regras; no turno do agente a ordem se
inverte (seção 3), e `/ai/plan` mantém a ordem atual. A conferência do plano continua em
`services/ai_plan.py`, e o contexto de cada tela em `services/ai_suggest.py`.

**Entrada**

| Campo | Conteúdo |
| :-- | :-- |
| `text` | O que o usuário escreveu. Vazio quando a mensagem veio de um clique. |
| `tool` | A ferramenta aberta (`mapas`, `comparar`, `dimensionar` e as outras 13 que `/ai/suggest` já conhece), ou nulo. Usada pela sugestão e gravada com o pedido não entendido; não decide a rota de um texto. |
| `context` | O estado da tela, no mesmo formato que `/ai/suggest` recebe hoje (ids, slugs e parâmetros; nunca tabela de valores). |
| `plan` | O plano atual da conversa, só quando a mensagem é um ajuste pronto ou uma confirmação; nunca junto com `text`. Cada limite leva o campo `confirmed` que `PlanConstraintIn` já tem. |
| `force_model` | Opcional: verdadeiro quando o usuário clicou "Não é isso" numa resposta por regras. Pula as regras e vai ao modelo. |
| `action` | Opcional: um ajuste pronto (por exemplo "sem polímeros"). |

**Regra de roteamento**, fixa e sem modelo. O gesto decide a rota: escrever
monta um estudo novo, clicar pede sugestão para a tela (alternativa G,
adotada pelo autor em 08/12/2026).

1.  `action` presente, ou `plan` enviado sem `text` (um limite confirmado ou
    editado): o servidor aplica o ajuste, se houver, e reexecuta o plano pelo
    mesmo caminho de `/ai/plan/run`. Nenhuma chamada de modelo.
2.  `text` presente: vai para o plano, em qualquer tela, e monta sempre um
    estudo novo, mesmo com um plano na conversa; o plano atual não vai junto.
    As regras tentam primeiro (seção 3). Nesta fase, alterar um estudo só se
    faz pelos ajustes prontos e pelos cliques de confirmação (regra 1),
    decisão do autor em 08/12/2026. Isso também mantém correto o cache do
    plano, que usa só o texto como chave (`_plan_key`).
3.  Sem `text` e com `tool`: a mensagem veio do clique em "Sugerir para esta
    tela" e vai para a sugestão, com o contexto da tela.

Cada requisição a `/ai/agent/turn` faz no máximo uma chamada de modelo. "Não é
isso" é uma segunda requisição, com `force_model`, e conta como chamada nova.
A resposta diz numa linha quem respondeu: "Montado pelas regras do app
(formulação: viga leve e rígida)" ou "Montado com a IA". Não há controle de
trocar a rota.

**Sugestão sem texto.** `/ai/suggest` continua como está: não lê texto e
devolve só os 11 tipos de ação já conferidos pelo servidor (`set_axes`,
`apply_preset`, `set_index`, `add_filter`, `sort`, `search`, `open_route`,
`compare`, `set_param`, `map_column`, `fill_text`). Sem modelo ou sem cota, a
sugestão já cai nas regras locais de cada ferramenta (`_rule_suggestions` em
`ai_service.py`), e a resposta diz isso numa linha. Nenhum tipo de ação novo e
nenhuma regra de conferência nova nesta fase.

**Saída.** Uma resposta com tipo `plan` ou `suggest`, que embute os esquemas
que já existem (`ProjectPlanOut` com o resultado da execução, ou
`SuggestionsOut`), mais: `route`, `answered_by` (`model` ou `rules`),
`template` (o slug da formulação, quando as regras responderam),
`notice` (aviso de cota ou de modo sem modelo) e `includes_demo` (item 5).

**Texto da resposta.** O servidor monta as frases a partir dos dados: quantos
materiais passaram, qual limite eliminou mais, qual índice ordenou. O modelo
contribui só com os campos que já escreve hoje no plano (resumo, hipóteses,
perguntas em aberto), que passam pelas mesmas regras de conferência.

**Limites de carga.** A rota entra no contador diário por aluno
(`ai_daily_requests`); uma resposta por regras ou por `action` não gasta o
contador. A rota **não** usa a dependência `heavy_request`, que seguraria a
vaga durante a requisição inteira, inclusive a espera pelo modelo (até 30 s,
com uma nova tentativa). Em vez disso, `ai_agent.py` pega uma vaga do mesmo
portão (`get_gate().slot()`, 2 por processo) só em volta da execução da
seleção no catálogo, como `exports.py` já faz com o laudo. As regras, a
chamada ao modelo, a conferência do plano e o contexto da sugestão ficam fora
da vaga. Assim, uma chamada lenta ao modelo não para a seleção, os mapas e as
exportações da turma.

Uma chamada ao modelo fora da vaga ainda ocupa uma linha de execução do
servidor enquanto espera. Com 15 pedidos por minuto no projeto, o provedor
recusa antes de essas linhas acabarem; a simulação de carga confere isso.

**Servidor ocupado (503).** Se a vaga não sai em 20 s, a rota responde 503 com
`Retry-After` de 5 s, como as outras rotas pesadas. O plano que o modelo
devolveu já está no cache do plano (`_PLAN_CACHE`, gravado logo depois da
resposta do modelo), e por isso o reenvio do mesmo texto não gasta cota de
novo. A bolinha não mostra tela de erro:

1.  Escreve na conversa "Muita gente calculando agora. Tentando de novo em 5
    s (tentativa 1 de 2)" e reenvia sozinha depois do `Retry-After`, até 2
    vezes.
2.  Se a terceira resposta ainda for 503, escreve "O servidor continua
    ocupado. Seu pedido ficou na caixa; tente de novo em instantes.", com o
    botão "Tentar de novo". O texto digitado não se perde.

Não há, nesta fase, trava que pule o modelo quando o provedor está fora do ar
(Future Improvements).

**Números da cota e da carga.** O que já está fixado no código e o que falta
medir ou decidir:

| Número | Valor | Fonte |
| :-- | :-- | :-- |
| Pedidos ao modelo por aluno por dia | 100 | `ai_daily_requests` em `config.py` (D-179); o simulado não conta |
| Pedidos à IA por pessoa por minuto | 30 | `rate_limit_ai_per_minute` (D-223), por sessão, em memória, por máquina |
| Vagas do portão de pedidos pesados | 2 por processo; quem não consegue vaga espera 20 s e recebe 503 | `heavy_request_concurrency` e `heavy_request_wait_seconds`; a produção roda um processo |
| Teto de saída por chamada | 6000 tokens no plano, 1500 na sugestão | `ai_plan_max_output_tokens`, `ai_suggest_max_output_tokens` |
| Modelo configurado | hoje `gemini-flash-latest`, um apelido; no teste, `gemini-3.5-flash-lite` | padrão do workflow `provedor-ia.yml`; a versão fixa do teste foi decidida em Q7 |
| Limite do plano gratuito, `gemini-3.8-flash` e `gemini-3.6-flash` | 5 pedidos por minuto, 250 mil tokens de entrada por minuto, 20 pedidos por dia | página de limites do AI Studio do projeto, lida em 08/12/2026; o limite é **por projeto**, não por chave, e o diário volta à meia-noite do horário do Pacífico (4h ou 5h em Brasília, conforme o horário de verão dos EUA) |
| Limite do plano gratuito, `gemini-3.5-flash-lite` | 15 pedidos por minuto, 250 mil tokens de entrada por minuto, 500 pedidos por dia | mesma página e data |
| Uso máximo nos últimos 28 dias | 8 pedidos por minuto, 22,8 mil tokens por minuto e 55 pedidos por dia, todos no `gemini-3.5-flash-lite`; nenhum pedido aos modelos Flash | mesma página; indica que o apelido configurado hoje cai no Flash-Lite, o que falta confirmar no log do provedor |
| Tokens de entrada por chamada | não medido | medir na simulação de carga, antes do teste |
| Tamanho da turma e pedidos por aluno por aula | em aberto | Q6 |

A conta que decide o caminho normal da aula é a do limite do projeto contra
a turma. Com 30 alunos e o teto de 100 por aluno, a turma pode pedir até
3.000 chamadas num dia; o projeto aceita 500 no Flash-Lite e 20 no Flash.
Dividido pela turma, o Flash-Lite dá cerca de 16 pedidos por aluno por dia,
e o Flash menos de um. O limite por minuto aperta antes: 15 pedidos por
minuto para o projeto inteiro, contra 30 por minuto por sessão no código, e
uma turma que pergunta ao mesmo tempo passa de 15 no primeiro minuto. A cota
é a mesma usada pela Sugestão da IA, pelo plano e pela explicação, que
continuam no app.

Consequências para o desenho:

*   O modelo do teste é o `gemini-3.5-flash-lite` (Q7, decidido). Com o Flash, 20
    pedidos por dia não cobrem uma aula.
*   O teto de 100 por aluno (D-179) não protege a turma: o projeto acaba
    antes. O limite que vale é o do projeto, e a mensagem de cota esgotada
    tem de dizer que a falta é da turma, não do aluno.
*   As regras respondem primeiro (seção 3, decisão do autor em 08/12/2026), e
    o modelo fica para o que elas não resolvem. Os enunciados clássicos de
    aula não gastam cota.

**Rotas antigas.** `/ai/plan`, `/ai/plan/run` e `/ai/suggest` continuam
existindo, porque a tela de Seleção e os testes as usam. A bolinha usa só a
rota nova.

### 2. A bolinha e o painel de conversa

*   **Montagem.** Um componente novo é montado uma vez em
    `apps/web/app/app/layout.tsx`, ao lado da bandeja (`Tray`). Por isso
    aparece em todas as telas autenticadas e mantém a conversa quando o usuário
    troca de tela.
*   **Bolinha.** Um botão redondo, arrastável com mouse, toque ou teclado. Ao
    soltar, encosta na borda lateral mais próxima, na altura em que foi solta
    (D-272; até então, no canto mais próximo). A posição fica em `localStorage`.
    Não cobre a bandeja nem a barra inferior do celular.
*   **Painel.** Ao abrir, a bolinha vira um painel com a conversa, as perguntas
    de exemplo, a caixa de texto e os ajustes prontos. O painel é montado
    sobre `SidePeek` (foco preso, tela inteira em largura estreita) e a lista
    de mensagens sobre `ChatLog` e `ChatMessage`, que a conversa dos Cadernos
    (`notebooks/ChatPanel.tsx`) já usa.
*   **Contexto da tela.** Cada página registra a ferramenta e o estado atual
    num provedor de contexto, com os mesmos dados que hoje passa a
    `useAISuggest`. A bolinha lê do provedor na hora de enviar.
*   **Resposta de plano.** Reaproveita `PlanView` e `PlanComponentCard`: as
    quatro etapas do método abertas, o funil, o ranking e a origem de cada
    limite (`ConstraintOriginChip`). Um botão "Abrir na Seleção" leva o mesmo
    estudo para a tela completa, pelo caminho que `planMemory` já usa.
*   **Resposta de sugestão.** Reaproveita os cartões de ação do
    `AISuggestPanel`. Aplicar uma ação continua sendo um clique.
*   **Estado no navegador.** A conversa visível fica em `sessionStorage`
    (`planMemory` ganha um espaço `agente`). O servidor não guarda a conversa;
    guarda só os pedidos não entendidos (item 4).
*   **Substituições (decisão do autor).** O `AISuggestPanel` sai das 17
    páginas que o usam hoje. O `AIAssistPanel` da etapa de função da Seleção
    (`selecao/steps/FunctionStep.tsx`) fica: ele faz parte do passo a passo da
    Seleção, não da sugestão por tela. A caixa do Início (`HomeComposer`)
    continua visível; ao enviar, abre a bolinha com o pedido e a conversa
    segue nela.
*   **Como o navegador sabe se a bolinha está ligada.** `GET /ai/status` ganha
    o campo `agent_enabled`, lido pelo navegador ao carregar a área logada.
    Trocar a configuração no servidor vale sem novo build do frontend.
*   **Sem biblioteca nova.** Arrasto por eventos de ponteiro, estilo por tokens
    do design system (D-23).

### 3. Regras primeiro e caminho sem modelo

Todo texto digitado passa primeiro pelas regras (decisão do autor em
08/12/2026). Elas respondem sozinhas quando valem as duas condições:

*   o texto casa com uma única formulação, sem empate no número de palavras
    reconhecidas;
*   todo número com unidade do texto virou um limite de origem `usuario`.

Se uma das duas falha, o pedido vai ao modelo, quando há modelo e cota. A
função `nearest_template` mantém a assinatura e o desempate pela ordem da
tabela. O Bloco 5 muda o resultado dela de propósito, ao tirar `pilar*`,
`haste*` e `barra*` da viga e gerar uma formulação por caso de carga; por
isso os seus chamadores (`ai_plan.py`, `test_use_scenarios.py`) e o plano por
regras que `/ai/plan` usa quando o modelo falha passam a ver as formulações
novas, e as expectativas de `test_use_scenarios.py` são atualizadas. Uma função nova em
`study_templates.py`, `match_templates`, devolve as formulações com o número
de palavras de cada uma, e `rule_plan.py` ganha `confident_rule_plan(context)`,
que devolve o plano só quando as duas condições valem, ou nada.

O agente também responde sem modelo com a IA desligada, a cota do dia
esgotada, falha do provedor ou mensagem vinda de um clique.

*   **Não é isso.** Toda resposta por regras diz qual formulação reconheceu e
    traz o controle "Não é isso", que reenvia o texto com `force_model`. O
    clique é gravado em `agent_request` com o resultado `rule_rejected`, e o
    CSV de curadoria permite contar as formulações que mais erram. Sem modelo ou
    sem cota, o controle não aparece.

*   **Perguntas de exemplo.** Saem das formulações de `study_templates.py`,
    que já ligam palavras do enunciado a um índice: cada formulação dá uma
    pergunta, que leva a um plano executado na hora sobre o catálogo atual. O
    painel as mostra como os chips de sugestão do `HomeComposer`. Não há
    tabela nem rota novas para isso.
*   **Ajustes prontos.** Botões sob a resposta ("sem polímeros", "mais barato",
    "só metais", "trocar objetivo para custo"). Cada um é uma operação
    determinística sobre o plano.
*   **Plano por regras ampliado.** `rule_plan.py` hoje liga o texto a 4
    formulações (`study_templates.py`). Os 10 casos de carga de
    `load_cases.py` ganham um campo de palavras do enunciado (tirante, cabo,
    haste, coluna, pilar, placa, tampa, viga, eixo), e `study_templates.py`
    passa a gerar uma formulação a partir de cada caso, em vez de repetir o
    índice numa segunda tabela. As palavras `pilar*`, `haste*` e `barra*`, que
    hoje estão na formulação da viga, passam para coluna e tirante. Quando duas
    formulações empatam, o pedido vai ao modelo; sem modelo, o agente pergunta
    qual é, em vez de escolher.
*   **Índices novos.** Cada índice que falta entra primeiro como cálculo
    (expressão no catálogo de índices, caso de carga com derivação e fonte,
    teste), e só depois como formulação alcançável pelo texto. Ordem: placa por
    resistência (σy^1/2/ρ), mola (σy²/E), vaso de pressão, térmicos e eixo
    em torção. O eixo usa `modulo_cisalhamento`, que já existe no catálogo de
    propriedades e no seed de demonstração (derivado de E e ν, como em
    `calculations/elastic_constants.py`).
*   **Aviso.** Toda resposta por regras diz numa linha que veio das regras e
    qual formulação usou. Quando a causa é a cota, a linha diz qual delas:
    a do minuto do projeto ("muitos pedidos agora; tente em 40 s"), a do dia
    do projeto ("a cota de IA da turma acabou hoje") ou a do próprio aluno
    (100 por dia, D-179). Os dois 429 do Google já são separados e escritos
    por `ai/google_quota.py` (`quota_message`); o agente reaproveita esse
    texto. A tela nunca mostra erro por falta de cota.

### 4. Registro de pedidos não entendidos e curadoria

**Tabela nova `agent_request`.** Guarda só os pedidos que o agente não
resolveu, sem identificar o aluno. Um pedido que chegou a um índice, por
modelo ou por regras, não é gravado, salvo quando o aluno clica "Não é isso".

| Campo | Conteúdo |
| :-- | :-- |
| `id` | Identificador do registro. |
| `created_at` | Quando. |
| `tool`, `route` | Onde o aluno estava e para onde o pedido foi. |
| `text` | O texto escrito. |
| `answered_by` | `model` ou `rules`. |
| `outcome` | `no_index`, `rejected_by_guardrail`, `provider_error` ou `rule_rejected` (o aluno recusou a resposta das regras). |
| `plan_snapshot` | O plano estruturado devolvido, quando houve (sem valores de propriedade). |

A tabela não tem `user_id` nem identificador de conversa. Também não guarda
por onde o pedido chegou, tempo nem tokens (decisão do autor em 08/12/2026):
a entrada pela bolinha ou pelo menu é anotada pelo observador no teste, e
nenhuma medida deste desenho usa tempo ou tokens por pedido. Um pedido gravado
não pode ser ligado a um aluno, e por isso não há aceite, tela de apagar nem
promessa de apagar junto com a conta.

*   **Aviso.** O painel da bolinha traz uma linha fixa: "Pedidos que o agente
    não entender são guardados sem seu nome para melhorar o agente." O texto
    de todo pedido que usa o modelo é enviado ao provedor de IA, como já
    acontece hoje em `/ai/plan` e `/ai/suggest`.
*   **Retenção.** Os registros são apagados ao fim do período de testes, com
    prazo configurável de 180 dias como teto (Q8, decidido pelo autor). A limpeza roda por
    `python -m app.admin.purge_agent_requests`, disparado por uma ação nova do
    workflow `admin-banco.yml`.
*   **Exportação de curadoria (decisão do autor em 08/12/2026).** Não há
    página, rota nem item de menu: o leitor é um só, o autor. Uma ação nova
    do workflow `admin-banco.yml`, `exportar_pedidos_agente`, roda
    `python -m app.admin.export_agent_requests`, que grava um CSV com o texto,
    o texto normalizado (minúsculas, sem acento, sem pontuação, por
    `text_fold.py`), a ferramenta, o desfecho e o plano devolvido. Cada célula
    passa pelo escape de planilha de `exporters/cells.py`, porque o texto é
    livre. Os logs e artefatos do Actions são públicos neste repositório, então:
    o texto nunca é impresso no log; o arquivo sai cifrado
    (`openssl enc -aes-256-cbc -pbkdf2`) com a senha do segredo
    `AGENT_EXPORT_PASSPHRASE`; e o artefato vive 1 dia. Sem o segredo, a ação
    falha antes de ler o banco.
*   **Como a curadoria vira comportamento.** O autor acrescenta
    palavras-gatilho, formulações, situações de uso ou perguntas de exemplo
    nas tabelas do código (`study_templates.py`, `use_scenarios.py`), com teste
    e revisão. Não existe caminho em que um pedido registrado mude o agente
    sozinho.
*   **Medição do teste.** O tempo e a conclusão por tarefa saem do protocolo de
    `docs/11-usabilidade.md` (cronômetro e observação), não desta tabela, que
    não guarda pedidos atendidos.

### 5. Marca de dado de demonstração

*   **Campo calculado no servidor.** Um booleano `includes_demo`, verdadeiro
    quando algum material ou alguma fonte de valor usado na resposta tem
    `is_demo`. Ele é calculado por uma função de domínio única a partir do
    campo que já existe. É calculado por resposta porque os registros
    próprios do usuário não têm `is_demo`.
*   **Onde aparece.** Como selo "Dado de demonstração" no resultado da seleção,
    na ficha do material, nos mapas e em toda resposta do agente. É um selo
    visível, não uma explicação escondida.
*   **Exportação sem mudança.** Os arquivos exportados (relatório, laudo, CSV,
    XLSX, cartão CAE) continuam sem aviso, como manda a D-138 e o
    `docs/CLAUDE.md` §1.8. O marcador `is_demo` segue no dado.
*   **Por que voltar o selo.** A D-138, item 4, tirou o selo "Demonstrativo"
    da tela e registrou que a retirada pode ser revertida. O teste do TCC
    mostrou que só 3 de 7 participantes perceberam que os dados eram
    fictícios; por isso o selo volta à tela, e só à tela.
*   **Decisão nova.** Entra como decisão nova em `docs/DECISIONS.md`, que
    reverte só o item 4 da D-138, e ajusta o princípio 6 do `CLAUDE.md` da
    raiz ("o marcador é dado, não texto na tela" passa a admitir o selo).

### 6. Confirmação de limite e ancoragem de números

*   O mecanismo já existe e não muda. Um limite `sugestao_ia` volta com
    `confirmed` falso e não entra na execução (D-224). O painel o mostra como
    pendência, com o controle "Aplicar" que a tela de plano já tem
    (`confirmationRequest` e `pendingSuggestions` em `lib/ai/plan.ts`). O
    clique reenvia o plano com `confirmed` verdadeiro naquele limite, e o
    servidor reexecuta. O modelo não escreve `confirmed`. Texto como "ok" ou
    "pode aplicar" não confirma nada.
*   A conferência de números continua valendo contra o texto da **mensagem
    atual** do usuário. Números de respostas anteriores do servidor não ancoram
    limites novos. Pedidos relativos ("mais leve que o segundo colocado") não
    são atendidos por texto nesta fase: um texto novo monta um estudo novo, e
    o agente oferece o ajuste pronto correspondente quando existir.

### 7. Correções do teste do TCC

| Problema medido | Mudança |
| :-- | :-- |
| Linha de índice | O mapa aberto a partir de um estudo já traz a linha do índice traçada, com a inclinação escrita e a indicação de que lado ficam os melhores. O servidor já devolve a inclinação e os lados (`IndexLineOut`: `slope`, `better_ids`, `worse_ids`); falta só o rótulo do lado, também vindo do servidor (ADR 0004). |
| Exportar o laudo | Um botão de exportação no resultado da seleção e na resposta do agente, com o mesmo componente (`ExportButtons`). |
| Mensagens de erro | Cada erro diz o que aconteceu e o que fazer em seguida. Revisão do dicionário em `lib/errors` e `lib/i18n`. |
| Voltar à ficha | O nome do material no ranking e no mapa abre a ficha; a ficha tem "voltar ao estudo". |
| Buscar material nos mapas | Um campo de busca por nome que destaca o ponto pelo `?destaque=` que o mapa já lê. |
| Redigitar dados | Os materiais do resultado vão para a bandeja (D-258, D-259), que já serve Custo, Eco, Comparar e Mapas; Dimensionar ganha a faixa da bandeja. Os parâmetros do estudo, que a bandeja não leva, vão na URL. O resultado já tem links para Mapas e Comparar. |
| Tutorial | O guia de primeiro uso (`FirstUseGuide`) vira um passo a passo opcional, reaberto pela bolinha. |

### 8. O que não muda

Catálogo de materiais, importadores, exportadores, Cadernos, rotas existentes
e provedores de IA. Mudam, e estão descritos acima: o catálogo de índices e os
casos de carga (item 3), duas ações novas no workflow `admin-banco.yml` (item 4), a
tela de resultado (item 7) e `GET /ai/status`, que ganha `agent_enabled` e
`agent_examples` (item 2). O provedor simulado (`mock`) atende a rota nova
pelo plano por regras, e por isso a suíte de testes continua rodando sem rede.

## Alternatives Considered

As alternativas e as escolhas do autor estão registradas em
[`concepts_brief.md`](../../concepts_brief.md) (seção "Alternatives Weighed") e
na revisão deste desenho (`intermediate_zoom_out_report.md`, passos 1, 3, 6 e 7). Os motivos de rejeição escritos abaixo
foram confirmados pelo autor em 09/12/2026.

### Alternativa A: Agente de vários passos, com o modelo chamando ferramentas

O modelo encadeia sozinho várias ações por pergunta, como o Genie do
Databricks.

*   **Pros**: Atende pedidos compostos ("compare, dimensione e exporte") numa
    só mensagem. É o comportamento mais próximo da referência.
*   **Cons**: Várias chamadas de modelo por pergunta. O provedor atual
    (Gemini pela interface compatível com OpenAI) não tem suporte a chamada de
    ferramentas configurado. Um modelo pequeno erra ao escolher entre muitas
    ações.
*   **Reason for Rejection**: Rejected by author: várias chamadas de modelo
    por pergunta esgotam a cota gratuita, que a turma divide num só projeto, e
    o provedor atual não tem chamada de ferramentas configurada.

### Alternativa B: O modelo escreve a consulta ao banco

O modelo gera SQL a partir do texto e o servidor executa, como o Genie faz.

*   **Pros**: Qualquer pergunta sobre o catálogo vira uma consulta, sem o
    servidor precisar prever o formato.
*   **Cons**: Uma consulta escrita pelo modelo pode filtrar errado sem que o
    aluno perceba. Abre risco de leitura de tabelas que não são do catálogo. O
    resultado não passa pelo cálculo determinístico de índice e ranking.
*   **Reason for Rejection**: Rejected by author: contraria o princípio de que
    a seleção e os números vêm sempre do servidor. O modelo devolve um pedido
    estruturado, que o servidor confere e executa.

### Alternativa C: Bolinha sem modelo no caminho da aula

Perguntas de exemplo, ajustes prontos e plano por regras como caminho
principal; texto livre com IA só enquanto houver cota.

*   **Pros**: Custo zero e comportamento igual para todos os alunos.
*   **Cons**: Na primeira pergunta fora do roteiro o aluno percebe que não é um
    agente.
*   **Reason for Rejection**: Adotada em parte pelo autor em 08/12/2026: as
    regras respondem primeiro (seção 3), e o texto livre com IA continua para
    o que elas não resolvem. Rejeitada a parte de tirar o modelo do caminho:
    na primeira pergunta fora do roteiro o aluno não teria resposta.

### Alternativa D: A bolinha substitui também a caixa do Início

*   **Pros**: Um único lugar de IA no aplicativo inteiro.
*   **Cons**: O Início fica sem um convite visível para escrever. Um aluno novo
    precisa descobrir a bolinha.
*   **Reason for Rejection**: Rejected by author: sem a caixa, o Início
    perde o convite visível para escrever e o aluno novo precisa descobrir a
    bolinha sozinho.

### Alternativa E: Acrescentar a bolinha sem tirar o painel de sugestão

*   **Pros**: Menor risco de quebrar o que funciona e menos testes a
    reescrever.
*   **Cons**: Três lugares de IA com comportamentos diferentes, que é o
    problema de ajuda espalhada apontado no teste.
*   **Reason for Rejection**: Rejected by author: dois caminhos de IA na
    mesma tela, com comportamentos diferentes, repetem a ajuda espalhada que
    o teste apontou (causa 2 do problema).

### Alternativa F: O usuário escolhe o modo na bolinha

Dois modos à vista, "Novo estudo" e "Nesta tela", cada um chamando a rota que
já existe.

*   **Pros**: Nenhuma adivinhação no servidor; comportamento previsível.
*   **Cons**: Uma escolha a mais antes de escrever, contra o pedido de menos
    botões. O registro de pedidos fica em duas rotas.
*   **Reason for Rejection**: Rejected by author: a escolha antes de escrever
    acrescenta um passo para todo pedido. Com a alternativa G adotada, o
    próprio gesto separa os caminhos: escrever monta um estudo, clicar sugere
    para a tela.

### Alternativa G: Texto livre só para estudo novo (adotada)

A caixa de texto sempre cria um estudo novo; nas telas de ferramenta a
bolinha oferece sugestões só por clique, em "Sugerir para esta tela".

*   **Pros**: Uma chamada no máximo para levar um enunciado a um estudo, em
    qualquer tela. A sugestão continua sem ler texto, sem regra de
    conferência nova. A regra de roteamento cai de quatro para três casos.
*   **Cons**: Em Mapas ou Dimensionar, o aluno não pergunta por escrito sobre
    o que está vendo; pede sugestão por clique.
*   **Decisão**: Adotada pelo autor em 08/12/2026, na revisão do desenho,
    revertendo a rejeição anterior. É a regra de roteamento da seção 1.

### Alternativa S: Roteamento pela tela, com pergunta escrita na sugestão

Era o desenho anterior, substituído pela alternativa G.
Numa tela de ferramenta e sem plano na conversa, o
texto ia para a sugestão, que passaria a ler a pergunta; um controle depois da
resposta trocava a rota (`force_route`).

*   **Pros**: O aluno em Mapas ou Dimensionar pergunta por escrito sobre o que
    está vendo.
*   **Cons**: Um enunciado digitado numa tela de ferramenta gasta duas
    chamadas para virar estudo. A pergunta escrita entra no prompt da
    sugestão sem regra de conferência própria para os números das ações.
    `force_route`, o controle de troca e a regra de quatro casos aumentam o
    servidor e os testes.
*   **Reason for Rejection**: Rejected by author: em 08/12/2026, na revisão do
    desenho: com 500 pedidos por dia para a turma, gastar duas chamadas no
    caso mais comum da aula não cabe, e a sugestão por clique já cobre a tela
    aberta. O texto digitado passa a ir sempre para o plano.

### Alternativa H: Aprendizado automático por casos confirmados

Cada plano confirmado vira exemplo, reaproveitado em pedidos parecidos sem
revisão.

*   **Pros**: O agente melhora sem trabalho do autor.
*   **Cons**: Um plano errado confirmado por um aluno se espalha para a turma.
    O texto de um aluno influencia a resposta de outro. O comportamento muda
    durante o teste.
*   **Reason for Rejection**: Rejected by author: um plano errado confirmado
    por um aluno se espalharia para a turma, e o agente mudaria de
    comportamento durante o teste, o que invalida a medição.

### Alternativa I: Memória por usuário

O agente guarda preferências de cada pessoa e as aplica aos pedidos dela.

*   **Pros**: Não mistura dados entre alunos.
*   **Cons**: Poucos dados por aluno; não melhora o agente para a turma.
*   **Reason for Rejection**: Rejected by author: um aluno faz poucos pedidos
    numa disciplina, e a memória de um não melhora o agente para a turma.

### Alternativa J: Guardar todo pedido, com o texto ligado ao aluno

Era a escolha anterior do autor: todo pedido gravado com `user_id`, aceite na
primeira abertura, prazo de 180 dias, tela para o aluno apagar os próprios
pedidos e apagamento junto com a conta.

*   **Pros**: Mostra quais formulações são mais pedidas e permite conferir
    planos aceitos e correções feitas pelo aluno.
*   **Cons**: Guarda dado pessoal de todo pedido, e por isso exige coluna de
    aceite, migração, rota e tela de apagar, e a promessa de apagar com a
    conta, que o aplicativo ainda não cumpre. A curadoria usa só os pedidos
    que falharam.
*   **Reason for Rejection**: Rejected by author: guarda dado pessoal de todo
    pedido e exige aceite, tela de apagar e apagamento com a conta, enquanto
    a curadoria usa só os pedidos que falharam.

### Alternativa K: Guardar todo pedido, sem ligação com o aluno

*   **Pros**: Mostra a frequência de cada formulação sem dado ligado ao aluno.
*   **Cons**: Guarda o texto de pedidos atendidos, que a curadoria não usa. O
    texto livre pode trazer dado pessoal mesmo sem `user_id`.
*   **Reason for Rejection**: Rejected by author: guarda texto de pedidos
    atendidos, que a curadoria não usa e que pode trazer dado pessoal.

### Alternativa L: Guardar cada turno da conversa como versão do estudo

*   **Pros**: Histórico completo de cada estudo.
*   **Cons**: A D-245 limita a 50 versões por estudo e só vale para estudo
    salvo. Uma conversa longa estoura o teto.
*   **Reason for Rejection**: Rejected by author: os turnos são estado da
    conversa, descartável. Só entra no histórico o que a pessoa salva.

### Alternativa M: Corrigir só os problemas do teste, sem agente

Primeira versão a testar apenas com as correções e o rótulo do dado, para ter
um número de base antes de decidir a conversa.

*   **Pros**: O teste isola o efeito das correções. Menor escopo.
*   **Cons**: Adia a parte central da visão do autor em um ciclo de teste.
*   **Reason for Rejection**: Rejected by author: adiaria a parte central do
    produto em um ciclo inteiro de teste com alunos. A medição por tarefa e a
    anotação de por onde o aluno entrou separam parte do efeito do agente.

### Alternativa N: Tudo numa fase, um teste só

*   **Pros**: Uma única rodada com alunos.
*   **Cons**: Agente, correções, selo, ícone "i", funil animado e modo aula
    no mesmo teste; um resultado ruim não aponta a causa.
*   **Reason for Rejection**: Rejected by author: um resultado ruim não
    apontaria a causa, e a fase 2 não tem evidência do teste do TCC que a
    sustente; ela espera o resultado deste teste.

### Alternativa O: Visual primeiro (ícone "i" e funil animado na fase 1)

*   **Pros**: O aluno vê a mudança de aparência no primeiro teste.
*   **Cons**: O primeiro teste rodaria com o plano por regras cobrindo 4
    formulações e com a linha de índice sem correção.
*   **Reason for Rejection**: Rejected by author: o teste rodaria sem corrigir
    duas falhas medidas (4 formulações no caminho sem modelo e a linha de
    índice), para entregar um visual que nenhum participante pediu.

### Alternativa P: Reduzir o menu

Cortar o menu de 20 destinos para cerca de cinco, ou mostrar menos destinos
por perfil.

*   **Pros**: Menos opções à vista.
*   **Cons**: A lista do menu alimenta títulos, busca e atalhos em 11 arquivos
    e 31 roteiros de teste. O teste do TCC apontou navegação e reentrada, não
    a quantidade de itens.
*   **Reason for Rejection**: Rejected by author: o teste apontou navegação e
    reentrada, não a quantidade de itens, e cortar o menu mexe em 11 arquivos
    e 31 roteiros de teste sem atacar a falha medida.

### Alternativa Q: Biblioteca de componentes do Databricks

*   **Pros**: Aparência igual à referência com menos trabalho manual.
*   **Cons**: Contraria a D-23 (sem biblioteca externa de componentes). A
    licença da biblioteca do Databricks não foi conferida.
*   **Reason for Rejection**: Rejected by author: contraria a D-23, e a
    licença da biblioteca não foi conferida.

### Alternativa R: Catálogo real como pré-requisito

Esperar o catálogo licenciado (Granta EduPack) ou de fonte aberta aprovada
antes de construir o agente.

*   **Pros**: O agente nasceria sobre dado real.
*   **Cons**: Depende de licença e de autorização por escrito, não de código.
    Nenhuma fonte está aprovada hoje.
*   **Reason for Rejection**: Rejected by author: a licença e a autorização
    não dependem do projeto e não têm data; esperar por elas pararia o
    trabalho de interface, que não depende dos valores do catálogo.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Privacidade.** O servidor grava só os pedidos não entendidos, sem
    `user_id` e sem identificador de conversa, e os apaga ao fim do período de
    testes. Uma linha fixa no painel avisa disso. O texto não vai para logs do
    servidor; vai ao provedor de IA já usado quando o pedido usa o modelo, e
    o painel diz isso.
*   **Cota e carga.** No máximo uma chamada de modelo por requisição a
    `/ai/agent/turn`; "Não é isso" é uma requisição nova. Respostas por regras
    e por ajuste pronto não gastam o contador diário. A rota do
    agente segura uma vaga do portão de pedidos pesados só durante a execução
    da seleção, nunca durante a espera pelo modelo. Critério de aprovação,
    decidido pelo autor em 08/12/2026: com 30 usuários enviando ao mesmo
    tempo, nenhum pedido termina em erro depois dos reenvios automáticos, e
    95% recebem resposta em até 10 s.
*   **Funcionamento sem IA.** Com o provedor `mock`, com a cota esgotada ou com
    o provedor fora do ar, toda jornada deste desenho termina sem tela de
    erro.
*   **Acessibilidade.** A bolinha e o painel funcionam por teclado e leitor de
    tela; o painel prende o foco enquanto aberto. A verificação automática de
    acessibilidade (`e2e/a11y.spec.ts`) cobre as telas novas.
*   **Reversão.** A bolinha e a rota nova ficam atrás de uma configuração
    (`agent_enabled`), lida pelo navegador em `GET /ai/status`. Desligada, o
    aplicativo volta ao comportamento atual: a caixa do Início responde no
    Início e o painel de sugestão reaparece nas 17 páginas. O código do painel
    só é apagado depois do teste com alunos (Q6), num PR próprio; até lá, as
    17 páginas têm os dois caminhos, cada um coberto por teste.
*   **Migração.** Uma migração Alembic, só de acréscimo (tabela
    `agent_request`).

--------------------------------------------------------------------------------

## Riscos e mitigações

| Risco | Efeito | Mitigação |
| :-- | :-- | :-- |
| Texto do aluno com instruções para o modelo | O modelo propõe limite, cenário ou índice fora do pedido | O texto só vai ao plano, que já passa pela ancoragem numérica, pela conferência de entidades e pela regra de origem dos limites (D-224); a sugestão não lê texto e só aceita os 11 tipos de ação com os valores que a tela listou em `allowed` (`ai/suggest.py`). |
| Regra que responde com confiança e erra | O aluno recebe um índice errado sem passar pelo modelo | A resposta mostra a formulação reconhecida e o controle "Não é isso"; os cliques entram na exportação de curadoria como `rule_rejected`, e a medição conta as recusas por formulação (contagem; as respostas aceitas não são gravadas). |
| Plano enviado pelo navegador alterado | Limite ou cenário forjado entra na execução | A reexecução usa o caminho de `/ai/plan/run`: limites de cenário são relidos da tabela, e `sugestao_ia` só roda com `confirmed` e depois de passar de novo pela checagem de unidade e faixa. |
| Portão de pedidos pesados com 2 vagas por processo, e produção com um processo | Com a turma enviando junto, pedidos esperam e recebem 503; outras telas pesadas perdem vaga | A vaga cobre só a execução da seleção, não a espera pelo modelo (seção 1). A bolinha reenvia sozinha até 2 vezes, sem gastar cota de novo. A simulação de carga tem de passar o critério do NFR (nenhuma falha depois dos reenvios, 95% em até 10 s); se não passar, o autor decide entre mais vagas, se a memória da máquina permitir (D-231), e uma máquina maior. |
| Limite por minuto ou por dia do projeto atingido em aula | Pedidos fora das formulações ficam sem modelo para a turma toda | Regras primeiro: os enunciados clássicos não gastam cota. Caminho sem modelo com os 10 casos de carga (G2, G3) e aviso de uma linha; nenhuma tela de erro. |
| Apelido do modelo trocado pelo provedor no meio do teste | Respostas mudam entre alunos e a medição perde comparabilidade | Fixar a versão do modelo antes do teste (Q7). |
| Exportação de curadoria num repositório com logs e artefatos públicos | Texto livre de alunos legível por qualquer pessoa | O texto nunca vai ao log; o CSV sai cifrado com a senha de `AGENT_EXPORT_PASSPHRASE`, e o artefato vive 1 dia. Não há página nem rota que mostre o texto dentro do app. |
| Teste com várias mudanças juntas e turma pequena | Um resultado bom ou ruim não aponta a causa | Medição por tarefa pelo protocolo de `docs/11-usabilidade.md`, com anotação de por onde o aluno entrou; o SUS não é usado como prova de causa. |

--------------------------------------------------------------------------------

### Additional Resources

*   [`concepts_brief.md`](../../concepts_brief.md): revisão por sete revisores
    e decisões do autor.
*   [`analise_tcc_e_databricks.md`](../../analise_tcc_e_databricks.md) e
    [`databricks_observacoes.md`](../../databricks_observacoes.md): análise do
    TCC e notas sobre a interface do Databricks.
*   Monografia do TCC, Seção 5.4 e Tabela 10 (teste de usabilidade).
*   `docs/09-camada-ia.md`, `docs/15-dados-demonstrativos.md`,
    `docs/catalogo/fontes.md`.
*   Decisões que este desenho toca, todas em
    [`docs/DECISIONS.md`](../DECISIONS.md): D-23 (design system próprio, sem
    biblioteca externa), D-138 (aviso de demonstração retirado), D-208 (edição
    do catálogo compartilhado), D-224 e D-225 (origens de um limite no
    assistente de projeto e a interface dele), D-228 (sugestão por tela),
    D-229 (painel "Sugestão da IA"), D-231 (memória da API em produção),
    D-245 (histórico de versões do estudo), D-258 e D-259 (bandeja e faixa
    "Da bandeja"); ADR 0004 (geometria de gráficos calculada no servidor).

### Future Improvements

*   **Gráficos livres pelo agente.** Um tipo de ação novo que monta um gráfico
    a partir de um pedido (barras por classe, dispersão de duas propriedades),
    com a geometria calculada no servidor.
*   **Pedidos relativos ao resultado.** "Mais leve que o segundo colocado",
    com uma origem de número nova e revisão da D-224.
*   **Conversas guardadas.** Reabrir conversas antigas a partir do servidor.
*   **Fase 2: ícone "i" e funil animado.** Menos texto na tela, com as
    explicações atrás de um ícone "i", e um funil de seleção animado em SVG e
    CSS. Desenho próprio, escrito com o resultado do teste deste.
*   **Modo aula.** O professor marca o estudo antes de exportar; num estudo
    importado com a marca, o agente pede a proposta do aluno para cada etapa
    e compara com a resposta do servidor antes de revelar. O arquivo do estudo
    é editável, então a marca é um incentivo, não uma trava.
*   **Turma e papel de professor.** Modo aula por turma, com acompanhamento.
*   **Catálogo oficial.** Troca do catálogo de demonstração quando a licença
    do Granta EduPack ou uma fonte aberta estiver aprovada.
*   **Trava de provedor fora do ar.** Depois de algumas falhas seguidas do
    provedor, o agente deixa de chamar o modelo por alguns minutos e responde
    só pelas regras, sem esperar o tempo limite de cada pedido.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Os caminhos são relativos à raiz do repositório. As decisões novas recebem os
números D-265 a D-268, na ordem do primeiro bloco de cada uma; o Bloco 7 é a
segunda parte da D-267. Cada bloco é uma
entrega que pode virar um PR; a ordem dos blocos segue a ordem de corte das
metas.

### Target Files to Create/Modify

#### Bloco 1: Selo de dado de demonstração (D-265, reverte o item 4 da D-138)

| Arquivo | Ação | O que muda e por quê |
| :-- | :-- | :-- |
| `apps/api/app/domain/demo_flag.py` | Criar | Função pura `includes_demo`: recebe as marcas `is_demo` dos materiais e das fontes de valor usados e devolve verdadeiro se alguma for verdadeira. Único lugar da regra. |
| `apps/api/app/schemas/material.py` | Modificar | Ficha e listagem de material passam a devolver `includes_demo`. |
| `apps/api/app/schemas/selection.py` | Modificar | Resultado da seleção devolve `includes_demo` do conjunto. |
| `apps/api/app/schemas/charts.py` | Modificar | Cabeçalho do mapa devolve `includes_demo`. |
| `apps/api/app/schemas/ai.py` | Modificar | Resposta do plano devolve `includes_demo`. |
| `apps/api/app/repositories/demo_flag_repository.py` | Criar | As marcas `is_demo` dos registros e das fontes de uma resposta, em consultas com `DISTINCT`. |
| `apps/api/app/repositories/material_repository.py` | Modificar | `ValueFacts.demo_sources`, contado na agregação da listagem (D-231). |
| `apps/api/app/services/material_service.py` | Modificar | Preenche `includes_demo` chamando a função de domínio. |
| `apps/api/app/services/selection_service.py` | Modificar | Idem, para o resultado. |
| `apps/api/app/services/chart_service.py` | Modificar | Idem, para os mapas. |
| `apps/api/app/services/ai_plan.py` | Modificar | Idem, para o plano executado. |
| `apps/api/app/tests/test_demo_flag.py` | Criar | Nenhuma marca, marca só no material, marca só na fonte, material sem fonte. |
| `apps/api/app/tests/test_selection_api.py` | Modificar | O resultado da seleção traz `includes_demo`. |
| `packages/shared-types/index.ts` | Modificar | Campo `includes_demo` nos tipos de material, seleção, mapa e plano (D-16/M4; `apps/web/lib/types.ts` só reexporta). |
| `apps/web/components/ui/DemoDataBadge.tsx` | Criar | Selo visível "Dado de demonstração", com texto e cor por token. |
| `apps/web/components/ui/index.ts` | Modificar | Exporta o selo. |
| `apps/web/lib/i18n.ts` | Modificar | Texto do selo. |
| `apps/web/components/selection/ResultsView.tsx` | Modificar | Selo no topo do resultado. |
| `apps/web/app/app/materiais/[id]/page.tsx` | Modificar | Selo na ficha. |
| `apps/web/components/charts/ChartFrame.tsx` | Modificar | Selo na moldura dos mapas e figuras. |
| `apps/web/components/ai/PlanComponentCard.tsx` | Modificar | Selo em cada parte da resposta do agente, ao lado da lista de materiais (cada parte tem a sua execução). |
| `apps/web/components/charts/AshbyMap.tsx` | Modificar | Passa o `includes_demo` do mapa à moldura. |
| `apps/web/app/app/estilo/page.tsx` | Modificar | O selo entre as primitivas documentadas ao vivo. |
| `apps/web/components/ui/DemoDataBadge.test.tsx` | Criar | Aparece com `includes_demo` verdadeiro e some com falso. |

Os exportadores não mudam: os arquivos exportados seguem sem aviso
(D-138, `docs/CLAUDE.md` §1.8).

#### Bloco 2: Correções do teste do TCC

Feito na D-269 (09/12/2026), com dois desvios desta tabela: "voltar ao estudo" é fechar a ficha aberta ao lado do resultado
(`CandidatePeek`), porque o resultado vive na página e sair dela o perdia; e Dimensionar com a bandeja, mais os parâmetros do
estudo na URL de Dimensionar, Custo e Eco, ficaram para depois, porque a API do Dimensionar não aceita uma lista de materiais.
Esses dois feitos na D-270 (`SolveRequest.material_ids`, `lib/studyLinks.ts`).

| Arquivo | Ação | O que muda e por quê |
| :-- | :-- | :-- |
| `apps/web/app/app/mapas/page.tsx` | Modificar | Ao abrir a partir de um estudo, a linha do índice já vem traçada. Campo de busca de material por nome. |
| `apps/web/app/app/mapas/IndexLineControl.tsx` | Modificar | Mostra a inclinação e o rótulo do lado dos melhores, vindo do servidor. |
| `apps/web/app/app/mapas/PointList.tsx` | Modificar | Busca por nome destaca o ponto. |
| `apps/web/app/app/mapas/mapUrl.ts`, `url-state.ts` | Modificar | Parâmetro de índice na URL; o material buscado usa o `?destaque=` que já existe. |
| `apps/api/app/schemas/charts.py`, `apps/api/app/services/chart_service.py` | Modificar | `IndexLineOut` já devolve `slope`, `better_ids` e `worse_ids`; ganha só o rótulo do lado dos melhores (ADR 0004). |
| `apps/api/app/tests/test_map_index_line.py` | Modificar | Lado dos melhores para objetivo de maximizar e de minimizar. |
| `apps/web/components/selection/ResultsView.tsx` | Modificar | Exportar pelo menu único de `ExportButtons`; "levar para a bandeja" com os materiais do resultado (D-258, D-259); links para Dimensionar, Custo e Eco com os parâmetros do estudo na URL (os links para Mapas e Comparar já existem); nome do material abre a ficha. |
| `apps/web/components/ExportButtons.tsx` | Modificar | Variante compacta, usada no resultado e na resposta do agente. |
| `apps/web/app/app/dimensionar/page.tsx` | Modificar | Ganha a faixa da bandeja (`TrayStrip`, `useTrayDrop`), como Custo, Eco e Comparar já têm. |
| `apps/web/app/app/dimensionar/page.tsx`, `custo/page.tsx`, `eco/page.tsx` | Modificar | Leem os parâmetros do estudo recebidos na URL. |
| `apps/web/app/app/materiais/[id]/page.tsx` | Modificar | "Voltar ao estudo" quando a ficha foi aberta a partir de um resultado. |
| `apps/web/lib/errors.ts`, `apps/web/lib/i18n-errors.ts` | Modificar | Cada mensagem diz o que aconteceu e o próximo passo. |
| `apps/web/components/home/FirstUseGuide.tsx` | Modificar | Vira passo a passo opcional, que pode ser reaberto. |
| `apps/web/lib/errors.test.ts`, `apps/web/app/app/mapas/mapas.test.tsx`, `apps/web/app/app/selecao/selecao.test.tsx` | Modificar | Cobrem as mudanças. |
| `apps/web/e2e/mapa-para-selecao.spec.ts`, `mapas.spec.ts`, `laudo.spec.ts` | Modificar | Jornadas de linha de índice, busca e exportação. |

#### Bloco 3: Rota do agente, regras primeiro e caminho sem modelo (D-266)

> **Entregue em 09/12/2026 (D-266).** Desvios: o `force_model` vai ao modelo sem o registro `rule_rejected`, que espera a
> tabela `agent_request` do Bloco 6; os ajustes chegam à execução por `class_slugs` no componente do plano, lendo a árvore de
> classes por `ChartRepository.class_parents`; pedido de várias partes (roupa, prédio) respondido pelas regras não nomeia uma
> formulação; a carga roda no provedor simulado, em processo, e mediu p95 de 5,2 s no pior cenário.

| Arquivo | Ação | O que muda e por quê |
| :-- | :-- | :-- |
| `apps/api/app/schemas/ai.py` | Modificar | `AgentTurnRequest` (com `force_model`) e `AgentTurnResponse` (com `template`). `SuggestRequest` não muda. |
| `apps/api/app/services/ai_agent.py` | Criar | Regra de roteamento (texto → plano, clique → sugestão), aplicação de `action`, montagem do texto da resposta e chamada aos serviços de plano e de sugestão. Pega a vaga do portão (`get_gate().slot()`) só em volta da execução da seleção. Sem acesso direto ao banco. |
| `apps/api/app/domain/agent_adjustments.py` | Criar | Os ajustes prontos como operações puras sobre o plano ("sem polímeros", "só metais", "mais barato", "trocar objetivo para custo"). |
| `apps/api/app/services/ai_service.py` | Modificar | `AIService` ganha o turno do agente: no plano, chama `confident_rule_plan` primeiro e o modelo só quando as regras não resolvem ou com `force_model`; na sugestão, o caminho atual. Mantém os caches e o contador diário e devolve as perguntas de exemplo geradas das formulações. O aviso de cota distingue minuto do projeto, dia do projeto e limite do aluno, com `quota_message` de `ai/google_quota.py`. `plan()`, usado por `/ai/plan`, mantém a ordem atual. |
| `apps/api/app/ai/rule_plan.py` | Modificar | `confident_rule_plan(context)`: o plano por regras só quando há uma formulação sem empate e todo número com unidade do texto virou limite `usuario`; senão, nada. `rule_plan` não muda neste bloco (muda no Bloco 5). |
| `apps/api/app/domain/study_templates.py` | Modificar | `match_templates(text)`: as formulações com o número de palavras reconhecidas de cada uma. `nearest_template` não muda neste bloco; o Bloco 5 muda o resultado dela. |
| `apps/api/app/services/ai_plan.py` | Modificar | Aceita um plano existente mais uma operação de ajuste, e reexecuta pelo caminho de `/ai/plan/run`, com o campo `confirmed` que já existe. |
| `apps/api/app/routers/ai.py` | Modificar | `POST /ai/agent/turn`, **sem** a dependência `heavy_request`: a vaga é pega dentro de `ai_agent.py`, só na execução. Sem regra de negócio no router. |
| `apps/api/app/config.py` | Modificar | `agent_enabled`. |
| `apps/api/app/schemas/ai.py` (mesmo arquivo acima) | Modificar | `AIStatusOut` ganha `agent_enabled`, para o navegador saber se mostra a bolinha sem novo build, e `agent_examples`, as perguntas de exemplo geradas das formulações, que o painel mostra como chips antes da primeira mensagem. |
| `.env.example`, `apps/api/.env.example` | Modificar | Variável nova `AGENT_ENABLED`, nos dois arquivos de exemplo. |
| `apps/api/app/tests/test_ai_agent.py` | Criar | Roteamento nos três casos; texto digitado numa tela de ferramenta vai ao plano; texto com um plano na conversa monta um estudo novo e não lê o plano anterior; regras respondem sem chamada de modelo quando há uma formulação e todo número está ancorado; empate ou número não ancorado vai ao modelo; `force_model` pula as regras e grava `rule_rejected`; a vaga do portão não é pega durante a chamada ao modelo; 503 com `Retry-After` quando o portão está cheio, e o reenvio do mesmo texto não gasta cota; ajuste sem chamada de modelo; limite `sugestao_ia` nunca aplicado sem `confirmed`; "ok" em texto não confirma; resposta por regras quando a cota acaba; perguntas de exemplo, uma por formulação. |
| `apps/api/app/tests/test_ai_plan.py`, `test_ai_quota.py`, `test_use_scenarios.py` | Modificar | Ajuste no plano; contador não gasto por regras; `match_templates` e `confident_rule_plan`; `nearest_template` com o mesmo resultado de antes neste bloco. |
| `apps/api/scripts/agent_load_test.py` | Criar | Simulação de carga do NFR: 30 usuários ao mesmo tempo, com os reenvios da bolinha, nos três cenários de "Carga" no Verification Plan; imprime falhas e o percentil 95 do tempo de resposta. |

#### Bloco 4: Bolinha e painel de conversa (D-266)

> **Entregue em 10/12/2026 (D-266).** Desvios: as 17 páginas não mudaram, porque o `AISuggestPanel` registra a tela no
> provedor e some quando a bolinha está ligada; o `PlanView` não ganhou variante compacta; `AGENT_ENABLED` segue `false`
> como padrão do código e está ligado em produção desde 11/12/2026. `e2e/agente.spec.ts` (Sessão 231) cobre a CUJ 1 no
> navegador; as CUJ 2 a 4 não são alcançáveis com o provedor `mock` e ficam em `test_ai_agent.py` e no Vitest.

| Arquivo | Ação | O que muda e por quê |
| :-- | :-- | :-- |
| `apps/web/components/agent/AgentBubble.tsx` | Criar | Botão flutuante arrastável por ponteiro e teclado; encosta na borda mais próxima, em qualquer altura (D-272). |
| `apps/web/components/agent/AgentPanel.tsx` | Criar | Painel de conversa sobre `SidePeek`, com mensagens em `ChatLog`/`ChatMessage`, perguntas de exemplo como chips, caixa de texto, ajustes prontos, aviso de modo sem modelo, controle "Não é isso" nas respostas por regras e botão "Sugerir para esta tela" quando há ferramenta aberta. |
| `apps/web/components/agent/AgentContext.tsx` | Criar | Provedor em que cada página registra ferramenta e estado da tela. |
| `apps/web/components/agent/useAgent.ts` | Criar | Estado da conversa e chamada à rota; uma chamada por vez, cancelável. No 503, reenvia sozinho até 2 vezes, esperando o `Retry-After`, e depois mostra "Tentar de novo" sem perder o texto. |
| `apps/web/components/agent/AgentMessage.tsx` | Criar | Desenha uma resposta de plano (com `PlanView`) ou de sugestão (com os cartões de ação). |
| `apps/web/components/agent/bubblePosition.ts` | Criar | Cálculo do lado e da altura (D-272) e leitura/gravação em `localStorage`. |
| `apps/web/components/agent/*.test.tsx`, `bubblePosition.test.ts` | Criar | Arrasto, teclado, foco, cota esgotada, "Não é isso", sugestão por clique, reenvio depois de 503. |
| `apps/web/app/app/layout.tsx` | Modificar | Monta o provedor e a bolinha, ao lado da bandeja. |
| `apps/web/lib/api.ts` | Modificar | `agentTurn`; leitura de `agent_enabled` em `getAIStatus`. |
| `packages/shared-types/index.ts` | Modificar | Tipos da rota e `agent_enabled` no status (D-16/M4). |
| `apps/web/lib/ai/planMemory.ts`, `usePlanMemory.ts` | Modificar | Espaço `agente` em `sessionStorage`. |
| `apps/web/lib/i18n-plan.ts`, `i18n-suggest.ts` | Modificar | Textos da bolinha e do painel. |
| `apps/web/components/ai/PlanView.tsx`, `PlanComponentCard.tsx` | Modificar | Variante compacta para o painel; pendências com o controle "Aplicar". |
| `apps/web/components/ai/AISuggestPanel.tsx` | Modificar | Os cartões de ação são extraídos para uso pela bolinha; o painel some quando `agent_enabled`. |
| `apps/web/components/home/HomeComposer.tsx` | Modificar | Ao enviar, abre a bolinha com o pedido, em vez de mostrar a resposta no Início. |
| As 17 páginas que usam `AISuggestPanel`: `apps/web/app/app/admin/classes/page.tsx`, `admin/propriedades/page.tsx`, `baterias/page.tsx`, `catalogo/page.tsx`, `comparar/page.tsx`, `custo/page.tsx`, `dimensionar/page.tsx`, `eco/page.tsx`, `glossario/page.tsx`, `importar/page.tsx`, `mapas/page.tsx`, `materiais/[id]/page.tsx`, `meus-registros/page.tsx`, `painel/page.tsx`, `processos/page.tsx`, `processos/[slug]/page.tsx`, `sintetizar/page.tsx` | Modificar | Registram o contexto no provedor e deixam de desenhar o painel quando `agent_enabled` está ligado. `selecao/steps/FunctionStep.tsx` não muda: o `AIAssistPanel` fica. |
| `apps/web/components/home/composer.test.tsx`, `inicio.test.tsx`, `apps/web/components/ai/AISuggestPanel.test.tsx`, `PlanView.test.tsx`, `apps/web/lib/ai/planMemory.test.ts` | Modificar | Comportamento novo. |
| `apps/web/e2e/agente.spec.ts` | Criar | CUJ 1 a 4, com o provedor simulado. |
| `apps/web/e2e/assistente-projeto.spec.ts`, `sugestao-ia.spec.ts`, `a11y.spec.ts`, `mobile.spec.ts` | Modificar | A entrada passa pela bolinha; acessibilidade e tela estreita. |

#### Bloco 5: Casos de carga alcançáveis pelo texto (D-267, primeira parte)

> **Entregue em 10/12/2026 (D-267).** Desvios: `nearest_template` devolve `None` no empate entre formulações de índices
> diferentes (em vez de desempatar pela ordem), porque os chamadores a usam para escolher o índice; `test_load_cases.py` não
> mudou, e a exigência de palavras em todo caso está em `test_study_templates.py`.

| Arquivo | Ação | O que muda e por quê |
| :-- | :-- | :-- |
| `apps/api/app/calculations/load_cases.py` | Modificar | Campo de palavras do enunciado em cada um dos 10 casos de carga (tirante por rigidez e por resistência, componente axial por escoamento, placa por rigidez, viga por rigidez e por resistência, coluna em flambagem, e as três de seção circular). |
| `apps/api/app/domain/study_templates.py` | Modificar | Gera uma formulação a partir de cada caso de carga, com o índice do caso, em vez de repetir o índice à mão. `pilar*`, `haste*` e `barra*` saem da formulação da viga e vão para coluna e tirante. Os empates saem de `match_templates` (Bloco 3). Isso muda de propósito o resultado de `nearest_template` para os enunciados com essas palavras, e com ele o que `ai_plan.py` e o plano por regras de `/ai/plan` veem. |
| `apps/api/app/ai/rule_plan.py` | Modificar | Em empate, devolve a pergunta "qual destes casos?" em vez de escolher. Vale também para o plano por regras de `/ai/plan` quando o modelo falha. |
| `apps/api/app/tests/test_study_templates.py`, `test_load_cases.py` | Criar/Modificar | Cada formulação é alcançada por seus enunciados de exemplo; todo caso de carga tem palavras; todo `index_slug` existe no catálogo; empates. `test_use_scenarios.py` recebe as expectativas novas de `nearest_template`. |
| `apps/api/app/tests/test_rule_plan_coverage.py` | Criar | Lista de enunciados clássicos de Ashby com o índice esperado. É o arquivo que recebe a lista de exercícios da disciplina quando ela chegar. |

#### Bloco 6: Registro de pedidos não entendidos e curadoria (D-268)

> **Entregue em 10/12/2026 (D-268).** Desvios: "não entendido" é o pedido que o modelo não respondeu e as regras não leram
> (nem formulação sem empate nem arquétipo), porque o servidor sempre completa um índice inicial e "plano sem índice" quase
> nunca acontece; a limpeza tem duas ações (`limpar_pedidos_agente_vencidos` e `limpar_pedidos_agente_todos`); o painel
> manda a tela atual (`tool`) com o texto, só para o registro.

| Arquivo | Ação | O que muda e por quê |
| :-- | :-- | :-- |
| `apps/api/app/models/agent_request.py` | Criar | Modelo da tabela `agent_request`, sem `user_id` e sem identificador de conversa. |
| `apps/api/app/models/__init__.py` | Modificar | Registra o modelo. |
| `apps/api/alembic/versions/<novo>_agent_request.py` | Criar | Tabela e índices (por data e por desfecho). |
| `apps/api/app/repositories/agent_request_repository.py` | Criar | Gravar, listar para a exportação, apagar tudo ou apagar o que passou do prazo. |
| `apps/api/app/services/agent_log_service.py` | Criar | Decide se um pedido é gravado (só com `outcome` diferente de atendido) e monta as linhas da exportação, com o texto normalizado (`text_fold.py`). |
| `apps/api/app/services/ai_agent.py` | Modificar | Depois de responder, entrega o desfecho ao serviço de registro. |
| `apps/api/app/config.py` | Modificar | `agent_log_retention_days = 180`. |
| `apps/api/app/admin/purge_agent_requests.py` | Criar | `python -m app.admin.purge_agent_requests`: apaga os registros vencidos ou, com `--all`, todos, ao fim do período de testes. |
| `apps/api/app/admin/export_agent_requests.py` | Criar | `python -m app.admin.export_agent_requests --out <arquivo>`: grava o CSV de curadoria, com escape de planilha (`exporters/cells.py`), e imprime só a contagem de linhas. Erro de banco sai só com o nome da classe, como nos CLIs do Cérebro. |
| `.github/workflows/admin-banco.yml` | Modificar | Duas ações novas: a limpeza e `exportar_pedidos_agente`, que exige o segredo `AGENT_EXPORT_PASSPHRASE`, cifra o CSV com `openssl enc -aes-256-cbc -pbkdf2` e publica só o arquivo cifrado, com `retention-days: 1`. |
| `apps/api/app/tests/test_agent_log.py` | Criar | Pedido atendido não é gravado; pedido não entendido é gravado sem identidade; retenção; limpeza total; exportação com texto normalizado, escape de fórmula de planilha e nenhum texto de pedido na saída padrão (CUJ 5). |
| `apps/web/components/agent/AgentNotice.tsx` | Criar | Linha fixa do painel: o que é guardado, sem nome, e que o texto vai ao provedor de IA. |

#### Bloco 7: Índices novos (D-267, segunda parte)

> **Entregue em 10/12/2026 (D-271).** Desvios: vaso de pressão e térmicos entram só como formulação, sem caso de carga nem
> gêmeo de custo (não minimizam massa); o eixo em torção, a mola e a placa por resistência têm caso de carga; não há mapa
> para a mola leve nem para o isolamento por pouco tempo.

| Arquivo | Ação | O que muda e por quê |
| :-- | :-- | :-- |
| `apps/api/app/db/seed.py` | Modificar | Índices novos no catálogo, cada um com expressão e versão por custo: placa por resistência (σy^1/2/ρ), mola (σy²/E), vaso de pressão por escoamento antes da fratura (K1c/σy) e por vazamento antes da ruptura (K1c²/σy), térmicos (condutividade, difusividade). |
| `apps/api/app/calculations/load_cases.py` | Modificar | Um caso de carga com derivação e fonte para cada índice novo. |
| `apps/api/app/domain/study_templates.py` | Modificar | Formulações ligadas aos índices novos; a mola e o trocador de calor ganham `index_slug`. |
| `apps/api/app/domain/map_presets.py` | Modificar | Mapa pronto para cada índice novo. |
| `apps/api/app/tests/test_load_cases.py`, `test_study_templates.py`, `test_rule_plan_coverage.py`, `test_map_index_line.py` | Modificar | Um caso numérico conferido à mão por índice; inclinação da linha. |

O eixo em torção usa `modulo_cisalhamento`, que já existe
(`db/property_catalog_extended.py`, e derivado de E e ν em
`db/seed_demo_extended_props.py`, com a mesma relação de
`calculations/elastic_constants.py`). Nenhuma propriedade nova entra.

#### Documentação (no mesmo PR de cada bloco)

| Arquivo | Ação | O que muda e por quê |
| :-- | :-- | :-- |
| `docs/DECISIONS.md` | Modificar | D-265 a D-268, acrescentadas por trecho; nota na D-138 dizendo que o item 4 foi revertido pela D-265. |
| `CLAUDE.md` | Modificar | Princípio 6: o selo de dado de demonstração volta à tela; os arquivos exportados seguem sem aviso. |
| `docs/09-camada-ia.md` | Modificar | Rota do agente, roteamento, caminho sem modelo, registro de pedidos não entendidos. |
| `docs/15-dados-demonstrativos.md` | Modificar | Selo de dado de demonstração na tela. |
| `docs/04-metodologia-selecao.md`, `docs/07-selecao-deterministica.md` | Modificar | Índices e casos de carga novos, com fonte. |
| `docs/11-usabilidade.md` | Modificar | Protocolo do teste com alunos, tarefas e medidas, com o registro de por onde cada tarefa começou (bolinha ou menu) e os alvos numéricos de "Critérios de sucesso". |
| `docs/03-modelo-de-dados.md` | Modificar | Tabela `agent_request`. |
| `docs/08-visualizacao.md` | Modificar | Lado dos melhores na linha de índice. |
| `docs/13-deploy.md` | Modificar | Configurações novas, limpeza de registros vencidos e a exportação de curadoria, com o segredo `AGENT_EXPORT_PASSPHRASE` e o comando para decifrar o artefato. |
| `docs/REGRAS_POR_AREA.md` | Modificar | Área nova "Agente". |
| `docs/TODO.md`, `docs/CHANGELOG_SESSION.md`, `docs/PROJECT_CONTEXT.md`, `README.md` | Modificar | Estado, contagem de testes e pendências, por trecho. |
| `.claude/rules/backend-ai-exporters.md`, `.claude/rules/frontend-design-system.md` | Modificar | Regras da rota do agente e dos componentes novos. |

### Verification Plan

*   **Compilation/Build**: `npm run build` em `apps/web`; `alembic upgrade head`
    seguido de `python -m app.db.seed` num banco limpo, em `apps/api`.
*   **Unit Tests**: `pytest` em `apps/api`; `npm run test` em `apps/web`.
*   **Static Analysis & Linting**: `ruff check app`, `black --check app`,
    `npm run typecheck`, `npm run lint`.
*   **Test Coverage Requirement**: todo cálculo novo tem teste com um caso
    conferido à mão (cada índice, cada caso de carga, a função
    `includes_demo`). Toda regra de roteamento do agente tem teste.
*   **E2E/Integration**: `npx playwright test` em `apps/web`, com o provedor
    simulado. A suíte nova `agente.spec.ts` cobre as CUJ 1 a 4. A CUJ 5 não
    tem tela: é coberta por `test_agent_log.py`.
*   **Cobertura do plano por regras**: `test_rule_plan_coverage.py` imprime
    quantos enunciados da lista chegam ao índice esperado. Alvo antes do
    primeiro teste: todos os enunciados dos 10 casos de carga.
*   **Carga**: `apps/api/scripts/agent_load_test.py` simula 30 usuários
    enviando ao agente ao mesmo tempo, com os reenvios da bolinha, em dois
    três cenários, todos injetados pelo próprio script, sem variável de
    produção nova: provedor simulado com atraso de 5 s por chamada de
    modelo, para provar que a espera pelo modelo não segura vaga; provedor
    simulado que devolve 429 depois de 15 pedidos no mesmo minuto, como o
    limite do projeto, para provar que os pedidos seguintes caem nas regras
    com o aviso da cota do minuto; e provedor real fora da cota, respondendo
    por regras. Aprovação nos três: nenhum pedido termina em erro depois dos
    reenvios, e 95% recebem resposta em até 10 s.
*   **Teste com alunos**: as tarefas T1 a T6 do teste do TCC, mais uma
    tarefa de linha de índice. Medidas: conclusão por tarefa, tempo por
    tarefa, entrada pela bolinha ou pelo menu (anotada pelo observador),
    perguntas de clareza e de operação, percepção de dado de demonstração,
    SUS. Aprovação: os alvos da tabela "Critérios de sucesso" (Goals).

--------------------------------------------------------------------------------

<!-- Provenance: Indicates initial structural drafting via EGM. -->

*Drafted with EGM*
