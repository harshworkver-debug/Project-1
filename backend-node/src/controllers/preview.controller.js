const ApiError = require('../utils/ApiError');
const EmissionFactor = require('../models/EmissionFactor');
const { computeCo2eKg } = require('../services/calculation.service');

async function preview(req, res) {
  const { scope, subType, quantity, unit } = req.body;
  const factor = await EmissionFactor.findOne({ scope, subType });
  if (!factor) return res.json({ co2eKg: null, error: 'No matching factor' });

  try {
    const co2eKg = computeCo2eKg(quantity, unit, factor);
    res.json({ co2eKg, factor });
  } catch (err) {
    if (err instanceof ApiError) return res.json({ co2eKg: null, error: err.message });
    throw err;
  }
}

module.exports = { preview };
