/**
 * Texts for failures shown to the reader (D-200). The server's own wording is
 * never trusted to be fit for the screen: a network failure arrives as
 * "Failed to fetch" and a bug as a driver message. Each kind of failure has one
 * sentence here, written for the person and saying what to do next.
 */
export const errorsText = {
  network: "Não foi possível falar com o servidor. Confira a conexão e tente de novo.",
  unauthorized: "Sua sessão expirou. Entre de novo para continuar.",
  forbidden:
    "Você não tem permissão para fazer isso. Se precisa deste acesso, fale com quem administra a sua turma.",
  notFound:
    "Não encontramos o que você procurou. Pode ter sido removido ou o endereço está incorreto. Volte à tela anterior ou procure pela busca do topo.",
  conflict: "Esta alteração entrou em conflito com outra. Atualize a página e tente de novo.",
  invalid: "Algum dado não foi aceito. Confira os campos e tente de novo.",
  rateLimited: "Muitas tentativas em pouco tempo. Aguarde um instante e tente de novo.",
  server: "O servidor teve um problema. A falha foi registrada; tente de novo em instantes.",
  unknown: "Algo não funcionou. Tente de novo; se continuar, recarregue a página.",
  /**
   * D-269: the next step that follows the server's own sentence. A 4xx detail
   * says what went wrong ("Faixa invertida") but rarely what to do; in the test
   * of the TCC the error messages averaged 2.86 out of 5. Shown after the
   * detail, only when the detail does not already say what to do.
   */
  nextStep: {
    invalid: "Corrija o que a mensagem aponta e tente de novo.",
    conflict: "Atualize a página e tente de novo.",
    rateLimited: "Aguarde um instante e tente de novo.",
    forbidden: "Se precisa deste acesso, fale com quem administra a sua turma.",
    notFound: "Volte à tela anterior ou procure pela busca do topo.",
  },
  titles: {
    network: "Sem conexão com o servidor",
    unauthorized: "Sessão expirada",
    forbidden: "Acesso negado",
    notFound: "Não encontrado",
    server: "Problema no servidor",
  },
  materialNotFound: {
    title: "Material não encontrado",
    description: "Este registro não existe ou foi removido. Volte ao catálogo para procurar outro.",
  },
  boundary: {
    title: "Esta tela não abriu",
    description: "Houve uma falha ao montar esta parte do aplicativo. O menu continua disponível.",
    home: "Ir para o início",
  },
  notFoundPage: {
    title: "Página não encontrada",
    description: "O endereço não existe ou mudou de lugar. Use o menu ou volte ao início.",
    home: "Ir para o início",
  },
} as const;
