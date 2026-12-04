"use client";
/* 34 Badges — earned vs locked; tap a badge for its criteria. */
import { useState } from "react";
import type { BadgeItem } from "@phrase/shared/api";
import { Progress } from "@/components/art";
import { Icon } from "@/components/icon";
import { ErrorState, Loading, Seg, Sheet, SheetClose, Topbar } from "@/components/kit";
import { Medal, badgeColor, badgeIcon } from "@/components/profile";
import { fmtDay, useI18n } from "@/lib/i18n";
import { useBadges } from "@/lib/api/hooks";

type F = "ALL" | "EARNED" | "LOCKED";

export default function Badges() {
  const { t, n, bn } = useI18n();
  const q = useBadges();
  const [f, setF] = useState<F>("ALL");
  const [open, setOpen] = useState<BadgeItem | null>(null);
  const top = <Topbar title={t("Badges", "ব্যাজ")} backHref="/profile" />;
  if (q.isError) return <div className="page">{top}<ErrorState error={q.error} retry={() => q.refetch()} /></div>;
  if (!q.data) return <div className="page">{top}<Loading /></div>;
  const { items, earned, total } = q.data;
  const next = items.find((b) => !b.earned);
  const list = items.filter((b) => (f === "ALL" ? true : f === "EARNED" ? b.earned : !b.earned));

  return (
    <div className="page wide">
      {top}
      <div className="card peach row g14">
        <Medal icon="award" color="orange" size={58} />
        <div className="grow col g6">
          <div className="h3">{t(`${earned} of ${total} earned`, `${n(total)}টার মধ্যে ${n(earned)}টা পেয়েছ`)}</div>
          <Progress pct={(earned / Math.max(1, total)) * 100} className="accent" />
          {next && <div className="cap">{t("Next: ", "এরপর: ")}<b style={{ color: "var(--ink)" }}>{t(next.nameEn, next.nameBn)}</b>{(bn ? next.descriptionBn : next.descriptionEn) ? ` — ${bn ? next.descriptionBn : next.descriptionEn}` : ""}</div>}
        </div>
      </div>
      <Seg<F> value={f} onChange={setF} label={t("Filter", "ফিল্টার")}
        options={[{ id: "ALL", label: t("All", "সব") }, { id: "EARNED", label: t("Earned", "পেয়েছি") }, { id: "LOCKED", label: t("Locked", "বাকি") }]} />
      <div className="badge-grid">
        {list.map((b) => (
          <button key={b.id} type="button" className="card col g6" onClick={() => setOpen(b)}
            style={{ padding: "14px 6px", alignItems: "center", cursor: "pointer", ...(b.earned ? {} : { boxShadow: "none", background: "var(--surface-2)" }) }}>
            <Medal icon={badgeIcon(b)} color={badgeColor(b)} size={54} locked={!b.earned} />
            <span className="cap" style={{ fontSize: 12, textAlign: "center", fontWeight: 700, color: b.earned ? "var(--ink)" : "var(--ink-3)" }}>{t(b.nameEn, b.nameBn)}</span>
            {!b.earned && <Icon name="lock" size={12} color="var(--ink-3)" />}
          </button>
        ))}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} label={open ? t(open.nameEn, open.nameBn) : ""}>
        {open && (
          <>
            <div className="row" style={{ justifyContent: "flex-end" }}><SheetClose onClose={() => setOpen(null)} /></div>
            <div className="col g10" style={{ alignItems: "center", textAlign: "center" }}>
              <Medal icon={badgeIcon(open)} color={badgeColor(open)} size={96} locked={!open.earned} />
              <div className="h2">{t(open.nameEn, open.nameBn)}</div>
              <div className="body">{bn ? open.descriptionBn : open.descriptionEn}</div>
              <span className={`tag ${open.earned ? "ok" : "gray"}`}>
                {open.earned && open.earnedAt ? t(`Earned ${fmtDay(open.earnedAt, false, true)}`, `${fmtDay(open.earnedAt, true, true)}-এ পেয়েছ`) : t("Not earned yet", "এখনো পাওনি")}
              </span>
            </div>
            <button type="button" className="btn sec" onClick={() => setOpen(null)}>{t("Close", "বন্ধ করো")}</button>
          </>
        )}
      </Sheet>
    </div>
  );
}
