require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

module.exports = {
  port: process.env.PORT || 8000,
  mongoUrl: required('MONGO_URL'),
  dbName: required('DB_NAME'),
  jwtSecret: required('JWT_SECRET'),
  jwtAlgo: 'HS256',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@carbonclarity.io').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
  corsOrigins: (process.env.CORS_ORIGINS || '*').split(','),
};
