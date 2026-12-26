import { Router } from "express";
import { criarServico, DURACAO_MS } from "../auth/servico.js";
import { criarRepo } from "../auth/repo.js";
import { limitar } from "../middlewares/protecao.js";

export function rotasAuth({ config, db }) {
  const r = Router(), s = criarServico(criarRepo(db)), { nome, opcoes } = config.cookie;
  const token = (req) => (req.get("Cookie") || "").split(";").map((c) => c.trim()).find((c) => c.startsWith(nome + "="))?.slice(nome.length + 1);
  const freio = limitar({ db, segredo: config.limiteSegredo, escopo: "auth", max: 20, janelaMs: 900000 });
  const responder = (res, x) => {
    if (x.token) res.cookie(nome, x.token, { ...opcoes, maxAge: DURACAO_MS });
    res.status(x.status).json(x.corpo);
  };
  r.post("/cadastro", freio, async (req, res) => responder(res, await s.cadastrar(req.body)));
  r.post("/entrar", freio, async (req, res) => {
    const x = await s.entrar(req.body);
    if (x.token) await s.sair(token(req)); /* descarta a sessão anterior */
    responder(res, x);
  });
  r.get("/sessao", async (req, res) => responder(res, await s.sessao(token(req))));
  r.post("/sair", async (req, res) => {
    const x = await s.sair(token(req));
    res.clearCookie(nome, opcoes);
    responder(res, x);
  });
  return r;
}
