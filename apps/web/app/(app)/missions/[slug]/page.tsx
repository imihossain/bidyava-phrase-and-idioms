"use client";
/* 29 Mission detail — rewards, day plan, grace-day rule, join. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { Icon, Sym } from "@/components/icon";
import { ErrorState, Loading, Tg, Topbar, useToast } from "@/components/kit";
import { Kv } from "@/components/exam";
import { TRACK_LOOK, kfmt } from "@/components/mission";
import { bnCls } from "@/components/learn";
import { useI18n } from "@/lib/i18n";
import { useJoinMission, useMission } from "@/lib/api/hooks";

const MIN_PER_TASK = 4;

export default function MissionDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { t, n, say, bn } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const q = useMission(slug);
  const join = useJoinMission();
  const [all, setAll] = useState(false);
  const m = q.data;

  const share = async () => {
    if (!m) return;
    const url = `${location.origin}/missions/${m.slug}`;
    try { if (navigator.share) await navigator.share({ title: m.titleEn, url }); else { await navigator.clipboard.writeText(url); toast({ title: t("Link copied", "লিংক কপি হয়েছে"), icon: "check" }); } } catch { /* cancelled */ }
  };
  const top = <Topbar backHref="/missions" right={<button type="button" className="iconbtn" aria-label={t("Share", "শেয়ার")} onClick={share}><Icon name="share" size={18} /></button>} />;
  if (q.isError) return <div className="page">{top}<ErrorState error={q.error} retry={() => q.refetch()} /></div>;
  if (!m) return <div className="page">{top}<Loading /></div>;

  const look = TRACK_LOOK[m.track];
  const title = t(m.titleEn, m.titleBn);
  const other = bn ? m.titleEn : m.titleBn;
  const perDay = Math.round(m.days.reduce((s, d) => s + d.tasks.length, 0) / Math.max(1, m.days.length)) * MIN_PER_TASK;
  const days = all ? m.days : m.days.slice(0, 7);
  const run = m.myRun;
  const active = run?.status === "ACTIVE";

  const onJoin = () => join.mutate(m.id, {
    onSuccess: (um) => {
      const s = say("mission.joined");
      toast({ title: s.title, body: s.body, icon: "flag" });
      router.push(`/missions/today?id=${um.id}`);
    },
  });

  return (
    <div className="page">
      {top}
      <section className="hero" style={{ padding: 20 }}>
        <div className="deco" />
        <div className="sym xl" style={{ background: "rgba(255,255,255,.2)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.25)" }}><Icon name={look.icon} size={32} color="#fff" sw={2.2} /></div>
        <h1 className={`h1${bnCls(title)}`} style={{ margin: "6px 0 4px", position: "relative" }}>{title}</h1>
        <div style={{ fontSize: 13, opacity: 0.85, position: "relative" }}>
          <span className={bnCls(other)}>{other}</span> · {t(`${kfmt(m.joinedCount)} joined · ${m.completionRate}% finish`, `${n(kfmt(m.joinedCount))} জন · ${n(m.completionRate)}% শেষ করেছে`)}
        </div>
      </section>
      {(m.descriptionEn || m.descriptionBn) && <p className={`body${bnCls(t(m.descriptionEn ?? "", m.descriptionBn ?? ""))}`}>{t(m.descriptionEn ?? m.descriptionBn ?? "", m.descriptionBn ?? m.descriptionEn ?? "")}</p>}
      <div className="grid3">
        <Kv icon="calendar" label={t("Length", "সময়কাল")} value={t(`${m.durationDays} days`, `${n(m.durationDays)} দিন`)} />
        <Kv icon="clock" label={t("Per day", "প্রতিদিন")} value={t(`~${perDay} min`, `~${n(perDay)} মিনিট`)} />
        <Kv icon="layers" label={t("Items", "আইটেম")} value={n(m.itemCount)} />
      </div>
      <div className="card col g10">
        <div className="over">{t("Rewards", "পুরস্কার")}</div>
        {m.badge && (
          <div className="row g10"><Sym name="award" color="orange" />
            <span className="body grow" style={{ color: "var(--ink)" }}>{t(`“${m.badge.nameEn}” badge`, `“${m.badge.nameBn}” ব্যাজ`)}</span></div>
        )}
        <div className="row g10"><Sym name="file" color="blue" />
          <span className="body grow" style={{ color: "var(--ink)" }}>{t("Shareable certificate", "শেয়ার করার মতো সার্টিফিকেট")}</span><Tg cls="warn">+{n(m.xpReward)} XP</Tg></div>
      </div>
      <div className="col g8">
        <div className="over">{t("Day plan", "দিনের পরিকল্পনা")}</div>
        <div className="list">
          {days.map((d) => {
            const dt = t(d.titleEn, d.titleBn);
            return (
              <div key={d.dayNumber} className="li">
                <span className="tag gray" style={{ width: 46, justifyContent: "center" }}>{t(`D${d.dayNumber}`, `দি${n(d.dayNumber)}`)}</span>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className={`h3${bnCls(dt)}`} style={{ fontSize: 14 }}>{dt}</div>
                  <div className="cap clamp1">{d.tasks.map((x) => t(x.titleEn, x.titleBn)).join(" · ")}</div>
                </div>
                {d.tasks.some((x) => x.type === "EXAM") && <Icon name="clipboard" size={16} color="var(--mix)" />}
              </div>
            );
          })}
        </div>
        {m.days.length > 7 && (
          <button type="button" className="btn ghost sm" onClick={() => setAll((v) => !v)}>
            {all ? t("Show less", "কম দেখাও") : t(`Show all ${m.days.length} days`, `সব ${n(m.days.length)} দিন দেখাও`)}
          </button>
        )}
      </div>
      <div className="row g8 cap" style={{ alignItems: "flex-start" }}>
        <Icon name="help" size={16} />
        <span>{bn
          ? <>একদিন বাদ পড়লে? তুমি পাবে <b style={{ color: "var(--ink)" }}>{n(m.graceDays)}টা গ্রেস দিন</b>। এর বেশি হলে মিশন আবার শুরু করতে হবে।</>
          : <>Miss a day? You get <b style={{ color: "var(--ink)" }}>{m.graceDays} grace {m.graceDays === 1 ? "day" : "days"}</b>. After that the mission resets.</>}</span>
      </div>
      <div className="bottom dock">
        {active ? (
          <Link href={`/missions/today?id=${run!.userMissionId}`} className="btn">{t(`Continue · Day ${run!.currentDay}`, `চালিয়ে যাও · দিন ${n(run!.currentDay)}`)}</Link>
        ) : (
          <button type="button" className="btn" onClick={onJoin} disabled={join.isPending}>
            {join.isPending ? t("Joining…", "যোগ দেওয়া হচ্ছে…") : run?.status === "COMPLETED" ? t("Do it again — free", "আবার করো — ফ্রি") : t("Join mission — free", "মিশনে যোগ দাও — ফ্রি")}
          </button>
        )}
        {join.isError && <div className="cap center" style={{ color: "var(--bad)" }}>{say("error.server").title}</div>}
      </div>
    </div>
  );
}
