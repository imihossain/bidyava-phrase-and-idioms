"use client";
/* Certificate sharing (35 / 35b / 35d): tone chips, editable English caption, LinkedIn post / Add to profile,
   Facebook (caption → clipboard → paste hint), copy link, Web Share API. Every share is logged. */
import { useEffect, useState } from "react";
import type { CertificateResponse, ShareTarget, ShareTone } from "@phrase/shared/api";
import { shareLinks, type CertificateShareInput } from "@phrase/shared/share";
import { Icon } from "../icon";
import { Sheet, SheetClose, useToast } from "../kit";
import { FluidSocialCard } from "./certificate";
import { toCertView } from "../mission";
import { useI18n } from "@/lib/i18n";
import { useLogShare, useShareLinks } from "@/lib/api/hooks";

export const LI_BLUE = "#0A66C2";
export const FB_BLUE = "#1877F2";

export function LinkedInLogo({ size = 22, bg = LI_BLUE, fg = "#fff" }: { size?: number; bg?: string; fg?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><rect width="24" height="24" rx="5" fill={bg} />
      <path d="M7 9.5h2.6V18H7zM8.3 5.6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM11.2 9.5h2.5v1.2c.4-.7 1.3-1.4 2.7-1.4 2.8 0 3.3 1.8 3.3 4.2V18h-2.6v-4c0-1 0-2.2-1.4-2.2s-1.6 1-1.6 2.1V18h-2.6z" fill={fg} /></svg>
  );
}
export function FacebookLogo({ size = 22, bg = FB_BLUE, fg = "#fff" }: { size?: number; bg?: string; fg?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="12" fill={bg} />
      <path d="M13.4 24v-8.4h2.8l.4-3.3h-3.2v-2.1c0-.9.3-1.6 1.6-1.6h1.7V5.7c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.2v3.3H10V24z" fill={fg} /></svg>
  );
}
export function CopyIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect width="13" height="13" x="9" y="9" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
  );
}
function LinkIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
  );
}

export const shareInputOf = (c: CertificateResponse): CertificateShareInput => ({
  code: c.code, name: c.holderName, mission: c.missionTitle, track: c.shareTrack, days: c.stats.daysTotal, items: c.stats.items, accuracy: c.stats.accuracy, issuedAt: new Date(c.issuedAt),
});

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

const TONE_BN: Record<ShareTone, string> = { professional: "প্রফেশনাল", proud: "গর্বিত", short: "ছোট" };

/** Share state + actions for one certificate. Render `ui` once on the page. */
export function useCertShare(c: CertificateResponse | undefined, opts: { onLinkedIn?: () => void } = {}) {
  const { t, say, bn } = useI18n();
  const toast = useToast();
  const [tone, setTone] = useState<ShareTone>("professional");
  const [text, setText] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [fb, setFb] = useState(false);
  const links = useShareLinks(c?.id ?? "", tone, !!c && !c.revokedAt);
  const log = useLogShare(c?.id ?? "");
  const serverCaption = links.data?.caption ?? "";
  // a new tone replaces the caption (and drops the user's edits)
  useEffect(() => { if (links.data && !links.isPlaceholderData) setText(links.data.caption); }, [links.data, links.isPlaceholderData]);
  const caption = text ?? serverCaption;
  const edited = !!text && text !== serverCaption;
  const toneLog = edited ? ("edited" as const) : tone;
  const record = (target: ShareTarget) => c && log.mutate({ target, tone: toneLog });
  const ready = !!c && !!links.data;
  const url = links.data?.url ?? c?.verifyUrl ?? "";

  const linkedin = () => {
    if (!c || !links.data) return;
    const href = edited ? shareLinks(shareInputOf(c), caption).linkedinPost : links.data.linkedinPost;
    window.open(href, "_blank", "noopener,noreferrer");
    record("LINKEDIN_POST");
    setSheet(false);
    opts.onLinkedIn?.();
  };
  const profile = () => {
    if (!links.data) return;
    window.open(links.data.linkedinAddToProfile, "_blank", "noopener,noreferrer");
    record("LINKEDIN_PROFILE");
  };
  const facebook = async () => {
    if (!links.data) return;
    await copyText(caption);
    const s = say("share.caption_copied");
    toast({ title: s.title, body: t("English caption, with the link", "ইংরেজি ক্যাপশন, লিংকসহ"), icon: "check" });
    setSheet(false);
    setFb(true);
  };
  const openFacebook = () => {
    if (!links.data) return;
    window.open(links.data.facebook, "_blank", "noopener,noreferrer");
    record("FACEBOOK");
    setFb(false);
  };
  const copyLink = async () => {
    if (!url) return;
    await copyText(url);
    toast({ title: t("Link copied", "লিংক কপি হয়েছে"), icon: "check" });
    record("COPY_LINK");
  };
  const system = async () => {
    if (!c) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ title: links.data?.og.title ?? c.missionTitle, text: caption }); record("SYSTEM_SHEET"); } catch { /* cancelled */ }
    } else {
      await copyText(caption);
      toast({ title: t("Caption copied", "ক্যাপশন কপি হয়েছে"), icon: "check" });
      record("COPY_LINK");
    }
  };

  const tiles = (
    <div className="card row" style={{ padding: "16px 8px", gap: 4, alignItems: "flex-start" }}>
      <ShareTile label={<><span translate="no">LinkedIn</span> {t("post", "পোস্ট")}</>} bg={LI_BLUE} shadow="rgba(10,102,194,.3)" onClick={() => setSheet(true)} disabled={!ready}><LinkedInLogo size={30} bg="#fff" fg={LI_BLUE} /></ShareTile>
      <ShareTile label={<span translate="no">Facebook</span>} bg={FB_BLUE} shadow="rgba(24,119,242,.3)" onClick={facebook} disabled={!ready}><FacebookLogo size={32} bg="#fff" fg={FB_BLUE} /></ShareTile>
      <ShareTile label={t("Add to profile", "প্রোফাইলে যোগ")} bg="var(--g-indigo)" shadow="rgba(75,71,214,.28)" onClick={profile} disabled={!ready}><Icon name="award" size={26} color="#fff" sw={2.2} /></ShareTile>
      <ShareTile label={t("Copy link", "লিংক কপি")} bg="var(--g-gray)" shadow="rgba(0,0,0,.12)" onClick={copyLink} disabled={!url}><LinkIcon /></ShareTile>
    </div>
  );

  const ui = c && (
    <>
      <Sheet open={sheet} onClose={() => setSheet(false)} label={t("Share", "শেয়ার করো")}>
        <div className="row between"><div className="h2">{t("Share", "শেয়ার করো")}</div><SheetClose onClose={() => setSheet(false)} /></div>
        <div style={{ borderRadius: 14, overflow: "hidden", boxShadow: "0 0 0 1px var(--line)", background: "var(--surface)" }}>
          <FluidSocialCard c={toCertView(c)} />
          <div translate="no" style={{ padding: "8px 12px 10px", background: "var(--surface-2)" }}>
            <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{url.replace(/^https?:\/\//, "").split("/")[0]}</div>
            <div className="clamp1" style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.25 }}>{links.data?.og.title ?? c.missionTitle}</div>
          </div>
        </div>
        <div className="row between wrap g8">
          <span className="h3" style={{ fontSize: 15 }}>{t("Caption", "ক্যাপশন")}</span>
          <div className="row g6" role="radiogroup" aria-label={t("Caption tone", "ক্যাপশনের ধরন")}>
            {(links.data?.tones ?? [{ id: "professional" as ShareTone, label: "Professional" }]).map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={tone === x.id} className={`chip${tone === x.id ? " on" : ""}`} style={{ height: 32, fontSize: 13.5 }}
                onClick={() => { if (x.id !== tone) { setText(null); setTone(x.id); } }}>{t(x.label, TONE_BN[x.id])}</button>
            ))}
          </div>
        </div>
        <div className="col g6" style={{ borderRadius: 14, background: "var(--surface-2)", padding: "12px 14px 9px" }}>
          <textarea translate="no" aria-label={t("Caption", "ক্যাপশন")} value={caption} onChange={(e) => setText(e.target.value.slice(0, 3000))} rows={7}
            style={{ width: "100%", border: 0, background: "transparent", resize: "vertical", font: "inherit", fontSize: 13.5, lineHeight: 1.42, color: "var(--ink)", outline: "none", minHeight: 120 }} />
          <div className="row between">
            <span className="cap row g4" style={{ fontSize: 12 }}><Icon name="edit" size={12} /><span>{edited ? t("Edited", "বদলানো হয়েছে") : t("Edit if you like", "চাইলে বদলাও")}</span></span>
            <span className="cap" style={{ fontSize: 12 }}>{caption.length}/3000</span>
          </div>
        </div>
        <div className="row g8">
          <button type="button" className="btn" style={{ background: LI_BLUE, height: 48, fontSize: 15.5 }} onClick={linkedin} disabled={!ready}><LinkedInLogo size={20} bg="#fff" fg={LI_BLUE} /> <span translate="no">LinkedIn</span></button>
          <button type="button" className="btn" style={{ background: FB_BLUE, height: 48, fontSize: 15.5 }} onClick={facebook} disabled={!ready}><FacebookLogo size={20} bg="#fff" fg={FB_BLUE} /> <span translate="no">Facebook</span></button>
        </div>
        <div className="row g8">
          <button type="button" className="btn sm gray" style={{ flex: 1, height: 38, fontSize: 13.5, padding: 0 }} onClick={profile} disabled={!ready}><Icon name="award" size={15} /> {t("Add to profile", "প্রোফাইলে যোগ")}</button>
          <button type="button" className="btn sm gray" style={{ flex: 1, height: 38, fontSize: 13.5, padding: 0 }} onClick={copyLink}><CopyIcon size={15} /> {t("Copy link", "লিংক কপি")}</button>
          <button type="button" className="btn sm gray" style={{ flex: 1, height: 38, fontSize: 13.5, padding: 0 }} onClick={system}><Icon name="more" size={15} /> {t("More", "আরও")}</button>
        </div>
      </Sheet>
      <Sheet open={fb} onClose={() => setFb(false)} label="Facebook">
        <div className="col g10 center" style={{ alignItems: "center" }}>
          <FacebookLogo size={64} />
          <div className="h2">{bn ? <><span translate="no">Facebook</span>-এ শুধু <span translate="no">Paste</span> করো</> : <>Just <span translate="no">Paste</span> on <span translate="no">Facebook</span></>}</div>
          <div className="body">{say("share.caption_copied").body}</div>
        </div>
        <div className="card flat col g12" style={{ background: "var(--bg)", padding: "14px 16px" }}>
          <Step n={1} done text={t("Caption copied", "ক্যাপশন কপি হয়েছে")} />
          <Step n={2} text={t("Tap and hold the text box", "লেখার ঘরে চেপে ধরো")} />
          <Step n={3} text={t("Tap Paste, then Post", "Paste চাপো, তারপর Post")} />
        </div>
        <button type="button" className="btn" style={{ background: FB_BLUE }} onClick={openFacebook}><span translate="no">{t("Open Facebook", "Facebook খোলো")}</span> <Icon name="arrow" size={18} /></button>
        <button type="button" className="btn ghost" style={{ height: 40 }} onClick={() => setFb(false)}>{t("Cancel", "বাতিল")}</button>
      </Sheet>
    </>
  );

  return { tiles, ui, openSheet: () => setSheet(true), linkedin, profile, facebook, copyLink, system, ready, url, links };
}

function Step({ n: no, text, done }: { n: number; text: string; done?: boolean }) {
  const { n } = useI18n();
  return (
    <div className="row g12">
      <div style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", fontWeight: 700, fontSize: 14, ...(done ? { background: "var(--ok-fill, var(--ok))", color: "#fff" } : { background: "var(--surface-2)", color: "var(--ink)" }) }}>
        {done ? <Icon name="check" size={15} color="#fff" sw={3} /> : n(no)}
      </div>
      <span className="body" style={{ color: "var(--ink)" }}>{text}</span>
    </div>
  );
}

function ShareTile({ label, bg, shadow, onClick, disabled, children }: { label: React.ReactNode; bg: string; shadow: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" className="col g6" style={{ alignItems: "center", flex: 1, minWidth: 0, opacity: disabled ? 0.5 : 1 }} onClick={onClick} disabled={disabled}>
      <span style={{ width: 58, height: 58, borderRadius: 18, background: bg, display: "grid", placeItems: "center", boxShadow: `0 8px 18px ${shadow}` }}>{children}</span>
      <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--ink-2)", textAlign: "center", lineHeight: 1.25 }}>{label}</span>
    </button>
  );
}
