const jwt = require("jsonwebtoken");
const { ErroHttp } = require("../utils/erros");

function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || "";
  const token = cabecalho.startsWith("Bearer ") ? cabecalho.slice(7) : "";

  if (!token) {
    return next(new ErroHttp(401, "Autenticação necessária."));
  }

  try {
    const sessao = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = {
      id: sessao.sub,
      empresaId: sessao.empresaId,
      perfil: sessao.perfil
    };
    return next();
  } catch (erro) {
    return next(new ErroHttp(401, "Sessão inválida."));
  }
}

function somenteAdmin(req, res, next) {
  if (req.usuario.perfil !== "admin") {
    return next(new ErroHttp(403, "Sem permissão para esta operação."));
  }
  return next();
}

function somenteUsuario(req, res, next) {
  if (req.usuario.perfil !== "usuario") {
    return next(new ErroHttp(403, "Sem permissão para esta operação."));
  }
  return next();
}

module.exports = { autenticar, somenteAdmin, somenteUsuario };
