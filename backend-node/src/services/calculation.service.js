const ApiError = require('../utils/ApiError');

function computeCo2eKg(quantity, enteredUnit, factor) {
  const q = Number(quantity);
  const factorUnit = factor.unit;

  if (enteredUnit === factorUnit) return q * factor.co2eFactor;

  if (enteredUnit.toLowerCase() === 'kwh' && factorUnit.toLowerCase() === 'mwh') {
    return (q / 1000) * factor.co2eFactor;
  }
  if (enteredUnit.toLowerCase() === 'mwh' && factorUnit.toLowerCase() === 'kwh') {
    return q * 1000 * factor.co2eFactor;
  }

  throw new ApiError(400, `Unit mismatch: entered '${enteredUnit}' vs factor unit '${factorUnit}'`);
}

module.exports = { computeCo2eKg };
