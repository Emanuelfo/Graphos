import { carregar } from "./config/env.js";
import { conectar } from "./config/database.js";
import { migrar } from "./services/migrations.js";
import { criarApp } from "./app.js";

let appPromise;
let falha;

async function obterApp() {
  if (!appPromise) {
    let etapa = "configuracao";
    appPromise = (async () => {
      const config = carregar({
        ...process.env,
        NODE_ENV: process.env.VERCEL ? "production" : process.env.NODE_ENV,
      });
      etapa = "conexao";
      const db = conectar(config.banco);
      etapa = "migracoes";
      await migrar(db);
      return criarApp({ config, db });
    })().catch((erro) => {
      appPromise = null;
      falha = {
        etapa,
        tipo: erro && erro.name ? erro.name : "Error",
        /* O Sequelize guarda o código original (ex.: SELF_SIGNED_CERT_IN_CHAIN) em erro.parent. */
        codigo: erro?.code ?? erro?.parent?.code,
        /* Só mensagens do próprio projeto: citam nomes de variáveis ou arquivos, nunca valores. */
        detalhe: /^(Configuração inválida|Migração alterada)/.test(erro?.message) ? erro.message : undefined,
      };
      console.error(JSON.stringify({ evento: "falha_inicializacao_api", ...falha }));
      throw erro;
    });
  }
  return appPromise;
}

export default async function handler(req, res) {
  let app;
  try {
    app = await obterApp();
  } catch {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ mensagem: "O servidor está temporariamente indisponível.", diagnostico: falha }));
    return;
  }
  return app(req, res);
}