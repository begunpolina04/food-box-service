
"use strict";

const useSSL = process.env.DB_SSL === "true";

const config = {
  username: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "1234",
  database: process.env.DB_NAME || "subscription_db",
  host: process.env.DB_HOST || "db",
  port: Number(process.env.DB_PORT || 5432),
  dialect: "postgres",
  seederStorage: "sequelize",

  ...(useSSL
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: true,
          },
        },
      }
    : {}),
};

module.exports = {
  development: config,
  production: config,
  test: config,
};
