/* Modelos Sequelize. O esquema é criado só pelas migrações (nunca use sync()). */
import { DataTypes as T } from "sequelize";
export function modelos(db) {
  const m = (tabela, campos, chaves = []) => db.define(tabela, Object.fromEntries(Object.entries(campos).map(([n, type]) =>
    [n, { type, primaryKey: chaves.includes(n), autoIncrement: n === "id" }])), { tableName: tabela, timestamps: false });
  const u = T.BIGINT, s = T.TEXT, d = T.DATE, dia = T.DATEONLY, i = T.INTEGER, j = T.JSONB, b = T.BOOLEAN;
  const todos = {
    usuarios: m("usuarios", { id: u, nome_usuario: s, email: s, senha_hash: s, criado_em: d, atualizado_em: d }, ["id"]),
    sessoes: m("sessoes", { token_hash: s, usuario_id: u, lembrar: b, criada_em: d, expira_em: d }, ["token_hash"]),
    redefinicoes_senha: m("redefinicoes_senha", { token_hash: s, usuario_id: u, expira_em: d, usado_em: d }, ["token_hash"]),
    progresso_fases: m("progresso_fases", { usuario_id: u, fase: s, concluida_em: d, revisoes: i, origem: s }, ["usuario_id", "fase"]),
    evidencias: m("evidencias", { usuario_id: u, fase: s, evidencia: s }, ["usuario_id", "fase", "evidencia"]),
    dias_estudo: m("dias_estudo", { usuario_id: u, dia, origem: s }, ["usuario_id", "dia"]),
    transacoes: m("transacoes", { id: u, usuario_id: u, chave: s, tipo: s, valor: i, motivo: s, origem: s, criada_em: d }, ["id"]),
    conquistas: m("conquistas", { usuario_id: u, conquista: s, obtida_em: d, origem: s }, ["usuario_id", "conquista"]),
    missoes: m("missoes", { usuario_id: u, dia, dados: j, origem: s }, ["usuario_id", "dia"]),
    desafios: m("desafios", { usuario_id: u, data: dia, tentativas: i, resultado: s, origem: s }, ["usuario_id", "data"]),
    projetos: m("projetos", { usuario_id: u, dados: j, atualizado_em: d }, ["usuario_id"]),
    preferencias: m("preferencias", { usuario_id: u, dados: j, atualizado_em: d }, ["usuario_id"]),
    importacoes: m("importacoes", { usuario_id: u, resumo: j, copia: j, criada_em: d }, ["usuario_id"]),
    limites: m("limites", { chave_hash: s, total: i, reinicia_em: d }, ["chave_hash"]),
    ranking: m("ranking", { usuario_id: u, fases: i, ofensiva: i, ultimo_dia: dia, base_em: d }, ["usuario_id"]),
    estado_usuarios: m("estado_usuarios", { usuario_id: u, dados: j, atualizado_em: d }, ["usuario_id"]),
  };
  return todos;
}
