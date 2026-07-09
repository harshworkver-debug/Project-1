import { useEffect, useMemo, useState } from "react";
import Layout from "@/components/Layout";
import OnboardingTour from "@/components/OnboardingTour";
import { api, formatApiError } from "@/lib/api";
import { fmtKg, fmtNum, MONTHS } from "@/lib/format";
import SourcePopover from "@/components/SourcePopover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Zap, Fuel, Snowflake, Truck, Loader2, Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/context/AuthContext";

const SCOPE_META = {
  scope_1: { title: "Scope 1 · Fuels & refrigerants", note: "Fuel burned on-site or in company vehicles, and refrigerants that leaked from AC/chillers." },
  scope_2: { title: "Scope 2 · Electricity", note: "Grid electricity you purchase and consume." },
  scope_3: { title: "Scope 3 · Freight & travel", note: "Goods you ship on outside trucks and employee business travel." },
};

// Nicer plain-english labels for each factor sub_type
const FIELD_LABEL = {
  "High-Speed Diesel (HSD) - Stationary": "Diesel used in DG sets / boilers",
  "High-Speed Diesel (HSD) - Mobile/Transport": "Diesel used in company vehicles",
  "Petrol (Motor Gasoline) - Stationary": "Petrol used on-site",
  "Petrol (Motor Gasoline) - Mobile/Transport": "Petrol used in company vehicles",
  "Liquefied Petroleum Gas (LPG)": "LPG used on-site",
  "Furnace Oil (Residual Fuel Oil)": "Furnace oil used in boilers",
  "Coal (Bituminous - Generic)": "Coal used on-site",
  "CNG - Stationary": "CNG used on-site",
  "CNG - Mobile/Transport": "CNG used in company vehicles",
  "Refrigerant R-410A": "R-410A refrigerant topped up",
  "Refrigerant R-22": "R-22 refrigerant topped up",
  "Refrigerant R-134a": "R-134a refrigerant topped up",
  "Grid Electricity (Indian Grid - Weighted Average)": "Grid electricity used (from your bill)",
  "Freight - Road (HGV, average laden)": "Outbound freight — road distance",
  "Business Travel - Rail": "Business travel by rail",
  "Business Travel - Air (short-haul)": "Business travel by air (short-haul)",
  "Business Travel - Air (long-haul)": "Business travel by air (long-haul)",
};

const FIELD_HINT = {
  "Grid Electricity (Indian Grid - Weighted Average)": "Check your monthly electricity bill's 'units consumed' line. Enter in kWh — we convert to MWh automatically.",
  "High-Speed Diesel (HSD) - Stationary": "Total litres of HSD delivered/consumed for DG sets or boilers this month.",
  "High-Speed Diesel (HSD) - Mobile/Transport": "Total litres of diesel refuelled into company vehicles this month.",
  "Petrol (Motor Gasoline) - Stationary": "Total litres of petrol used in on-site equipment (rare).",
  "Petrol (Motor Gasoline) - Mobile/Transport": "Total litres of petrol refuelled into company vehicles this month.",
  "Liquefied Petroleum Gas (LPG)": "Total kg of LPG consumed (check cylinder invoices).",
  "Furnace Oil (Residual Fuel Oil)": "Total litres of furnace oil burned in boilers this month.",
  "Coal (Bituminous - Generic)": "Total kg of coal burned on-site this month.",
  "CNG - Stationary": "Total kg of CNG used on-site this month.",
  "CNG - Mobile/Transport": "Total kg of CNG used in company vehicles this month.",
  "Refrigerant R-410A": "Only enter the kg of gas topped up during a leak/service — not the full system charge.",
  "Refrigerant R-22": "Only enter the kg of gas topped up during a leak/service — not the full system charge.",
  "Refrigerant R-134a": "Only enter the kg of gas topped up during a leak/service — not the full system charge.",
  "Freight - Road (HGV, average laden)": "Total truck-kilometres travelled for outbound freight this month.",
  "Business Travel - Rail": "Total passenger-kilometres travelled by rail for business.",
  "Business Travel - Air (short-haul)": "Total passenger-kilometres flown on short-haul trips (< 3 hrs).",
  "Business Travel - Air (long-haul)": "Total passenger-kilometres flown on long-haul trips.",
};

// Common / advanced grouping
const COMMON_SUBTYPES = new Set([
  "High-Speed Diesel (HSD) - Stationary",
  "High-Speed Diesel (HSD) - Mobile/Transport",
  "Liquefied Petroleum Gas (LPG)",
  "Grid Electricity (Indian Grid - Weighted Average)",
  "Freight - Road (HGV, average laden)",
]);

// Entered-unit override (Grid Electricity is billed in kWh, factor is MWh)
const ENTRY_UNIT_OVERRIDE = {
  "Grid Electricity (Indian Grid - Weighted Average)": "kWh",
};

export default function DataEntry() {
  const { user } = useAuth();
  const [factors, setFactors] = useState([]);
  const [loadingFactors, setLoadingFactors] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState({ scope_1: false, scope_2: false, scope_3: false });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/emission-factors");
        setFactors(data);
      } catch (e) {
        toast.error("Couldn't load emission factors");
      } finally {
        setLoadingFactors(false);
      }
    })();
  }, []);

  const scopes = ["scope_1", "scope_2", "scope_3"];

  if (loadingFactors) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading factors…
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <OnboardingTour />
      <div className="mb-8">
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground">Log activity</div>
        <h1 className="font-display font-semibold text-3xl mt-1">Enter this month's activity</h1>
        <p className="text-muted-foreground text-sm mt-2 max-w-2xl">
          Pull the numbers directly from your monthly bills or logbooks. As you type, we'll show
          the calculated CO₂e for each line in real time.
        </p>
      </div>

      <Tabs defaultValue="scope_1" className="w-full">
        <TabsList className="bg-card border border-border p-1 h-auto">
          {scopes.map((s) => (
            <TabsTrigger key={s} value={s} data-testid={`tab-${s}`} className="text-xs px-4 py-2 data-[state=active]:bg-secondary">
              {SCOPE_META[s].title}
            </TabsTrigger>
          ))}
        </TabsList>

        {scopes.map((s) => {
          const scopeFactors = factors.filter((f) => f.scope === s);
          const common = scopeFactors.filter((f) => COMMON_SUBTYPES.has(f.sub_type));
          const advanced = scopeFactors.filter((f) => !COMMON_SUBTYPES.has(f.sub_type));
          return (
            <TabsContent key={s} value={s} className="mt-6">
              <div className="mb-6 text-sm text-muted-foreground max-w-2xl">{SCOPE_META[s].note}</div>
              <div className="space-y-4">
                {common.map((f) => (
                  <EntryRow key={f.id} factor={f} companyId={user?.company_id} />
                ))}
                {advanced.length > 0 && (
                  <div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAdvanced({ ...showAdvanced, [s]: !showAdvanced[s] })}
                      className="text-xs text-muted-foreground hover:text-foreground"
                      data-testid={`toggle-advanced-${s}`}
                    >
                      {showAdvanced[s] ? "− Hide" : "+ Add more detail"} ({advanced.length} more categories)
                    </Button>
                    {showAdvanced[s] && (
                      <div className="mt-3 space-y-4">
                        {advanced.map((f) => (
                          <EntryRow key={f.id} factor={f} companyId={user?.company_id} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </Layout>
  );
}

function EntryRow({ factor }) {
  const today = new Date();
  const [qty, setQty] = useState("");
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [notes, setNotes] = useState("");
  const [preview, setPreview] = useState(null);
  const [previewErr, setPreviewErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(false);

  const enteredUnit = ENTRY_UNIT_OVERRIDE[factor.sub_type] || factor.unit;
  const label = FIELD_LABEL[factor.sub_type] || factor.sub_type;
  const hint = FIELD_HINT[factor.sub_type] || "";

  // Live preview via API (debounced)
  useEffect(() => {
    if (!qty || Number(qty) <= 0) {
      setPreview(null);
      setPreviewErr(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const { data } = await api.post("/preview", {
          scope: factor.scope,
          sub_type: factor.sub_type,
          quantity: Number(qty),
          unit: enteredUnit,
        });
        if (data.error) {
          setPreview(null);
          setPreviewErr(data.error);
        } else {
          setPreview(data.co2e_kg);
          setPreviewErr(null);
          setFlash(true);
          setTimeout(() => setFlash(false), 500);
        }
      } catch {
        /* ignore */
      }
    }, 220);
    return () => clearTimeout(t);
  }, [qty, factor.scope, factor.sub_type, enteredUnit]);

  const save = async () => {
    if (!qty || Number(qty) <= 0) {
      toast.error("Enter a quantity first");
      return;
    }
    setSaving(true);
    try {
      const entry_date = new Date(year, month - 1, 15).toISOString().slice(0, 10);
      const { data } = await api.post("/entries", {
        scope: factor.scope,
        category: factor.category,
        sub_type: factor.sub_type,
        quantity: Number(qty),
        unit: enteredUnit,
        entry_date,
        reporting_month: Number(month),
        reporting_year: Number(year),
        notes,
      });
      toast.success(`Saved — ${data.calculated ? fmtKg(data.calculated.co2e_kg) : "logged"}`);
      setQty("");
      setNotes("");
      setPreview(null);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const scopeIcon =
    factor.scope === "scope_2" ? <Zap className="h-4 w-4" /> :
    factor.category === "Refrigerants (Fugitive)" ? <Snowflake className="h-4 w-4" /> :
    factor.scope === "scope_3" ? <Truck className="h-4 w-4" /> :
    <Fuel className="h-4 w-4" />;

  return (
    <Card className="border-border bg-card p-5" data-testid={`entry-row-${factor.sub_type}`}>
      <div className="flex items-start gap-4">
        <div className="h-9 w-9 rounded border border-border bg-background flex items-center justify-center text-muted-foreground shrink-0">
          {scopeIcon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="font-medium">{label}</div>
            <SourcePopover factor={factor} testId={`source-${factor.sub_type}`} />
            {factor.is_proxy_data && (
              <span className="text-[9px] uppercase tracking-wider border border-zinc-700 bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded">
                Proxy data
              </span>
            )}
          </div>
          {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}

          <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Quantity ({enteredUnit})</Label>
              <Input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="mt-1 tabnum bg-background border-border"
                data-testid={`qty-input-${factor.sub_type}`}
              />
            </div>
            <div className="md:col-span-2">
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Month</Label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="mt-1 w-full h-9 rounded-md bg-background border border-border px-2 text-sm tabnum"
                data-testid={`month-select-${factor.sub_type}`}
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Year</Label>
              <Input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="mt-1 tabnum bg-background border-border"
                data-testid={`year-input-${factor.sub_type}`}
              />
            </div>
            <div className="md:col-span-3">
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Live estimate</Label>
              <div
                className={`mt-1 h-9 rounded-md border border-border px-3 flex items-center tabnum text-sm ${flash ? "num-flash" : ""}`}
                data-testid={`live-preview-${factor.sub_type}`}
              >
                {previewErr ? (
                  <span className="text-destructive text-xs">{previewErr}</span>
                ) : preview != null ? (
                  <span className="text-primary font-medium">{fmtKg(preview)}</span>
                ) : (
                  <span className="text-muted-foreground text-xs">Type a quantity to preview</span>
                )}
              </div>
            </div>
            <div className="md:col-span-2">
              <Button
                onClick={save}
                disabled={saving || !qty}
                className="w-full bg-primary hover:bg-primary/90"
                data-testid={`save-entry-${factor.sub_type}`}
              >
                {saving ? "Saving…" : "Save entry"}
              </Button>
            </div>
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <button className="text-xs text-muted-foreground hover:text-foreground mt-3 inline-flex items-center gap-1">
                <Info className="h-3 w-3" /> Add a note
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-72" align="start">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional context, e.g. 'includes replacement chiller top-up'"
                className="bg-background border-border text-sm"
                data-testid={`notes-input-${factor.sub_type}`}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </Card>
  );
}
