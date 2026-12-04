"use client";
/* Certificates — every certificate the learner earned (opened from Missions and Profile). */
import Link from "next/link";
import { Icon } from "@/components/icon";
import { Empty, ErrorState, Skel, Tg, Topbar } from "@/components/kit";
import { FluidCertificate } from "@/components/cert/certificate";
import { toCertView } from "@/components/mission";
import { fmtDay, useI18n } from "@/lib/i18n";
import { useCertificates } from "@/lib/api/hooks";

export default function Certificates() {
  const { t, n, bn } = useI18n();
  const q = useCertificates();
  const items = q.data?.items ?? [];
  return (
    <div className="page wide">
      <Topbar title={t("Certificates", "সার্টিফিকেট")} backHref="/missions" />
      {q.isError ? <ErrorState error={q.error} retry={() => q.refetch()} /> : !q.data ? (
        <div className="grid-cards"><Skel h={260} /><Skel h={260} /></div>
      ) : items.length === 0 ? (
        <Empty icon="award" title={t("No certificates yet", "এখনো কোনো সার্টিফিকেট নেই")}
          body={t("Finish a mission to earn a certificate you can share on LinkedIn.", "একটা মিশন শেষ করো — LinkedIn-এ শেয়ার করার মতো সার্টিফিকেট পাবে।")}
          action={<Link href="/missions" className="btn" style={{ width: "auto" }}>{t("See missions", "মিশন দেখো")}</Link>} />
      ) : (
        <div className="grid-cards">
          {items.map((c) => (
            <Link key={c.id} href={`/certificates/${c.id}`} className="card col g10 cardlink">
              <FluidCertificate c={toCertView(c)} radius={10} shadow={false} />
              <div className="row between g8">
                <div style={{ minWidth: 0 }}>
                  <div className="h3 clamp1" translate="no">{c.missionTitle}</div>
                  <div className="cap">{fmtDay(c.issuedAt, bn, true)} · <span translate="no">{c.code}</span></div>
                </div>
                {c.revokedAt ? <Tg cls="bad">{t("Revoked", "বাতিল")}</Tg> : !c.isPublic ? <Tg cls="gray">{t("Private", "প্রাইভেট")}</Tg> : (
                  <span className="cap row g4 nowrap"><Icon name="eye" size={14} /> {n(c.views)}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
