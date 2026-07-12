const EmissionFactor = require('../models/EmissionFactor');

async function quickEstimate(req, res) {
  const electricityKwh = Number(req.body.electricityKwh) || 0;
  const dieselLiters = Number(req.body.dieselLiters) || 0;

  // 0.7117 kg CO2e / kWh grid electricity (CEA), 2.68 kg CO2e / L diesel (IPCC HSD stationary)
  const electricityKg = electricityKwh * 0.7117;
  const dieselKg = dieselLiters * 2.68;
  const totalKg = electricityKg + dieselKg;

  res.json({
    electricityKg,
    dieselKg,
    totalKg,
    totalTonnes: totalKg / 1000,
    sources: [
      { category: 'Electricity', factor: '0.7117 kg CO2e / kWh', source: 'CEA CO2 Baseline Database v21.0' },
      { category: 'Diesel (HSD)', factor: '2.68 kg CO2e / L', source: 'IPCC 2006 Guidelines' },
    ],
  });
}

async function methodology(_req, res) {
  const factors = await EmissionFactor.find();
  res.json({
    explainer:
      "Emissions are calculated by multiplying real activity data (fuel used, electricity consumed, distance travelled) by standardized, published emission factors. This is the same method used by every major company's official carbon disclosure worldwide, not a proprietary shortcut.",
    note: 'This is activity-based estimation, not direct physical sensor measurement — and this is the global standard, not a limitation unique to this product.',
    omitted: 'Waste and water tracking are intentionally not yet included, rather than estimated without a solid source.',
    factors,
  });
}

module.exports = { quickEstimate, methodology };
