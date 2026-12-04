"use client";
/* 32 Mission complete — certificate issued · View → 35 · Share → 35b. */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Art, Confetti } from "@/components/art";
import { Icon } from "@/components/icon";
import { BackBtn, ErrorState, Loading } from "@/components/kit";
import { FluidCertificate } from "@/components/cert/certificate";
import { useCertShare } from "@/components/cert/share";
import { toCertView } from "@/components/mission";
import { useI18n } from "@/lib/i18n";
import { useCertificate } from "@/lib/api/hooks";

const BG = "linear-gradient(170deg,#19B38F 0%,#0B8A6F 45%,#086E66 100%)";

function Complete() {
  const { t, n, say } = useI18n();
  const id = useSearchParams().get("cert") ?? "";
  const q = useCertificate(id);
  const c = q.data;
  const share = useCertShare(c);
  const msg = say("mission.complete");
  return (
    <div style={{ background: BG, minHeight: "100dvh", color: "#fff" }}>
      <div className="sessionwrap">
        <div className="topbar dark"><BackBtn icon="x" flat href="/missions" /></div>
        <div className="content" style={{ gap: 16 }}>
          {q.isError ? <ErrorState error={q.error} retry={() => q.refetch()} /> : !c ? <Loading /> : (
            <>
              <div className="col g8" style={{ alignItems: "center", textAlign: "center" }}>
                <div style={{ position: "relative", width: "100%", height: 130, display: "grid", placeItems: "center" }}>
                  <Confetti />
                  <div style={{ width: 126, height: 126, borderRadius: "50%", background: "rgba(255,255,255,.14)", display: "grid", placeItems: "center" }}><Art name="trophy" size={112} /></div>
                </div>
                <h1 className="h1" style={{ marginTop: 8, fontSize: 25 }}>{msg.title}</h1>
                <div style={{ fontSize: 15, opacity: 0.85 }}><span translate="no">{c.missionTitle}</span> · {t(`${c.stats.daysDone}/${c.stats.daysTotal} days`, `${n(c.stats.daysDone)}/${n(c.stats.daysTotal)} দিন`)}</div>
                {msg.body && <div style={{ fontSize: 13, opacity: 0.8 }}>{msg.body}</div>}
              </div>
              <div className="row g8">
                {([[n(c.stats.items), t("idioms", "ইডিয়ম")], [`${n(c.stats.accuracy)}%`, t("accuracy", "নির্ভুলতা")], [n(c.stats.daysTotal), t("days", "দিন")]] as const).map(([v, l]) => (
                  <div key={l} className="grow col g4 center" style={{ flex: 1, padding: "12px 6px", borderRadius: 16, background: "rgba(255,255,255,.12)" }}>
                    <div className="h2">{v}</div><div style={{ fontSize: 12, opacity: 0.8 }}>{l}</div>
                  </div>
                ))}
              </div>
              <div className="a-rise" style={{ borderRadius: 14, boxShadow: "0 0 0 6px rgba(255,255,255,.18),0 18px 40px rgba(0,0,0,.25)", maxWidth: 560, width: "100%", margin: "0 auto" }}>
                <FluidCertificate c={toCertView(c)} radius={12} shadow={false} />
              </div>
            </>
          )}
        </div>
        <div className="bottom" style={{ flexDirection: "row" }}>
          <Link href={c ? `/certificates/${c.id}` : "/certificates"} className="btn white" style={{ color: "var(--brand)" }}><Icon name="award" size={18} /> {t("View certificate", "সার্টিফিকেট দেখো")}</Link>
          <button type="button" className="btn accent" onClick={share.openSheet} disabled={!share.ready}><Icon name="share" size={18} /> {t("Share", "শেয়ার")}</button>
        </div>
      </div>
      <div style={{ color: "var(--ink)" }}>{share.ui}</div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Complete /></Suspense>;
}
