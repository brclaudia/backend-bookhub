const pool = require("../config/database");
const { ErroHttp } = require("../utils/erros");
const { ehDuplicidade, idPositivo, recusarEmpresaId, texto } = require("../utils/validacao");
const obraService = require("./obraService");

function apresentar(linha) {
  return {
    id: linha.id,
    nota: linha.nota,
    comentario: linha.comentario,
    obra: { id: linha.obra_id, titulo: linha.obra_titulo },
    usuario: { id: linha.usuario_id, nome: linha.usuario_nome }
  };
}

async function listar(obraId, empresaId) {
  await obraService.obter(obraId, empresaId);
  const [linhas] = await pool.query(
    `SELECT a.id, a.nota, a.comentario,
            l.id AS obra_id, l.titulo AS obra_titulo,
            u.id AS usuario_id, u.nome AS usuario_nome
     FROM avaliacao a
     JOIN livro l ON l.id = a.livro_id
     JOIN usuario u ON u.id = a.usuario_id
     WHERE a.livro_id = ? AND a.empresa_id = ?
     ORDER BY a.id`,
    [idPositivo(obraId, "Identificador inválido."), empresaId]
  );
  return linhas.map(apresentar);
}

async function criar(obraId, sessao, corpo) {
  recusarEmpresaId(corpo);
  const idObra = idPositivo(obraId, "Identificador inválido.");
  await obraService.obter(idObra, sessao.empresaId);
  const nota = Number(corpo.nota);
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
    throw new ErroHttp(400, "A nota deve ser um inteiro de 1 a 5.");
  }
  const comentario = texto(corpo.comentario) || null;

  try {
    const [resultado] = await pool.query(
      `INSERT INTO avaliacao (nota, comentario, usuario_id, livro_id, empresa_id)
       VALUES (?, ?, ?, ?, ?)`,
      [nota, comentario, sessao.id, idObra, sessao.empresaId]
    );
    const [linhas] = await pool.query(
      `SELECT a.id, a.nota, a.comentario,
              l.id AS obra_id, l.titulo AS obra_titulo,
              u.id AS usuario_id, u.nome AS usuario_nome
       FROM avaliacao a
       JOIN livro l ON l.id = a.livro_id
       JOIN usuario u ON u.id = a.usuario_id
       WHERE a.id = ?`,
      [resultado.insertId]
    );
    return apresentar(linhas[0]);
  } catch (erro) {
    if (ehDuplicidade(erro)) {
      throw new ErroHttp(409, "Esta pessoa já avaliou a obra.");
    }
    throw erro;
  }
}

module.exports = { listar, criar };
