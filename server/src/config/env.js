/* Única leitura de process.env. Em produção, configuração incompleta impede a subida. */
export function carregar(e = process.env) {
  const producao = e.NODE_ENV === "production";
  const erros = [];
  if (!/^postgres(ql)?:\/\//.test(e.DATABASE_URL || "")) erros.push("DATABASE_URL");
  if (Buffer.byteLength(e.LIMIT_SECRET || "") < 32) erros.push("LIMIT_SECRET (mínimo de 32 bytes)");
  const ca = (e.DATABASE_SSL_CA || "").replace(/\\n/g, "\n");
  if (producao && !ca.includes("BEGIN CERTIFICATE")) erros.push("DATABASE_SSL_CA");
  const origens = (e.CORS_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean);
  if (origens.some((o) => !/^https?:\/\/[^/*]+$/.test(o))) erros.push("CORS_ORIGINS (origens exatas, sem barra ou *)");
  if (producao && !origens.length) erros.push("CORS_ORIGINS");
  if (erros.length) throw new Error("Configuração inválida: " + erros.join(", "));
  return Object.freeze({
    producao, origens,
    porta: Number(e.PORT) || 3000,
    proxies: Number(e.TRUST_PROXY ?? 1),
    limiteSegredo: e.LIMIT_SECRET,
    banco: { url: e.DATABASE_URL, ssl: ca ? { rejectUnauthorized: true, ca } : false },
    /* Usado a partir da Etapa 3. Lax basta porque o Netlify repassa /api (mesma origem para o navegador). */
    cookie: { nome: "graphos_sessao", opcoes: { httpOnly: true, secure: producao, sameSite: "lax", path: "/api" } },
  });
}
