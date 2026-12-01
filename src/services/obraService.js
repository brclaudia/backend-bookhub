const pool = require("../config/database");
const { ErroHttp } = require("../utils/erros");
const { exigirTexto, idPositivo, recusarEmpresaId } = require("../utils/validacao");

function apresentar(linha, autores) {
  return {
    id: linha.id,
    titulo: linha.titulo,
    ano_publicacao: linha.ano_publicacao,
    descricao: linha.descricao,
    categoria: { id: linha.categoria_id, nome: linha.categoria_nome },
    autores,
    empresa: { id: linha.empresa_id, nome: linha.empresa_nome }
  };
}

async function autoresDasObras(ids) {
  if (ids.length === 0) {
    return new Map();
  }
  const [linhas] = await pool.query(
    `SELECT la.livro_id, a.id, a.nome, la.ordem
     FROM livro_autor la
     JOIN autor a ON a.id = la.autor_id
     WHERE la.livro_id IN (?)
     ORDER BY la.ordem`,
    [ids]
  );
  const mapa = new Map();
  linhas.forEach(function (linha) {
    const lista = mapa.get(linha.livro_id) || [];
    lista.push({ id: linha.id, nome: linha.nome, ordem: linha.ordem });
    mapa.set(linha.livro_id, lista);
  });
  return mapa;
}

async function listar(empresaId, consulta) {
  const filtros = ["l.empresa_id = ?"];
  const valores = [empresaId];

  if (consulta.titulo) {
    filtros.push("l.titulo LIKE ?");
    valores.push("%" + String(consulta.titulo).replace(/[\\%_]/g, "\\$&") + "%");
  }

  if (consulta.categoria_id !== undefined && consulta.categoria_id !== "") {
    const categoriaId = idPositivo(consulta.categoria_id, "categoria_id inválido.");
    const [categorias] = await pool.query(
      "SELECT id FROM genero WHERE id = ? AND empresa_id = ?",
      [categoriaId, empresaId]
    );
    if (!categorias[0]) {
      throw new ErroHttp(400, "Categoria inválida para esta empresa.");
    }
    filtros.push("l.genero_id = ?");
    valores.push(categoriaId);
  }

  const [linhas] = await pool.query(
    `SELECT l.id, l.titulo, l.ano_publicacao, l.descricao,
            g.id AS categoria_id, g.nome AS categoria_nome,
            e.id AS empresa_id, e.nome AS empresa_nome
     FROM livro l
     JOIN genero g ON g.id = l.genero_id
     JOIN empresa e ON e.id = l.empresa_id
     WHERE ${filtros.join(" AND ")}
     ORDER BY l.titulo`,
    valores
  );
  const autores = await autoresDasObras(linhas.map((linha) => linha.id));
  return linhas.map((linha) => apresentar(linha, autores.get(linha.id) || []));
}

async function obter(id, empresaId) {
  const obraId = idPositivo(id, "Identificador inválido.");
  const [linhas] = await pool.query(
    `SELECT l.id, l.titulo, l.ano_publicacao, l.descricao,
            g.id AS categoria_id, g.nome AS categoria_nome,
            e.id AS empresa_id, e.nome AS empresa_nome
     FROM livro l
     JOIN genero g ON g.id = l.genero_id
     JOIN empresa e ON e.id = l.empresa_id
     WHERE l.id = ? AND l.empresa_id = ?`,
    [obraId, empresaId]
  );
  if (!linhas[0]) {
    throw new ErroHttp(404, "Obra não encontrada.");
  }
  const autores = await autoresDasObras([obraId]);
  return apresentar(linhas[0], autores.get(obraId) || []);
}

function lerObra(corpo) {
  recusarEmpresaId(corpo);
  const titulo = exigirTexto(corpo.titulo, "Informe o título.");
  const descricao = exigirTexto(corpo.descricao, "Informe a descrição.");
  const ano = Number(corpo.ano_publicacao);
  const categoriaId = idPositivo(corpo.categoria_id, "Informe a categoria.");
  if (!Number.isInteger(ano) || ano < 1) {
    throw new ErroHttp(400, "Informe um ano de publicação válido.");
  }
  if (!Array.isArray(corpo.autores) || corpo.autores.length === 0) {
    throw new ErroHttp(400, "Informe ao menos um autor.");
  }

  const autores = [];
  const vistos = new Set();
  const ordens = new Set();
  corpo.autores.forEach(function (item) {
    const autorId = idPositivo(item && item.autor_id, "Informe o autor.");
    const ordem = Number(item && item.ordem);
    if (!Number.isInteger(ordem) || ordem < 1) {
      throw new ErroHttp(400, "A ordem do autor começa em 1.");
    }
    if (vistos.has(autorId) || ordens.has(ordem)) {
      throw new ErroHttp(400, "Autor ou ordem repetidos na obra.");
    }
    vistos.add(autorId);
    ordens.add(ordem);
    autores.push({ autorId, ordem });
  });

  if (!ordens.has(1)) {
    throw new ErroHttp(400, "A ordem do autor começa em 1.");
  }

  return { titulo, descricao, ano, categoriaId, autores };
}

async function conferirVinculos(conexao, empresaId, categoriaId, autores) {
  const [categorias] = await conexao.query(
    "SELECT id FROM genero WHERE id = ? AND empresa_id = ?",
    [categoriaId, empresaId]
  );
  if (!categorias[0]) {
    throw new ErroHttp(404, "Categoria não encontrada.");
  }
  const ids = autores.map((autor) => autor.autorId);
  const [encontrados] = await conexao.query(
    "SELECT id FROM autor WHERE empresa_id = ? AND id IN (?)",
    [empresaId, ids]
  );
  if (encontrados.length !== ids.length) {
    throw new ErroHttp(404, "Autor não encontrado.");
  }
}

async function gravarAutores(conexao, livroId, autores) {
  for (const autor of autores) {
    await conexao.query(
      "INSERT INTO livro_autor (livro_id, autor_id, ordem) VALUES (?, ?, ?)",
      [livroId, autor.autorId, autor.ordem]
    );
  }
}

async function criar(empresaId, corpo) {
  const dados = lerObra(corpo);
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    await conferirVinculos(conexao, empresaId, dados.categoriaId, dados.autores);
    const [resultado] = await conexao.query(
      `INSERT INTO livro (titulo, ano_publicacao, descricao, empresa_id, genero_id)
       VALUES (?, ?, ?, ?, ?)`,
      [dados.titulo, dados.ano, dados.descricao, empresaId, dados.categoriaId]
    );
    await gravarAutores(conexao, resultado.insertId, dados.autores);
    await conexao.commit();
    return obter(resultado.insertId, empresaId);
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}

async function atualizar(id, empresaId, corpo) {
  const obraId = idPositivo(id, "Identificador inválido.");
  await obter(obraId, empresaId);
  const dados = lerObra(corpo);
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    await conferirVinculos(conexao, empresaId, dados.categoriaId, dados.autores);
    await conexao.query(
      `UPDATE livro
       SET titulo = ?, ano_publicacao = ?, descricao = ?, genero_id = ?
       WHERE id = ? AND empresa_id = ?`,
      [dados.titulo, dados.ano, dados.descricao, dados.categoriaId, obraId, empresaId]
    );
    await conexao.query("DELETE FROM livro_autor WHERE livro_id = ?", [obraId]);
    await gravarAutores(conexao, obraId, dados.autores);
    await conexao.commit();
    return obter(obraId, empresaId);
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}

async function remover(id, empresaId) {
  const obraId = idPositivo(id, "Identificador inválido.");
  const [resultado] = await pool.query(
    "DELETE FROM livro WHERE id = ? AND empresa_id = ?",
    [obraId, empresaId]
  );
  if (resultado.affectedRows === 0) {
    throw new ErroHttp(404, "Obra não encontrada.");
  }
}

module.exports = { listar, obter, criar, atualizar, remover };
