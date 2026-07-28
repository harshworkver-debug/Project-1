const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const Company = require('../models/Company');
const { hashPassword, verifyPassword } = require('../utils/password');
const { createAccessToken } = require('../services/token.service');

async function register(req, res) {
  const { email, password, fullName, companyName, industryType, location, contactPerson } = req.body;

  if (!email || !password || !fullName || !companyName) {
    throw new ApiError(400, 'email, password, fullName and companyName are required');
  }
  if (password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) throw new ApiError(400, 'Email already registered');

  const company = await Company.create({
    name: companyName,
    industryType: industryType || 'Manufacturing',
    location: location || '',
    contactEmail: normalizedEmail,
    contactPerson: contactPerson || fullName,
  });

  const user = await User.create({
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    fullName,
    companyId: company._id,
    role: 'client',
    onboarded: false,
  });

  const token = createAccessToken(user);
  res.json({ accessToken: token, user });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'email and password are required');

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = createAccessToken(user);
  res.json({ accessToken: token, user });
}

async function me(req, res) {
  res.json(req.user);
}

async function markOnboarded(req, res) {
  req.user.onboarded = true;
  await req.user.save();
  res.json({ ok: true });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'currentPassword and newPassword are required');
  }
  if (newPassword.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters');
  }
  if (!verifyPassword(currentPassword, req.user.passwordHash)) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  req.user.passwordHash = hashPassword(newPassword);
  req.user.mustChangePassword = false;
  await req.user.save();
  res.json({ ok: true });
}

module.exports = { register, login, me, markOnboarded, changePassword };
