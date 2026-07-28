const ApiError = require('../utils/ApiError');
const Company = require('../models/Company');
const User = require('../models/User');
const Entry = require('../models/Entry');
const CalculatedEmission = require('../models/CalculatedEmission');
const { hashPassword } = require('../utils/password');
const generatePassword = require('../utils/generatePassword');
const mailService = require('../services/mail.service');

async function listCompanies(_req, res) {
  const companies = await Company.find();
  const result = await Promise.all(
    companies.map(async (c) => {
      const calcs = await CalculatedEmission.find({ companyId: c._id }, 'co2eKg');
      const total = calcs.reduce((sum, x) => sum + x.co2eKg, 0);
      return { ...c.toJSON(), totalCo2eKg: total };
    })
  );
  res.json(result);
}

async function getCompany(req, res) {
  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, 'Company not found');
  res.json(company);
}

async function unlinkedEntries(_req, res) {
  const entries = await Entry.find({ unlinked: true }).limit(500);
  res.json(entries);
}

async function onboardCompany(req, res) {
  const { companyName, industryType, location, contactPerson, contactEmail } = req.body;
  if (!companyName || !contactEmail) {
    throw new ApiError(400, 'companyName and contactEmail are required');
  }

  const normalizedEmail = String(contactEmail).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) throw new ApiError(400, 'Email already registered');

  const company = await Company.create({
    name: companyName,
    industryType: industryType || 'Manufacturing',
    location: location || '',
    contactEmail: normalizedEmail,
    contactPerson: contactPerson || '',
  });

  const tempPassword = generatePassword();
  const user = await User.create({
    email: normalizedEmail,
    passwordHash: hashPassword(tempPassword),
    fullName: contactPerson || companyName,
    companyId: company._id,
    role: 'client',
    onboarded: false,
    mustChangePassword: true,
  });

  const { sent } = await mailService.sendWelcomeEmail({
    to: normalizedEmail,
    fullName: user.fullName,
    companyName: company.name,
    tempPassword,
  });

  res.status(201).json({ company, user, emailSent: sent, tempPassword });
}

module.exports = { listCompanies, getCompany, unlinkedEntries, onboardCompany };
