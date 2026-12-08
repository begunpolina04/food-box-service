'use strict';

const Sequelize = require('sequelize');
const configs = require('../config/config');
const config = configs[process.env.NODE_ENV || 'development'];
const sequelize = new Sequelize(config.database, config.username, config.password, config);
const db = {};

for (const name of ['plan', 'user', 'order', 'emailCode', 'subscriptionEmail']) {
  const model = require('./' + name)(sequelize, Sequelize.DataTypes);
  db[model.name] = model;
}

for (const model of Object.values(db)) {
  model.associate?.(db);
}

module.exports = { ...db, sequelize, Sequelize };
