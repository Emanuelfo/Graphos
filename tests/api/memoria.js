/* Repositório em memória, só para testes. */
export function memoria() {
  const usuarios = [], sessoes = new Map(), estados = new Map(), ranking = new Map();
  return {
    usuarios, sessoes, estados, ranking,
    estadosDesatualizados: async (depois, limite) => [...estados].sort(([a], [b]) => a - b)
      .filter(([id, e]) => id > depois && ranking.get(id)?.base !== e.base)
      .slice(0, limite).map(([usuario_id, e]) => ({ usuario_id, ...e })),
    salvarRanking: async (r) => ranking.set(r.usuario_id, r),
    linhasRanking: async () => [...ranking.values()].filter((r) => r.fases > 0)
      .map((r) => ({ ...r, usuario: usuarios.find((u) => u.id === r.usuario_id)?.nome_usuario })),
    porLogin: async (v) => usuarios.find((u) => u.email === v || u.nome_usuario === v) || null,
    criarUsuario: async (d) => { const u = { id: usuarios.length + 1, ...d }; usuarios.push(u); return u; },
    criarSessao: async (d) => sessoes.set(d.token_hash, d),
    porSessao: async (h) => { const s = sessoes.get(h); return s && s.expira_em > new Date() ? usuarios.find((u) => u.id === s.usuario_id) : null; },
    apagarSessao: async (h) => sessoes.delete(h),
  };
}
