const jwt = require('jsonwebtoken');
const { jwtSecret, jwtAlgo } = require('../config/env');

function createAccessToken(user) {
  const payload = {
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, jwtSecret, { algorithm: jwtAlgo, expiresIn: '7d' });
}

function verifyAccessToken(token) {
  return jwt.verify(token, jwtSecret, { algorithms: [jwtAlgo] });
}

module.exports = { createAccessToken, verifyAccessToken };
