const ApiError = require('../utils/ApiError');
const EmissionFactor = require('../models/EmissionFactor');

async function listFactors(_req, res) {
  const factors = await EmissionFactor.find().sort({ scope: 1, category: 1 });
  res.json(factors);
}

async function createFactor(req, res) {
  const { scope, category, subType, unit, co2eFactor, source, versionYear, verifiedDate, isProxyData } = req.body;
  if (!scope || !category || !subType || !unit || co2eFactor == null || !source || !versionYear) {
    throw new ApiError(400, 'Missing required fields');
  }

  try {
    const factor = await EmissionFactor.create({
      scope,
      category,
      subType,
      unit,
      co2eFactor,
      source,
      versionYear,
      verifiedDate: verifiedDate || null,
      isProxyData: !!isProxyData,
    });
    res.status(201).json(factor);
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, 'A factor with this scope and sub-type already exists');
    throw err;
  }
}

async function updateFactor(req, res) {
  const allowed = ['scope', 'category', 'subType', 'unit', 'co2eFactor', 'source', 'versionYear', 'verifiedDate', 'isProxyData'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (Object.keys(updates).length === 0) throw new ApiError(400, 'No fields provided');

  const factor = await EmissionFactor.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!factor) throw new ApiError(404, 'Factor not found');
  res.json(factor);
}

async function deleteFactor(req, res) {
  const result = await EmissionFactor.findByIdAndDelete(req.params.id);
  if (!result) throw new ApiError(404, 'Factor not found');
  res.json({ ok: true });
}

module.exports = { listFactors, createFactor, updateFactor, deleteFactor };
