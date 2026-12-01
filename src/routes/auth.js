const { Router } = require("express");
const authService = require("../services/authService");

const rotas = Router();

rotas.post("/login", async function (req, res, next) {
  try {
    res.status(200).json(await authService.entrar(req.body || {}));
  } catch (erro) {
    next(erro);
  }
});

module.exports = rotas;
