"use client";
/* React versions of design/src/kit.py helpers + small web-only pieces (sheet, toast, states). */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Lang, Track } from "@phrase/shared/api";
import { Icon, type IconName } from "./icon";
import { Art } from "./art";
import { useI18n } from "@/lib/i18n";
import { errorKey } from "@/lib/api";

// ---- nav bar ----------------------------------------------------------------------------------
export function BackBtn({ href, icon = "left", flat }: { href?: string; icon?: IconName; flat?: boolean }) {
  const router = useRouter();
  const { t } = useI18n();
  const cls = `iconbtn${flat ? " flat" : ""}`;
  const inner = <Icon name={icon} size={icon === "x" ? 24 : 22} sw={2.4} />;
  if (href) return <Link href={href} className={cls} aria-label={t("Back", "ফিরে যাও")}>{inner}</Link>;
  return (
    <button type="button" className={cls} aria-label={t("Back", "ফিরে যাও")} onClick={() => (history.length > 1 ? router.back() : router.push("/home"))}>
      {inner}
    </button>
  );
}

export function Topbar({ title, back = true, backHref, right, big, className = "" }: {
  title?: React.ReactNode; back?: boolean; backHref?: string; right?: React.ReactNode; big?: boolean; className?: string;
}) {
  return (
    <header className={`topbar${big ? " large" : ""} ${className}`}>
      {back && !big && <BackBtn href={backHref} />}
      {big ? <h1 className="title left">{title}</h1> : <div className="title">{title}</div>}
      {right ?? (back && !big ? <span style={{ width: 40 }} /> : null)}
    </header>
  );
}

// ---- tags ---------------------------------------------------------------------------------------
type TagKind = "EN" | "BN" | "MIX";
export function TrackTag({ k }: { k: TagKind | Lang | Track }) {
  const { t } = useI18n();
  const kind: TagKind = k === "ENGLISH" || k === "EN" ? "EN" : k === "BANGLA" || k === "BN" ? "BN" : "MIX";
  const [cls, label] = kind === "EN" ? ["en", t("English", "ইংলিশ")] : kind === "BN" ? ["bn", "বাংলা"] : ["mix", t("Mixed", "মিক্সড")];
  return <span className={`tag ${cls}`}>{label}</span>;
}

export const Tg = ({ cls, children, style }: { cls: string; children: React.ReactNode; style?: React.CSSProperties }) => (
  <span className={`tag ${cls}`} style={style}>{children}</span>
);

// ---- inputs -----------------------------------------------------------------------------------
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle${on ? " on" : ""}`} onClick={() => onChange(!on)} />;
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <div key={o.id} role="radio" aria-checked={value === o.id} tabIndex={0} className={value === o.id ? "on" : ""} style={{ cursor: "pointer" }}
          onClick={() => onChange(o.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onChange(o.id)}>
          {o.label}
        </div>
      ))}
    </div>
  );
}

// ---- sheet ------------------------------------------------------------------------------------
export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    ref.current?.focus();
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div ref={ref} className="sheet a-slide" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <div className="grabber" />
        {children}
      </div>
    </>
  );
}

export function SheetClose({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  return (
    <button type="button" className="iconbtn" aria-label={t("Close", "বন্ধ করো")} onClick={onClose}
      style={{ width: 32, height: 32, background: "var(--surface-2)", boxShadow: "none", color: "var(--ink-3)" }}>
      <Icon name="x" size={16} sw={2.6} />
    </button>
  );
}

// ---- toast ------------------------------------------------------------------------------------
type ToastMsg = { id: number; title: string; body?: string; icon?: IconName };
const ToastCtx = createContext<(m: Omit<ToastMsg, "id">) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const show = useCallback((m: Omit<ToastMsg, "id">) => setMsg({ ...m, id: Date.now() }), []);
  useEffect(() => {
    if (!msg) return;
    const h = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(h);
  }, [msg]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div aria-live="polite">
        {msg && (
          <div key={msg.id} className="toast a-slide" role="status">
            <Icon name={msg.icon ?? "check"} size={18} color="#34C759" sw={2.6} />
            <div className="col g4" style={{ gap: 2 }}>
              <b style={{ fontSize: 14.5 }}>{msg.title}</b>
              {msg.body && <span style={{ fontSize: 13, opacity: 0.8 }}>{msg.body}</span>}
            </div>
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  );
}

// ---- states -----------------------------------------------------------------------------------
export function Skel({ h = 80, r = 18, style }: { h?: number; r?: number; style?: React.CSSProperties }) {
  return <div className="skel" style={{ height: h, borderRadius: r, ...style }} aria-hidden />;
}

export function Loading({ rows = 4 }: { rows?: number }) {
  const { t } = useI18n();
  return (
    <div className="col g12" aria-busy="true" aria-label={t("Loading", "লোড হচ্ছে")}>
      {Array.from({ length: rows }, (_, i) => <Skel key={i} h={i === 0 ? 110 : 72} />)}
    </div>
  );
}

/** Error / offline state in the user's voice (design 37-offline). */
export function ErrorState({ error, retry, compact }: { error: unknown; retry?: () => void; compact?: boolean }) {
  const { say, t } = useI18n();
  const key = errorKey(error);
  const m = say(key);
  const offline = key === "error.offline";
  return (
    <div className="col g12 center" style={{ alignItems: "center", padding: compact ? "16px 0" : "40px 0" }} role="alert">
      {!compact && (
        <div style={{ width: "100%", height: 180, borderRadius: 30, background: offline ? "var(--c-sky)" : "var(--c-peach)", display: "grid", placeItems: "center" }}>
          {offline ? <Art name="wifiOff" size={140} /> : <Icon name="info" size={64} color="var(--accent-700)" sw={1.6} />}
        </div>
      )}
      <div className="h2">{m.title}</div>
      {m.body && <div className="body">{m.body}</div>}
      {retry && (
        <button type="button" className="btn sm" style={{ height: 44, padding: "0 22px" }} onClick={retry}>
          <Icon name="rotate" size={16} /> {t("Try again", "আবার চেষ্টা করো")}
        </button>
      )}
    </div>
  );
}

export function Empty({ icon = "search", title, body, action }: { icon?: IconName; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="card flat col g8 center" style={{ alignItems: "center", padding: "28px 20px" }}>
      <div className="sym lg gray"><Icon name={icon} size={26} color="#fff" sw={2.2} /></div>
      <div className="h3">{title}</div>
      {body && <div className="cap">{body}</div>}
      {action}
    </div>
  );
}

/** Banner shown while the browser is offline. */
export function OfflineBanner() {
  const { say } = useI18n();
  const [off, setOff] = useState(false);
  useEffect(() => {
    const up = () => setOff(!navigator.onLine);
    up();
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", up); };
  }, []);
  if (!off) return null;
  const m = say("error.offline");
  return (
    <div role="status" style={{ position: "sticky", top: 0, zIndex: 40, background: "var(--ink)", color: "#fff", padding: "10px 16px", display: "flex", gap: 10, alignItems: "center", fontSize: 14 }}>
      <Icon name="wifioff" size={18} color="#fff" /> <b>{m.title}</b> <span style={{ opacity: 0.8 }} className="clamp1">{m.body}</span>
    </div>
  );
}

// ---- misc -------------------------------------------------------------------------------------
export const Chev = () => <span className="chev"><Icon name="right" size={18} /></span>;

export function Avatar({ name, size = 44 }: { name?: string | null; size?: number }) {
  return <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden>{(name ?? "?").trim().charAt(0).toUpperCase()}</div>;
}

export function DayDots({ days, glass, size = 32 }: { days: { status: string }[]; glass?: boolean; size?: number }) {
  const { n } = useI18n();
  const nowIdx = days.findIndex((d) => d.status === "AVAILABLE");
  return (
    <div className="row between" style={{ gap: 4 }}>
      {days.map((d, i) => {
        const done = d.status === "COMPLETED";
        const now = i === nowIdx;
        return (
          <div key={i} className={`daydot${glass ? " glass" : ""}${done ? " done" : now ? " now" : ""}`} style={{ width: size, height: size }}>
            {done ? <Icon name="check" size={size / 2} color={glass ? "var(--brand)" : "#fff"} sw={3} /> : n(i + 1)}
          </div>
        );
      })}
    </div>
  );
}
