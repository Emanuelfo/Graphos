import { createHmac } from "node:crypto";

const ORIGEM_PRODUCAO = "https://graphosweb.vercel.app";

function origemVercel(host) {
  const valor = typeof host === "string" ? host.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "") : "";
  return /^[a-z0-9.-]+(?::\d+)?$/i.test(valor) ? "https://" + valor : null;
}

/* Única leitura de process.env. Em produção, configuração incompleta impede a subida. */
export function carregar(e = process.env) {
  const producao = e.NODE_ENV === "production";
  const erros = [];
  const databaseUrl = e.DATABASE_URL || e.database_url || "";
  const segredo = e.JWT_SECRET || e.jwt_secret || "";
  let hostBanco = "";
  if (!/^postgres(ql)?:\/\//.test(databaseUrl)) erros.push("DATABASE_URL");
  else {
    try { hostBanco = new URL(databaseUrl).hostname; }
    catch { erros.push("DATABASE_URL"); }
  }
  if (Buffer.byteLength(segredo) < 32) erros.push("JWT_SECRET (mínimo de 32 bytes)");
  if (erros.length) throw new Error("Configuração inválida: " + erros.join(", "));
  /* O Supabase usa uma CA própria. Aceita o PEM em várias linhas ou com "\n" literal. */
  const ca = (e.DATABASE_SSL_CA || "").replace(/\\n/g, "\n");
  const supabase = hostBanco.endsWith(".supabase.co") || hostBanco.endsWith(".pooler.supabase.com");
  const origens = new Set(producao ? [ORIGEM_PRODUCAO] : []);
  for (const host of [e.VERCEL_URL, e.VERCEL_PROJECT_PRODUCTION_URL]) {
    const origem = origemVercel(host);
    if (origem) origens.add(origem);
  }
  return Object.freeze({
    producao, origens: [...origens],
    porta: Number(e.PORT) || 3000,
    proxies: Number(e.TRUST_PROXY ?? 1),
    limiteSegredo: createHmac("sha256", segredo).update("graphos:rate-limit:v1").digest(),
    banco: { url: databaseUrl, ssl: producao || supabase ? { rejectUnauthorized: true, ...(ca && { ca }) } : false },
    cookie: { nome: "graphos_sessao", opcoes: { httpOnly: true, secure: producao, sameSite: "lax", path: "/api" } },
  });
}
