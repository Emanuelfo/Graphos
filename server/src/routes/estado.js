import { createHash } from "node:crypto";
import { Router } from "express";
import { criarRepo } from "../auth/repo.js";

const CHAVES = new Set([
  "graphos.jornada",
  "graphos.trilha",
  "graphos.projeto",
  "graphos.atividade",
  "graphos.carteira",
  "graphos.config",
  "graphos.missoes",
  "graphos.cavalo",
]);
const MAX_BYTES = 240 * 1024;
const hashToken = (token) => createHash("sha256").update(token).digest("hex");

function tokenDaRequisicao(req, nomeCookie) {
  const cookie = (req.get("Cookie") || "").split(";").map((parte) => parte.trim());
  const item = cookie.find((parte) => parte.startsWith(nomeCookie + "="));
  return item ? item.slice(nomeCookie.length + 1) : null;
}

function validarDados(dados) {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return false;
  const entradas = Object.entries(dados);
  if (entradas.length > CHAVES.size || entradas.some(([chave, valor]) =>
    !CHAVES.has(chave) || typeof valor !== "string")) return false;
  return Buffer.byteLength(JSON.stringify(dados), "utf8") <= MAX_BYTES;
}

export function rotasEstado({ config, db }) {
  const r = Router(), repo = criarRepo(db);
  async function usuario(req) {
    const token = tokenDaRequisicao(req, config.cookie.nome);
    return token ? repo.porSessao(hashToken(token)) : null;
  }

  r.get("/", async (req, res) => {
    const u = await usuario(req);
    if (!u) return res.status(401).json({ mensagem: "Sessão não encontrada." });
    const estado = await repo.estadoUsuario(u.id);
    res.json({ dados: estado ? estado.dados : null });
  });

  r.put("/", async (req, res) => {
    const u = await usuario(req);
    if (!u) return res.status(401).json({ mensagem: "Sessão não encontrada." });
    if (!req.body || !validarDados(req.body.dados))
      return res.status(400).json({ mensagem: "Estado local inválido ou grande demais." });
    await repo.salvarEstadoUsuario(u.id, req.body.dados);
    res.json({ ok: true });
  });

  return r;
}
