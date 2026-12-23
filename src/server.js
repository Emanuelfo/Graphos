import "dotenv/config";
import { carregar } from "./config/env.js";
import { conectar } from "./config/database.js";
import { migrar } from "./services/migrations.js";
import { criarApp } from "./app.js";

try {
  const config = carregar();
  const db = conectar(config.banco);
  await migrar(db);
  const faxina = () => db.query("DELETE FROM limites WHERE reinicia_em <= now(); DELETE FROM sessoes WHERE expira_em <= now()").catch(() => console.error("falha_na_limpeza"));
  setInterval(faxina, 900000).unref();
  const servidor = criarApp({ config, db }).listen(config.porta, () => console.log("API na porta " + config.porta));
  process.on("SIGTERM", () => servidor.close(() => db.close()));
} catch (erro) {
  console.error(JSON.stringify({ evento: "falha_ao_iniciar", erro: erro.message.startsWith("Configuração") ? erro.message : erro.name }));
  process.exit(1);
}
