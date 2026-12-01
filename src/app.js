const express = require("express");
const cors = require("cors");
const { tratarErro } = require("./middlewares/erro");
const { registrarCadastro } = require("./middlewares/cadastro");
const auth = require("./routes/auth");
const empresas = require("./routes/empresas");
const usuarios = require("./routes/usuarios");
const perfis = require("./routes/perfis");
const categorias = require("./routes/categorias");
const autores = require("./routes/autores");
const obras = require("./routes/obras");

const app = express();

app.use(cors());
app.use(express.json());
app.use(registrarCadastro);

app.use("/auth", auth);
app.use("/empresas", empresas);
app.use("/usuarios", usuarios);
app.use("/perfis", perfis);
app.use("/categorias", categorias);
app.use("/autores", autores);
app.use("/obras", obras);

app.use(tratarErro);

module.exports = app;
