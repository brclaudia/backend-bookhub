const { Router } = require("express");
const { autenticar, somenteAdmin } = require("../middlewares/autenticacao");
const authService = require("../services/authService");
const empresaService = require("../services/empresaService");

const rotas = Router();

rotas.post("/", async function (req, res, next) {
  try {
    const criada = await authService.abrirEmpresa(req.body || {});
    res.status(201).json({
      id: criada.id,
      nome: criada.nome,
      admin: criada.admin
    });
  } catch (erro) {
    next(erro);
  }
});

rotas.get("/atual", autenticar, async function (req, res, next) {
  try {
    res.json(await empresaService.atual(req.usuario.empresaId));
  } catch (erro) {
    next(erro);
  }
});

rotas.put("/atual", autenticar, somenteAdmin, async function (req, res, next) {
  try {
    res.json(await empresaService.atualizarNome(req.usuario.empresaId, req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

module.exports = rotas;
