import { Router } from "express";
import { controladorAuth } from "../controllers/authController.js";
import { criarServico } from "../services/authService.js";
import { criarRepo } from "../models/repositorio.js";
import { limitar } from "../middlewares/rateLimit.js";

export function rotasAuth({ config, db }) {
  const r = Router(), c = controladorAuth({ config, servico: criarServico(criarRepo(db)) });
  const freio = limitar({ db, segredo: config.limiteSegredo, escopo: "auth", max: 20, janelaMs: 900000 });
  r.post("/cadastro", freio, c.cadastrar);
  r.post("/entrar", freio, c.entrar);
  r.get("/sessao", c.sessao);
  r.post("/sair", c.sair);
  return r;
}
