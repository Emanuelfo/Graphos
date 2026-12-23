/* Token de sessão: leitura do cookie e hash. O banco guarda somente o hash. */
import { createHash } from "node:crypto";

export const hashToken = (token) => createHash("sha256").update(token).digest("hex");

export function lerToken(req, nomeCookie) {
  const item = (req.get("Cookie") || "").split(";").map((parte) => parte.trim())
    .find((parte) => parte.startsWith(nomeCookie + "="));
  return item?.slice(nomeCookie.length + 1);
}
