# 23. Guia de voz: como o app fala

Vale para todo texto que a pessoa lê na tela: rótulos, botões, avisos, erros,
explicações atrás do "i", estados vazios e documentos exportados. Decisão:
[D-274](DECISIONS.md). O teste `apps/web/lib/voz.test.ts` cobra o que dá para
cobrar por máquina; o resto é revisão.

## Para quem escrevemos

Para o aluno e para o engenheiro, ao mesmo tempo. O aluno precisa entender sem
dicionário. O engenheiro precisa achar o termo técnico no lugar de sempre.

- **Termo de engenharia fica** quando é o nome da coisa: módulo de Young, limite
  de escoamento, índice de desempenho, tenacidade à fratura.
- **Jargão de software sai**: servidor, canônico, determinístico, endpoint,
  cache, payload, renderizar. A pessoa não precisa saber como o app funciona por
  dentro.

## As regras

1. **Menos palavras.** Corte o que a tela já mostra. Uma ideia por frase. Texto
   de tela: até 16 palavras por frase. Explicação atrás do "i": até duas frases.
2. **Nunca mais comprido que antes.** Uma reescrita que cresce está errada.
3. **Fale com "você".** Para pedir, imperativo: "Escolha um índice". Em botão,
   infinitivo: "Salvar estudo".
4. **Botão diz o que acontece.** Verbo e objeto, até três palavras quando der:
   "Ver resultados", "Adicionar limite", "Baixar PDF".
5. **Palavra comum primeiro.** Veja a tabela de trocas abaixo.
6. **Erro: o que houve e o que fazer.** "Não foi possível salvar o estudo. Tente
   de novo." Sem "Ops", sem culpa, sem código técnico na frase.
7. **Vazio: o que aparece aqui e como começar.** Uma frase. "Nenhum estudo salvo.
   Salve um na tela de Seleção."
8. **Pontuação simples.** Sem travessão. Sem ponto e vírgula. Dois-pontos só
   antes de lista ou exemplo. Reticências só em "Carregando…".
9. **Não mude o sentido.** Número, unidade, nome de propriedade, nome de método,
   atalho de teclado e condição ficam como estão. Se a frase antiga promete
   algo, a nova promete o mesmo. Não invente fato.
10. **O mesmo nome para a mesma coisa.** Veja o glossário abaixo.

## O que denuncia texto de máquina

Corte ou reescreva quando encontrar:

- Frase de efeito no fim: "a origem de cada um está a um gesto de distância".
- Metáfora e enfeite: "à vista", "na palma da mão", "sem mistério".
- Adjetivo de vendedor: robusto, abrangente, poderoso, crucial, fundamental,
  essencial, completo, inteligente.
- Gerúndio de enfeite: "garantindo que", "permitindo que", "facilitando".
- "Não apenas… mas também", "não é X, é Y", "mais do que X".
- Trio forçado: três itens só para soar completo. Liste o que existe.
- Anúncio do que vem: "Vale lembrar que", "É importante notar que", "Note que".
- Definir pelo que não é quando ninguém perguntou: "determinístico, sem IA".
- "Simplesmente", "basta", "facilmente", "de forma rápida".
- Voz passiva que esconde quem faz: "será exibido", "foi realizado".
- Explicar como o app funciona por dentro em vez de dizer o que a pessoa ganha.
- Princípio do método repetido como aviso ("nunca vira zero", "nada é interpolado",
  "o app não inventa") onde a tela já mostra o estado: a célula "ausente", a fase
  tracejada, o material entre os excluídos. Diga o que acontece; o estado diz o resto.
- Unidade escrita no rótulo ou numa frase ("Em quilogramas", "(kg CO₂/MJ)"): ela vai
  dentro do campo, com `unit` (D-220).

## Trocas

| Em vez de | Escreva |
|---|---|
| servidor, backend, API | corte, ou "o app" |
| unidade canônica | unidade padrão |
| determinístico | corte, ou "sem IA" quando o contraste importa |
| proveniência | origem |
| persistido, armazenado | salvo |
| neste navegador, neste dispositivo | neste aparelho |
| Tente novamente | Tente de novo |
| classificação (a lista ordenada) | ranking |
| classificar (ordenar) | ordenar |
| executar a seleção | ver os resultados |
| etapa (do assistente de Seleção) | passo |
| restrição | limite |
| índice de mérito | índice de desempenho |
| visualizar | ver |
| realizar, efetuar | fazer |
| utilizar | usar |
| selecionar (um item de lista) | escolher |
| clique, toque | corte quando o botão já diz; senão "clique" |
| caso, na eventualidade de | se |
| a fim de, de modo a | para |
| através de | por, com |
| o mesmo, a mesma (como pronome) | ele, ela, ou repita o nome |

## Glossário

| Termo | Uso |
|---|---|
| estudo | Um trabalho de seleção salvo. Não "projeto de seleção". |
| projeto | Só o projeto com peças (Oficina). |
| passo | Função, Objetivo, Limites, Resultados. |
| estágio | Cada rodada de uma seleção com mais de uma rodada. |
| limite | O que elimina candidatos. |
| critério | O que entra na nota, com peso. |
| índice de desempenho | A combinação de propriedades que se quer maximizar ou minimizar. |
| ranking | A lista ordenada dos candidatos. |
| candidato | Material que ainda está no estudo. |
| ficha | A página de um material ou processo. |
| origem | De onde veio um valor. |
| catálogo | Todos os materiais e processos cadastrados. |
| registro próprio | Material ou processo que a pessoa cadastrou. |
| bandeja | Os itens guardados para comparar ou levar a um projeto. |

## Rótulos que não mudam

- "Sugestão da IA, revise" ([D-224](DECISIONS.md)).
- "Dado de demonstração" ([D-265](DECISIONS.md)).
- Os nomes das seções do menu.
- Nomes de propriedades, unidades, métodos e normas.
- Cabeçalhos de arquivo exportado e textos que o app lê de volta (colunas de
  importação, sinônimos, formatos).

## Exemplos

| Antes | Depois |
|---|---|
| Descreva o que quer projetar e receba uma proposta com os melhores materiais do catálogo, cada limite com a sua origem à vista. | Conte o que você quer projetar. O app sugere materiais do catálogo e mostra de onde veio cada limite. |
| Fixados em Mapas, neste aparelho. Abrir pede o mapa salvo de novo ao servidor. | Mapas que você fixou neste aparelho. |
| Os candidatos e o ranking aparecem aqui depois que você executar a seleção. | Os candidatos aparecem aqui quando você pedir os resultados. |
| O cálculo filtra e só então ordena — a ordem da tela é a de quem pensa o problema. | O app primeiro elimina, depois ordena. |
| Estudos salvos ficam disponíveis para reabrir e executar de novo. | Abra um estudo salvo e continue. |
| Executar seleção | Ver resultados |

## Verbos dos botões

Um verbo para cada ação, em todo o app:

| Ação | Verbo |
|---|---|
| Guardar o que foi feito | Salvar |
| Mostrar algo | Ver, Abrir |
| Começar algo novo | Criar, Novo |
| Pôr em uma lista | Adicionar |
| Tirar de uma lista | Remover |
| Apagar de vez | Excluir |
| Mudar | Editar |
| Levar um arquivo | Baixar |
| Trazer um arquivo | Importar, Enviar |
| Procurar | Buscar |
| Desistir | Cancelar |
| Sair de um painel | Fechar |
| Repetir depois de um erro | Tentar de novo |
