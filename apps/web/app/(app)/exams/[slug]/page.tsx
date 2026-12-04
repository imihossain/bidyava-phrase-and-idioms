"use client";
/* 22 Exam detail — info, rules (server-timed), past attempts, start / resume. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use } from "react";
import { Icon } from "@/components/icon";
import { Chev, ErrorState, Loading, Tg, Topbar, TrackTag, useToast } from "@/components/kit";
import { Kv } from "@/components/exam";
import { bnCls } from "@/components/learn";
import { DIFF_LABEL, fmtDay, mmss, useI18n } from "@/lib/i18n";
import { useExam, useStartExam } from "@/lib/api/hooks";

export default function ExamDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { t, n, bn } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const q = useExam(slug);
  const start = useStartExam();
  if (q.isError) return <div className="page"><Topbar backHref="/exams" /><ErrorState error={q.error} retry={() => q.refetch()} /></div>;
  if (!q.data) return <div className="page"><Topbar backHref="/exams" /><Loading /></div>;
  const e = q.data;
  const title = t(e.titleEn, e.titleBn);
  const desc = t(e.descriptionEn ?? "", e.descriptionBn ?? e.descriptionEn ?? "");
  const allMcq = e.typeBreakdown.every((b) => b.type.startsWith("MCQ"));
  const left = e.maxAttempts != null ? Math.max(0, e.maxAttempts - e.myAttempts) : null;
  const share = async () => {
    const url = location.href;
    try { if (navigator.share) await navigator.share({ title: e.titleEn, url }); else { await navigator.clipboard.writeText(url); toast({ title: t("Link copied", "লিংক কপি হয়েছে"), icon: "check" }); } } catch { /* cancelled */ }
  };
  const go = () => {
    if (e.inProgressAttemptId) { router.push(`/exams/attempt/${e.inProgressAttemptId}`); return; }
    start.mutate(e.id, { onSuccess: (a) => router.push(`/exams/attempt/${a.id}`) });
  };
  return (
    <div className="page">
      <Topbar backHref="/exams" right={<button type="button" className="iconbtn" aria-label={t("Share", "শেয়ার")} onClick={share}><Icon name="share" size={18} /></button>} />
      <div className="col g8">
        <div className="row g6 wrap"><TrackTag k={e.track} />{e.isFree && <Tg cls="ok">{t("FREE", "ফ্রি")}</Tg>}<Tg cls="gray">{t(...DIFF_LABEL[e.difficulty])}</Tg></div>
        <h1 className={`h1${bnCls(title)}`}>{title}</h1>
        {desc && <p className={`body${bnCls(desc)}`}>{desc}</p>}
      </div>
      <div className="grid2" style={{ gap: 10 }}>
        <Kv icon="file" label={t("Questions", "প্রশ্ন")} value={allMcq ? t(`${e.questionCount} MCQ`, `${n(e.questionCount)}টা MCQ`) : n(e.questionCount)} />
        <Kv icon="clock" label={t("Time limit", "সময়")} value={t(`${e.durationMin} minutes`, `${n(e.durationMin)} মিনিট`)} />
        <Kv icon="target" label={t("Pass mark", "পাস মার্ক")} value={`${n(e.passPercent)}%`} />
        <Kv icon="users" label={t("Attempts", "অংশ নিয়েছে")} value={n(e.participants.toLocaleString("en-US"))} />
      </div>
      <div className="card col g10">
        <div className="over">{t("Rules", "নিয়ম")}</div>
        <div className="row g10 body" style={{ color: "var(--ink)" }}><Icon name="clock" size={18} color="var(--brand)" /> {t("Timer keeps running if you leave the app", "অ্যাপ থেকে বের হলেও সময় চলতে থাকবে")}</div>
        <div className="row g10 body" style={{ color: "var(--ink)" }}><Icon name="rotate" size={18} color="var(--brand)" /> {t("Answers autosave — resume anytime before time ends", "উত্তর নিজে থেকে সেভ হয় — সময় শেষের আগে যেকোনো সময় ফিরে আসো")}</div>
        <div className="row g10 body" style={{ color: "var(--ink)" }}><Icon name="x" size={18} color="var(--bad)" /> {t("No negative marking", "ভুলের জন্য নম্বর কাটা নেই")}</div>
        {left != null && <div className="row g10 body" style={{ color: "var(--ink)" }}><Icon name="lock" size={18} color="var(--accent-700)" /> {t(`${left} of ${e.maxAttempts} attempts left`, `${n(e.maxAttempts!)}বারের মধ্যে ${n(left)}বার বাকি`)}</div>}
      </div>
      {e.attempts.length > 0 && (
        <div className="list">
          {[...e.attempts].reverse().map((a, i) => {
            const no = e.attempts.length - i;
            const live = a.status === "IN_PROGRESS";
            const dur = a.submittedAt ? Math.round((Date.parse(a.submittedAt) - Date.parse(a.startedAt)) / 1000) : null;
            return (
              <Link key={a.id} href={live ? `/exams/attempt/${a.id}` : `/exams/attempt/${a.id}/result`} className="li tap">
                <div className="grow"><div className="h3">{t(`Attempt ${no}`, `চেষ্টা ${n(no)}`)}</div>
                  <div className="cap">{fmtDay(a.startedAt, bn)}{dur != null && ` · ${n(mmss(dur))} ${t("min", "মিনিট")}`}{live && ` · ${t("in progress", "চলছে")}`}</div></div>
                {!live && <b style={{ color: a.passed ? "var(--ok)" : "var(--bad)" }}>{n(`${a.score}/${a.totalMarks}`)}</b>}
                <Chev />
              </Link>
            );
          })}
        </div>
      )}
      <div className="bottom dock">
        {start.isError && <ErrorState error={start.error} compact />}
        <button type="button" className="btn" disabled={start.isPending || (e.locked && !e.inProgressAttemptId)} onClick={go}>
          {e.inProgressAttemptId ? <><Icon name="play" size={18} fill="#fff" /> {t("Resume exam", "পরীক্ষা চালিয়ে যাও")}</>
            : e.locked ? <><Icon name="lock" size={18} /> {t("No attempts left", "আর সুযোগ নেই")}</>
            : <><Icon name="play" size={18} fill="#fff" /> {t("Start exam", "পরীক্ষা শুরু করো")}</>}
        </button>
      </div>
    </div>
  );
}
