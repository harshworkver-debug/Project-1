const EmissionFactor = require('../models/EmissionFactor');
const Company = require('../models/Company');
const User = require('../models/User');
const { hashPassword } = require('../utils/password');
const { adminEmail, adminPassword } = require('../config/env');

// Emission factor seed data (do not modify values)
const SEED_FACTORS = [
  // Scope 1 — Fuel
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'High-Speed Diesel (HSD) - Stationary', unit: 'Liters', co2eFactor: 2.68, source: 'IPCC Guidelines for National GHG Inventories', versionYear: '2006 (Vol 2, Tab 1.4)', isProxyData: false },
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'High-Speed Diesel (HSD) - Mobile/Transport', unit: 'Liters', co2eFactor: 2.6444, source: 'India GHG Program - Road Transport Emission Factors', versionYear: '2015', isProxyData: false },
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'Petrol (Motor Gasoline) - Stationary', unit: 'Liters', co2eFactor: 2.31, source: 'IPCC Guidelines for National GHG Inventories', versionYear: '2006 (Vol 2, Tab 1.4)', isProxyData: false },
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'Petrol (Motor Gasoline) - Mobile/Transport', unit: 'Liters', co2eFactor: 2.2719, source: 'India GHG Program - Road Transport Emission Factors', versionYear: '2015', isProxyData: false },
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'Liquefied Petroleum Gas (LPG)', unit: 'kg', co2eFactor: 2.983, source: 'IPCC Guidelines for National GHG Inventories', versionYear: '2006 (Vol 2, Tab 2.2)', isProxyData: false },
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'Furnace Oil (Residual Fuel Oil)', unit: 'Liters', co2eFactor: 3.154, source: 'IPCC Guidelines for National GHG Inventories', versionYear: '2006 (Vol 2, Tab 1.4)', isProxyData: false },
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'Coal (Bituminous - Generic)', unit: 'kg', co2eFactor: 2.42, source: 'IPCC Guidelines for National GHG Inventories', versionYear: '2006 (Vol 2, Tab 1.4)', isProxyData: false },
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'CNG - Stationary', unit: 'kg', co2eFactor: 2.75, source: 'GHG Protocol / IPCC Guidelines', versionYear: '2006', isProxyData: false },
  { scope: 'scope_1', category: 'Fuel Combustion', subType: 'CNG - Mobile/Transport', unit: 'kg', co2eFactor: 2.692, source: 'India GHG Program - Road Transport Emission Factors', versionYear: '2015', isProxyData: false },
  // Scope 1 — Refrigerants
  { scope: 'scope_1', category: 'Refrigerants (Fugitive)', subType: 'Refrigerant R-410A', unit: 'kg', co2eFactor: 2088.0, source: 'IPCC AR5 (2013) GWP-100, GHG Protocol convention', versionYear: 'AR5', isProxyData: false },
  { scope: 'scope_1', category: 'Refrigerants (Fugitive)', subType: 'Refrigerant R-22', unit: 'kg', co2eFactor: 1810.0, source: 'IPCC AR5 (2013) GWP-100, GHG Protocol convention', versionYear: 'AR5', isProxyData: false },
  { scope: 'scope_1', category: 'Refrigerants (Fugitive)', subType: 'Refrigerant R-134a', unit: 'kg', co2eFactor: 1430.0, source: 'IPCC AR5 (2013) GWP-100, GHG Protocol convention', versionYear: 'AR5', isProxyData: false },
  // Scope 2 — Electricity
  { scope: 'scope_2', category: 'Electricity', subType: 'Grid Electricity (Indian Grid - Weighted Average)', unit: 'MWh', co2eFactor: 0.7117, source: 'Central Electricity Authority (CEA) CO2 Baseline Database', versionYear: 'Version 21.0 (Nov 2025)', isProxyData: false },
  // Scope 3 — Freight & Travel (proxy)
  { scope: 'scope_3', category: 'Freight', subType: 'Freight - Road (HGV, average laden)', unit: 'km', co2eFactor: 1.103, source: 'UK DEFRA 2025/2026 GHG Conversion Factors', versionYear: '2025', isProxyData: true },
  { scope: 'scope_3', category: 'Business Travel', subType: 'Business Travel - Rail', unit: 'passenger-km', co2eFactor: 0.0355, source: 'UK DEFRA 2025/2026 GHG Conversion Factors', versionYear: '2025', isProxyData: true },
  { scope: 'scope_3', category: 'Business Travel', subType: 'Business Travel - Air (short-haul)', unit: 'passenger-km', co2eFactor: 0.1258, source: 'UK DEFRA 2025/2026 GHG Conversion Factors', versionYear: '2025', isProxyData: true },
  { scope: 'scope_3', category: 'Business Travel', subType: 'Business Travel - Air (long-haul)', unit: 'passenger-km', co2eFactor: 0.117, source: 'UK DEFRA 2025/2026 GHG Conversion Factors', versionYear: '2025', isProxyData: true },
];

async function seedEmissionFactors() {
  const verifiedDate = new Date().toISOString().slice(0, 10);
  for (const factor of SEED_FACTORS) {
    await EmissionFactor.updateOne(
      { scope: factor.scope, subType: factor.subType },
      {
        $setOnInsert: { scope: factor.scope, subType: factor.subType },
        $set: {
          category: factor.category,
          unit: factor.unit,
          co2eFactor: factor.co2eFactor,
          source: factor.source,
          versionYear: factor.versionYear,
          verifiedDate,
          isProxyData: factor.isProxyData,
        },
      },
      { upsert: true }
    );
  }
}

async function seedAdmin() {
  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
    }
    return;
  }

  const company = await Company.create({
    name: 'Carbon Clarity (Internal)',
    industryType: 'Platform',
    location: '',
    contactEmail: adminEmail,
    contactPerson: 'Platform Admin',
  });

  await User.create({
    email: adminEmail,
    passwordHash: hashPassword(adminPassword),
    fullName: 'Platform Admin',
    companyId: company._id,
    role: 'admin',
    onboarded: true,
  });
}

async function runSeed() {
  await seedEmissionFactors();
  await seedAdmin();
}

module.exports = { runSeed };
