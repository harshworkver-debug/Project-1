const ApiError = require('../utils/ApiError');
const Entry = require('../models/Entry');
const CalculatedEmission = require('../models/CalculatedEmission');

function tenantFilter(user, companyId) {
  if (user.role === 'admin') {
    if (!companyId) throw new ApiError(400, 'Admin must specify companyId');
    return companyId;
  }
  return user.companyId.toString();
}

async function dashboardSummary(req, res) {
  const { companyId, year } = req.query;
  const cid = tenantFilter(req.user, companyId);

  const query = { companyId: cid };
  if (year) query.reportingYear = Number(year);

  const entries = await Entry.find(query).limit(5000);
  const entryIds = entries.map((e) => e._id);
  const calcs = entryIds.length ? await CalculatedEmission.find({ entryId: { $in: entryIds } }).limit(6000) : [];
  const calcMap = new Map(calcs.map((c) => [c.entryId.toString(), c.co2eKg]));

  let totalKg = 0;
  const byScope = { scope_1: 0, scope_2: 0, scope_3: 0 };
  const monthly = new Map();

  for (const e of entries) {
    const kg = calcMap.get(e._id.toString()) || 0;
    totalKg += kg;
    if (byScope[e.scope] !== undefined) byScope[e.scope] += kg;
    const key = `${e.reportingYear}-${String(e.reportingMonth).padStart(2, '0')}`;
    monthly.set(key, (monthly.get(key) || 0) + kg);
  }

  const monthlyList = [...monthly.entries()]
    .sort(([a], [b]) => (a > b ? 1 : -1))
    .map(([period, co2eKg]) => ({ period, co2eKg }));

  res.json({
    totalCo2eKg: totalKg,
    byScope: Object.entries(byScope).map(([scope, co2eKg]) => ({ scope, co2eKg })),
    monthly: monthlyList,
    entryCount: entries.length,
  });
}

module.exports = { dashboardSummary };
