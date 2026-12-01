const { ErroHttp } = require("./erros");

function texto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

function exigirTexto(valor, mensagem) {
  const limpo = texto(valor);
  if (!limpo) {
    throw new ErroHttp(400, mensagem);
  }
  return limpo;
}

function emailValido(valor) {
  const email = exigirTexto(valor, "Informe o e-mail.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ErroHttp(400, "E-mail inválido.");
  }
  return email;
}

function exigirSenha(valor) {
  const senha = typeof valor === "string" ? valor : "";
  if (!senha.trim()) {
    throw new ErroHttp(400, "Informe a senha.");
  }
  return senha;
}

function idPositivo(valor, mensagem) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id < 1) {
    throw new ErroHttp(400, mensagem);
  }
  return id;
}

function recusarEmpresaId(corpo) {
  if (corpo && Object.prototype.hasOwnProperty.call(corpo, "empresa_id")) {
    throw new ErroHttp(400, "empresa_id não pode ser enviado.");
  }
}

function perfilValido(valor) {
  const perfil = texto(valor);
  if (perfil !== "admin" && perfil !== "usuario") {
    throw new ErroHttp(400, "Perfil desconhecido.");
  }
  return perfil;
}

function ehDuplicidade(erro) {
  return erro && erro.code === "ER_DUP_ENTRY";
}

function ehEmUso(erro) {
  return erro && (erro.code === "ER_ROW_IS_REFERENCED_2" || erro.code === "ER_ROW_IS_REFERENCED");
}

module.exports = {
  texto,
  exigirTexto,
  emailValido,
  exigirSenha,
  idPositivo,
  recusarEmpresaId,
  perfilValido,
  ehDuplicidade,
  ehEmUso
};
