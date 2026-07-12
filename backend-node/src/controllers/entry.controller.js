const ApiError = require('../utils/ApiError');
const Entry = require('../models/Entry');
const CalculatedEmission = require('../models/CalculatedEmission');
const EmissionFactor = require('../models/EmissionFactor');
const { computeCo2eKg } = require('../services/calculation.service');

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function tenantFilter(user, companyId) {
  if (user.role === 'admin') {
    if (!companyId) throw new ApiError(400, 'Admin must specify companyId');
    return companyId;
  }
  return user.companyId.toString();
}

async function createEntry(req, res) {
  const user = req.user;
  if (user.role === 'admin') throw new ApiError(403, 'Admins cannot create entries; log in as a client user');

  const { scope, category, subType, quantity, unit, entryDate, reportingMonth, reportingYear, notes, correctsEntryId } = req.body;
  if (!scope || !category || !subType || quantity == null || !unit || !entryDate || !reportingMonth || !reportingYear) {
    throw new ApiError(400, 'Missing required fields');
  }

  const factor = await EmissionFactor.findOne({ scope, subType });
  const lockedAt = new Date(Date.now() + WEEK_MS);
  const baseEntry = {
    companyId: user.companyId,
    enteredByUserId: user._id,
    scope,
    category,
    subType,
    quantity,
    unit,
    entryDate,
    reportingMonth,
    reportingYear,
    notes: notes || '',
    correctsEntryId: correctsEntryId || null,
    lockedAt,
  };

  if (!factor) {
    const entry = await Entry.create({ ...baseEntry, unlinked: true });
    return res.json({ entry, calculated: null, warning: 'No matching emission factor. Admin has been notified.' });
  }

  const co2eKg = computeCo2eKg(quantity, unit, factor);
  const entry = await Entry.create({ ...baseEntry, unlinked: false });
  const calculated = await CalculatedEmission.create({
    entryId: entry._id,
    companyId: user.companyId,
    co2eKg,
    factorIdUsed: factor._id,
  });

  res.json({ entry, calculated, factor });
}

async function listEntries(req, res) {
  const { companyId, scope, year } = req.query;
  const cid = tenantFilter(req.user, companyId);

  const query = { companyId: cid };
  if (scope) query.scope = scope;
  if (year) query.reportingYear = Number(year);

  const entries = await Entry.find(query).sort({ entryDate: -1 }).limit(2000);
  const entryIds = entries.map((e) => e._id);
  const calcs = entryIds.length ? await CalculatedEmission.find({ entryId: { $in: entryIds } }) : [];
  const calcMap = new Map(calcs.map((c) => [c.entryId.toString(), c.toJSON()]));

  const result = entries.map((e) => ({ ...e.toJSON(), calculated: calcMap.get(e.id) || null }));
  res.json(result);
}

module.exports = { createEntry, listEntries };
