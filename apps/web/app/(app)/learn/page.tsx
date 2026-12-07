"use client";
/* 10 Learn — categories for the chosen track, search, saved. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Track } from "@phrase/shared/api";
import { Icon, Sym } from "@/components/icon";
import { ErrorState, Skel, Topbar } from "@/components/kit";
import { CAT_DESC, catColor, catIcon } from "@/components/learn";
import { useI18n } from "@/lib/i18n";
import { useCategories, useMe } from "@/lib/api/hooks";

export default function Learn() {
  const { t, n, bn } = useI18n();
  const router = useRouter();
  const me = useMe();
  const [track, setTrack] = useState<Track | null>(null);
  useEffect(() => { if (me.data && !track) setTrack(me.data.track); }, [me.data, track]);
  const tr = track ?? "MIXED";
  const cats = useCategories(tr);
  const [q, setQ] = useState("");
  const chips: { id: Track; label: string; bn?: boolean }[] = [
    { id: "MIXED", label: t("Mixed · all", "মিক্সড · সব") },
    { id: "ENGLISH", label: t("English", "ইংলিশ") },
    { id: "BANGLA", label: "বাংলা", bn: true },
  ];
  const list = cats.data?.items ?? [];
  const totalItems = list.reduce((s, c) => s + c.itemCount, 0);
  const totalLearned = list.reduce((s, c) => s + c.learnedCount, 0);

  return (
    <div className="page wide">
      <Topbar big back={false} title={t("Learn", "শিখি")}
        right={<Link href="/learn/items?bookmarked=1" className="iconbtn" aria-label={t("Saved", "সেভ করা")}><Icon name="bookmark" /></Link>} />
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/learn/items?q=${encodeURIComponent(q.trim())}&track=${tr}`); }}>
        <label className="input search">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search idioms, বাগধারা, meanings…", "ইডিয়ম, বাগধারা, অর্থ খোঁজো…")} aria-label={t("Search", "খোঁজো")} enterKeyHint="search" />
        </label>
      </form>
      <div className="chips" role="radiogroup" aria-label={t("Track", "ট্র্যাক")}>
        {chips.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={tr === c.id} className={`chip${tr === c.id ? " on" : ""}${c.bn ? " bn" : ""}`} onClick={() => setTrack(c.id)}>{c.label}</button>
        ))}
        <Link href="/learn/items?bookmarked=1" className="chip"><Icon name="bookmark" size={14} /> {t("Saved", "সেভ করা")}</Link>
      </div>
      {cats.isError ? <ErrorState error={cats.error} retry={() => cats.refetch()} /> : (
        <>
          <div className="grid-cats">
            {!cats.data ? Array.from({ length: 3 }, (_, i) => <Skel key={i} h={176} />) : list.map((c, i) => {
              const desc = CAT_DESC[c.slug];
              const pct = c.itemCount > 0 ? Math.round((c.learnedCount / c.itemCount) * 100) : 0;
              return (
                <Link key={c.id} href={`/learn/items?category=${c.slug}&track=${tr}`} className="card col g12 cardlink hov" style={{ padding: 18, justifyContent: "space-between" }}>
                  <div className="row between" style={{ alignItems: "flex-start" }}>
                    <Sym name={catIcon(c.icon)} color={catColor(c.slug, i)} size={50} />
                    <span className="tag gray">{n(c.itemCount)} {t("items", "টা")}</span>
                  </div>
                  <div className="col g4">
                    <div className="row g8" style={{ alignItems: "baseline" }}>
                      <span className="h2">{t(c.nameEn, c.nameBn)}</span>
                      <span className={`cap${bn ? "" : " bn"}`}>{t(c.nameBn, c.nameEn)}</span>
                    </div>
                    {desc && <div className="cap" style={{ lineHeight: 1.4 }}>{t(desc[0], desc[1])}</div>}
                  </div>
                  <div className="col g6">
                    <div className="progress" style={{ height: 6 }} role="img" aria-label={t(`${c.learnedCount} of ${c.itemCount} learned`, `${n(c.itemCount)}টার মধ্যে ${n(c.learnedCount)}টা শেখা`)}>
                      <i style={{ width: `${pct}%` }} />
                    </div>
                    <div className="row between cap">
                      <span>{c.learnedCount > 0 ? t(`${n(c.learnedCount)}/${n(c.itemCount)} learned`, `${n(c.learnedCount)}/${n(c.itemCount)} শেখা`) : t("Start learning", "শেখা শুরু করো")}</span>
                      {c.masteredCount > 0 ? <span style={{ color: "var(--ok)", fontWeight: 600 }}>{t(`${n(c.masteredCount)} mastered`, `${n(c.masteredCount)}টা আয়ত্তে`)}</span> : <Icon name="right" size={14} />}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          {cats.data && totalItems > 0 && (
            <Link href={`/learn/items?track=${tr}`} className="card row between cardlink hov" style={{ padding: "14px 18px" }}>
              <div className="row g12">
                <Sym name="book" color="indigo" size={40} />
                <div className="col g2">
                  <div className="h3">{t("Browse all items", "সব আইটেম একসাথে দেখো")}</div>
                  <div className="cap">{totalLearned > 0 ? t(`${n(totalLearned)} of ${n(totalItems)} learned across all levels`, `সব লেভেল মিলিয়ে ${n(totalItems)}টার মধ্যে ${n(totalLearned)}টা শেখা`) : t(`${n(totalItems)} idioms, phrases & proverbs (A–Z)`, `সব মিলিয়ে ${n(totalItems)}টা ইডিয়ম ও বাগধারা (A–Z)`)}</div>
                </div>
              </div>
              <Icon name="right" size={18} />
            </Link>
          )}
        </>
      )}
    </div>
  );
}
