import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "@/components/TopBar";
import RoasterAvatar from "@/components/RoasterAvatar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { LANGUAGES, DOMAINS, TONES } from "@/lib/prefs";
import { toast } from "sonner";

export default function Settings() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const nav = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [language, setLanguage] = useState("en");
  const [domain, setDomain] = useState("generic");
  const [tone, setTone] = useState("sharp");
  const [aboutMe, setAboutMe] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) nav("/auth");
  }, [loading, user, nav]);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? "");
    setAvatarUrl(profile.avatar_url ?? "");
    setLanguage(profile.language ?? "en");
    setDomain(profile.default_domain ?? "generic");
    setTone(profile.tone ?? "sharp");
    setAboutMe(profile.about_me ?? "");
  }, [profile]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        language,
        default_domain: domain,
        tone,
        about_me: aboutMe.trim() || null,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Settings saved.");
    await refreshProfile();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <main className="flex-1 max-w-[900px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        <header className="flex items-center gap-4">
          <RoasterAvatar mood="idle" size={56} />
          <div>
            <p className="font-mono text-[10px] text-muted-foreground tracking-[0.25em]">[ SETTINGS ]</p>
            <h1 className="font-display text-3xl sm:text-4xl">YOUR PROFILE</h1>
          </div>
        </header>

        {/* Identity */}
        <section className="border border-hairline bg-surface p-4 sm:p-6 space-y-4">
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">// IDENTITY</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Display name">
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="What should Roaster call you?"
                className="input-line"
              />
            </Field>
            <Field label="Email">
              <input
                value={profile?.email ?? ""}
                disabled
                className="input-line opacity-50"
              />
            </Field>
            <Field label="Avatar URL (optional)">
              <input
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://…"
                className="input-line"
              />
            </Field>
            <Field label="Language">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="input-line"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        {/* Domain */}
        <section className="border border-hairline bg-surface p-4 sm:p-6 space-y-3">
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">// DEFAULT DOMAIN</p>
          <p className="font-mono text-xs text-muted-foreground">What kind of decisions do you usually bring?</p>
          <div className="grid sm:grid-cols-2 gap-px bg-hairline border border-hairline">
            {DOMAINS.map((d) => (
              <button
                key={d.id}
                onClick={() => setDomain(d.id)}
                className={`text-left bg-background p-4 transition-colors ${
                  domain === d.id ? "ring-1 ring-primary bg-surface-2" : "hover:bg-surface-2"
                }`}
              >
                <p className={`font-display text-lg ${domain === d.id ? "text-primary" : "text-foreground"}`}>
                  {d.label}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground mt-1">{d.hint}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Tone */}
        <section className="border border-hairline bg-surface p-4 sm:p-6 space-y-3">
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">// ROASTER TONE</p>
          <div className="grid sm:grid-cols-3 gap-px bg-hairline border border-hairline">
            {TONES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTone(t.id)}
                className={`text-left bg-background p-4 transition-colors ${
                  tone === t.id ? "ring-1 ring-primary bg-surface-2" : "hover:bg-surface-2"
                }`}
              >
                <p className={`font-display text-lg ${tone === t.id ? "text-primary" : "text-foreground"}`}>
                  {t.label}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground mt-1">{t.hint}</p>
              </button>
            ))}
          </div>
        </section>

        {/* About */}
        <section className="border border-hairline bg-surface p-4 sm:p-6 space-y-3">
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">// ABOUT YOU</p>
          <p className="font-mono text-xs text-muted-foreground">
            A few lines so Roaster can speak your language. Job, experience, capital, risk tolerance, goals — whatever helps.
          </p>
          <textarea
            value={aboutMe}
            onChange={(e) => setAboutMe(e.target.value)}
            rows={5}
            maxLength={1000}
            placeholder="e.g. 'Crypto trader, 3 years in, $50k account, swing trades only, max 2% risk per trade.'"
            className="w-full bg-background border border-hairline-bright p-3 font-mono text-sm focus:border-primary outline-none resize-y"
          />
          <p className="font-mono text-[10px] text-muted-foreground text-right">{aboutMe.length}/1000</p>
        </section>

        <div className="flex gap-2 justify-end">
          <button
            onClick={() => nav(-1)}
            className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary"
          >
            CANCEL
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="font-mono text-xs px-6 py-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          >
            {saving ? "SAVING…" : "SAVE SETTINGS"}
          </button>
        </div>
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] text-muted-foreground tracking-[0.25em] block mb-1.5">
        {label.toUpperCase()}
      </span>
      {children}
    </label>
  );
}
