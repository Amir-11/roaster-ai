import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export default function TopBar() {
  const { user, profile } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();

  const links = [
    { to: "/roast", label: "ROAST" },
    { to: "/journal", label: "JOURNAL" },
    { to: "/pricing", label: "PRICING" },
    { to: "/settings", label: "SETTINGS" },
  ];

  const signOut = async () => {
    await supabase.auth.signOut();
    nav("/");
  };

  return (
    <header className="border-b border-hairline bg-surface/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-2 px-3 sm:px-6 h-14">
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <span className="text-primary font-display text-xl sm:text-2xl leading-none">ROASTER</span>
          <span className="text-foreground/40 font-mono text-[10px] sm:text-xs tracking-[0.2em]">.AI</span>
        </Link>
        <nav className="flex items-center gap-1 text-[11px] sm:text-xs font-mono overflow-x-auto no-scrollbar">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`px-2 sm:px-3 py-1.5 border shrink-0 ${loc.pathname === l.to ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground hover:border-hairline-bright"}`}
            >
              {l.label}
            </Link>
          ))}
          {user ? (
            <>
              <span className="hidden md:inline px-3 py-1.5 text-muted-foreground border-l border-hairline ml-2">
                {profile?.tier === "pro" ? <span className="text-primary">[PRO]</span> : <span>[FREE]</span>}{" "}
                {profile?.email?.split("@")[0]}
              </span>
              <button onClick={signOut} className="px-2 sm:px-3 py-1.5 border border-hairline-bright text-muted-foreground hover:text-nogo hover:border-nogo shrink-0">
                EXIT
              </button>
            </>
          ) : (
            <Link to="/auth" className="px-2 sm:px-3 py-1.5 border border-primary text-primary hover:bg-primary hover:text-primary-foreground ml-1 sm:ml-2 shrink-0">
              ENTER
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
