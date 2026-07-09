import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";

export default function Login() {
  const nav = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const r = await login(email, password);
    setLoading(false);
    if (!r.ok) return setErr(r.error);
    nav(r.user.role === "admin" ? "/admin" : "/dashboard");
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex flex-1 border-r border-border bg-card grid-bg items-center justify-center">
        <div className="px-16">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Carbon Clarity</div>
          <h1 className="font-display font-semibold text-4xl leading-tight mt-3 max-w-md">
            Emissions data that stands up to an audit.
          </h1>
          <p className="text-muted-foreground mt-4 max-w-md text-sm leading-relaxed">
            Every number in this platform can be traced back to its published source — IPCC, the
            Central Electricity Authority, or DEFRA.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <Link to="/" className="flex items-center gap-2 mb-8">
            <div className="h-7 w-7 rounded-sm bg-primary/20 border border-primary/40 flex items-center justify-center">
              <div className="h-2.5 w-2.5 rounded-sm bg-primary" />
            </div>
            <span className="font-display font-semibold tracking-tight">Carbon Clarity</span>
          </Link>

          <h2 className="font-display font-semibold text-2xl">Sign in</h2>
          <p className="text-sm text-muted-foreground mt-1">Access your company's emissions data.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <Label htmlFor="email" className="text-xs text-muted-foreground">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 bg-background border-border"
                data-testid="login-email-input"
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-xs text-muted-foreground">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 bg-background border-border"
                data-testid="login-password-input"
              />
            </div>
            {err && <div className="text-xs text-destructive" data-testid="login-error">{err}</div>}
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90"
              data-testid="login-submit-btn"
            >
              {loading ? "Signing in…" : "Sign in"}
              <ArrowRight className="h-3.5 w-3.5 ml-2" />
            </Button>
          </form>

          <div className="mt-6 text-sm text-muted-foreground">
            New to Carbon Clarity?{" "}
            <Link to="/signup" className="text-foreground hover:text-primary transition-colors" data-testid="login-signup-link">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
