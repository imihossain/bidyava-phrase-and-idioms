"use client";
/* 02–04 Onboarding slides. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { Art } from "@/components/art";
import { TrackTag } from "@/components/kit";
import { LangToggle } from "@/components/shell";
import { useI18n } from "@/lib/i18n";

const STAGE = ["var(--c-mint)", "var(--c-sky)", "var(--c-peach)"];

function Slide1() {
  const { t } = useI18n();
  return (
    <>
      <div className="card a-fly" style={{ position: "absolute", left: "8%", top: 54, width: "66%", transform: "rotate(-6deg)" }}>
        <div className="row between"><TrackTag k="EN" /><span className="muted"><Icon name="volume" size={18} /></span></div>
        <div className="h2" style={{ marginTop: 10 }}>Break the ice</div>
        <div className="cap bn" style={{ marginTop: 4 }}>অস্বস্তি কাটিয়ে আলাপ শুরু করা</div>
      </div>
      <div className="card a-fly" style={{ position: "absolute", right: "8%", top: 180, width: "66%", transform: "rotate(5deg)", animationDelay: ".15s" }}>
        <div className="row between"><TrackTag k="BN" /><span className="muted"><Icon name="volume" size={18} /></span></div>
        <div className="h2 bn" style={{ marginTop: 10 }}>ডুমুরের ফুল</div>
        <div className="cap" style={{ marginTop: 4 }}>{t("Something rarely seen", "কালেভদ্রে দেখা যায় এমন")}</div>
      </div>
      <div className="a-pop" style={{ position: "absolute", left: "calc(50% - 40px)", top: 152, width: 46, height: 46, borderRadius: "50%", background: "var(--accent)", display: "grid", placeItems: "center", boxShadow: "var(--shadow)" }}>
        <Icon name="swap" size={22} color="#1B1A2E" sw={2.4} />
      </div>
    </>
  );
}

function Slide2() {
  const { t, n } = useI18n();
  const opts: [string, string, string][] = [["A", "A sweet dessert", ""], ["B", "Something very easy", "ok"], ["C", "A small reward", ""]];
  return (
    <>
      <div className="card" style={{ position: "absolute", left: 30, right: 30, top: 40 }}>
        <div className="row between"><span className="over">{t("Question 4 / 10", `প্রশ্ন ${n(4)} / ${n(10)}`)}</span>
          <span className="pill timer" style={{ height: 28, fontSize: 12 }}><Icon name="clock" size={14} /> 0:18</span></div>
        <div className="h3" style={{ margin: "12px 0" }}>Piece of cake means…</div>
        <div className="col g8">
          {opts.map(([k, x, s]) => (
            <div key={k} className={`opt ${s}`} style={{ padding: "11px 12px", fontSize: 14 }}><span className="key">{k}</span><span className="grow">{x}</span>{s && <Icon name="check" size={18} color="var(--ok)" sw={3} />}</div>
          ))}
        </div>
      </div>
      <div className="pill fire a-pop" style={{ position: "absolute", right: 22, bottom: 22, background: "#fff", boxShadow: "var(--shadow)" }}><Art name="flame" size={20} /> +{n(2)} XP</div>
    </>
  );
}

function Slide3() {
  const { t, n } = useI18n();
  return (
    <>
      <div className="card" style={{ position: "absolute", left: 24, right: 24, top: 46 }}>
        <div className="row between"><div className="h3">{t("7-Day English Starter", "৭ দিনের ইংলিশ স্টার্টার")}</div><TrackTag k="EN" /></div>
        <div className="row g6" style={{ marginTop: 14, justifyContent: "space-between" }}>
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className={`daydot ${i < 4 ? "done" : i === 4 ? "now" : ""}`} style={{ width: 34, height: 34 }}>
              {i < 4 ? <Icon name="check" size={16} color="#fff" sw={3} /> : n(i + 1)}
            </div>
          ))}
        </div>
        <div className="cap" style={{ marginTop: 12 }}>{t("Day 5 of 7 · 2 tasks left today", `দিন ${n(5)} / ${n(7)} · আজ আর ${n(2)}টা কাজ বাকি`)}</div>
      </div>
      <div className="card" style={{ position: "absolute", left: 60, right: 60, top: 196, background: "#FFFDF6", boxShadow: "0 0 0 2px #FFE2A8 inset,var(--shadow-lift)", textAlign: "center", padding: "12px 16px" }}>
        <div style={{ display: "grid", placeItems: "center" }}><Art name="trophy" size={64} /></div>
        <div className="over" style={{ marginTop: 2 }}>{t("Certificate of completion", "সমাপনী সার্টিফিকেট")}</div>
        <div className="h3" style={{ marginTop: 4 }}>Rahim Uddin</div>
      </div>
    </>
  );
}

export default function Onboarding() {
  const [i, setI] = useState(0);
  const router = useRouter();
  const { t } = useI18n();
  const slides = [
    { art: <Slide1 />, title: <>{t("Learn idioms & ", "শেখো ইডিয়ম আর ")}<span className="bn">বাগধারা</span></>,
      body: t("English idioms, phrases and Bangla বাগধারা — meanings in both languages, real examples and audio.", "ইংলিশ ইডিয়ম, ফ্রেজ আর বাংলা বাগধারা — অর্থ দুই ভাষাতেই, সাথে আসল উদাহরণ আর অডিও।") },
    { art: <Slide2 />, title: t("Practice daily, test for free", "রোজ প্র্যাকটিস, পরীক্ষা একদম ফ্রি"),
      body: t("Smart review brings back what you’re about to forget. Timed exams with a leaderboard — all free.", "যা ভুলতে বসেছো, স্মার্ট রিভিউ ঠিক তখনই ফিরিয়ে আনে। টাইমার আর লিডারবোর্ডসহ পরীক্ষা — সব ফ্রি।") },
    { art: <Slide3 />, title: t("Finish a 7 or 15-day mission", "৭ বা ১৫ দিনের মিশন শেষ করো"),
      body: t("A small plan every day, a streak to keep, and a certificate when you finish.", "রোজ ছোট্ট একটা প্ল্যান, টানা স্ট্রিক, আর শেষে একটা সার্টিফিকেট।") },
  ];
  const s = slides[i];
  const next = () => (i < 2 ? setI(i + 1) : router.push("/onboarding/track"));
  return (
    <>
      <div className="topbar" style={{ justifyContent: "space-between" }}>
        <LangToggle compact />
        {i < 2 && <Link href="/onboarding/track" className="h3 muted">{t("Skip", "বাদ দাও")}</Link>}
      </div>
      <div className="content" style={{ gap: 26 }}>
        <div key={i} className="stage a-slide" style={{ height: 360, background: STAGE[i] }}>{s.art}</div>
        <div className="dots" role="tablist" aria-label={t("Slides", "স্লাইড")}>
          {[0, 1, 2].map((k) => <i key={k} className={k === i ? "on" : ""} role="tab" aria-selected={k === i} onClick={() => setI(k)} style={{ cursor: "pointer" }} />)}
        </div>
        <div className="col g10 center"><h1 className="h1">{s.title}</h1><p className="body">{s.body}</p></div>
      </div>
      <div className="bottom">
        <button type="button" className="btn" onClick={next}>{i < 2 ? t("Next", "পরেরটা") : t("Get started", "শুরু করি")} <Icon name="arrow" size={20} /></button>
        {i === 0 && <Link href="/login" className="btn ghost">{t("I already have an account", "আমার অ্যাকাউন্ট আছে")}</Link>}
      </div>
    </>
  );
}
