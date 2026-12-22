/* Repositório em memória, só para testes. */
export function memoria() {
  const usuarios = [], sessoes = new Map();
  return {
    usuarios, sessoes,
    porLogin: async (v) => usuarios.find((u) => u.email === v || u.nome_usuario === v) || null,
    criarUsuario: async (d) => { const u = { id: usuarios.length + 1, ...d }; usuarios.push(u); return u; },
    criarSessao: async (d) => sessoes.set(d.token_hash, d),
    porSessao: async (h) => { const s = sessoes.get(h); return s && s.expira_em > new Date() ? usuarios.find((u) => u.id === s.usuario_id) : null; },
    apagarSessao: async (h) => sessoes.delete(h),
  };
}
