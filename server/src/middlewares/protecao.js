import { createHmac, randomUUID } from "node:crypto";
import { QueryTypes } from "sequelize";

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

/* Contador por janela no banco (vale entre reinícios). A chave é um HMAC: o IP não é gravado. */
export const limitar = ({ db, segredo, escopo, max, janelaMs }) => async (req, res, next) => {
  try {
    const chave = createHmac("sha256", segredo).update(escopo + ":" + req.ip).digest("hex");
    const [r] = await db.query(`INSERT INTO limites AS l (chave_hash, total, reinicia_em)
      VALUES (:chave, 1, now() + :ms * interval '1 millisecond')
      ON CONFLICT (chave_hash) DO UPDATE SET
        total = CASE WHEN l.reinicia_em <= now() THEN 1 ELSE l.total + 1 END,
        reinicia_em = CASE WHEN l.reinicia_em <= now() THEN excluded.reinicia_em ELSE l.reinicia_em END
      RETURNING total, ceil(extract(epoch FROM reinicia_em - now()))::int AS espera`,
    { replacements: { chave, ms: janelaMs }, type: QueryTypes.SELECT });
    if (r.total > max) return res.set("Retry-After", String(r.espera)).status(429).json({ mensagem: "Muitas tentativas. Aguarde um pouco." });
    next();
  } catch (erro) { next(erro); }
};
