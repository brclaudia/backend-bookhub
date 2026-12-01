const { Router } = require("express");
const pool = require("../config/database");
const { autenticar, somenteAdmin } = require("../middlewares/autenticacao");

const rotas = Router();

rotas.get("/", autenticar, somenteAdmin, async function (req, res, next) {
  try {
    const [linhas] = await pool.query("SELECT id, codigo, nome FROM perfil ORDER BY id");
    res.json(linhas);
  } catch (erro) {
    next(erro);
  }
});

module.exports = rotas;
