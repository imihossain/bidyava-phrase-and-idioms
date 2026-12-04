"use client";
/* 30 Mission — today (day strip, tasks, items; next day unlocks at midnight) and 31 Day complete (?done=1). */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import type { MissionTodayResponse, UserMissionSummary, UserTask } from "@phrase/shared/api";
import { Art, Ring } from "@/components/art";
import { Icon, Sym } from "@/components/icon";
import { BackBtn, Empty, ErrorState, Loading, Sheet, SheetClose, Tg, Toggle, Topbar, useToast } from "@/components/kit";
import { Stat } from "@/components/exam";
import { taskHref, taskLook } from "@/components/mission";
import { bnCls } from "@/components/learn";
import { useI18n } from "@/lib/i18n";
import { fmtTime, usePrefs } from "@/lib/prefs";
import { useAbandonMission, useActiveMissions, useMission, useMissionToday, useProgress, useRestartMission } from "@/lib/api/hooks";

const weekday = (day: string, bn: boolean, long = false) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(bn ? "bn-BD" : "en-US", { weekday: long ? "long" : "short" });

function TaskRow({ task }: { task: UserTask }) {
  const { t, n } = useI18n();
  const look = taskLook(task.type);
  const title = t(task.titleEn, task.titleBn);
  const sub = task.completed
    ? t(`${task.progress} / ${task.targetCount} done`, `${n(task.progress)} / ${n(task.targetCount)} শেষ`)
    : task.type === "EXAM" ? t("Pass the exam to complete", "পাস করলে কাজটা শেষ হবে")
    : task.type === "QUIZ" || task.type === "PRACTICE" ? t(`${task.progress} / ${task.targetCount} correct answers`, `${n(task.progress)} / ${n(task.targetCount)}টা ঠিক উত্তর`)
    : t(`${task.progress} / ${task.targetCount} done`, `${n(task.progress)} / ${n(task.targetCount)} শেষ`);
  return (
    <div className="li">
      {task.completed
        ? <div className="check on" style={{ width: 26, height: 26, borderRadius: "50%", flexShrink: 0 }} aria-label={t("Done", "শেষ")}><Icon name="check" size={14} color="#fff" sw={3} /></div>
        : <div className="radio" style={{ width: 26, height: 26, flexShrink: 0 }} aria-hidden />}
      <Sym name={look.icon} color={task.completed ? "gray" : look.color} size={36} />
      <div className="grow" style={{ minWidth: 0 }}>
        <div className={`h3${bnCls(title)}`} style={{ fontSize: 15, ...(task.completed ? { textDecoration: "line-through", color: "var(--ink-3)" } : {}) }}>{title}</div>
        <div className="cap">{sub}</div>
      </div>
      {!task.completed && <Link href={taskHref(task)} className="btn sm" style={{ width: "auto" }}>{task.progress > 0 ? t("Continue", "চালাও") : t("Start", "শুরু")}</Link>}
    </div>
  );
}

function Strip({ um }: { um: UserMissionSummary }) {
  const { n, bn, t } = useI18n();
  const cur = um.today?.dayNumber ?? um.currentDay;
  const len = um.days.length;
  const start = Math.max(0, Math.min(len - 7, cur - 4));
  const days = um.days.slice(start, start + 7);
  return (
    <div className="card row between" style={{ padding: "14px 12px" }} role="list" aria-label={t("Days", "দিনগুলো")}>
      {days.map((d) => {
        const done = d.status === "COMPLETED";
        const now = d.dayNumber === cur && !done;
        const locked = d.status === "LOCKED";
        const missed = d.status === "MISSED" && !now;
        return (
          <div key={d.dayNumber} role="listitem" className="col g4" style={{ alignItems: "center" }} aria-label={t(`Day ${d.dayNumber}: ${d.status.toLowerCase()}`, `দিন ${n(d.dayNumber)}`)}>
            <span className="cap" style={{ fontSize: 11 }}>{len > 7 ? t(`D${d.dayNumber}`, `দি${n(d.dayNumber)}`) : weekday(d.unlocksOn, bn)}</span>
            <div className={`daydot${done ? " done" : now ? " now" : ""}`} style={missed ? { background: "var(--bad-50, #FDECEC)", color: "var(--bad)" } : undefined}>
              {done ? <Icon name="check" size={16} color="#fff" sw={3} /> : locked ? <Icon name="lock" size={14} /> : missed ? <Icon name="x" size={14} sw={3} /> : n(d.dayNumber)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Today({ data, onMore }: { data: MissionTodayResponse; onMore: () => void }) {
  const { t, n, say, bn } = useI18n();
  const um = data.userMission;
  const day = data.day;
  const mTitle = t(um.mission.titleEn, um.mission.titleBn);
  const next = um.nextUnlock;
  const chips = data.items.slice(0, 5);
  const more = data.items.length - chips.length;
  const todayDay = day ? um.days.find((d) => d.dayNumber === day.dayNumber) : undefined;
  const allDone = !day && um.status === "ACTIVE";
  return (
    <>
      <Topbar title={<span className={bnCls(mTitle)}>{mTitle}</span>} backHref="/missions"
        right={<button type="button" className="iconbtn" aria-label={t("More", "আরও")} onClick={onMore}><Icon name="more" size={18} /></button>} />
      {um.status === "FAILED" && (
        <div className="card rose col g8">
          <div className="h3">{say("mission.failed").title}</div><div className="cap">{say("mission.failed").body}</div>
        </div>
      )}
      {um.missedDays > 0 && um.status === "ACTIVE" && (
        <div className="card peach row g10">
          <Sym name="heart" color="orange" />
          <div className="grow"><div className="h3" style={{ fontSize: 15 }}>{say("mission.grace_used", { left: um.graceLeft }).title}</div>
            <div className="cap">{say("mission.grace_used", { left: um.graceLeft }).body}</div></div>
        </div>
      )}
      <Strip um={um} />
      {day ? (
        <>
          <div className="row between">
            <div>
              <div className="over">{t(`Day ${day.dayNumber}`, `দিন ${n(day.dayNumber)}`)}{todayDay && ` · ${weekday(todayDay.unlocksOn, bn, true)}`}{day.isCatchUp && ` · ${t("catch-up", "বাকি দিন")}`}</div>
              <div className={`h2${bnCls(t(day.titleEn, day.titleBn))}`}>{t(day.titleEn, day.titleBn)}</div>
            </div>
            <Ring pct={(day.tasksDone / Math.max(1, day.tasksTotal)) * 100} size={58}><div style={{ fontSize: 14 }}>{n(`${day.tasksDone}/${day.tasksTotal}`)}</div></Ring>
          </div>
          <div className="list">{day.tasks.map((x) => <TaskRow key={x.id} task={x} />)}</div>
        </>
      ) : allDone ? (
        <div className="card mint row g12">
          <Sym name="check" color="brand" size={48} />
          <div className="grow"><div className="h3">{t("Today’s tasks are done", "আজকের কাজ শেষ")}</div>
            <div className="cap">{t(`+${data.dayXp} XP earned. See you tomorrow!`, `+${n(data.dayXp)} XP পেয়েছ। কাল দেখা হবে!`)}</div></div>
        </div>
      ) : null}
      {chips.length > 0 && (
        <>
          <div className="over">{t("Today’s idioms", "আজকের ইডিয়ম")}</div>
          <div className="row wrap g8">
            {chips.map((it) => <Link key={it.id} href={`/learn/${it.slug}`} className={`chip${it.lang === "BN" ? " bn" : ""}`}>{it.text}</Link>)}
            {more > 0 && <span className="chip">+{n(more)}</span>}
          </div>
        </>
      )}
      {next && (
        <div className="card lav row g10">
          <Sym name="lock" color="purple" />
          <span className="cap" style={{ color: "#5B2C83" }}>
            {t(`Day ${next.dayNumber} unlocks ${new Date(next.unlocksAt).toDateString() === new Date(Date.now() + 864e5).toDateString() ? "tomorrow" : new Date(next.unlocksAt).toLocaleDateString("en-US", { weekday: "long" })} at 12:00 AM`,
              `দিন ${n(next.dayNumber)} খুলবে ${new Date(next.unlocksAt).toDateString() === new Date(Date.now() + 864e5).toDateString() ? "কাল" : new Date(next.unlocksAt).toLocaleDateString("bn-BD", { weekday: "long" })} রাত ১২টায়`)}
          </span>
        </div>
      )}
      {um.status === "COMPLETED" && um.certificateId && (
        <Link href={`/missions/complete?cert=${um.certificateId}`} className="btn">{t("See your certificate", "সার্টিফিকেট দেখো")}</Link>
      )}
    </>
  );
}

function DayDone({ data }: { data: MissionTodayResponse }) {
  const { t, n, say } = useI18n();
  const router = useRouter();
  const progress = useProgress();
  const [prefs, setPref] = usePrefs();
  const um = data.userMission;
  const mission = useMission(um.mission.slug);
  const last = [...um.days].filter((d) => d.status === "COMPLETED").sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))[0];
  const dayNo = last?.dayNumber ?? Math.max(1, um.daysCompleted);
  const nextNo = um.nextUnlock?.dayNumber ?? (um.today ? um.today.dayNumber : dayNo + 1);
  const nextDay = um.days.find((d) => d.dayNumber === nextNo);
  const nextTasks = mission.data?.days.find((d) => d.dayNumber === nextNo)?.tasks ?? [];
  const left = um.mission.durationDays - um.daysCompleted;
  const msg = say("mission.day_done", { day: dayNo, next: nextNo });
  const mTitle = t(um.mission.titleEn, um.mission.titleBn);
  const back = `/missions/today?id=${um.id}`;
  return (
    <>
      <div className="topbar"><BackBtn icon="x" flat href={back} /></div>
      <div className="col g10 center" style={{ alignItems: "center", marginTop: 8 }}>
        <div style={{ width: 128, height: 128, borderRadius: "50%", background: "var(--c-peach)", display: "grid", placeItems: "center", boxShadow: "0 0 0 12px #FFF6EE" }}><Art name="flame" size={84} /></div>
        <h1 className="h1">{msg.title}</h1>
        <div className="body">{left > 0
          ? <>{t(`${left} ${left === 1 ? "day" : "days"} left in `, `${n(left)} দিন বাকি — `)}<b className={bnCls(mTitle)} style={{ color: "var(--ink)" }}>{mTitle}</b></>
          : <b style={{ color: "var(--ink)" }}>{mTitle}</b>}</div>
      </div>
      <div className="row g8">
        <Stat v={`+${n(data.dayXp)}`} label="XP" color="var(--accent-700)" />
        <Stat v={n(progress.data?.streak.current ?? 0)} label={t("day streak", "দিনের স্ট্রিক")} color="var(--bad)" />
        <Stat v={n(progress.data?.totals.itemsSeen ?? 0)} label={t("items learned", "আইটেম শেখা")} color="var(--ok)" />
      </div>
      {nextDay && left > 0 && (
        <div className="card col g10">
          <div className="row between"><span className="over">{t(`Tomorrow · Day ${nextNo}`, `কাল · দিন ${n(nextNo)}`)}</span>
            {nextDay.status === "LOCKED" ? <Tg cls="gray">{t("unlocks 12:00 AM", "খুলবে রাত ১২টায়")}</Tg> : <Tg cls="ok">{t("open now", "এখনই খোলা")}</Tg>}</div>
          <div className={`h3${bnCls(t(nextDay.titleEn, nextDay.titleBn))}`}>{t(nextDay.titleEn, nextDay.titleBn)}</div>
          {nextTasks.length > 0 && <div className="cap">{nextTasks.map((x) => t(x.titleEn, x.titleBn)).join(" · ")}</div>}
        </div>
      )}
      {msg.body && left > 0 && <div className="cap center">{msg.body}</div>}
      <div className="card row g12">
        <div className="sym" style={{ background: "var(--c-peach)" }}><Art name="bell" size={20} /></div>
        <div className="grow"><div className="h3" style={{ fontSize: 15 }}>{t("Daily reminder", "প্রতিদিনের রিমাইন্ডার")}</div>
          <div className="cap">{t(`${fmtTime(prefs.reminderTime)} every day`, `প্রতিদিন ${n(fmtTime(prefs.reminderTime))}`)}</div></div>
        <Toggle on={prefs.reminder} onChange={(v) => setPref("reminder", v)} label={t("Daily reminder", "প্রতিদিনের রিমাইন্ডার")} />
      </div>
      <div className="bottom dock">
        <button type="button" className="btn" onClick={() => router.replace(back)}>{t("Back to mission", "মিশনে ফিরে যাও")}</button>
      </div>
    </>
  );
}

function Page() {
  const { t, say } = useI18n();
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const active = useActiveMissions();
  const id = sp.get("id") ?? active.data?.items[0]?.id;
  const q = useMissionToday(id);
  const abandon = useAbandonMission();
  const restart = useRestartMission();
  const [more, setMore] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  if (active.isError || q.isError) return <div className="page"><Topbar title={t("Mission", "মিশন")} backHref="/missions" /><ErrorState error={active.error ?? q.error} retry={() => { active.refetch(); q.refetch(); }} /></div>;
  if (active.data && !id) {
    const e = say("empty.missions");
    return (
      <div className="page"><Topbar big back={false} title={t("Today", "আজ")} />
        <Empty icon="flag" title={e.title} body={e.body} action={<Link href="/missions" className="btn" style={{ width: "auto" }}>{t("See missions", "মিশন দেখো")}</Link>} />
      </div>
    );
  }
  if (!q.data) return <div className="page"><Topbar title={t("Mission", "মিশন")} backHref="/missions" /><Loading /></div>;
  const um = q.data.userMission;

  if (sp.get("done") === "1") return <div className="page"><DayDone data={q.data} /></div>;

  return (
    <div className="page">
      <Today data={q.data} onMore={() => setMore(true)} />
      <Sheet open={more} onClose={() => { setMore(false); setConfirmLeave(false); }} label={t("Mission options", "মিশনের অপশন")}>
        <div className="row between"><div className="h2">{confirmLeave ? t("Leave this mission?", "মিশন ছেড়ে দেবে?") : t("Mission options", "মিশনের অপশন")}</div><SheetClose onClose={() => { setMore(false); setConfirmLeave(false); }} /></div>
        {confirmLeave ? (
          <>
            <div className="body">{t("Your XP and learned items stay. You can join again any time.", "তোমার XP আর শেখা আইটেম থাকবে। যেকোনো সময় আবার যোগ দিতে পারবে।")}</div>
            <button type="button" className="btn" style={{ background: "var(--bad)" }} disabled={abandon.isPending}
              onClick={() => abandon.mutate(um.id, { onSuccess: () => { setMore(false); router.replace("/missions"); } })}>{t("Leave mission", "মিশন ছেড়ে দাও")}</button>
            <button type="button" className="btn sec" onClick={() => setConfirmLeave(false)}>{t("Keep going", "চালিয়ে যাই")}</button>
          </>
        ) : (
          <div className="list">
            <Link href={`/missions/${um.mission.slug}`} className="li"><Icon name="info" size={20} /><span className="grow h3" style={{ fontSize: 15 }}>{t("Mission details", "মিশনের বিস্তারিত")}</span><Icon name="right" size={16} color="var(--ink-3)" /></Link>
            <button type="button" className="li" disabled={restart.isPending}
              onClick={() => restart.mutate(um.id, { onSuccess: (r) => { setMore(false); toast({ title: say("mission.joined").title, icon: "flag" }); router.replace(`/missions/today?id=${r.id}`); } })}>
              <Icon name="rotate" size={20} /><span className="grow h3" style={{ fontSize: 15, textAlign: "left" }}>{t("Restart from Day 1", "দিন ১ থেকে আবার শুরু")}</span></button>
            <button type="button" className="li" onClick={() => setConfirmLeave(true)}>
              <Icon name="logout" size={20} color="var(--bad)" /><span className="grow h3" style={{ fontSize: 15, textAlign: "left", color: "var(--bad)" }}>{t("Leave mission", "মিশন ছেড়ে দাও")}</span></button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

export default function MissionTodayPage() {
  return <Suspense fallback={<div className="page"><Loading /></div>}><Page /></Suspense>;
}
