import { atualizar, classificar } from "../services/rankingService.js";
import { hashToken, lerToken } from "../services/session.js";

export function controladorRanking({ config, repo }) {
  return {
    /* Público. A sessão, se houver, só serve para marcar "você". */
    async listar(req, res) {
      const token = lerToken(req, config.cookie.nome);
      const usuario = token ? await repo.porSessao(hashToken(token)) : null;
      const agora = new Date();
      await atualizar(repo, agora);
      res.json(classificar(await repo.linhasRanking(), usuario?.id, agora));
    },
  };
}
