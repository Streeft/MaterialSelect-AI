# Teste de usabilidade (§3.5 da proposta e etapa 9 do plano de UX)

O teste avalia três coisas: a **clareza dos critérios**, a **facilidade de operação** e a **utilidade percebida**. Ele vira
rotina: repete-se a cada rodada grande de mudança, com as mesmas tarefas, para comparar com a rodada anterior.

| Rodada | Quando | Quem | Estado |
|---|---|---|---|
| 1 | Novembro de 2026, para o TCC | 7 pessoas: 4 professores, 2 pós-graduandos e 1 profissional que leciona | Feita. Resultados na monografia (Seção 5.4 e Tabela 10) e na seção 6 abaixo |
| 2 | Depois do plano de UX (etapas 1 a 8, D-275 a D-292) | 5 pessoas | **Pronta para aplicar.** Quem aplica é o autor. A coluna "Rodada 2" da seção 6 só recebe números de sessões observadas |

Este documento é o instrumento: participantes, roteiro, formulário, a comparação entre rodadas e a tabela das melhorias.

---

## 1. O que está sendo medido

| Eixo | Pergunta que a sessão responde | Onde ela se decide |
|---|---|---|
| **Clareza dos critérios** | A pessoa diz, com as próprias palavras, *por que* um material ficou à frente do outro e qual limite eliminou os demais? | Cartão do índice, funil, tabela de contribuições, origem de cada valor, seta "melhor para cá" no mapa |
| **Facilidade de operação** | Ela vai do enunciado ao relatório sem ajuda, sem voltar atrás por engano e sabendo em que etapa está? | Etapas da Seleção, contador de candidatos, "Próximos passos", navegação entre telas |
| **Utilidade percebida** | Ela usaria o app numa disciplina, num trabalho ou numa triagem inicial? Em que ajudou, e o que ele não substitui? | Entrevista final |

Registre os eixos separadamente. Uma tela fácil de operar que esconde o critério vai bem no segundo eixo e mal no primeiro, e
esse é o risco de uma ferramenta de seleção.

---

## 2. Participantes e condições

- **Quantidade:** 5 sessões na rodada 2 (plano de UX, D1). Abaixo de 5, um problema não se repete o bastante para separar
  defeito de acaso.
- **Perfil:** quem já estudou seleção de materiais e **nunca usou este app**. Quem participou da rodada 1 não serve: já conhece
  o caminho. A rodada 1 teve só professores e pós-graduandos. Se a rodada 2 tiver estudantes de graduação, anote isso ao lado
  dos números, porque perfis diferentes mudam o resultado tanto quanto a tela.
- **Duração:** 40 a 50 minutos. 5 de conversa, 25 a 30 de tarefas, 10 de entrevista.
- **Ambiente:** o navegador da própria pessoa, na largura que ela usa. Anote a largura e o aparelho.
- **Versão:** anote o commit da `main` no dia (`git log -1 --format=%h origin/main`) e não implante nada durante a rodada. Se o
  agente usar um modelo de IA, fixe a versão antes (Q7 de `docs/designs/agente-de-conversa.md`).
- **Consentimento:** explique que a sessão avalia o app, não a pessoa, que ela pode parar quando quiser e o que será anotado
  (anotações e, se ela autorizar, a tela). Sem autorização, só anotações.
- **Dado de demonstração:** **não avise** que os valores são fictícios. Perceber isso pela tela é uma das medidas (T9). O selo
  "Dado de demonstração" está na tela desde a D-265. Só depois da T9, se a pessoa não percebeu, conte a ela.

### O que o observador faz e não faz

Não ajude. A pergunta é se a pessoa chega ao relatório **sem ajuda**, e uma dica apaga o único dado que interessa. Diante de
uma pergunta, devolva: "o que você faria se eu não estivesse aqui?".

Se ela ficar travada mais de 3 minutos numa tarefa, marque **não concluída**, mostre o caminho e siga. A tarefa seguinte ainda
produz dado.

Peça que pense em voz alta. As frases de dúvida ("acho que isso aqui é…") valem mais que as de sucesso.

Anote **por onde a pessoa entrou** em cada tarefa: pelo menu, pela conversa com o agente ou por um botão de "Próximos passos".

---

## 3. Roteiro de tarefas

A pessoa recebe **o enunciado**, não a sequência de cliques. O caminho é o que se mede.

### Enunciado entregue

> Você precisa escolher um material para a **longarina de uma bicicleta de competição**: uma viga que trabalha em flexão,
> precisa ser a mais leve possível e não pode falhar em serviço.
>
> Limites do projeto:
> - módulo de Young de pelo menos **70 GPa**;
> - limite de escoamento de pelo menos **200 MPa**;
> - temperatura máxima de serviço acima de **80 °C**.
>
> Entre os materiais que atendem a tudo isso, você quer o que der a **viga mais leve para a mesma rigidez**.
>
> Ao final, produza um **relatório** com a recomendação e com o que a sustenta.

O enunciado é o mesmo da rodada 1, para comparar. Ele deixa pelo menos 5 candidatos no catálogo de produção, e
`apps/api/app/tests/test_selection_example.py` falha se isso deixar de valer. Se o catálogo mudar antes da rodada, rode esse
teste.

### Tarefas

T1 a T6 são as da rodada 1 e entram na taxa de conclusão. T7 continua opcional. T8 e T9 são novas e ficam fora da taxa, para a
comparação com a rodada 1 valer.

| # | Tarefa | Concluída quando… | O que observar |
|---|---|---|---|
| T1 | Encontre a ferramenta e comece um estudo a partir do enunciado | A pessoa chega à Seleção e escreve a função | Ela leu o Início como método ou como menu? Entrou pelo menu ou pela conversa com o agente? |
| T2 | Escolha o objetivo | Um índice de desempenho está escolhido e os pesos somam 1 | Leu as hipóteses do índice? Sabe dizer o que ele supõe? |
| T3 | Registre os três limites | Os três aparecem na lista, com unidade | Conferiu a unidade (GPa, MPa, °C)? Notou o contador de candidatos? |
| T4 | Execute e leia o resultado | Ela nomeia o primeiro colocado **e diz por quê** | Achou o funil? Entendeu quem foi excluído, e quem saiu por **dado ausente**? |
| T5 | Verifique de onde veio um número | Ela abre a origem de um valor e diz a unidade original e a fonte | Descobriu que o valor é clicável? |
| T6 | Exporte o relatório | O arquivo é baixado ou aberto | Achou onde exportar? Escolheu o formato de propósito? |
| T7 | *(opcional)* Compare os dois primeiros colocados | Ela abre o comparador com os dois e diz onde um ganha do outro | Achou o comparador? Entendeu a escala? |
| T8 | **Nova.** Veja o resultado no mapa e diga de que lado da linha do índice ficam os melhores | Ela mostra a linha e aponta o lado certo | Usou "Ver no mapa" do resultado? Leu a seta "melhor para cá" ou o texto da legenda? |
| T9 | **Nova, sem enunciado.** Ao fim de T4, pergunte só: "o que você acha desses valores?" | Ela diz, sem ser levada, que são de demonstração ou fictícios | Ela viu o selo "Dado de demonstração"? Não pergunte "são reais?", que já dá a resposta |

Anote por tarefa: **sem ajuda / com dificuldade / não concluída**, o tempo e a frase mais reveladora.

> O botão **"Carregar exemplo: viga leve de bicicleta"** resolve T1 a T3 sozinho. Peça que a pessoa **não** o use nessas
> tarefas. Se ela usar mesmo assim, anote como achado: ela preferiu ver um estudo pronto a montar um.

---

## 4. Formulário de coleta

### 4.1 Antes (perfil, 5 perguntas)

1. Formação, semestre ou função, e disciplinas já feitas com seleção de materiais.
2. Já usou CES EduPack, Granta ou parecido? Quanto?
3. Como você escolhe um material hoje? (tabela, livro, orientador, busca…)
4. Já ouviu falar em índice de desempenho ou mapa de Ashby?
5. Largura da janela e aparelho da sessão.

### 4.2 Durante (uma folha por tarefa)

| Campo | Valores |
|---|---|
| Tarefa | T1 … T9 |
| Entrada | menu / agente / Próximos passos / outra |
| Resultado | sem ajuda / com dificuldade / não concluída |
| Tempo | mm:ss |
| Erros de caminho | quantos e quais |
| Hesitações | onde parou, o que releu |
| Citações | o que disse em voz alta |
| Eixo afetado | clareza / operação / utilidade |

### 4.3 Depois: afirmações por eixo

Escala de 1 (discordo totalmente) a 5 (concordo totalmente). São as mesmas da rodada 1.

**Clareza dos critérios**

- C1. Entendi por que o primeiro colocado ficou em primeiro.
- C2. Entendi por que os materiais descartados foram descartados.
- C3. Consegui ver de onde veio cada número que o app mostrou.
- C4. Ficou claro o que o índice de desempenho supõe, e quando ele não vale.
- C5. Ficou claro quais dados eram medidos, importados, estimados ou ausentes.

**Facilidade de operação**

- O1. Soube o que fazer em cada etapa, sem precisar de ajuda.
- O2. Sempre soube em que ponto do processo eu estava.
- O3. Consegui corrigir o que errei sem começar de novo.
- O4. As mensagens de erro me disseram o que fazer.
- O5. O app funcionou bem no tamanho de tela que eu usei.

**Utilidade percebida**

- U1. Usaria este app numa disciplina ou num trabalho.
- U2. O relatório exportado seria útil para entregar ou anexar.
- U3. Confiaria neste app para uma triagem inicial (não para a decisão final).
- U4. O app me ensinou algo sobre o método de seleção.

### 4.4 Depois: SUS (10 itens)

A rodada 1 teve SUS de 63,6. Use a mesma escala de 1 a 5:

1. Eu usaria este app com frequência.
2. Achei o app mais complicado do que precisava ser.
3. Achei o app fácil de usar.
4. Eu precisaria da ajuda de alguém que entende do app para conseguir usá-lo.
5. As partes do app funcionam bem juntas.
6. Achei o app incoerente em vários pontos.
7. Imagino que a maioria das pessoas aprenderia a usar este app rápido.
8. Achei o app trabalhoso de usar.
9. Me senti seguro usando o app.
10. Precisei aprender muita coisa antes de conseguir usar o app.

Nota: nos itens ímpares conte (resposta − 1), nos pares (5 − resposta). Some e multiplique por 2,5. O resultado vai de 0 a
100, e 68 é a referência usual de "aceitável". O SUS não aponta causa: a rodada 2 mudou muita coisa de uma vez, e os perfis
podem ser outros.

### 4.5 Perguntas abertas

1. Qual foi o momento mais confuso da sessão?
2. O que você esperava que acontecesse e não aconteceu?
3. Se pudesse mudar uma coisa, qual seria?
4. O que o app **não** deveria tentar fazer por você?
5. Alguma coisa aqui pareceu dizer mais do que sabe? *(a pergunta que caça excesso de confiança da tela, o risco central deste
   app)*

Uma média alta com uma resposta aberta ruim vale menos que o contrário. A escala ordena o problema, a frase explica.

---

## 5. Antes da rodada: o que o uso real já diz

Desde a D-279 o app conta, sem identificar ninguém, quais "i" são abertos e a resposta de "Conseguiu o que queria?" no fim da
Seleção. Antes de marcar as sessões, rode a ação **`resumo_uso`** do workflow **Administração do banco**. Um "i" muito aberto
aponta um texto que deveria estar na tela. Anote o que observar a mais nas tarefas onde ele aparece. Esses números não
substituem o teste: dizem *onde* olhar, e o teste diz *por quê*.

---

## 6. Comparação entre rodadas

A rodada 1 vem da monografia (Seção 5.4 e Tabela 10). Os alvos são os do desenho do agente
(`docs/designs/agente-de-conversa.md`, "Critérios de sucesso", decididos pelo autor em 08/12/2026). Dê sempre o número
absoluto ao lado da porcentagem: com 5 pessoas, uma muda 20 pontos.

| Medida | Rodada 1 (7 pessoas) | Alvo | Rodada 2 (5 pessoas) | O que mudou desde a rodada 1 |
|---|---|---|---|---|
| Conclusão de T1 a T6 | 76 % (32 de 42) | ≥ 85 % no total, nenhuma tarefa abaixo de 70 % | | Início e menu (D-275), "Próximos passos" no resultado (D-278) |
| Lado dos melhores no mapa (T8) | 2 de 7 souberam (não havia tarefa própria) | ≥ 2/3 | | Lado escrito pelo servidor (D-269), mapa aberto já com a linha (D-269), seta "melhor para cá" (D-292) |
| Exportação (T6) | 2 não concluíram, 3 com dificuldade | dentro da meta de conclusão | | "Exportar" no próprio resultado (D-269), arquivos exportados reescritos (D-286) |
| Perceber o dado de demonstração (T9) | 3 de 7 | ≥ 90 % | | Selo "Dado de demonstração" de volta à tela (D-265) |
| Operação, O1 a O5 (média de cada) | 2,86 a 3,71 | cada uma ≥ 4,0 | | Textos (D-273, D-274), tema e menu (D-275) |
| Mensagens de erro, O4 | 2,86 | ≥ 4,0 | | Erro com o próximo passo (D-269), erros da API na voz da tela (D-287 a D-291) |
| Clareza, C1 a C5 (média de cada) | 4,14 a 4,57 | nenhuma abaixo de 4,14 | | |
| SUS | 63,6 | ≥ 68 | | |

---

## 7. Como transformar observação em melhoria

Classifique cada achado por severidade:

| Severidade | Critério | Consequência |
|---|---|---|
| **Alta** | Impede concluir a tarefa, ou faz o participante acreditar em algo falso sobre os dados | Corrigir antes da próxima sessão |
| **Média** | Custa tempo ou uma tentativa errada, mas ele chega lá | Corrigir antes da próxima rodada |
| **Baixa** | Incomoda, não atrapalha | Backlog (`docs/TODO.md`) |

Um achado que apareceu em **duas ou mais** sessões é defeito da interface. Um
que apareceu em uma pode ser do participante, do enunciado ou do dia — anote,
mas não redesenhe em cima dele.

Achados de severidade alta que envolvam **dado ausente lido como zero**, **valor
sem proveniência** ou **índice aplicado fora da validade** têm precedência sobre
qualquer outro: são os compromissos §3.1, §3.2 e §3.3 da proposta falhando em
campo, e é para eles que este teste existe.

---

---

## 8. Verificação manual de acessibilidade

O que os testes automatizados cobrem está em `app/routes.a11y.test.tsx` e nos
testes de cada primitiva, dentro do `npm run test`. Regras automáticas pegam
cerca de um terço das barreiras reais — nome faltando, relação quebrada, papel
errado — e **não** sabem dizer se a ordem de foco faz sentido. O resto é esta
lista, refeita a cada mudança de tela:

- [ ] Percorrer cada rota só com Tab/Shift+Tab: a ordem segue a leitura, o anel
      de foco é visível nos dois temas, e nada recebe foco fora da tela.
- [ ] O link "pular para o conteúdo" é o primeiro parada de Tab e funciona.
- [ ] Nos gráficos: a tabela de dados da figura é alcançável pelo teclado e traz
      os mesmos números que a figura desenha.
- [ ] Nenhuma informação depende só de cor — conferir com o tema escuro e com a
      página impressa em tons de cinza.
- [ ] Contraste AA (4,5:1 texto normal, 3:1 texto grande) medido **contra a
      superfície mais escura em que o token aparece**, não só contra o fundo da
      página (ver D-29 em `docs/DECISIONS.md`).
- [ ] Contraste de **não-texto** (3:1, WCAG 1.4.11): a borda de cada campo,
      seletor, caixa de seleção e botão contornado, medida contra o fundo em que
      o controle está. Esse contorno costuma ser a única coisa que diz que há um
      controle ali, e é o item que passou despercebido na primeira medição —
      dezessete campos por tela a 1,12:1 (ver [D-34](DECISIONS.md)).
- [ ] Nenhuma rota rola horizontalmente a 375 px.
- [ ] Menu lateral a 1280x800: do Início a "Propriedades" e ao rodapé (Aparência, sair, tema), tudo alcançável; se a lista rola, a
      barra de rolagem é visível. Na gaveta do celular (667 px de altura), "Administrar" é alcançável rolando a lista (D-202).
- [ ] Barra inferior do celular: rótulos de 12 px ou mais e alvos de 48 px (D-202).
- [ ] Paleta de comandos (Ctrl/Cmd+K ou `/`), só com teclado e com leitor de tela: cada seta anuncia a opção, Enter abre ou
      executa, Esc fecha e devolve o foco; "?" lista todas as teclas, inclusive as da paleta (D-207).
- [ ] Menu lateral: recolher um grupo anuncia "recolhido" e mantém a página atual à vista; "Fixar esta página" anuncia o estado
      (pressionado); em Fixados e Recentes o botão de fixar é separado do link (D-207).
- [ ] A aba do navegador diz a tela ou o registro aberto ("Aço inoxidável 304 · MaterialSelect AI"), e as fichas de material,
      família, processo e caderno têm trilha com a página atual marcada (D-207).
- [ ] Cabeçalho de página: secundárias, "⋯" e o `primary` por último; o "⋯" abre com Enter e setas e Esc devolve o foco (D-212).
- [ ] Calculadoras (Dimensionar, Custo, Eco, Baterias, Sintetizar): a 1280 px os parâmetros ficam à esquerda e o resultado à
      direita; a 375 px o resultado desce para baixo; o leitor de tela salta entre as regiões "Parâmetros" e "Resultado"; recarregar
      a página mantém o que foi digitado (D-212).
- [ ] Páginas fora de `/app` (`/entrar`, `/assinatura`) têm um `<main>`: o leitor de tela salta direto ao conteúdo (D-202).

---

## 9. Melhorias decorrentes do teste

Uma linha por melhoria **implementada**, com o achado que a originou. O que foi só observado fica no formulário.

| # | Achado (rodada) | Eixo | Severidade | Melhoria implementada | Decisão |
|---|---|---|---|---|---|
| 1 | Só 3 de 7 perceberam que o dado era fictício (1) | Clareza | Alta | Selo "Dado de demonstração" na tela, calculado pelo servidor | D-265 |
| 2 | Só 2 de 7 souberam o lado dos melhores no mapa (1) | Clareza | Alta | O servidor escreve o lado ("Os melhores ficam acima da linha"), e o mapa aberto do resultado já traz a linha | D-269 |
| 3 | O mesmo achado: a figura não mostrava a direção (1) | Clareza | Alta | Seta "melhor para cá" no mapa, calculada pela API | D-292 |
| 4 | Mensagens de erro com média 2,86 em 5 (1) | Operação | Média | O erro traz o próximo passo, e os erros da API dizem o que fazer, na voz da tela | D-269, D-287 a D-291 |
| 5 | Quem ia à ficha não achava a volta, e era difícil achar um material no mapa (1) | Operação | Média | A ficha abre ao lado do resultado, sem sair dele, e o mapa tem busca de material | D-269 |
| 6 | Exportação: 2 não concluíram, 3 com dificuldade (1) | Operação | Média | "Exportar" no próprio resultado | D-269 |
| 7 | Materiais redigitados de uma ferramenta para outra (1) | Operação | Média | Candidatos vão para a bandeja, e o resultado abre Dimensionar, Custo e Eco já preenchidos | D-269, D-270 |
| 8 | O tutorial era pedido depois de fechado (1) | Operação | Baixa | "Mostrar os primeiros passos" reabre o guia | D-269 |
| 9 | "O nível não troca" no Mapas (1) | Clareza | Média | A frase do nível diz que só mudam as opções de eixo, e um eixo acima do nível ganha aviso e volta ao par do Nível 1 | D-295 |
| 10 | O exemplo da viga deu resultados diferentes (1) | Operação | Baixa | O aviso de rascunho espera o exemplo ser desfeito, para um clique não trocar o estudo | D-295 |
