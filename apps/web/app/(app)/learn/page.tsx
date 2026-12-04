"use client";
/* 10 Learn — categories for the chosen track, search, saved. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Track } from "@phrase/shared/api";
import { Icon, Sym } from "@/components/icon";
import { ErrorState, Skel, Topbar } from "@/components/kit";
import { catColor, catIcon } from "@/components/learn";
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
        <div className="grid-cats">
          {!cats.data ? Array.from({ length: 6 }, (_, i) => <Skel key={i} h={150} />) : cats.data.items.map((c, i) => (
            <Link key={c.id} href={`/learn/items?category=${c.slug}&track=${tr}`} className="card col g8 cardlink hov" style={{ padding: 14 }}>
              <Sym name={catIcon(c.icon)} color={catColor(c.slug, i)} size={48} />
              <div>
                <div className="h3">{t(c.nameEn, c.nameBn)}</div>
                <div className="cap"><span className={bn ? "" : "bn"}>{t(c.nameBn, c.nameEn)}</span> · {c.learnedCount > 0 ? `${n(c.learnedCount)}/${n(c.itemCount)}` : n(c.itemCount)}</div>
                {c.itemCount > 0 && c.learnedCount > 0 && (
                  <div className="progress" style={{ height: 4, marginTop: 6 }} role="img" aria-label={t(`${c.learnedCount} of ${c.itemCount} learned`, `${n(c.itemCount)}টার মধ্যে ${n(c.learnedCount)}টা শেখা`)}><i style={{ width: `${Math.round((c.learnedCount / c.itemCount) * 100)}%` }} /></div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
