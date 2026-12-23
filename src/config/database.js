import pg from "pg";
import { Sequelize } from "sequelize";

/* dialectModule: o Sequelize carrega o "pg" dinamicamente, e o empacotador da Vercel não enxerga
   esse require. O import explícito garante que o driver vá junto com a função. */
export const conectar = (banco) => new Sequelize(banco.url, {
  dialect: "postgres", dialectModule: pg, logging: false,
  dialectOptions: { ssl: banco.ssl, statement_timeout: 15000 },
  pool: { max: 5, min: 0, idle: 10000, acquire: 30000 },
});
