const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../services/token.service');
const User = require('../models/User');

const authenticate = asyncHandler(async (req, _res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) throw new ApiError(401, 'Not authenticated');

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new ApiError(401, 'Token expired');
    throw new ApiError(401, 'Invalid token');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'User not found');

  req.user = user;
  next();
});

function requireAdmin(req, _res, next) {
  if (req.user.role !== 'admin') throw new ApiError(403, 'Admin access required');
  next();
}

module.exports = { authenticate, requireAdmin };
