import { Router } from "express";
import { controladorEstado } from "../controllers/estadoController.js";
import { exigirSessao } from "../middlewares/auth.js";
import { criarRepo } from "../models/repositorio.js";

export function rotasEstado({ config, db }) {
  const r = Router(), repo = criarRepo(db);
  const c = controladorEstado({ repo }), sessao = exigirSessao({ config, repo });
  r.get("/", sessao, c.obter);
  r.put("/", sessao, c.salvar);
  return r;
}
