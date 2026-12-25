import express from "express";
import helmet from "helmet";
import { identificar, origemECsrf } from "./middlewares/protecao.js";
import { limitar } from "./middlewares/rateLimit.js";
import { rotasAuth } from "./routes/authRoutes.js";
import { rotasEstado } from "./routes/estadoRoutes.js";
import { rotasRanking } from "./routes/rankingRoutes.js";
import { criarRepo } from "./models/repositorio.js";

export function criarApp({ config, db, limiteApi = 600 }) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.proxies);
  app.use(helmet(), identificar);
  /* Sem banco: usado para saber se o processo está vivo. */
  app.get("/health", (req, res) => res.send("ok"));
  app.use("/api", origemECsrf(config.origens, !config.producao), limitar({ db, segredo: config.limiteSegredo, escopo: "api", max: limiteApi, janelaMs: 60000 }), express.json({ limit: "256kb" }));
  app.get("/api/saude", async (req, res) => {
    await db.query("SELECT 1");
    res.json({ ok: true, agora: new Date().toISOString() });
  });
  app.use("/api/auth", rotasAuth({ config, db }));
  app.use("/api/estado", rotasEstado({ config, db }));
  app.use("/api/ranking", rotasRanking({ config, repo: criarRepo(db) }));
  app.use((req, res) => res.status(404).json({ mensagem: "Rota não encontrada." }));
  app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro);
    const status = [400, 413, 415].includes(erro.status) ? erro.status : 500;
    console.error(JSON.stringify({ evento: "erro_http", id: req.requestId, rota: req.path, status, erro: erro.name }));
    res.status(status).json({ mensagem: status === 500 ? "Ocorreu um erro interno." : "Requisição inválida." });
  });
  return app;
}
