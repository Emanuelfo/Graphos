import { carregar } from "./config/env.js";
import { conectar } from "./db/conexao.js";
import { migrar } from "./db/migrate.js";
import { criarApp } from "./app.js";

let appPromise;

async function obterApp() {
  if (!appPromise) {
    const config = carregar({
      ...process.env,
      NODE_ENV: process.env.VERCEL ? "production" : process.env.NODE_ENV,
    });
    const db = conectar(config.banco);
    appPromise = migrar(db).then(() => criarApp({ config, db }));
  }
  return appPromise;
}

export default async function handler(req, res) {
  const app = await obterApp();
  return app(req, res);
}
