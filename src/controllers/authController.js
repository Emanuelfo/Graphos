import { DURACAO_MS } from "../services/authService.js";
import { lerToken } from "../services/session.js";

export function controladorAuth({ config, servico }) {
  const { nome, opcoes } = config.cookie;
  const token = (req) => lerToken(req, nome);
  const responder = (res, x) => {
    if (x.token) res.cookie(nome, x.token, { ...opcoes, maxAge: DURACAO_MS });
    res.status(x.status).json(x.corpo);
  };
  return {
    cadastrar: async (req, res) => responder(res, await servico.cadastrar(req.body)),
    async entrar(req, res) {
      const x = await servico.entrar(req.body);
      if (x.token) await servico.sair(token(req)); /* descarta a sessão anterior */
      responder(res, x);
    },
    sessao: async (req, res) => responder(res, await servico.sessao(token(req))),
    async sair(req, res) {
      const x = await servico.sair(token(req));
      res.clearCookie(nome, opcoes);
      responder(res, x);
    },
  };
}
