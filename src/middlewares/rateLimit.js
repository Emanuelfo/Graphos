import { createHmac } from "node:crypto";
import { QueryTypes } from "sequelize";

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
