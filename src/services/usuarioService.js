const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const { ErroHttp } = require("../utils/erros");
const {
  ehDuplicidade,
  emailValido,
  exigirSenha,
  exigirTexto,
  idPositivo,
  perfilValido,
  recusarEmpresaId
} = require("../utils/validacao");
const { apresentar, CONSULTA_USUARIO } = require("./authService");

async function contarAdmins(empresaId, conexao) {
  const executor = conexao || pool;
  const [linhas] = await executor.query(
    `SELECT COUNT(*) AS total
     FROM usuario u
     JOIN perfil p ON p.id = u.perfil_id
     WHERE u.empresa_id = ? AND p.codigo = 'admin'`,
    [empresaId]
  );
  return linhas[0].total;
}

async function buscarNaEmpresa(id, empresaId) {
  const [linhas] = await pool.query(
    `${CONSULTA_USUARIO} WHERE u.id = ? AND u.empresa_id = ?`,
    [id, empresaId]
  );
  if (!linhas[0]) {
    throw new ErroHttp(404, "Usuário não encontrado.");
  }
  return linhas[0];
}

async function listar(empresaId) {
  const [linhas] = await pool.query(
    `${CONSULTA_USUARIO} WHERE u.empresa_id = ? ORDER BY u.nome`,
    [empresaId]
  );
  return linhas.map(apresentar);
}

async function obter(id, empresaId) {
  return apresentar(await buscarNaEmpresa(idPositivo(id, "Identificador inválido."), empresaId));
}

async function eu(id, empresaId) {
  return obter(id, empresaId);
}

async function criarPrimeiro(corpo) {
  recusarEmpresaId(corpo);
  const [contagem] = await pool.query("SELECT COUNT(*) AS total FROM usuario");
  if (contagem[0].total > 0) {
    throw new ErroHttp(401, "Autenticação necessária.");
  }

  const nome = exigirTexto(corpo.nome, "Informe o nome.");
  const email = emailValido(corpo.email);
  const senha = exigirSenha(corpo.senha);
  const nomeEmpresa = exigirTexto(corpo.empresa, "Informe o nome da empresa.");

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
      [nome, email, bcrypt.hashSync(senha, 10), empresa.insertId, perfil[0].id]
    );
    await conexao.commit();
    return obter(usuario.insertId, empresa.insertId);
  } catch (erro) {
    await conexao.rollback();
    if (ehDuplicidade(erro)) {
      throw new ErroHttp(409, "E-mail já cadastrado.");
    }
    throw erro;
  } finally {
    conexao.release();
  }
}

async function criar(empresaId, corpo) {
  recusarEmpresaId(corpo);
  const nome = exigirTexto(corpo.nome, "Informe o nome.");
  const email = emailValido(corpo.email);
  const senha = exigirSenha(corpo.senha);
  const perfil = perfilValido(corpo.perfil);

  const [perfis] = await pool.query("SELECT id FROM perfil WHERE codigo = ?", [perfil]);
  try {
    const [resultado] = await pool.query(
      "INSERT INTO usuario (nome, email, senha_hash, empresa_id, perfil_id) VALUES (?, ?, ?, ?, ?)",
      [nome, email, bcrypt.hashSync(senha, 10), empresaId, perfis[0].id]
    );
    return obter(resultado.insertId, empresaId);
  } catch (erro) {
    if (ehDuplicidade(erro)) {
      throw new ErroHttp(409, "E-mail já cadastrado.");
    }
    throw erro;
  }
}

async function atualizar(id, empresaId, corpo) {
  recusarEmpresaId(corpo);
  const usuarioId = idPositivo(id, "Identificador inválido.");
  const nome = exigirTexto(corpo.nome, "Informe o nome.");
  const email = emailValido(corpo.email);
  const perfil = perfilValido(corpo.perfil);
  const atual = await buscarNaEmpresa(usuarioId, empresaId);

  if (atual.perfil === "admin" && perfil !== "admin") {
    const total = await contarAdmins(empresaId);
    if (total <= 1) {
      throw new ErroHttp(409, "A empresa precisa manter ao menos um admin.");
    }
  }

  const [perfis] = await pool.query("SELECT id FROM perfil WHERE codigo = ?", [perfil]);
  const campos = [nome, email, perfis[0].id];
  let sql = "UPDATE usuario SET nome = ?, email = ?, perfil_id = ?";
  if (corpo.senha !== undefined) {
    sql += ", senha_hash = ?";
    campos.push(bcrypt.hashSync(exigirSenha(corpo.senha), 10));
  }
  sql += " WHERE id = ? AND empresa_id = ?";
  campos.push(usuarioId, empresaId);

  try {
    await pool.query(sql, campos);
  } catch (erro) {
    if (ehDuplicidade(erro)) {
      throw new ErroHttp(409, "E-mail já cadastrado.");
    }
    throw erro;
  }
  return obter(usuarioId, empresaId);
}

async function remover(id, empresaId) {
  const usuarioId = idPositivo(id, "Identificador inválido.");
  const atual = await buscarNaEmpresa(usuarioId, empresaId);
  if (atual.perfil === "admin" && (await contarAdmins(empresaId)) <= 1) {
    throw new ErroHttp(409, "A exclusão removeria o último admin da empresa.");
  }

  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    await conexao.query("DELETE FROM avaliacao WHERE usuario_id = ?", [usuarioId]);
    const [resultado] = await conexao.query(
      "DELETE FROM usuario WHERE id = ? AND empresa_id = ?",
      [usuarioId, empresaId]
    );
    await conexao.commit();
    if (resultado.affectedRows === 0) {
      throw new ErroHttp(404, "Usuário não encontrado.");
    }
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}

module.exports = { listar, obter, eu, criar, criarPrimeiro, atualizar, remover };
