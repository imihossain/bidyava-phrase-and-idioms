"use client";
/* 28 Missions — active mission on top; browse 7 / 15-day missions. */
import Link from "next/link";
import { useState } from "react";
import { Progress } from "@/components/art";
import { Icon } from "@/components/icon";
import { Empty, ErrorState, Seg, Skel, Topbar } from "@/components/kit";
import { MissionCard } from "@/components/mission";
import { bnCls } from "@/components/learn";
import { useI18n } from "@/lib/i18n";
import { useActiveMissions, useMissions } from "@/lib/api/hooks";

type F = "ALL" | "SHORT" | "LONG";

export default function Missions() {
  const { t, n, say } = useI18n();
  const [f, setF] = useState<F>("ALL");
  const active = useActiveMissions();
  const q = useMissions();
  const runs = active.data?.items ?? [];
  const items = (q.data?.items ?? []).filter((m) => f === "ALL" || (f === "SHORT" ? m.durationDays <= 7 : m.durationDays > 7));
  return (
    <div className="page wide">
      <Topbar big back={false} title={t("Missions", "মিশন")}
        right={<Link href="/certificates" className="iconbtn" aria-label={t("Certificates", "সার্টিফিকেট")}><Icon name="award" size={20} /></Link>} />
      {runs.map((um) => {
        const pct = Math.round((um.daysCompleted / um.mission.durationDays) * 100);
        const title = t(um.mission.titleEn, um.mission.titleBn);
        return (
          <Link key={um.id} href={`/missions/today?id=${um.id}`} className="hero cardlink" style={{ display: "block" }}>
            <div className="deco" />
            <div className="row between">
              <span className="tag glass">{t(`ACTIVE · DAY ${um.currentDay} / ${um.mission.durationDays}`, `চলছে · দিন ${n(um.currentDay)} / ${n(um.mission.durationDays)}`)}</span>
              <span style={{ fontSize: 12, opacity: 0.85 }}>{n(pct)}%</span>
            </div>
            <div className={`h2${bnCls(title)}`} style={{ margin: "10px 0" }}>{title}</div>
            <Progress pct={pct} className="glass" />
            <div className="row between" style={{ marginTop: 14 }}>
              <span style={{ fontSize: 13, opacity: 0.85 }}>
                {um.today ? t(`Today: ${um.today.tasksDone} of ${um.today.tasksTotal} tasks`, `আজ: ${n(um.today.tasksTotal)}টার মধ্যে ${n(um.today.tasksDone)}টা কাজ`) : t("Today’s tasks are done", "আজকের কাজ শেষ")}
              </span>
              <span className="btn sm white" style={{ width: "auto" }}>{t("Continue", "চালিয়ে যাও")}</span>
            </div>
          </Link>
        );
      })}
      <Seg value={f} onChange={setF} label={t("Length", "সময়কাল")} options={[
        { id: "ALL", label: t("All", "সব") }, { id: "SHORT", label: t("7 days", "৭ দিন") }, { id: "LONG", label: t("14+ days", "১৪+ দিন") },
      ]} />
      {q.isError ? <ErrorState error={q.error} retry={() => q.refetch()} /> : !q.data ? (
        <div className="grid-cards"><Skel h={96} /><Skel h={96} /><Skel h={96} /></div>
      ) : items.length === 0 ? (
        <Empty icon="flag" title={f === "ALL" ? say("empty.missions").title : t("No missions of this length yet", "এই সময়ের মিশন এখনো নেই")} body={f === "ALL" ? say("empty.missions").body : undefined} />
      ) : (
        <div className="grid-cards">{items.map((m) => <MissionCard key={m.id} m={m} />)}</div>
      )}
    </div>
  );
}
