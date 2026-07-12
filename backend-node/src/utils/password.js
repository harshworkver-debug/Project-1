const bcrypt = require('bcryptjs');

function hashPassword(pwd) {
  return bcrypt.hashSync(pwd, 10);
}

function verifyPassword(pwd, hashed) {
  try {
    return bcrypt.compareSync(pwd, hashed);
  } catch {
    return false;
  }
}

module.exports = { hashPassword, verifyPassword };
