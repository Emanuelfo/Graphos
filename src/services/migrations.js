/* Aplica migrations/*.sql em ordem, uma vez cada, sob trava. Arquivo já aplicado não pode mudar. */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const pasta = new URL("../../db/migrations/", import.meta.url);

export async function migrar(db, dir = pasta) {
  const novas = [];
  await db.transaction(async (transaction) => {
    const q = (sql, replacements) => db.query(sql, { transaction, replacements });
    await q("SELECT pg_advisory_xact_lock(727274)");
    await q("CREATE TABLE IF NOT EXISTS migracoes (nome text PRIMARY KEY, soma char(64) NOT NULL, aplicada_em timestamptz NOT NULL DEFAULT now())");
    await q("ALTER TABLE migracoes ENABLE ROW LEVEL SECURITY");
    const [feitas] = await q("SELECT nome, soma FROM migracoes");
    for (const nome of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
      const sql = (await readFile(new URL(nome, dir), "utf8")).replace(/\r/g, "");
      const soma = createHash("sha256").update(sql).digest("hex");
      const antes = feitas.find((m) => m.nome === nome);
      if (antes) { if (antes.soma !== soma) throw new Error("Migração alterada depois de aplicada: " + nome); continue; }
      await db.query(sql, { transaction, raw: true });
      await q("INSERT INTO migracoes (nome, soma) VALUES (:nome, :soma)", { nome, soma });
      novas.push(nome);
    }
  });
  return novas;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  await import("dotenv/config");
  const { carregar } = await import("../config/env.js");
  const db = (await import("../config/database.js")).conectar(carregar().banco);
  try { console.log("Aplicadas:", (await migrar(db)).join(", ") || "nenhuma"); } finally { await db.close(); }
}
