const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/database");
const { ErroHttp } = require("../utils/erros");
const { emailValido, exigirSenha, exigirTexto, recusarEmpresaId } = require("../utils/validacao");

const CONSULTA_USUARIO = `
  SELECT u.id, u.nome, u.email, u.senha_hash, p.codigo AS perfil,
         e.id AS empresa_id, e.nome AS empresa_nome
  FROM usuario u
  JOIN perfil p ON p.id = u.perfil_id
  JOIN empresa e ON e.id = u.empresa_id
`;

function apresentar(linha) {
  return {
    id: linha.id,
    nome: linha.nome,
    email: linha.email,
    perfil: linha.perfil,
    empresa: { id: linha.empresa_id, nome: linha.empresa_nome }
  };
}

function criarToken(pessoa) {
  return jwt.sign(
    { sub: pessoa.id, empresaId: pessoa.empresaId, perfil: pessoa.perfil },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
}

async function entrar(corpo) {
  recusarEmpresaId(corpo);
  const email = emailValido(corpo.email);
  const senha = exigirSenha(corpo.senha);

  const [linhas] = await pool.query(`${CONSULTA_USUARIO} WHERE u.email = ?`, [email]);
  const linha = linhas[0];
  if (!linha || !bcrypt.compareSync(senha, linha.senha_hash)) {
    throw new ErroHttp(401, "E-mail ou senha não conferem.");
  }

  const pessoa = apresentar(linha);
  return { token: criarToken({ id: pessoa.id, empresaId: pessoa.empresa.id, perfil: pessoa.perfil }), ...pessoa };
}

async function abrirEmpresa(corpo) {
  recusarEmpresaId(corpo);
  const admin = corpo.admin || {};
  recusarEmpresaId(admin);
  const nomeEmpresa = exigirTexto(corpo.nome, "Informe o nome da empresa.");
  const nome = exigirTexto(admin.nome, "Informe o nome do administrador.");
  const email = emailValido(admin.email);
  const senha = exigirSenha(admin.senha);
  const senhaHash = bcrypt.hashSync(senha, 10);

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [empresa] = await conexao.query("INSERT INTO empresa (nome) VALUES (?)", [nomeEmpresa]);
    const [perfil] = await conexao.query("SELECT id FROM perfil WHERE codigo = 'admin'");
    if (!perfil[0]) {
      throw new ErroHttp(500, "Perfil admin não encontrado. Execute o script do banco.");
    }
    const [usuario] = await conexao.query(
      "INSERT INTO usuario (nome, email, senha_hash, empresa_id, perfil_id) VALUES (?, ?, ?, ?, ?)",
      [nome, email, senhaHash, empresa.insertId, perfil[0].id]
    );
    await conexao.commit();
    return {
      id: empresa.insertId,
      nome: nomeEmpresa,
      admin: { id: usuario.insertId, nome, email, perfil: "admin" }
    };
  } catch (erro) {
    await conexao.rollback();
    if (erro.code === "ER_DUP_ENTRY") {
      throw new ErroHttp(409, "E-mail já cadastrado.");
    }
    throw erro;
  } finally {
    conexao.release();
  }
}

module.exports = { entrar, abrirEmpresa, apresentar, CONSULTA_USUARIO };
