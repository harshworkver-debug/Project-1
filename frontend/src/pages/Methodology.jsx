import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API_BASE } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtNum, SCOPE_LABEL } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function Methodology() {
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    axios.get(`${API_BASE}/public/methodology`).then((r) => setData(r.data));
  }, []);

  const backHref = user ? (user.role === "admin" ? "/admin" : "/dashboard") : "/";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="max-w-[900px] mx-auto px-6 h-16 flex items-center justify-between">
          <Link to={backHref} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
          <Link to="/" className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-sm bg-primary/20 border border-primary/40 flex items-center justify-center">
              <div className="h-2 w-2 rounded-sm bg-primary" />
            </div>
            <span className="font-display font-semibold tracking-tight text-sm">Carbon Clarity</span>
          </Link>
        </div>
      </header>

      <div className="max-w-[900px] mx-auto px-6 py-16">
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground">Transparency</div>
        <h1 className="font-display font-semibold text-4xl mt-2">How we calculate this</h1>

        {!data ? (
          <div className="mt-10 flex items-center text-muted-foreground text-sm">
            <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading factors…
          </div>
        ) : (
          <div className="mt-10 space-y-10">
            <Section title="The one-line version">
              <p className="text-muted-foreground leading-relaxed">
                {data.explainer}
              </p>
            </Section>

            <Section title="The formula in plain English">
              <div className="border border-border rounded p-5 bg-card font-mono text-sm">
                CO₂e (kg) = activity quantity × standardized emission factor
              </div>
              <p className="text-muted-foreground text-sm mt-3 leading-relaxed">
                Example: if you used 12,500 kWh of grid electricity this month, the calculation
                is <span className="tabnum">12,500 kWh ÷ 1000 = 12.5 MWh × 0.7117</span> = 8.90 tCO₂e.
                We convert units explicitly — your bill is in kWh but CEA publishes the factor per MWh.
              </p>
            </Section>

            <Section title="The honest caveat">
              <p className="text-muted-foreground leading-relaxed">{data.note}</p>
            </Section>

            <Section title="What we're not tracking yet">
              <p className="text-muted-foreground leading-relaxed">{data.omitted}</p>
            </Section>

            <Section title="Every factor we use">
              <Card className="border-border bg-card overflow-hidden mt-3">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-widest text-muted-foreground bg-background/50">
                      <th className="px-4 py-3 text-left font-medium">Scope</th>
                      <th className="px-4 py-3 text-left font-medium">Category</th>
                      <th className="px-4 py-3 text-right font-medium">Factor</th>
                      <th className="px-4 py-3 text-left font-medium">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.factors.map((f) => (
                      <tr key={f.id} className="border-t border-border row-hover">
                        <td className="px-4 py-3 text-muted-foreground text-xs">{SCOPE_LABEL[f.scope]}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {f.sub_type}
                            {f.is_proxy_data && (
                              <Badge variant="outline" className="text-[9px] border-zinc-700 bg-zinc-800 text-zinc-300">
                                Proxy
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right tabnum">
                          {fmtNum(f.co2e_factor, 4)} <span className="text-muted-foreground text-xs">kg/{f.unit}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {f.source} · {f.version_year}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
              <div className="text-xs text-muted-foreground mt-3 leading-relaxed">
                <strong className="text-foreground">India-specific data:</strong> IPCC 2006 Guidelines,
                Central Electricity Authority (CEA) v21.0, India GHG Program.{" "}
                <strong className="text-foreground">International proxy data:</strong> UK DEFRA
                2025/2026 — used only where India-specific Scope 3 factors aren't yet standardised.
              </div>
            </Section>

            {!user && (
              <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="font-display font-semibold">Ready to try it?</div>
                  <div className="text-sm text-muted-foreground">Set up your company in under 3 minutes.</div>
                </div>
                <Link to="/signup">
                  <Button className="bg-primary hover:bg-primary/90">Create an account</Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section>
      <h2 className="font-display font-semibold text-xl mb-3">{title}</h2>
      {children}
    </section>
  );
}
