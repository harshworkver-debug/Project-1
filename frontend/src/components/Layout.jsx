import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, LayoutDashboard, PlusSquare, BookOpen, Shield } from "lucide-react";

const linkBase =
  "flex items-center gap-2 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors";
const linkActive = "text-foreground bg-secondary/80";

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const isAdmin = user?.role === "admin";

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 border-r border-border bg-card flex flex-col">
        <div className="px-5 py-6 border-b border-border">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-sm bg-primary/20 border border-primary/40 flex items-center justify-center">
              <div className="h-2.5 w-2.5 rounded-sm bg-primary" />
            </div>
            <div>
              <div className="font-display font-semibold tracking-tight text-[15px]">Carbon Clarity</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">ESG · v1</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {isAdmin ? (
            <NavLink
              to="/admin"
              data-testid="nav-admin"
              className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ""}`}
            >
              <Shield className="h-4 w-4" /> Admin
            </NavLink>
          ) : (
            <>
              <NavLink
                to="/dashboard"
                data-testid="nav-dashboard"
                className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ""}`}
              >
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </NavLink>
              <NavLink
                to="/entries"
                data-testid="nav-data-entry"
                className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ""}`}
              >
                <PlusSquare className="h-4 w-4" /> Log activity
              </NavLink>
            </>
          )}

          <NavLink
            to="/methodology"
            data-testid="nav-methodology"
            className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ""}`}
          >
            <BookOpen className="h-4 w-4" /> Methodology
          </NavLink>
        </nav>

        <div className="p-3 border-t border-border">
          <div className="px-3 py-2 text-xs">
            <div className="text-muted-foreground">Signed in as</div>
            <div className="truncate text-foreground" data-testid="signed-in-email">{user?.email}</div>
            <div className="text-muted-foreground text-[10px] uppercase tracking-wider mt-0.5">
              {user?.role}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:text-foreground"
            data-testid="logout-btn"
            onClick={() => {
              logout();
              nav("/");
            }}
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </Button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 bg-background">
        <div className="max-w-[1400px] mx-auto p-8">{children}</div>
      </main>
    </div>
  );
}
