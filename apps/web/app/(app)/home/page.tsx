"use client";
/* 09 Home — streak, daily goal, active mission, idiom of the day. */
import Link from "next/link";
import { Art, Ring } from "@/components/art";
import { Icon } from "@/components/icon";
import { Avatar, DayDots, ErrorState, Loading, TrackTag } from "@/components/kit";
import { SpeakBtn, bnCls } from "@/components/learn";
import { useI18n } from "@/lib/i18n";
import { useHome } from "@/lib/api/hooks";

export default function Home() {
  const { t, n, say } = useI18n();
  const q = useHome();
  if (q.isError) return <div className="page"><ErrorState error={q.error} retry={() => q.refetch()} /></div>;
  if (!q.data) return <div className="page wide" style={{ paddingTop: 70 }}><Loading /></div>;
  const h = q.data;
  const g = h.goal;
  const um = h.activeMission;
  const d = h.dailyItem;
  const goalLine = g.done ? say("home.goal_done").title : h.streak.atRisk ? say("streak.at_risk", { n: h.streak.current }).title : say("home.goal_left", { n: g.remaining, streak: Math.max(h.streak.current, 1) }).title;
  const greet = say("home.greet").title.replace(/,$/, "");
  return (
    <div className="page wide">
      <header className="topbar" style={{ padding: "0 4px", height: 60 }}>
        <Link href="/profile" aria-label={t("Profile", "প্রোফাইল")}><Avatar name={h.user.firstName ?? h.user.name} /></Link>
        <div className="grow"><div className="cap">{greet}</div><div className="h3">{h.user.firstName ?? h.user.name}</div></div>
        <Link href="/profile" className="pill fire" style={{ background: "#fff", boxShadow: "var(--shadow)" }} aria-label={t(`${h.streak.current}-day streak`, `${n(h.streak.current)} দিনের স্ট্রিক`)}>
          <Art name="flame" size={20} /> {n(h.streak.current)}
        </Link>
        <Link href="/profile/badges" className="iconbtn" aria-label={t("Notifications", "নোটিফিকেশন")} style={{ position: "relative" }}>
          <Art name="bell" size={20} />
          {h.unreadBadges > 0 && <i className="dot" style={{ position: "absolute", top: 8, right: 9, background: "var(--bad)" }} />}
        </Link>
      </header>

      <div className="grid-cards">
        <section className="card row g16" aria-label={t("Today’s goal", "আজকের লক্ষ্য")}>
          <Ring pct={(g.answered / Math.max(1, g.target)) * 100} size={76}>
            <div style={{ fontSize: 18 }}>{n(Math.min(g.answered, g.target))}<span className="muted" style={{ fontSize: 13 }}>/{n(g.target)}</span></div>
          </Ring>
          <div className="grow col g4">
            <div className="h3">{t("Today’s goal", "আজকের লক্ষ্য")}</div>
            <div className="cap">{goalLine}</div>
            <div className="row g8 wrap" style={{ marginTop: 6 }}>
              <Link href="/practice?start=1" className="btn sm">{t("Continue", "চালিয়ে যাও")}</Link>
              <Link href="/practice?mode=REVIEW&start=1" className="cap"><b style={{ color: "var(--ink)" }}>{n(h.dueCount)}</b> {t("due for review", "রিভিউ বাকি")}</Link>
            </div>
          </div>
        </section>

        {um ? (
          <Link href="/missions/today" className="hero cardlink" style={{ display: "block" }}>
            <div className="deco" />
            <div className="row between"><span className="tag glass">{t(`MISSION · DAY ${um.currentDay} / ${um.mission.durationDays}`, `মিশন · দিন ${n(um.currentDay)} / ${n(um.mission.durationDays)}`)}</span><Icon name="right" size={20} color="#fff" /></div>
            <div className="h2" style={{ margin: "10px 0 12px" }}>{t(um.mission.titleEn, um.mission.titleBn)}</div>
            {um.days.length <= 10 ? <DayDots days={um.days} glass /> : (
              <div className="progress glass"><i style={{ width: `${(um.daysCompleted / um.mission.durationDays) * 100}%` }} /></div>
            )}
            <div className="row between" style={{ marginTop: 14 }}>
              <span style={{ fontSize: 13, opacity: 0.85 }}>
                {um.today ? t(`${um.today.tasksDone} of ${um.today.tasksTotal} tasks done today`, `আজ ${n(um.today.tasksTotal)}টার মধ্যে ${n(um.today.tasksDone)}টা কাজ শেষ`) : t("Next day unlocks at midnight", "পরের দিন খুলবে রাত ১২টায়")}
              </span>
              <span className="btn sm white">{t("Open", "খোলো")}</span>
            </div>
          </Link>
        ) : (
          <Link href="/missions" className="hero purple cardlink" style={{ display: "block" }}>
            <div className="deco" />
            <div className="h2">{say("empty.missions").title}</div>
            <div style={{ fontSize: 13, opacity: 0.9, marginTop: 4 }}>{say("empty.missions").body}</div>
            <span className="btn sm white" style={{ marginTop: 12, color: "var(--mix)" }}>{t("See missions", "মিশন দেখো")}</span>
          </Link>
        )}

        {d && (
          <Link href={`/learn/${d.slug}`} className="card sky col g8 cardlink" aria-label={t("Idiom of the day", "আজকের ইডিয়ম")}>
            <div className="row between">
              <span className="row g6" style={{ fontSize: 13, fontWeight: 600, color: "var(--en)" }}><Art name="sparkle" size={18} /> {t("Idiom of the day", "আজকের ইডিয়ম")}</span>
              <TrackTag k={d.lang} />
            </div>
            <div className="row between"><div className={`h2${bnCls(d.text)}`}>{d.text}</div><SpeakBtn text={d.text} lang={d.lang} tint="var(--en)" /></div>
            <div className={`body${bnCls(d.meaningBn)}`}>{d.lang === "EN" ? d.meaningBn : d.meaningEn}</div>
            {d.equivalent && (
              <div className="row g6 cap"><Icon name="swap" size={14} /> {d.lang === "EN" ? t("Bangla equivalent:", "বাংলায় একই রকম:") : t("English equivalent:", "ইংলিশে একই রকম:")}
                <b className={bnCls(d.equivalent.text)} style={{ color: d.equivalent.lang === "BN" ? "var(--bn)" : "var(--en)" }}>{d.equivalent.text}</b></div>
            )}
          </Link>
        )}

        {h.suggestedExam && (
          <Link href={`/exams/${h.suggestedExam.slug}`} className="card row g12 cardlink">
            <div className="sym lg indigo"><Icon name="clipboard" size={26} color="#fff" sw={2.2} /></div>
            <div className="grow col g4"><div className="over">{t("Suggested exam", "তোমার জন্য পরীক্ষা")}</div>
              <div className="h3">{t(h.suggestedExam.titleEn, h.suggestedExam.titleBn)}</div>
              <div className="cap">{t(`${h.suggestedExam.questionCount} Qs · ${h.suggestedExam.durationMin} min · free`, `${n(h.suggestedExam.questionCount)}টা প্রশ্ন · ${n(h.suggestedExam.durationMin)} মিনিট · ফ্রি`)}</div></div>
            <Icon name="right" size={18} color="#C4C4C7" />
          </Link>
        )}
      </div>
    </div>
  );
}
