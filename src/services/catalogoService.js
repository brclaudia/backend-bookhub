const pool = require("../config/database");
const { ErroHttp } = require("../utils/erros");
const { ehDuplicidade, ehEmUso, exigirTexto, idPositivo, recusarEmpresaId } = require("../utils/validacao");

function criarCatalogo(tabela, rotulo) {
  return {
    async listar(empresaId) {
      const [linhas] = await pool.query(
        `SELECT id, nome FROM ${tabela} WHERE empresa_id = ? ORDER BY nome`,
        [empresaId]
      );
      return linhas;
    },

    async obter(id, empresaId) {
      const itemId = idPositivo(id, "Identificador inválido.");
      const [linhas] = await pool.query(
        `SELECT id, nome FROM ${tabela} WHERE id = ? AND empresa_id = ?`,
        [itemId, empresaId]
      );
      if (!linhas[0]) {
        throw new ErroHttp(404, `${rotulo} não encontrado.`);
      }
      return linhas[0];
    },

    async criar(empresaId, corpo) {
      recusarEmpresaId(corpo);
      const nome = exigirTexto(corpo.nome, `Informe o nome do ${rotulo.toLowerCase()}.`);
      try {
        const [resultado] = await pool.query(
          `INSERT INTO ${tabela} (nome, empresa_id) VALUES (?, ?)`,
          [nome, empresaId]
        );
        return { id: resultado.insertId, nome };
      } catch (erro) {
        if (ehDuplicidade(erro)) {
          throw new ErroHttp(409, `Já existe ${rotulo.toLowerCase()} com esse nome na empresa.`);
        }
        throw erro;
      }
    },

    async atualizar(id, empresaId, corpo) {
      recusarEmpresaId(corpo);
      const itemId = idPositivo(id, "Identificador inválido.");
      await this.obter(itemId, empresaId);
      const nome = exigirTexto(corpo.nome, `Informe o nome do ${rotulo.toLowerCase()}.`);
      try {
        await pool.query(
          `UPDATE ${tabela} SET nome = ? WHERE id = ? AND empresa_id = ?`,
          [nome, itemId, empresaId]
        );
      } catch (erro) {
        if (ehDuplicidade(erro)) {
          throw new ErroHttp(409, `Já existe ${rotulo.toLowerCase()} com esse nome na empresa.`);
        }
        throw erro;
      }
      return { id: itemId, nome };
    },

    async remover(id, empresaId, mensagemUso) {
      const itemId = idPositivo(id, "Identificador inválido.");
      await this.obter(itemId, empresaId);
      try {
        await pool.query(`DELETE FROM ${tabela} WHERE id = ? AND empresa_id = ?`, [itemId, empresaId]);
      } catch (erro) {
        if (ehEmUso(erro)) {
          throw new ErroHttp(409, mensagemUso);
        }
        throw erro;
      }
    }
  };
}

module.exports = {
  categorias: criarCatalogo("genero", "Categoria"),
  autores: criarCatalogo("autor", "Autor")
};
