const { ErroHttp } = require("../utils/erros");

function tratarErro(erro, req, res, next) {
  if (res.headersSent) {
    return next(erro);
  }

  const acessoNegado = erro && erro.code === "ER_ACCESS_DENIED_ERROR";
  const status = erro instanceof ErroHttp ? erro.status : acessoNegado ? 503 : 500;
  const mensagem = erro instanceof ErroHttp
    ? erro.message
    : acessoNegado
      ? "O MySQL recusou o usuário configurado no .env a partir deste computador."
      : "Erro interno.";

  if (status === 500) {
    console.error(erro);
  }

  res.status(status).json({ mensagem });
}

module.exports = { tratarErro };
