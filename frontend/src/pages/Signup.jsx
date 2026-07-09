import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight } from "lucide-react";

export default function Signup() {
  const nav = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    company_name: "",
    industry_type: "Manufacturing",
    contact_person: "",
  });
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const r = await register(form);
    setLoading(false);
    if (!r.ok) return setErr(r.error);
    nav("/dashboard");
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex flex-1 border-r border-border bg-card grid-bg items-center justify-center">
        <div className="px-16">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Carbon Clarity</div>
          <h1 className="font-display font-semibold text-4xl leading-tight mt-3 max-w-md">
            Start with your last electricity bill.
          </h1>
          <p className="text-muted-foreground mt-4 max-w-md text-sm leading-relaxed">
            No consultants, no spreadsheets. Enter monthly activity and get audit-ready numbers in
            under three minutes.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center gap-2 mb-8">
            <div className="h-7 w-7 rounded-sm bg-primary/20 border border-primary/40 flex items-center justify-center">
              <div className="h-2.5 w-2.5 rounded-sm bg-primary" />
            </div>
            <span className="font-display font-semibold tracking-tight">Carbon Clarity</span>
          </Link>

          <h2 className="font-display font-semibold text-2xl">Create account</h2>
          <p className="text-sm text-muted-foreground mt-1">One account per company. Add teammates later.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Full name</Label>
              <Input required value={form.full_name} onChange={set("full_name")} className="mt-1.5 bg-background border-border" data-testid="signup-fullname-input" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Work email</Label>
              <Input type="email" required value={form.email} onChange={set("email")} className="mt-1.5 bg-background border-border" data-testid="signup-email-input" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Password</Label>
              <Input type="password" required minLength={8} value={form.password} onChange={set("password")} className="mt-1.5 bg-background border-border" data-testid="signup-password-input" />
              <div className="text-[10px] text-muted-foreground mt-1">At least 8 characters.</div>
            </div>
            <div className="pt-2 border-t border-border">
              <Label className="text-xs text-muted-foreground">Company name</Label>
              <Input required value={form.company_name} onChange={set("company_name")} className="mt-1.5 bg-background border-border" data-testid="signup-company-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Industry</Label>
                <Input value={form.industry_type} onChange={set("industry_type")} className="mt-1.5 bg-background border-border" data-testid="signup-industry-input" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Contact person</Label>
                <Input value={form.contact_person} onChange={set("contact_person")} className="mt-1.5 bg-background border-border" data-testid="signup-contact-input" />
              </div>
            </div>
            {err && <div className="text-xs text-destructive" data-testid="signup-error">{err}</div>}
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90"
              data-testid="signup-submit-btn"
            >
              {loading ? "Creating account…" : "Create account"}
              <ArrowRight className="h-3.5 w-3.5 ml-2" />
            </Button>
          </form>

          <div className="mt-6 text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-foreground hover:text-primary transition-colors" data-testid="signup-login-link">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
