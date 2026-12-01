const { Router } = require("express");
const { autenticar, somenteAdmin } = require("../middlewares/autenticacao");
const usuarioService = require("../services/usuarioService");

const rotas = Router();

rotas.post("/", async function (req, res, next) {
  try {
    const corpo = req.body || {};
    const cabecalho = req.headers.authorization || "";
    if (!cabecalho.startsWith("Bearer ")) {
      res.status(201).json(await usuarioService.criarPrimeiro(corpo));
      return;
    }
    autenticar(req, res, function (erro) {
      if (erro) {
        next(erro);
        return;
      }
      somenteAdmin(req, res, async function (erroAdmin) {
        if (erroAdmin) {
          next(erroAdmin);
          return;
        }
        try {
          res.status(201).json(await usuarioService.criar(req.usuario.empresaId, corpo));
        } catch (erroCriacao) {
          next(erroCriacao);
        }
      });
    });
  } catch (erro) {
    next(erro);
  }
});

rotas.use(autenticar);

rotas.get("/eu", async function (req, res, next) {
  try {
    res.json(await usuarioService.eu(req.usuario.id, req.usuario.empresaId));
  } catch (erro) {
    next(erro);
  }
});

rotas.get("/", somenteAdmin, async function (req, res, next) {
  try {
    res.json(await usuarioService.listar(req.usuario.empresaId));
  } catch (erro) {
    next(erro);
  }
});

rotas.get("/:id", somenteAdmin, async function (req, res, next) {
  try {
    res.json(await usuarioService.obter(req.params.id, req.usuario.empresaId));
  } catch (erro) {
    next(erro);
  }
});

rotas.post("/", somenteAdmin, async function (req, res, next) {
  try {
    res.status(201).json(await usuarioService.criar(req.usuario.empresaId, req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

rotas.put("/:id", somenteAdmin, async function (req, res, next) {
  try {
    res.json(await usuarioService.atualizar(req.params.id, req.usuario.empresaId, req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

rotas.delete("/:id", somenteAdmin, async function (req, res, next) {
  try {
    await usuarioService.remover(req.params.id, req.usuario.empresaId);
    res.status(204).send();
  } catch (erro) {
    next(erro);
  }
});

module.exports = rotas;
