import { useEffect, useMemo, useState, useRef } from "react";
import Layout from "@/components/Layout";
import OnboardingTour from "@/components/OnboardingTour";
import { api } from "@/lib/api";
import { fmtKg, fmtNum, SCOPE_COLOR, SCOPE_LABEL } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import SourcePopover from "@/components/SourcePopover";
import { Download, TrendingUp, Zap, Fuel, Truck, Loader2 } from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, Cell,
} from "recharts";
import { useAuth } from "@/context/AuthContext";
import html2pdf from "html2pdf.js";

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [entries, setEntries] = useState([]);
  const [factors, setFactors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scopeFilter, setScopeFilter] = useState(null);
  const reportRef = useRef(null);
  const year = new Date().getFullYear();

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [s, e, f] = await Promise.all([
          api.get("/dashboard/summary"),
          api.get("/entries"),
          api.get("/emission-factors"),
        ]);
        setSummary(s.data);
        setEntries(e.data);
        setFactors(f.data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const factorMap = useMemo(() => {
    const m = {};
    for (const f of factors) m[f.id] = f;
    return m;
  }, [factors]);

  const scopeBreakdown = useMemo(() => {
    if (!summary) return [];
    return summary.by_scope.map((s) => ({
      scope: s.scope,
      label: SCOPE_LABEL[s.scope],
      value: s.co2e_kg,
      fill: SCOPE_COLOR[s.scope],
    }));
  }, [summary]);

  const filteredEntries = useMemo(() => {
    return scopeFilter ? entries.filter((e) => e.scope === scopeFilter) : entries;
  }, [entries, scopeFilter]);

  const downloadPdf = () => {
    if (!reportRef.current) return;
    const filename = `carbon-clarity-report-${year}.pdf`;
    html2pdf()
      .from(reportRef.current)
      .set({
        margin: 12,
        filename,
        html2canvas: { scale: 2, backgroundColor: "#0F0F11" },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      })
      .save();
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading dashboard…
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <OnboardingTour />
      <div ref={reportRef}>
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground">Dashboard</div>
            <h1 className="font-display font-semibold text-3xl mt-1">Your emissions</h1>
            <p className="text-muted-foreground text-sm mt-2">
              All logged activity across Scope 1, 2 and 3.
            </p>
          </div>
          <Button
            onClick={downloadPdf}
            className="bg-primary hover:bg-primary/90"
            data-testid="download-report-btn"
          >
            <Download className="h-4 w-4 mr-2" /> Download report
          </Button>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <KpiCard label="Total emissions" value={fmtKg(summary?.total_co2e_kg)} sub={`${summary?.entry_count || 0} entries`} highlight />
          <KpiCard label="Scope 1" value={fmtKg(scopeBreakdown.find((s) => s.scope === "scope_1")?.value)} sub="Direct fuel & refrigerants" />
          <KpiCard label="Scope 2" value={fmtKg(scopeBreakdown.find((s) => s.scope === "scope_2")?.value)} sub="Grid electricity" />
          <KpiCard label="Scope 3" value={fmtKg(scopeBreakdown.find((s) => s.scope === "scope_3")?.value)} sub="Freight & travel (proxy)" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
          <Card className="lg:col-span-2 bg-card border-border p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Monthly trend</div>
                <h3 className="font-display font-semibold text-lg mt-1">Emissions over time</h3>
              </div>
              <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                <TrendingUp className="h-3 w-3" /> kg CO₂e per month
              </div>
            </div>
            <div className="h-64" data-testid="monthly-trend-chart">
              {summary?.monthly?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={summary.monthly}>
                    <CartesianGrid stroke="#27272A" strokeDasharray="2 4" />
                    <XAxis dataKey="period" stroke="#71717A" style={{ fontSize: 11 }} />
                    <YAxis stroke="#71717A" style={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#1C1C1F", border: "1px solid #27272A", borderRadius: 4, fontSize: 12 }}
                      labelStyle={{ color: "#A1A1AA" }}
                      formatter={(v) => [fmtKg(v), "Emissions"]}
                    />
                    <Line type="monotone" dataKey="co2e_kg" stroke="#4A7C59" strokeWidth={2} dot={{ r: 3, fill: "#4A7C59" }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart label="No entries yet — log activity to see trends" />
              )}
            </div>
          </Card>

          <Card className="bg-card border-border p-5">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Scope breakdown</div>
            <h3 className="font-display font-semibold text-lg mt-1">By scope</h3>
            <div className="text-[10px] text-muted-foreground mb-3">Click a bar to filter the table.</div>
            <div className="h-52" data-testid="scope-breakdown-chart">
              {scopeBreakdown.some((s) => s.value > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scopeBreakdown} layout="vertical" margin={{ left: 10 }}>
                    <XAxis type="number" stroke="#71717A" style={{ fontSize: 10 }} tickFormatter={(v) => `${(v/1000).toFixed(1)}t`} />
                    <YAxis type="category" dataKey="label" stroke="#A1A1AA" width={90} style={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#1C1C1F", border: "1px solid #27272A", borderRadius: 4, fontSize: 12 }}
                      formatter={(v) => [fmtKg(v), "Emissions"]}
                    />
                    <Bar dataKey="value" radius={[0, 3, 3, 0]}>
                      {scopeBreakdown.map((s) => (
                        <Cell
                          key={s.scope}
                          fill={s.fill}
                          cursor="pointer"
                          fillOpacity={scopeFilter && scopeFilter !== s.scope ? 0.3 : 1}
                          onClick={() => setScopeFilter(scopeFilter === s.scope ? null : s.scope)}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart label="No emissions logged yet" />
              )}
            </div>
            {scopeFilter && (
              <button
                onClick={() => setScopeFilter(null)}
                className="text-xs text-muted-foreground hover:text-foreground mt-2"
                data-testid="clear-scope-filter"
              >
                Clear filter · {SCOPE_LABEL[scopeFilter]}
              </button>
            )}
          </Card>
        </div>

        {/* Entries table */}
        <Card className="bg-card border-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Ledger</div>
              <h3 className="font-display font-semibold text-lg mt-1">
                Recent entries {scopeFilter && <span className="text-primary text-sm">· {SCOPE_LABEL[scopeFilter]}</span>}
              </h3>
            </div>
            <div className="text-xs text-muted-foreground tabnum">{filteredEntries.length} rows</div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-muted-foreground bg-background/50">
                  <th className="px-5 py-3 text-left font-medium">Date</th>
                  <th className="px-5 py-3 text-left font-medium">Scope</th>
                  <th className="px-5 py-3 text-left font-medium">Activity</th>
                  <th className="px-5 py-3 text-right font-medium">Quantity</th>
                  <th className="px-5 py-3 text-right font-medium">CO₂e</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-muted-foreground">
                      No entries {scopeFilter ? "in this scope" : "yet"} — log activity from the sidebar.
                    </td>
                  </tr>
                )}
                {filteredEntries.map((e) => {
                  const factor = e.calculated ? factorMap[e.calculated.factor_id_used] : null;
                  return (
                    <tr key={e.id} className="border-t border-border row-hover" data-testid={`entry-row-${e.id}`}>
                      <td className="px-5 py-3 tabnum text-muted-foreground">{e.entry_date}</td>
                      <td className="px-5 py-3">
                        <Badge
                          variant="outline"
                          className="text-[10px] font-normal border-border"
                          style={{ color: SCOPE_COLOR[e.scope] }}
                        >
                          {SCOPE_LABEL[e.scope]}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <span>{e.sub_type}</span>
                          {factor && <SourcePopover factor={factor} testId={`src-${e.id}`} />}
                          {factor?.is_proxy_data && (
                            <span className="text-[9px] uppercase tracking-wider border border-zinc-700 bg-zinc-800 text-zinc-300 px-1 py-0.5 rounded">
                              Proxy
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right tabnum">
                        {fmtNum(e.quantity)} {e.unit}
                      </td>
                      <td className="px-5 py-3 text-right tabnum font-medium">
                        {e.calculated ? fmtKg(e.calculated.co2e_kg) : <span className="text-destructive text-xs">Unlinked</span>}
                      </td>
                      <td className="px-5 py-3">
                        {e.notes && (
                          <span className="text-xs text-muted-foreground italic">"{e.notes}"</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </Layout>
  );
}

function KpiCard({ label, value, sub, highlight = false }) {
  return (
    <Card className={`p-5 border-border ${highlight ? "bg-primary/5 border-primary/30" : "bg-card"}`}>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={`font-display font-semibold text-2xl mt-2 tabnum ${highlight ? "text-primary" : ""}`}>{value}</div>
      <div className="text-[11px] text-muted-foreground mt-1">{sub}</div>
    </Card>
  );
}

function EmptyChart({ label }) {
  return (
    <div className="h-full flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border rounded">
      {label}
    </div>
  );
}
