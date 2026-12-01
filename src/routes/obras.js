const { Router } = require("express");
const { autenticar, somenteAdmin, somenteUsuario } = require("../middlewares/autenticacao");
const obraService = require("../services/obraService");
const avaliacaoService = require("../services/avaliacaoService");

const rotas = Router();

rotas.use(autenticar);

rotas.get("/", async function (req, res, next) {
  try {
    res.json(await obraService.listar(req.usuario.empresaId, req.query));
  } catch (erro) {
    next(erro);
  }
});

rotas.post("/", somenteAdmin, async function (req, res, next) {
  try {
    res.status(201).json(await obraService.criar(req.usuario.empresaId, req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

rotas.get("/:id/avaliacoes", async function (req, res, next) {
  try {
    res.json(await avaliacaoService.listar(req.params.id, req.usuario.empresaId));
  } catch (erro) {
    next(erro);
  }
});

rotas.post("/:id/avaliacoes", somenteUsuario, async function (req, res, next) {
  try {
    res.status(201).json(await avaliacaoService.criar(req.params.id, req.usuario, req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

rotas.get("/:id", async function (req, res, next) {
  try {
    res.json(await obraService.obter(req.params.id, req.usuario.empresaId));
  } catch (erro) {
    next(erro);
  }
});

rotas.put("/:id", somenteAdmin, async function (req, res, next) {
  try {
    res.json(await obraService.atualizar(req.params.id, req.usuario.empresaId, req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

rotas.delete("/:id", somenteAdmin, async function (req, res, next) {
  try {
    await obraService.remover(req.params.id, req.usuario.empresaId);
    res.status(204).send();
  } catch (erro) {
    next(erro);
  }
});

module.exports = rotas;
