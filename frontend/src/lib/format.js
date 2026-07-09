/**
 * Number formatting helpers — tabular alignment, consistent decimals.
 */

export function fmtKg(kg, opts = {}) {
  if (kg == null || Number.isNaN(Number(kg))) return "—";
  const n = Number(kg);
  const abs = Math.abs(n);
  if (opts.forceKg) return `${n.toFixed(2)} kg`;
  if (abs >= 1000) {
    return `${(n / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} tCO₂e`;
  }
  return `${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg CO₂e`;
}

export function fmtNum(n, digits = 2) {
  if (n == null || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const SCOPE_LABEL = {
  scope_1: "Scope 1 · Direct",
  scope_2: "Scope 2 · Electricity",
  scope_3: "Scope 3 · Other",
};

export const SCOPE_COLOR = {
  scope_1: "#4A7C59",
  scope_2: "#7C8DA6",
  scope_3: "#A67C4A",
};

export const MONTHS = [
  "Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec",
];
