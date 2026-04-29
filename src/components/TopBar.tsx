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
  ];

  const signOut = async () => {
    await supabase.auth.signOut();
    nav("/");
  };

  return (
    <header className="border-b border-hairline bg-surface/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-[1400px] mx-auto flex items-center justify-between px-6 h-14">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="text-primary font-display text-2xl leading-none">ROASTER</span>
          <span className="text-foreground/40 font-mono text-xs tracking-[0.2em]">.AI</span>
        </Link>
        <nav className="flex items-center gap-1 text-xs font-mono">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`px-3 py-1.5 border ${loc.pathname === l.to ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground hover:border-hairline-bright"}`}
            >
              {l.label}
            </Link>
          ))}
          {user ? (
            <>
              <span className="px-3 py-1.5 text-muted-foreground border-l border-hairline ml-2">
                {profile?.tier === "pro" ? <span className="text-primary">[PRO]</span> : <span>[FREE]</span>}{" "}
                {profile?.email?.split("@")[0]}
              </span>
              <button onClick={signOut} className="px-3 py-1.5 border border-hairline-bright text-muted-foreground hover:text-nogo hover:border-nogo">
                EXIT
              </button>
            </>
          ) : (
            <Link to="/auth" className="px-3 py-1.5 border border-primary text-primary hover:bg-primary hover:text-primary-foreground ml-2">
              ENTER
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
