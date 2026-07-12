const ApiError = require('../utils/ApiError');
const Company = require('../models/Company');
const Entry = require('../models/Entry');
const CalculatedEmission = require('../models/CalculatedEmission');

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

module.exports = { listCompanies, getCompany, unlinkedEntries };
