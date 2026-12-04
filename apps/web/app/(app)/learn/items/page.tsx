"use client";
/* 11 Item list — category / search / saved, filtered by difficulty. */
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { Difficulty, Track } from "@phrase/shared/api";
import { Icon } from "@/components/icon";
import { Empty, ErrorState, Loading, Topbar } from "@/components/kit";
import { ItemRow } from "@/components/learn";
import { DIFF_LABEL, useI18n } from "@/lib/i18n";
import { useCategories, useItems } from "@/lib/api/hooks";

const DIFFS: (Difficulty | "")[] = ["", "BEGINNER", "INTERMEDIATE", "ADVANCED"];
const TRACKS = new Set(["ENGLISH", "BANGLA", "MIXED"]);

function ItemList() {
  const { t, n, say, bn } = useI18n();
  const sp = useSearchParams();
  const router = useRouter();
  const category = sp.get("category") ?? undefined;
  const saved = sp.get("bookmarked") === "1";
  const qParam = sp.get("q") ?? "";
  const track = (TRACKS.has(sp.get("track") ?? "") ? sp.get("track") : "MIXED") as Track;
  const [diff, setDiff] = useState<Difficulty | "">("");
  const [q, setQ] = useState(qParam);
  const [limit, setLimit] = useState(40);
  useEffect(() => setQ(qParam), [qParam]);

  const cats = useCategories(track);
  const cat = cats.data?.items.find((c) => c.slug === category);
  const items = useItems({ track, category, difficulty: diff || undefined, q: qParam || undefined, bookmarked: saved ? "1" : undefined, limit });
  const list = items.data?.items ?? [];
  const mastered = list.filter((i) => i.progress?.status === "MASTERED").length;

  const title = cat ? (bn ? cat.nameBn : <>{cat.nameEn} · <span className="bn">{cat.nameBn}</span></>) : saved ? t("Saved", "সেভ করা") : qParam ? t("Search", "খোঁজ") : t("All items", "সব আইটেম");
  const setParam = (k: string, v: string | null) => {
    const u = new URLSearchParams(sp.toString());
    if (v) u.set(k, v); else u.delete(k);
    router.replace(`/learn/items?${u.toString()}`);
  };

  return (
    <div className="page">
      <Topbar title={title} backHref="/learn" />
      {(qParam || !category) && !saved && (
        <form role="search" onSubmit={(e) => { e.preventDefault(); setParam("q", q.trim() || null); }}>
          <label className="input search">
            <Icon name="search" size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search idioms, বাগধারা, meanings…", "ইডিয়ম, বাগধারা, অর্থ খোঁজো…")} aria-label={t("Search", "খোঁজো")} enterKeyHint="search" />
            {q && <button type="button" aria-label={t("Clear", "মুছে দাও")} onClick={() => { setQ(""); setParam("q", null); }}><Icon name="x" size={16} /></button>}
          </label>
        </form>
      )}
      <div className="row between">
        <span className="cap"><b style={{ color: "var(--ink)" }}>{t(`${list.length}${items.data?.nextCursor ? "+" : ""} items`, `${n(list.length)}${items.data?.nextCursor ? "+" : ""}টা আইটেম`)}</b> · {t(`${mastered} mastered`, `${n(mastered)}টা আয়ত্তে`)}</span>
        <span className="cap">{t("Sort: A–Z", "ক্রম: A–Z")}</span>
      </div>
      <div className="chips" role="radiogroup" aria-label={t("Difficulty", "কঠিনতা")}>
        {DIFFS.map((d) => (
          <button key={d || "all"} type="button" role="radio" aria-checked={diff === d} className={`chip${diff === d ? " on" : ""}`} onClick={() => setDiff(d)}>
            {d ? t(DIFF_LABEL[d][0], DIFF_LABEL[d][1]) : t("All", "সব")}
          </button>
        ))}
      </div>
      {items.isError ? <ErrorState error={items.error} retry={() => items.refetch()} /> : !items.data ? <Loading rows={5} /> : list.length === 0 ? (
        saved ? <Empty icon="bookmark" title={say("empty.saved").title} body={say("empty.saved").body} />
          : qParam ? <Empty icon="search" title={say("empty.search", { q: qParam }).title} body={say("empty.search", { q: qParam }).body} />
          : <Empty icon="book" title={t("Nothing here yet", "এখানে এখনো কিছু নেই")} />
      ) : (
        <>
          <div className="list" style={{ opacity: items.isPlaceholderData ? 0.6 : 1 }}>{list.map((it) => <ItemRow key={it.id} it={it} />)}</div>
          {items.data.nextCursor && <button type="button" className="btn sec" onClick={() => setLimit((l) => l + 40)}>{t("Show more", "আরও দেখাও")}</button>}
        </>
      )}
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="page"><Loading /></div>}><ItemList /></Suspense>;
}
