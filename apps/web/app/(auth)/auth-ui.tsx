"use client";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icon";
import { useI18n } from "@/lib/i18n";
import { pwStrength } from "@/lib/onboard";
import { useSignInSocial } from "@/lib/api/hooks";
import { errorKey } from "@/lib/api";

const G = (
  <span aria-hidden style={{ fontWeight: 800, fontSize: 19, background: "conic-gradient(#EA4335 0 25%,#FBBC05 0 50%,#34A853 0 75%,#4285F4 0)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>G</span>
);

export function GoogleBtn({ next = "/home" }: { next?: string }) {
  const { t, say } = useI18n();
  const m = useSignInSocial();
  const err = m.error ? say("auth.google_failed") : null;
  return (
    <>
      <button type="button" className="btn sec" disabled={m.isPending}
        onClick={() => m.mutate(`${location.origin}${next}`, { onSuccess: (r) => { location.href = r.url; } })}>
        {G} {t("Continue with Google", "Google দিয়ে চালিয়ে যাও")}
      </button>
      {err && <div className="err-text center" role="alert">{err.title}{err.body ? ` — ${err.body}` : ""}</div>}
    </>
  );
}

export function OrLine() {
  const { t } = useI18n();
  return <div className="row"><div className="divider grow" /><span className="cap">{t("or", "অথবা")}</span><div className="divider grow" /></div>;
}

export function Field({ icon, err, children }: { icon: IconName; err?: boolean; children: React.ReactNode }) {
  return <label className={`frow${err ? " err" : ""}`}><Icon name={icon} size={20} color={err ? "var(--bad)" : "var(--ink-3)"} />{children}</label>;
}

export function PwInput({ value, onChange, placeholder, autoComplete, err }: { value: string; onChange: (v: string) => void; placeholder: string; autoComplete: string; err?: boolean }) {
  const [show, setShow] = useState(false);
  const { t } = useI18n();
  return (
    <Field icon="lock" err={err}>
      <input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} required minLength={8} aria-invalid={err || undefined} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? t("Hide password", "পাসওয়ার্ড লুকাও") : t("Show password", "পাসওয়ার্ড দেখাও")} style={{ color: "var(--ink-3)" }}>
        <Icon name={show ? "eyeoff" : "eye"} size={20} />
      </button>
    </Field>
  );
}

export function Strength({ pw }: { pw: string }) {
  const { t } = useI18n();
  if (!pw) return null;
  const s = pwStrength(pw);
  const [label, color] = s <= 1 ? [t("Weak · 8+ characters with letters and numbers", "দুর্বল · ৮+ অক্ষর, অক্ষর আর সংখ্যা দুটোই লাগবে"), "var(--bad)"]
    : s === 2 ? [t("Okay · add more characters", "চলবে · আরেকটু লম্বা করো"), "var(--accent-700)"]
    : s === 3 ? [t("Good password · 8+ characters, letters and numbers", "ভালো পাসওয়ার্ড · ৮+ অক্ষর, অক্ষর আর সংখ্যা আছে"), "var(--ok)"]
    : [t("Very strong password", "খুব শক্ত পাসওয়ার্ড"), "var(--ok)"];
  return (
    <div className="col g6" style={{ padding: "0 4px" }} aria-live="polite">
      <div className="strength">{[0, 1, 2, 3].map((i) => <i key={i} style={{ background: i < s ? color : undefined }} />)}</div>
      <div className="cap" style={{ color, fontWeight: 600 }}>{label}</div>
    </div>
  );
}

/** Error card: title in the user's voice, body shuddho for critical messages (say() handles that). */
export function AuthAlert({ error, kind = "bad" }: { error: unknown; kind?: "bad" | "info" }) {
  const { say } = useI18n();
  if (!error) return null;
  const key = errorKey(error);
  const vars = (error as { vars?: Record<string, string | number> }).vars;
  const m = say(key, vars);
  const [color, bg, ink] = kind === "bad" ? ["var(--bad)", "var(--bad-50)", "#8A1F18"] : ["var(--en)", "var(--en-50)", "#0B3F86"];
  return (
    <div className="card row g12 a-slide" role="alert" style={{ background: bg, boxShadow: "none", alignItems: "flex-start", padding: "14px 16px" }}>
      <div style={{ width: 30, height: 30, borderRadius: "50%", background: color, display: "grid", placeItems: "center", flexShrink: 0 }}><Icon name={kind === "bad" ? "x" : "info"} size={16} color="#fff" sw={2.8} /></div>
      <div className="grow col g4"><div className="h3" style={{ color: kind === "bad" ? "var(--bad-ink)" : color }}>{m.title}</div>{m.body && <div className="cap" style={{ color: ink }}>{m.body}</div>}</div>
    </div>
  );
}
