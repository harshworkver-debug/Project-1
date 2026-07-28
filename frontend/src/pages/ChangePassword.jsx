import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight } from "lucide-react";

export default function ChangePassword() {
  const nav = useNavigate();
  const { user, changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    if (newPassword !== confirmPassword) {
      setErr("New passwords don't match");
      return;
    }
    setLoading(true);
    const r = await changePassword(currentPassword, newPassword);
    setLoading(false);
    if (!r.ok) return setErr(r.error);
    nav(user?.role === "admin" ? "/admin" : "/dashboard");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Carbon Clarity
        </div>
        <h2 className="font-display font-semibold text-2xl mt-3">Set a new password</h2>
        <p className="text-sm text-muted-foreground mt-1">
          For security, you need to set your own password before continuing.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4">
          <div>
            <Label htmlFor="currentPassword" className="text-xs text-muted-foreground">
              Temporary password
            </Label>
            <Input
              id="currentPassword"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 bg-background border-border"
              data-testid="change-password-current-input"
            />
          </div>
          <div>
            <Label htmlFor="newPassword" className="text-xs text-muted-foreground">
              New password
            </Label>
            <Input
              id="newPassword"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 bg-background border-border"
              data-testid="change-password-new-input"
            />
            <div className="text-[10px] text-muted-foreground mt-1">At least 8 characters.</div>
          </div>
          <div>
            <Label htmlFor="confirmPassword" className="text-xs text-muted-foreground">
              Confirm new password
            </Label>
            <Input
              id="confirmPassword"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 bg-background border-border"
              data-testid="change-password-confirm-input"
            />
          </div>
          {err && (
            <div className="text-xs text-destructive" data-testid="change-password-error">
              {err}
            </div>
          )}
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/90"
            data-testid="change-password-submit-btn"
          >
            {loading ? "Saving…" : "Set new password"}
            <ArrowRight className="h-3.5 w-3.5 ml-2" />
          </Button>
        </form>
      </div>
    </div>
  );
}
