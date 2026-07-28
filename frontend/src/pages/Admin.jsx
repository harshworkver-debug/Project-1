import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { api, formatApiError } from "@/lib/api";
import { fmtKg, fmtNum, SCOPE_LABEL } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, Plus, Pencil, Building2, Copy, Check } from "lucide-react";

export default function Admin() {
  const [companies, setCompanies] = useState([]);
  const [factors, setFactors] = useState([]);
  const [unlinked, setUnlinked] = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    try {
      const [c, f, u] = await Promise.all([
        api.get("/companies"),
        api.get("/emission-factors"),
        api.get("/admin/unlinked-entries"),
      ]);
      setCompanies(c.data);
      setFactors(f.data);
      setUnlinked(u.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading…
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-8">
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground">Admin</div>
        <h1 className="font-display font-semibold text-3xl mt-1">Platform overview</h1>
        <p className="text-muted-foreground text-sm mt-2">
          Every client company, master emission factors, and unlinked entries needing attention.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <KpiCard label="Companies" value={fmtNum(companies.length, 0)} />
        <KpiCard label="Emission factors" value={fmtNum(factors.length, 0)} />
        <KpiCard label="Unlinked entries" value={fmtNum(unlinked.length, 0)} highlight={unlinked.length > 0} />
      </div>

      <Tabs defaultValue="companies" className="w-full">
        <TabsList className="bg-card border border-border p-1 h-auto">
          <TabsTrigger value="companies" data-testid="admin-tab-companies" className="text-xs px-4 py-2 data-[state=active]:bg-secondary">
            Companies
          </TabsTrigger>
          <TabsTrigger value="factors" data-testid="admin-tab-factors" className="text-xs px-4 py-2 data-[state=active]:bg-secondary">
            Emission factors
          </TabsTrigger>
          <TabsTrigger value="unlinked" data-testid="admin-tab-unlinked" className="text-xs px-4 py-2 data-[state=active]:bg-secondary">
            Unlinked ({unlinked.length})
          </TabsTrigger>
        </TabsList>

        {/* Companies */}
        <TabsContent value="companies" className="mt-6">
          <div className="mb-4 flex justify-end">
            <OnboardCompanyDialog onSaved={refresh} />
          </div>
          <Card className="bg-card border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-widest text-muted-foreground bg-background/50">
                    <th className="px-5 py-3 text-left font-medium">Company</th>
                    <th className="px-5 py-3 text-left font-medium">Industry</th>
                    <th className="px-5 py-3 text-left font-medium">Contact</th>
                    <th className="px-5 py-3 text-right font-medium">Total emissions</th>
                  </tr>
                </thead>
                <tbody>
                  {companies.map((c) => (
                    <tr key={c.id} className="border-t border-border row-hover" data-testid={`admin-company-${c.id}`}>
                      <td className="px-5 py-3 font-medium flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" /> {c.name}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{c.industryType}</td>
                      <td className="px-5 py-3 text-muted-foreground">{c.contactEmail}</td>
                      <td className="px-5 py-3 text-right tabnum font-medium">{fmtKg(c.totalCo2eKg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Factors */}
        <TabsContent value="factors" className="mt-6">
          <div className="mb-4 flex justify-end">
            <FactorDialog onSaved={refresh} />
          </div>
          <Card className="bg-card border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-widest text-muted-foreground bg-background/50">
                    <th className="px-5 py-3 text-left font-medium">Scope</th>
                    <th className="px-5 py-3 text-left font-medium">Sub-type</th>
                    <th className="px-5 py-3 text-left font-medium">Unit</th>
                    <th className="px-5 py-3 text-right font-medium">Factor</th>
                    <th className="px-5 py-3 text-left font-medium">Source</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {factors.map((f) => (
                    <tr key={f.id} className="border-t border-border row-hover" data-testid={`admin-factor-${f.id}`}>
                      <td className="px-5 py-3 text-muted-foreground text-xs">{SCOPE_LABEL[f.scope]}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          {f.subType}
                          {f.isProxyData && <Badge variant="outline" className="text-[9px] border-zinc-700 bg-zinc-800 text-zinc-300">Proxy</Badge>}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{f.unit}</td>
                      <td className="px-5 py-3 text-right tabnum">{fmtNum(f.co2eFactor, 4)}</td>
                      <td className="px-5 py-3 text-muted-foreground text-xs">{f.source} · {f.versionYear}</td>
                      <td className="px-5 py-3 text-right">
                        <FactorDialog factor={f} onSaved={refresh} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Unlinked */}
        <TabsContent value="unlinked" className="mt-6">
          <Card className="bg-card border-border p-5">
            <div className="text-sm text-muted-foreground mb-4">
              Entries a client saved but which don't match any factor. Add or fix the factor and the entry will auto-link on next dashboard view.
            </div>
            {unlinked.length === 0 ? (
              <div className="text-sm text-muted-foreground py-6 text-center border border-dashed border-border rounded">
                Nothing to review — all entries are linked to factors.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    <th className="px-3 py-2 text-left">Scope</th>
                    <th className="px-3 py-2 text-left">Sub-type</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-left">Company</th>
                    <th className="px-3 py-2 text-left">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {unlinked.map((e) => (
                    <tr key={e.id} className="border-t border-border">
                      <td className="px-3 py-2">{SCOPE_LABEL[e.scope]}</td>
                      <td className="px-3 py-2">{e.subType}</td>
                      <td className="px-3 py-2 text-right tabnum">{fmtNum(e.quantity)} {e.unit}</td>
                      <td className="px-3 py-2 text-muted-foreground">{e.companyId}</td>
                      <td className="px-3 py-2 text-muted-foreground">{e.entryDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </Layout>
  );
}

function KpiCard({ label, value, highlight = false }) {
  return (
    <Card className={`p-5 border-border ${highlight ? "bg-destructive/10 border-destructive/40" : "bg-card"}`}>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={`font-display font-semibold text-2xl mt-2 tabnum ${highlight ? "text-destructive" : ""}`}>{value}</div>
    </Card>
  );
}

function FactorDialog({ factor, onSaved }) {
  const isEdit = !!factor;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(
    factor || {
      scope: "scope_1",
      category: "",
      subType: "",
      unit: "",
      co2eFactor: 0,
      source: "",
      versionYear: "",
      isProxyData: false,
    }
  );
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...form, co2eFactor: Number(form.co2eFactor) };
      if (isEdit) await api.patch(`/emission-factors/${factor.id}`, payload);
      else await api.post("/emission-factors", payload);
      toast.success(isEdit ? "Factor updated" : "Factor created");
      setOpen(false);
      onSaved();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="ghost" size="sm" data-testid={`edit-factor-${factor.id}`}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <Button className="bg-primary hover:bg-primary/90" data-testid="add-factor-btn">
            <Plus className="h-4 w-4 mr-1.5" /> Add factor
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-popover border-border sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit emission factor" : "New emission factor"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Scope</Label>
              <select className="mt-1 w-full h-9 rounded-md bg-background border border-border px-2 text-sm" value={form.scope} onChange={set("scope")}>
                <option value="scope_1">Scope 1</option>
                <option value="scope_2">Scope 2</option>
                <option value="scope_3">Scope 3</option>
              </select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Category</Label>
              <Input value={form.category} onChange={set("category")} className="mt-1 bg-background border-border" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Unit</Label>
              <Input value={form.unit} onChange={set("unit")} className="mt-1 bg-background border-border" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Sub-type (unique)</Label>
            <Input value={form.subType} onChange={set("subType")} className="mt-1 bg-background border-border" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">CO₂e factor</Label>
              <Input type="number" step="any" value={form.co2eFactor} onChange={set("co2eFactor")} className="mt-1 bg-background border-border tabnum" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Version / year</Label>
              <Input value={form.versionYear} onChange={set("versionYear")} className="mt-1 bg-background border-border" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Source</Label>
            <Input value={form.source} onChange={set("source")} className="mt-1 bg-background border-border" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!form.isProxyData} onChange={set("isProxyData")} />
            Mark as international proxy data
          </label>
        </div>
        <DialogFooter>
          <Button onClick={save} disabled={saving} className="bg-primary hover:bg-primary/90" data-testid="save-factor-btn">
            {saving ? "Saving…" : "Save factor"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const EMPTY_ONBOARD_FORM = {
  companyName: "",
  industryType: "Manufacturing",
  location: "",
  contactPerson: "",
  contactEmail: "",
};

function OnboardCompanyDialog({ onSaved }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_ONBOARD_FORM);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.post("/companies", form);
      setResult(data);
      onSaved();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const copyCreds = () => {
    navigator.clipboard.writeText(
      `Email: ${result.user.email}\nTemporary password: ${result.tempPassword}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const close = () => {
    setOpen(false);
    setForm(EMPTY_ONBOARD_FORM);
    setResult(null);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90" data-testid="onboard-company-btn">
          <Plus className="h-4 w-4 mr-1.5" /> Onboard company
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-popover border-border sm:max-w-lg">
        {result ? (
          <>
            <DialogHeader>
              <DialogTitle>Company onboarded</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 mt-2 text-sm">
              {result.emailSent ? (
                <div className="text-primary">
                  Welcome email sent to {result.user.email}.
                </div>
              ) : (
                <div className="text-destructive">
                  Email wasn't sent (SMTP not configured or delivery failed) — share these
                  credentials with the contact manually.
                </div>
              )}
              <div className="border border-border rounded p-3 bg-background font-mono text-xs space-y-1">
                <div>Email: {result.user.email}</div>
                <div>Temporary password: {result.tempPassword}</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={copyCreds}
                className="border-border"
                data-testid="copy-credentials-btn"
              >
                {copied ? <Check className="h-3.5 w-3.5 mr-1.5" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
                {copied ? "Copied" : "Copy credentials"}
              </Button>
            </div>
            <DialogFooter>
              <Button onClick={close} className="bg-primary hover:bg-primary/90" data-testid="onboard-done-btn">
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Onboard a new company</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 mt-2">
              <div>
                <Label className="text-xs text-muted-foreground">Company name</Label>
                <Input value={form.companyName} onChange={set("companyName")} className="mt-1 bg-background border-border" data-testid="onboard-company-name-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Industry</Label>
                  <Input value={form.industryType} onChange={set("industryType")} className="mt-1 bg-background border-border" />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Location</Label>
                  <Input value={form.location} onChange={set("location")} className="mt-1 bg-background border-border" />
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Contact person</Label>
                <Input value={form.contactPerson} onChange={set("contactPerson")} className="mt-1 bg-background border-border" data-testid="onboard-contact-person-input" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Contact email (becomes their login)</Label>
                <Input type="email" value={form.contactEmail} onChange={set("contactEmail")} className="mt-1 bg-background border-border" data-testid="onboard-contact-email-input" />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={save}
                disabled={saving || !form.companyName || !form.contactEmail}
                className="bg-primary hover:bg-primary/90"
                data-testid="onboard-save-btn"
              >
                {saving ? "Creating…" : "Create & send credentials"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
