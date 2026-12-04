"use client";
/* 13 Practice setup + 13b level sheet. Query: ?mode=FLASHCARD|QUIZ|REVIEW&count=&category=&start=1 · mission task: ?mode=&track=&count=&userMissionTaskId= */
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { PracticeLevel, PracticeMode, Track } from "@phrase/shared/api";
import { Art } from "@/components/art";
import { Icon, Sym, type SymColor } from "@/components/icon";
import { Chev, ErrorState, Loading, Sheet, SheetClose, Tg, Topbar } from "@/components/kit";
import { GAUGE_ART, LEVELS, LevelArt, LevelChip } from "@/components/practice";
import type { IconName } from "@/components/icon";
import { LEVEL_LABEL, TRACK_LABEL, useI18n } from "@/lib/i18n";
import { useHome, useMe, useStartPractice } from "@/lib/api/hooks";

type Mode = Exclude<PracticeMode, "MISSION">;
const MODES: { id: Mode; icon: IconName; color: SymColor; en: string; bn: string; dEn: string; dBn: string }[] = [
  { id: "FLASHCARD", icon: "layers", color: "purple", en: "Flashcards", bn: "ফ্ল্যাশকার্ড", dEn: "Flip & recall", dBn: "উল্টে মনে করো" },
  { id: "QUIZ", icon: "zap", color: "brand", en: "Quiz", bn: "কুইজ", dEn: "MCQ · fill · match", dBn: "MCQ · শূন্যস্থান · মেলাও" },
  { id: "REVIEW", icon: "rotate", color: "orange", en: "Review", bn: "রিভিউ", dEn: "Due items only", dBn: "শুধু বাকিগুলো" },
];
const COUNTS = [5, 10, 15, 20];
const TRACKS: Track[] = ["MIXED", "ENGLISH", "BANGLA"];
const isMode = (m: string | null): m is Mode => m === "FLASHCARD" || m === "QUIZ" || m === "REVIEW";

function Setup() {
  const { t, n, say } = useI18n();
  const sp = useSearchParams();
  const router = useRouter();
  const me = useMe();
  const home = useHome();
  const start = useStartPractice();
  const [mode, setMode] = useState<Mode>(isMode(sp.get("mode")) ? (sp.get("mode") as Mode) : "QUIZ");
  const [level, setLevel] = useState<PracticeLevel | null>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [count, setCount] = useState<number>(Number(sp.get("count")) || 0);
  const [sheet, setSheet] = useState<null | "level" | "track" | "count">(null);
  const category = sp.get("category") ?? undefined;
  const auto = useRef(false);

  useEffect(() => {
    if (!me.data) return;
    setLevel((l) => l ?? me.data.practiceLevel);
    setTrack((x) => x ?? me.data.track);
    setCount((c) => c || me.data.dailyGoal || 10);
  }, [me.data]);

  const go = (lv?: PracticeLevel) => {
    if (!me.data) return;
    const L = lv ?? level ?? me.data.practiceLevel;
    start.mutate(
      { mode, track: track ?? me.data.track, level: mode === "REVIEW" ? undefined : L, count: count || me.data.dailyGoal, category },
      { onSuccess: (s) => router.push(`/practice/s/${s.sessionId}`) },
    );
  };

  // Mission task: start straight away with exactly the values the task gave us (TaskPracticeHint).
  const missionTask = sp.get("userMissionTaskId");
  const startMission = () => {
    const m = sp.get("mode") as PracticeMode | null;
    const tr = sp.get("track") as Track | null;
    start.mutate(
      { mode: m ?? "MISSION", track: tr ?? undefined, count: Number(sp.get("count")) || undefined, userMissionTaskId: missionTask! },
      { onSuccess: (s) => router.replace(`/practice/s/${s.sessionId}`) },
    );
  };

  useEffect(() => {
    if (missionTask && !auto.current) { auto.current = true; startMission(); return; }
    if (sp.get("start") === "1" && me.data && !auto.current) { auto.current = true; go(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.data]);

  if (me.isError) return <div className="page"><ErrorState error={me.error} retry={() => me.refetch()} /></div>;
  if (missionTask) {
    return (
      <div className="page">
        <Topbar title={t("Mission task", "মিশনের কাজ")} backHref="/missions/today" />
        {start.isError ? <ErrorState error={start.error} retry={startMission} /> : <Loading />}
      </div>
    );
  }
  if (!me.data || !level || !track) return <div className="page"><Loading /></div>;
  const due = home.data?.dueCount ?? 0;
  const lv = LEVELS.find((l) => l.id === level)!;
  const mins = Math.max(1, Math.round(count * 0.6));

  return (
    <div className="page">
      <Topbar big back={false} title={t("Practice", "প্র্যাকটিস")} />
      {due > 0 && (
        <div className="hero accent row g12">
          <div className="deco" />
          <div className="grow"><div className="h2">{t(`${due} items due`, `${n(due)}টা আইটেম বাকি`)}</div><div style={{ fontSize: 13, marginTop: 2, opacity: 0.92 }}>{t("Review now before you forget them", "ভুলে যাওয়ার আগে এখনই রিভিউ করো")}</div></div>
          <button type="button" className="btn sm white" style={{ color: "var(--accent-700)", position: "relative" }} onClick={() => { setMode("REVIEW"); start.mutate({ mode: "REVIEW", track, count: Math.min(due, 20) }, { onSuccess: (s) => router.push(`/practice/s/${s.sessionId}`) }); }}>
            <Icon name="rotate" size={16} /> {t("Review", "রিভিউ")}
          </button>
        </div>
      )}
      {due === 0 && home.data && <div className="card flat row g10"><Icon name="check" size={18} color="var(--ok)" sw={3} /><span className="cap">{say("empty.due").title}</span></div>}

      <div className="grid3" role="radiogroup" aria-label={t("Mode", "ধরন")}>
        {MODES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} className={`select${mode === m.id ? " on" : ""} col g6`} style={{ padding: "14px 8px", alignItems: "center", textAlign: "center" }}
            onClick={() => { setMode(m.id); if (m.id !== "REVIEW") setSheet("level"); }}>
            <Sym name={m.icon} color={m.color} size={48} />
            <div className="h3" style={{ fontSize: 14.5 }}>{t(m.en, m.bn)}</div>
            <div className="cap" style={{ fontSize: 11 }}>{t(m.dEn, m.dBn)}</div>
          </button>
        ))}
      </div>

      <div className="list icons">
        {mode !== "REVIEW" && (
          <button type="button" className="li tap" style={{ width: "100%" }} onClick={() => setSheet("level")}>
            <LevelArt level={level} />
            <div className="grow"><div className="h3">{t("Level", "লেভেল")}</div><div className="cap">{t(`${lv.shortEn} · +${lv.xp} XP`, `${lv.shortBn} · +${n(lv.xp)} XP`)}</div></div>
            <LevelChip level={level} /><Chev />
          </button>
        )}
        <button type="button" className="li tap" style={{ width: "100%" }} onClick={() => setSheet("track")}>
          <Sym name="swap" color="purple" /><div className="grow h3">{t("Track", "ট্র্যাক")}</div><span className="cap" style={{ fontSize: 15 }}>{t(...TRACK_LABEL[track])}</span><Chev />
        </button>
        <button type="button" className="li tap" style={{ width: "100%" }} onClick={() => setSheet("count")}>
          <Sym name="target" color="blue" /><div className="grow h3">{t("Questions", "প্রশ্ন")}</div><span className="cap" style={{ fontSize: 15 }}>{t(`${count} · ~${mins} min`, `${n(count)} · ~${n(mins)} মিনিট`)}</span><Chev />
        </button>
      </div>
      {category && <div className="row g8"><Tg cls="gray">{t("Category", "বিষয়")}: {category}</Tg><button type="button" className="cap" onClick={() => router.replace("/practice")}><Icon name="x" size={14} /></button></div>}
      {start.isError && <ErrorState error={start.error} compact />}
      <button type="button" className="btn" style={{ marginTop: 2 }} disabled={start.isPending} onClick={() => go()}>
        <Icon name="play" size={16} fill="#fff" /> {t(`Start · ${count} questions`, `শুরু করো · ${n(count)}টা প্রশ্ন`)}
      </button>

      <Sheet open={sheet === "level"} onClose={() => setSheet(null)} label={say("practice.level_prompt").title}>
        <div className="row between" style={{ alignItems: "flex-start" }}>
          <div className="col g4"><div className="h2">{say("practice.level_prompt").title}</div>{say("practice.level_prompt").body && <div className="cap">{say("practice.level_prompt").body}</div>}</div>
          <SheetClose onClose={() => setSheet(null)} />
        </div>
        <div style={{ display: "grid", placeItems: "center", margin: "-4px 0 -6px" }}><Art name={GAUGE_ART[level]} size={150} /></div>
        <div className="col g10" role="radiogroup" aria-label={t("Level", "লেভেল")}>
          {LEVELS.map((l) => {
            const on = level === l.id;
            return (
              <button key={l.id} type="button" role="radio" aria-checked={on} className={`lvl ${l.id.toLowerCase()}${on ? " on" : ""}`} onClick={() => setLevel(l.id)} style={{ width: "100%", textAlign: "left" }}>
                <LevelArt level={l.id} size={50} />
                <div className="grow col g4">
                  <div className="row g8"><div className="h3" style={{ fontSize: 17 }}>{t(...LEVEL_LABEL[l.id])}</div>
                    {me.data.practiceLevel === l.id && <span className="tag" style={{ background: "#fff", color: "var(--ink-2)" }}>{t("Last time", "আগেরবার এটা")}</span>}</div>
                  <div className="cap" style={{ color: "var(--ink-2)" }}>{t(l.en, l.bn)}</div>
                </div>
                <div className="col g4" style={{ alignItems: "flex-end" }}>
                  <span className="cap" style={{ fontWeight: 700, color: "var(--ink)" }}>+{n(l.xp)} XP</span>
                  <div className={`radio${on ? " on" : ""}`} style={on ? undefined : { background: "#fff", borderColor: "rgba(0,0,0,.15)" }} />
                </div>
              </button>
            );
          })}
        </div>
        <button type="button" className="btn" style={{ marginTop: 4 }} disabled={start.isPending} onClick={() => { setSheet(null); go(level); }}>
          <Icon name="play" size={16} fill="#fff" /> {t(`Start · ${LEVEL_LABEL[level][0]} · ${count} questions`, `শুরু করো · ${LEVEL_LABEL[level][1]} · ${n(count)}টা প্রশ্ন`)}
        </button>
      </Sheet>

      <Sheet open={sheet === "track"} onClose={() => setSheet(null)} label={t("Track", "ট্র্যাক")}>
        <div className="row between"><div className="h2">{t("Track", "ট্র্যাক")}</div><SheetClose onClose={() => setSheet(null)} /></div>
        <div className="col g10" role="radiogroup">
          {TRACKS.map((x) => (
            <button key={x} type="button" role="radio" aria-checked={track === x} className={`select${track === x ? " on" : ""}`} onClick={() => { setTrack(x); setSheet(null); }}>
              <div className="grow h3">{t(...TRACK_LABEL[x])}</div><div className={`radio${track === x ? " on" : ""}`} />
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={sheet === "count"} onClose={() => setSheet(null)} label={t("Questions", "প্রশ্ন")}>
        <div className="row between"><div className="h2">{t("How many questions?", "কয়টা প্রশ্ন?")}</div><SheetClose onClose={() => setSheet(null)} /></div>
        <div className="grid2" role="radiogroup">
          {COUNTS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={count === c} className={`select${count === c ? " on" : ""} col g4`} style={{ alignItems: "center" }} onClick={() => { setCount(c); setSheet(null); }}>
              <div className="h2">{n(c)}</div><div className="cap">{t(`~${Math.round(c * 0.6)} min`, `~${n(Math.round(c * 0.6))} মিনিট`)}</div>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="page"><Loading /></div>}><Setup /></Suspense>;
}
