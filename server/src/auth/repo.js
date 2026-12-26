import { Op } from "sequelize";
import { modelos } from "../db/modelos.js";

export function criarRepo(db) {
  const M = modelos(db);
  return {
    /* "@" não é permitido em nome de usuário, então não há ambiguidade. */
    porLogin: (v) => M.usuarios.findOne({ where: v.includes("@") ? { email: v } : { nome_usuario: v }, raw: true }),
    criarUsuario: async (d) => (await M.usuarios.create(d, { fields: Object.keys(d) })).get({ plain: true }),
    criarSessao: (d) => M.sessoes.create(d, { fields: Object.keys(d) }),
    estadoUsuario: (id) => M.estado_usuarios.findByPk(id, { raw: true }),
    salvarEstadoUsuario: (id, dados) => M.estado_usuarios.upsert({ usuario_id: id, dados, atualizado_em: new Date() }),
    async porSessao(token_hash) {
      const s = await M.sessoes.findOne({ where: { token_hash, expira_em: { [Op.gt]: new Date() } }, raw: true });
      return s ? M.usuarios.findOne({ where: { id: s.usuario_id }, raw: true }) : null;
    },
    apagarSessao: (token_hash) => M.sessoes.destroy({ where: { token_hash } }),
  };
}
