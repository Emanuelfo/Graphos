import { Op, QueryTypes } from "sequelize";
import { modelos } from "./index.js";

export function criarRepo(db) {
  const M = modelos(db);
  const consultar = (sql, replacements) => db.query(sql, { replacements, type: QueryTypes.SELECT });
  return {
    /* base_em vai e volta como texto para não perder os microssegundos do PostgreSQL. */
    estadosDesatualizados: (depois, limite) => consultar(`SELECT e.usuario_id, e.dados, CAST(e.atualizado_em AS text) AS base
      FROM estado_usuarios e LEFT JOIN ranking r ON r.usuario_id = e.usuario_id
      WHERE e.usuario_id > :depois AND r.base_em IS DISTINCT FROM e.atualizado_em
      ORDER BY e.usuario_id LIMIT :limite`, { depois, limite }),
    salvarRanking: (r) => db.query(`INSERT INTO ranking (usuario_id, fases, ofensiva, ultimo_dia, base_em)
      VALUES (:usuario_id, :fases, :ofensiva, :ultimo_dia, :base)
      ON CONFLICT (usuario_id) DO UPDATE SET fases = excluded.fases, ofensiva = excluded.ofensiva,
        ultimo_dia = excluded.ultimo_dia, base_em = excluded.base_em`, { replacements: r }),
    linhasRanking: () => consultar(`SELECT r.usuario_id, u.nome_usuario AS usuario, r.fases, r.ofensiva,
      CAST(r.ultimo_dia AS text) AS ultimo_dia
      FROM ranking r JOIN usuarios u ON u.id = r.usuario_id WHERE r.fases > 0`),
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
