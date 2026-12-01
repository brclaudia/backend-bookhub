const pool = require("../config/database");
const { ErroHttp } = require("../utils/erros");
const { exigirTexto, recusarEmpresaId } = require("../utils/validacao");

async function atual(empresaId) {
  const [linhas] = await pool.query("SELECT id, nome FROM empresa WHERE id = ?", [empresaId]);
  if (!linhas[0]) {
    throw new ErroHttp(404, "Empresa não encontrada.");
  }
  return linhas[0];
}

async function atualizarNome(empresaId, corpo) {
  recusarEmpresaId(corpo);
  const nome = exigirTexto(corpo.nome, "Informe o nome da empresa.");
  await pool.query("UPDATE empresa SET nome = ? WHERE id = ?", [nome, empresaId]);
  return atual(empresaId);
}

module.exports = { atual, atualizarNome };
