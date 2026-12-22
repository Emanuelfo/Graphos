import { Sequelize } from "sequelize";
export const conectar = (banco) => new Sequelize(banco.url, {
  dialect: "postgres", logging: false,
  dialectOptions: { ssl: banco.ssl, statement_timeout: 15000 },
  pool: { max: 5, min: 0, idle: 10000, acquire: 30000 },
});
