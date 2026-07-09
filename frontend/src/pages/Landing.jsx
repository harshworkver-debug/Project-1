import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API_BASE } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { fmtNum, fmtKg } from "@/lib/format";
import { ArrowRight, Zap, Fuel, Info, TrendingUp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="border-b border-border">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-sm bg-primary/20 border border-primary/40 flex items-center justify-center">
              <div className="h-2.5 w-2.5 rounded-sm bg-primary" />
            </div>
            <span className="font-display font-semibold tracking-tight">Carbon Clarity</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link to="/methodology" data-testid="landing-nav-methodology" className="text-muted-foreground hover:text-foreground transition-colors">
              Methodology
            </Link>
            <Link to="/login" data-testid="landing-nav-login" className="text-muted-foreground hover:text-foreground transition-colors">
              Sign in
            </Link>
            <Link to="/signup">
              <Button size="sm" data-testid="landing-cta-signup" className="bg-primary hover:bg-primary/90">
                Start tracking <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 grid-bg opacity-60 pointer-events-none" />
        <div className="max-w-[1200px] mx-auto px-6 py-20 relative grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2 px-2.5 py-1 border border-border rounded-full bg-card text-xs text-muted-foreground mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Built for Indian manufacturing
            </div>
            <h1 className="font-display font-semibold text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight">
              Precise emissions data for manufacturing companies.
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg mt-6 max-w-lg leading-relaxed">
              Log fuel, electricity and travel from your monthly bills. See exactly how your
              carbon footprint breaks down across Scope 1, 2 and 3 — with every number traceable
              back to a published source.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link to="/signup">
                <Button size="lg" data-testid="hero-cta-primary" className="bg-primary hover:bg-primary/90">
                  Create a free account <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
              <Link to="/methodology">
                <Button size="lg" variant="ghost" data-testid="hero-cta-methodology" className="text-muted-foreground hover:text-foreground">
                  See how we calculate
                </Button>
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-6 max-w-md">
              <Stat label="Emission factors" value="17+" hint="IPCC · CEA · DEFRA" />
              <Stat label="Setup time" value="< 3 min" hint="First entry" />
              <Stat label="Audit trail" value="7-day" hint="Lock window" />
            </div>
          </div>

          {/* Quick estimate card */}
          <div className="lg:col-span-6">
            <QuickEstimate />
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="border-b border-border">
        <div className="max-w-[1200px] mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <Feature
            icon={<Zap className="h-4 w-4" />}
            title="Live calculation"
            body="Type any monthly quantity and see the calculated CO₂e appear next to it before you save. No black boxes."
          />
          <Feature
            icon={<TrendingUp className="h-4 w-4" />}
            title="Interactive dashboards"
            body="Charts you can click and hover. Filter entries by scope in one click. Download a clean PDF anytime."
          />
          <Feature
            icon={<Info className="h-4 w-4" />}
            title="Traceable sources"
            body="Every emission factor cites its exact publisher, version and date. Show your auditor where a number came from."
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Carbon Clarity — activity-based emissions tracking.</div>
          <div className="flex gap-6">
            <Link to="/methodology" className="hover:text-foreground transition-colors">Methodology</Link>
            <Link to="/login" className="hover:text-foreground transition-colors">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Stat({ label, value, hint }) {
  return (
    <div>
      <div className="tabnum text-2xl font-display font-semibold">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
      <div className="text-[10px] text-muted-foreground/70 mt-0.5">{hint}</div>
    </div>
  );
}

function Feature({ icon, title, body }) {
  return (
    <div>
      <div className="h-8 w-8 rounded-md border border-border bg-card flex items-center justify-center text-primary">
        {icon}
      </div>
      <h3 className="font-display font-semibold mt-4 text-lg">{title}</h3>
      <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{body}</p>
    </div>
  );
}

function QuickEstimate() {
  const [kwh, setKwh] = useState("");
  const [diesel, setDiesel] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const { data } = await axios.post(`${API_BASE}/public/quick-estimate`, {
        electricity_kwh: Number(kwh) || 0,
        diesel_liters: Number(diesel) || 0,
      });
      setResult(data);
    } catch {
      setErr("Couldn't calculate. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-card border-border p-6 relative">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Instant estimate</div>
          <h2 className="font-display font-semibold text-xl mt-1">Rough monthly footprint</h2>
        </div>
        <Popover>
          <PopoverTrigger className="text-muted-foreground hover:text-foreground" aria-label="About this estimate">
            <Info className="h-4 w-4" />
          </PopoverTrigger>
          <PopoverContent className="w-72 text-xs" side="left">
            Electricity uses CEA India grid average (0.7117 kg CO₂e / kWh). Diesel uses IPCC 2006
            stationary factor (2.68 kg CO₂e / L). For a real, per-line item calculation with audit
            trail, create an account.
          </PopoverContent>
        </Popover>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Zap className="h-3 w-3" /> Monthly electricity (kWh)
          </Label>
          <Input
            type="number"
            min="0"
            step="1"
            inputMode="decimal"
            placeholder="e.g. 12,500"
            value={kwh}
            onChange={(e) => setKwh(e.target.value)}
            className="mt-1.5 tabnum bg-background border-border"
            data-testid="quick-estimate-kwh-input"
          />
          <div className="text-[10px] text-muted-foreground mt-1">
            Check your electricity bill's "units consumed" line.
          </div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Fuel className="h-3 w-3" /> Monthly diesel (Litres)
          </Label>
          <Input
            type="number"
            min="0"
            step="1"
            inputMode="decimal"
            placeholder="e.g. 800"
            value={diesel}
            onChange={(e) => setDiesel(e.target.value)}
            className="mt-1.5 tabnum bg-background border-border"
            data-testid="quick-estimate-diesel-input"
          />
          <div className="text-[10px] text-muted-foreground mt-1">
            Total litres of high-speed diesel used in DG sets, boilers, or company vehicles.
          </div>
        </div>
        <Button
          type="submit"
          disabled={loading || (!kwh && !diesel)}
          className="w-full bg-primary hover:bg-primary/90"
          data-testid="quick-estimate-submit"
        >
          {loading ? "Calculating…" : "Estimate my emissions"}
        </Button>
        {err && <div className="text-xs text-destructive">{err}</div>}
      </form>

      {result && (
        <div className="mt-6 pt-6 border-t border-border" data-testid="quick-estimate-result">
          <div className="flex items-baseline gap-2">
            <div className="tabnum font-display text-4xl font-semibold text-primary">
              {fmtNum(result.total_tonnes, 3)}
            </div>
            <div className="text-sm text-muted-foreground">tCO₂e / month</div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="border border-border rounded p-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Electricity</div>
              <div className="tabnum text-lg mt-1">{fmtKg(result.electricity_kg)}</div>
            </div>
            <div className="border border-border rounded p-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Diesel</div>
              <div className="tabnum text-lg mt-1">{fmtKg(result.diesel_kg)}</div>
            </div>
          </div>
          <Link to="/signup" className="block mt-5">
            <Button variant="outline" className="w-full border-border" data-testid="quick-estimate-signup-cta">
              Sign up to track this properly over time
              <ArrowRight className="h-3.5 w-3.5 ml-2" />
            </Button>
          </Link>
        </div>
      )}
    </Card>
  );
}
