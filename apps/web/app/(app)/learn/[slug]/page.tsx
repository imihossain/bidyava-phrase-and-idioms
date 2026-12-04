"use client";
/* 12 Item detail — meanings (BN + EN), examples, audio, cross-language equivalents. */
import Link from "next/link";
import { use } from "react";
import { Icon } from "@/components/icon";
import { ErrorState, Loading, Tg, Topbar, TrackTag, useToast } from "@/components/kit";
import { BookmarkBtn, SpeakBtn, StatusTag, bnCls } from "@/components/learn";
import { DIFF_LABEL, useI18n } from "@/lib/i18n";
import { useItem, useLearned } from "@/lib/api/hooks";

const TYPE_LABEL: Record<string, [string, string]> = { IDIOM: ["IDIOM", "ইডিয়ম"], PHRASE: ["PHRASE", "ফ্রেজ"], PROVERB: ["PROVERB", "প্রবাদ"], BAGDHARA: ["BAGDHARA", "বাগধারা"] };

/** Bolds the idiom (or its first words) inside an example sentence. */
function Highlight({ text, phrase }: { text: string; phrase: string }) {
  const words = phrase.split(/\s+/);
  for (let n = words.length; n >= Math.min(2, words.length); n--) {
    const needle = words.slice(0, n).join(" ").toLowerCase();
    const i = text.toLowerCase().indexOf(needle);
    if (i >= 0) return <>{text.slice(0, i)}<b className="hl">{text.slice(i, i + needle.length)}</b>{text.slice(i + needle.length)}</>;
  }
  return <>{text}</>;
}

export default function ItemDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { t, bn } = useI18n();
  const toast = useToast();
  const q = useItem(decodeURIComponent(slug));
  const learned = useLearned();
  if (q.isError) return <div className="page"><Topbar backHref="/learn" /><ErrorState error={q.error} retry={() => q.refetch()} /></div>;
  if (!q.data) return <div className="page"><Topbar backHref="/learn" /><Loading /></div>;
  const it = q.data;
  const status = it.progress?.status ?? "NEW";
  const isLearned = status !== "NEW";
  const share = async () => {
    const url = `${location.origin}/learn/${it.slug}`;
    const text = `${it.text} — ${it.meaningEn}`;
    try {
      if (navigator.share) await navigator.share({ title: it.text, text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); toast({ title: t("Link copied", "লিংক কপি হয়েছে"), icon: "check" }); }
    } catch { /* cancelled */ }
  };
  const otherLang = it.lang === "EN" ? "BN" : "EN";
  return (
    <div className="page">
      <Topbar
        right={
          <div className="row g8">
            <div className="iconbtn"><BookmarkBtn id={it.id} on={!!it.progress?.bookmarked} /></div>
            <button type="button" className="iconbtn" aria-label={t("Share", "শেয়ার")} onClick={share}><Icon name="share" size={18} /></button>
          </div>
        }
      />
      <section className="col g10">
        <div className="row g6 wrap"><TrackTag k={it.lang} /><Tg cls="gray">{t(...(TYPE_LABEL[it.type] ?? [it.type, it.type]))}</Tg><Tg cls="gray">{t(...DIFF_LABEL[it.difficulty])}</Tg>{isLearned && <StatusTag status={status} />}</div>
        <h1 className={`idiom${bnCls(it.text)}`}>{it.text}</h1>
        <div className="row g8"><SpeakBtn text={it.text} lang={it.lang} audioUrl={it.audioUrl} solid />{it.pronunciation && <span className="cap">{it.pronunciation}</span>}</div>
      </section>

      <section className="card col g10">
        <div><div className="over">বাংলা অর্থ</div><div className="h3 bn" style={{ marginTop: 4 }}>{it.meaningBn}</div></div>
        <div className="divider" />
        <div><div className="over">English meaning</div><div className="h3" style={{ marginTop: 4, fontWeight: 600 }}>{it.meaningEn}</div></div>
        {it.explanation && <><div className="divider" /><div className={`cap${bnCls(it.explanation)}`}>{it.explanation}</div></>}
      </section>

      {it.examples.length > 0 && (
        <section className="card col g8">
          <div className="over">{t("Examples", "উদাহরণ")}</div>
          {it.examples.map((e, i) => (
            <div key={e.id} className="col g4" style={i ? { paddingTop: 8, borderTop: ".5px solid var(--sep)" } : undefined}>
              <div className={`body${bnCls(e.sentence)}`} style={{ color: "var(--ink)" }}><Highlight text={e.sentence} phrase={it.text} /></div>
              {e.translation && <div className={`cap${bnCls(e.translation)}`}>{e.translation}</div>}
            </div>
          ))}
        </section>
      )}

      {it.origin && <section className="card lemon col g4"><div className="over" style={{ color: "#8A6A00" }}>{t("Origin", "উৎপত্তি")}</div><div className={`cap${bnCls(it.origin)}`} style={{ color: "#6B5200" }}>{it.origin}</div></section>}

      {it.equivalents.map((eq) => (
        <Link key={eq.id} href={`/learn/${eq.slug}`} className={`card ${eq.lang === "BN" ? "mint" : "sky"} row cardlink`}>
          <div className="grow">
            <div className="over" style={{ color: eq.lang === "BN" ? "var(--bn)" : "var(--en)" }}>{otherLang === "BN" ? (bn ? "বাংলায় একই রকম" : "Bangla equivalent") : (bn ? "ইংলিশে একই রকম" : "English equivalent")}</div>
            <div className={`h3${bnCls(eq.text)}`} style={{ marginTop: 2 }}>{eq.text}</div>
            {eq.note && <div className={`cap${bnCls(eq.note)}`}>{eq.note}</div>}
          </div>
          <Icon name="right" size={20} color={eq.lang === "BN" ? "var(--bn)" : "var(--en)"} />
        </Link>
      ))}

      <div className="spacer" />
      <div className="dock row g10">
        <Link href={`/practice?mode=QUIZ${it.category ? `&category=${it.category.slug}` : ""}`} className="btn sec" style={{ flex: 1 }}><Icon name="zap" size={18} /> {t("Practice", "প্র্যাকটিস")}</Link>
        <button type="button" className={`btn${isLearned ? " sec" : ""}`} style={{ flex: 1 }} disabled={learned.isPending}
          aria-pressed={isLearned}
          onClick={() => learned.mutate({ id: it.id, learned: !isLearned }, { onSuccess: () => toast({ title: isLearned ? t("Moved back to New", "আবার নতুন তালিকায়") : t("Added to your reviews", "রিভিউ তালিকায় যোগ হলো"), icon: "check" }) })}>
          <Icon name="check" size={18} /> {isLearned ? t("Learned", "শেখা হয়েছে") : t("Mark learned", "শিখে ফেলেছি")}
        </button>
      </div>
    </div>
  );
}
