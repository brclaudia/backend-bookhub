const { Router } = require("express");
const { autenticar, somenteAdmin } = require("../middlewares/autenticacao");
const { autores } = require("../services/catalogoService");

const rotas = Router();

rotas.use(autenticar);

rotas.get("/", async function (req, res, next) {
  try {
    res.json(await autores.listar(req.usuario.empresaId));
  } catch (erro) {
    next(erro);
  }
});

rotas.get("/:id", async function (req, res, next) {
  try {
    res.json(await autores.obter(req.params.id, req.usuario.empresaId));
  } catch (erro) {
    next(erro);
  }
});

rotas.post("/", somenteAdmin, async function (req, res, next) {
  try {
    res.status(201).json(await autores.criar(req.usuario.empresaId, req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

rotas.put("/:id", somenteAdmin, async function (req, res, next) {
  try {
    res.json(await autores.atualizar(req.params.id, req.usuario.empresaId, req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

rotas.delete("/:id", somenteAdmin, async function (req, res, next) {
  try {
    await autores.remover(
      req.params.id,
      req.usuario.empresaId,
      "O autor ainda está ligado a uma obra."
    );
    res.status(204).send();
  } catch (erro) {
    next(erro);
  }
});

module.exports = rotas;
