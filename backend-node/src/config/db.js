const mongoose = require('mongoose');
const { mongoUrl, dbName } = require('./env');

async function connectDB() {
  await mongoose.connect(mongoUrl, { dbName });
}

module.exports = connectDB;
