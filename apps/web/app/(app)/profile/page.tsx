"use client";
/* 33 Profile — level, stats, 15-week activity heatmap, badges, certificates. Opened from the Home avatar. */
import Link from "next/link";
import { Art, Progress } from "@/components/art";
import { Icon } from "@/components/icon";
import { Avatar, ErrorState, Loading, Topbar, TrackTag } from "@/components/kit";
import { Stat } from "@/components/exam";
import { Medal, badgeColor, badgeIcon, levelTitle } from "@/components/profile";
import { fmtDay, useI18n } from "@/lib/i18n";
import { useMe, useProgress } from "@/lib/api/hooks";

export default function Profile() {
  const { t, n, bn } = useI18n();
  const me = useMe();
  const q = useProgress();
  const top = <Topbar title={t("Profile", "প্রোফাইল")} backHref="/home" right={<Link href="/settings" className="iconbtn" aria-label={t("Settings", "সেটিংস")}><Icon name="settings" size={20} /></Link>} />;
  if (q.isError || me.isError) return <div className="page">{top}<ErrorState error={q.error ?? me.error} retry={() => { q.refetch(); me.refetch(); }} /></div>;
  if (!q.data || !me.data) return <div className="page">{top}<Loading /></div>;
  const p = q.data;
  const u = me.data;
  const [ten, tbn] = levelTitle(p.xp.level);
  const inLevel = p.xp.xp - p.xp.levelStartXp;
  const span = Math.max(1, p.xp.nextLevelXp - p.xp.levelStartXp);
  const joined = new Date(p.memberSince);
  const joinedTxt = bn ? `${fmtDay(p.memberSince, true, true).split(" ").slice(1).join(" ")}-এ যোগ দিয়েছ` : `Joined ${joined.toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
  const heat = p.heatmap.slice(-105);

  return (
    <div className="page wide">
      {top}
      <div className="row g14">
        <Avatar name={u.name} size={68} />
        <div className="grow col g4">
          <div className="h2" translate="no">{u.name ?? u.email}</div>
          <div className="row g6"><TrackTag k={u.track} /><span className="cap">{joinedTxt}</span></div>
        </div>
      </div>

      <div className="grid-cards">
        <div className="col g12">
          <div className="card col g8">
            <div className="row between g8">
              <span className="h3">{t(`Level ${p.xp.level} · ${ten}`, `লেভেল ${n(p.xp.level)} · ${tbn}`)}</span>
              <span className="cap nowrap">{n(inLevel.toLocaleString("en-US"))} / {n(span.toLocaleString("en-US"))} XP</span>
            </div>
            <Progress pct={p.xp.progress * 100} className="accent" />
          </div>
          <div className="grid3" style={{ gap: 8 }}>
            <Stat v={<span className="row g4" style={{ justifyContent: "center" }}><Art name="flame" size={20} />{n(p.streak.current)}</span>} label={t("Day streak", "দিনের স্ট্রিক")} />
            <Stat v={n(p.totals.mastered)} label={t("Items mastered", "আয়ত্তে আছে")} color="var(--ok)" />
            <Stat v={n(p.totals.examsTaken)} label={t("Exams taken", "পরীক্ষা দিয়েছ")} />
          </div>
          <div className="card col g10">
            <div className="row between">
              <span className="over">{t("Activity · last 15 weeks", "অ্যাক্টিভিটি · গত ১৫ সপ্তাহ")}</span>
              <span className="cap">{t(`${p.totals.activeDays} active days`, `${n(p.totals.activeDays)} দিন সক্রিয়`)}</span>
            </div>
            <div className="heat" role="img" aria-label={t(`${p.totals.activeDays} active days in the last 15 weeks`, `গত ১৫ সপ্তাহে ${n(p.totals.activeDays)} দিন সক্রিয়`)}>
              {heat.map((d) => <i key={d.date} className={`l${Math.max(0, Math.min(4, d.intensity))}`} title={`${fmtDay(d.date, bn)} · ${n(d.questions)}`} />)}
            </div>
            <div className="row g4 cap" style={{ justifyContent: "flex-end", fontSize: 11.5 }}>
              {t("Less", "কম")}<span className="heat" style={{ display: "flex", gap: 3 }}>{[0, 1, 2, 3, 4].map((l) => <i key={l} className={`l${l}`} style={{ width: 11, height: 11, borderRadius: 3 }} />)}</span>{t("More", "বেশি")}
            </div>
          </div>
        </div>

        <div className="col g12">
          <Link href="/profile/badges" className="card col g10 cardlink">
            <div className="row between">
              <span className="over">{t(`Badges · ${p.badges.earned} / ${p.badges.total}`, `ব্যাজ · ${n(p.badges.earned)} / ${n(p.badges.total)}`)}</span>
              <span className="cap brand-t" style={{ fontWeight: 700 }}>{t("See all", "সব দেখো")}</span>
            </div>
            {p.badges.recent.length === 0 ? <div className="cap">{t("Your first badge is one practice away.", "একটা প্র্যাকটিস করলেই প্রথম ব্যাজ।")}</div> : (
              <div className="row" style={{ justifyContent: "space-around", alignItems: "flex-start" }}>
                {p.badges.recent.slice(0, 4).map((b) => (
                  <div key={b.id} className="col g4" style={{ alignItems: "center", width: 74 }}>
                    <Medal icon={badgeIcon(b)} color={badgeColor(b)} size={54} />
                    <span className="cap clamp2" style={{ fontSize: 11, textAlign: "center" }}>{t(b.nameEn, b.nameBn)}</span>
                  </div>
                ))}
              </div>
            )}
          </Link>
          <div className="list">
            <Link href="/certificates" className="li">
              <div className="sym orange"><Icon name="award" size={18} color="#fff" sw={2.2} /></div>
              <span className="grow" style={{ fontSize: 16 }}>{t("Certificates", "সার্টিফিকেট")}</span>
              <span className="cap" style={{ fontSize: 15 }}>{n(p.totals.certificates)}</span><Icon name="right" size={16} color="var(--ink-3)" />
            </Link>
            <Link href="/learn/items" className="li">
              <div className="sym brand"><Icon name="layers" size={18} color="#fff" sw={2.2} /></div>
              <span className="grow" style={{ fontSize: 16 }}>{t("Learning", "শিখছি")}</span>
              <span className="cap" style={{ fontSize: 15 }}>{n(p.totals.learning + p.totals.review)}</span><Icon name="right" size={16} color="var(--ink-3)" />
            </Link>
            <Link href="/exams" className="li">
              <div className="sym blue"><Icon name="chart" size={18} color="#fff" sw={2.2} /></div>
              <span className="grow" style={{ fontSize: 16 }}>{t("Accuracy", "নির্ভুলতা")}</span>
              <span className="cap" style={{ fontSize: 15 }}>{n(p.totals.accuracy)}%</span><Icon name="right" size={16} color="var(--ink-3)" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
