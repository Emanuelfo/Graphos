import { randomUUID } from "node:crypto";

export function identificar(req, res, next) {
  req.requestId = randomUUID();
  res.set({ "X-Request-Id": req.requestId, "Cache-Control": "private, no-store" });
  next();
}

function origemLocal(origem) {
  try {
    const url = new URL(origem);
    return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}

/* Origem de produção vem do domínio Graphos e dos domínios fornecidos pela Vercel. */
export const origemECsrf = (origens, permitirLocal = false) => (req, res, next) => {
  const origem = req.get("Origin");
  const escrita = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  const permitida = origens.includes(origem) || (permitirLocal && origemLocal(origem));
  res.vary("Origin");
  if (origem && !permitida) return res.status(403).json({ mensagem: "Origem não permitida." });
  if (origem) res.set({ "Access-Control-Allow-Origin": origem, "Access-Control-Allow-Credentials": "true", "Access-Control-Expose-Headers": "Retry-After, X-Request-Id" });
  if (req.method === "OPTIONS") {
    return res.set({ "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE", "Access-Control-Allow-Headers": "Content-Type, X-Graphos-Request", "Access-Control-Max-Age": "600" }).sendStatus(204);
  }
  if (escrita && (!origem || req.get("X-Graphos-Request") !== "1")) return res.status(403).json({ mensagem: "Requisição recusada pela proteção CSRF." });
  next();
};
