"use client";
/* 05 Choose learning track. */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Track } from "@phrase/shared/api";
import { Icon } from "@/components/icon";
import { Tg } from "@/components/kit";
import { useI18n } from "@/lib/i18n";
import { readOnboard, writeOnboard } from "@/lib/onboard";
import { StepBar } from "../steps";

export default function ChooseTrack() {
  const { t } = useI18n();
  const router = useRouter();
  const [track, setTrack] = useState<Track>("MIXED");
  useEffect(() => setTrack(readOnboard().track), []);
  const opts: { id: Track; tile: React.ReactNode; bg: string; title: React.ReactNode; cap: React.ReactNode }[] = [
    { id: "ENGLISH", bg: "var(--g-blue)", tile: <span style={{ fontWeight: 700, fontSize: 18 }}>Aa</span>, title: t("English", "ইংলিশ"), cap: t("Idioms & phrases · “Break the ice”", "ইডিয়ম ও ফ্রেজ · “Break the ice”") },
    { id: "BANGLA", bg: "var(--g-brand)", tile: <span className="bn" style={{ fontWeight: 700, fontSize: 20 }}>অ</span>, title: <span className="bn">বাংলা</span>, cap: <span className="bn">বাগধারা ও প্রবাদ · “ডুমুরের ফুল”</span> },
    { id: "MIXED", bg: "var(--g-purple)", tile: <Icon name="swap" size={22} color="#fff" sw={2.4} />,
      title: <span className="row g8">{t("Mixed", "মিক্সড")}<Tg cls="warn">{t("Recommended", "সবচেয়ে ভালো")}</Tg></span>,
      cap: <>{t("Both, side by side · Once in a blue moon ⇄", "দুটোই, পাশাপাশি · Once in a blue moon ⇄")} <span className="bn">ডুমুরের ফুল</span></> },
  ];
  return (
    <>
      <StepBar n={1} back="/onboarding" />
      <div className="content">
        <div className="col g6"><h1 className="h1">{t("What do you want to learn?", "কী শিখতে চাও?")}</h1>
          <p className="body">{t("Pick a track. You can switch any time from Settings.", "একটা বেছে নাও — পরে সেটিংস থেকে যখন খুশি বদলানো যাবে।")}</p></div>
        <div className="col g12" role="radiogroup" aria-label={t("Track", "ট্র্যাক")}>
          {opts.map((o) => (
            <button type="button" key={o.id} role="radio" aria-checked={track === o.id} className={`select${track === o.id ? " on" : ""}`} onClick={() => setTrack(o.id)} style={{ width: "100%" }}>
              <div className="icotile" style={{ background: o.bg, color: "#fff" }}>{o.tile}</div>
              <div className="grow col g4"><div className="h3">{o.title}</div><div className="cap">{o.cap}</div></div>
              <div className={`radio${track === o.id ? " on" : ""}`} />
            </button>
          ))}
        </div>
        <div className="card tint row" style={{ padding: 14 }}><span className="brand-t"><Icon name="bulb" size={20} /></span>
          <div className="cap" style={{ color: "var(--brand-700)" }}>{t("Meanings are always shown in both English and Bangla.", "অর্থ সবসময় বাংলা আর ইংলিশ — দুই ভাষাতেই দেখাবে।")}</div></div>
      </div>
      <div className="bottom"><button type="button" className="btn" onClick={() => { writeOnboard({ track }); router.push("/onboarding/level"); }}>{t("Continue", "চালিয়ে যাও")}</button></div>
    </>
  );
}
