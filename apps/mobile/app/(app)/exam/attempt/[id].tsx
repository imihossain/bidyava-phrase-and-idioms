/**
 * Exam in progress (design 23) + submit sheet (24). Countdown synced from `remainingSec`, answers
 * auto-save (debounced), flags, question palette. `?sheet=submit` opens the sheet.
 */
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, ErrorState, langTag, mmss } from "../../../../components/blocks";
import { Icon } from "../../../../components/Icon";
import { useShowOffline } from "../../../../components/Offline";
import { QuestionView, examFlags, isAnswered, type QAnswer } from "../../../../components/quiz";
import { useToast } from "../../../../components/toast";
import { Button, Loading, Sheet, Txt } from "../../../../components/ui";
import { OfflineError } from "../../../../lib/api";
import { useAttempt, useSaveAnswers, useSubmitAttempt } from "../../../../lib/api/hooks";
import type { ExamAttemptResponse } from "../../../../lib/api/types";
import { useT } from "../../../../lib/app";
import { C, num, ratio } from "../../../../lib/theme";

function Run({ a, openSheet }: { a: ExamAttemptResponse; openSheet: boolean }) {
  const { t, n, bn, say } = useT();
  const ins = useSafeAreaInsets();
  const toast = useToast();
  const showOffline = useShowOffline();
  const save = useSaveAnswers();
  const submit = useSubmitAttempt();
  const questions = a.questions ?? [];
  const total = questions.length;
  const [i, setI] = useState(() => Math.max(0, questions.findIndex((q) => !q.answer)));
  const [answers, setAnswers] = useState<Record<string, QAnswer>>(() => Object.fromEntries(questions.filter((q) => q.answer).map((q) => [q.id, q.answer as QAnswer])));
  const [flags, setFlags] = useState<Set<string>>(() => examFlags.get(a.id) ?? new Set());
  const [pending, setPending] = useState<string | null>(null);
  const [sheet, setSheet] = useState(openSheet);
  const deadline = useRef(Date.now() + num(a.remainingSec) * 1000);
  const [left, setLeft] = useState(num(a.remainingSec));
  const warned = useRef(false);
  const dirty = useRef<Record<string, QAnswer>>({});
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(false);

  const flush = useCallback(() => {
    const batch = Object.entries(dirty.current).map(([questionId, v]) => ({ questionId, selectedOptionId: v.selectedOptionId ?? null, answerText: v.answerText ?? null, matches: v.matches }));
    if (!batch.length) return Promise.resolve();
    dirty.current = {};
    return save
      .mutateAsync({ attemptId: a.id, answers: batch })
      .then((r) => {
        if (Number.isFinite(r.remainingSec)) deadline.current = Date.now() + r.remainingSec * 1000;
      })
      .catch((e) => {
        // keep them for the next try
        for (const b of batch) dirty.current[b.questionId] ??= { selectedOptionId: b.selectedOptionId, answerText: b.answerText, matches: b.matches };
        if (e instanceof OfflineError) showOffline(Object.keys(answers).length);
      });
  }, [a.id, save, showOffline, answers]);

  const finish = useCallback(
    async (expired = false) => {
      if (done.current) return;
      done.current = true;
      await flush();
      submit.mutate(a.id, {
        onSuccess: (r) => {
          if (expired) toast(say("exam.expired").title, { icon: "clock" });
          router.replace({ pathname: "/exam/result/[id]", params: { id: r.id } });
        },
        onError: (e) => {
          done.current = false;
          if (e instanceof OfflineError) showOffline(Object.keys(answers).length);
        },
      });
    },
    [a.id, flush, submit, toast, say, showOffline, answers],
  );

  // countdown
  useEffect(() => {
    const h = setInterval(() => {
      const s = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s <= 120 && !warned.current && s > 0) {
        warned.current = true;
        toast(say("exam.time_low", { min: Math.ceil(s / 60) }).title, { icon: "clock" });
      }
      if (s <= 0) finish(true);
    }, 1000);
    return () => clearInterval(h);
  }, [finish, toast, say]);

  useEffect(() => () => void flush(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const q = questions[Math.min(i, Math.max(0, total - 1))];
  const setAnswer = (v: QAnswer) => {
    if (!q) return;
    setAnswers((s) => ({ ...s, [q.id]: v }));
    dirty.current[q.id] = v;
    if (flushTimer.current) clearTimeout(flushTimer.current);
    flushTimer.current = setTimeout(flush, 600);
  };
  const toggleFlag = () => {
    if (!q) return;
    const s = new Set(flags);
    if (s.has(q.id)) s.delete(q.id);
    else s.add(q.id);
    examFlags.set(a.id, s);
    setFlags(s);
  };
  const answered = questions.filter((x) => isAnswered(x, answers[x.id])).length;
  const skipped = total - answered;
  const firstSkipped = questions.findIndex((x) => !isAnswered(x, answers[x.id]));
  const flagged = !!q && flags.has(q.id);
  const lastQ = i === total - 1;
  const low = left <= 120;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ height: 60, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16 }}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/exams"))}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="close"
          style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? C.surface2 : "transparent" })}
        >
          <Icon name="x" size={26} color={C.ink} />
        </Pressable>
        <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
          <Txt size={15} w="700" tabular>
            {t("Q", bn ? "প্রশ্ন" : "Q")} {n(i + 1)}
            <Txt size={15} color={C.ink3}>
              {" "}/ {n(total)}
            </Txt>
          </Txt>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(118,118,128,.16)", overflow: "hidden" }}>
            <View style={{ width: `${ratio(answered, total) * 100}%`, height: "100%", backgroundColor: C.brand }} />
          </View>
        </View>
        <View accessibilityLabel="time left" style={{ height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: low ? C.bad : C.ink, flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Icon name="clock" size={18} color="#fff" />
          <Txt size={17} w="700" color="#fff" tabular>
            {n(mmss(left))}
          </Txt>
        </View>
      </View>

      {!q ? (
        <EmptyState icon="clipboard" title={t("No questions in this exam yet", "এই পরীক্ষায় এখনো কোনো প্রশ্ন নেই")} />
      ) : (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {langTag(q.lang, t)}
          <Txt size={14} color={C.ink3} style={{ flex: 1 }} lines={1}>
            {bn ? q.instructionBn : q.instructionEn}
          </Txt>
          <Pressable
            onPress={toggleFlag}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityState={{ selected: flagged }}
            accessibilityLabel="flag question"
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 5, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: flagged ? C.accent50 : C.surface, borderWidth: 1.5, borderColor: flagged ? C.accent : "#D1D1D6", opacity: pressed ? 0.7 : 1 })}
          >
            <Icon name="flag" size={16} color={C.accent700} fill={flagged ? C.accent : undefined} />
            <Txt size={14} w="700" color={C.accent700} lines={1}>
              {flagged ? t("Flagged", "চিহ্নিত") : t("Flag", "চিহ্ন দাও")}
            </Txt>
          </Pressable>
        </View>
        <Animated.View key={q.id} entering={FadeIn.duration(180)}>
          <QuestionView q={q} value={answers[q.id]} onChange={setAnswer} pending={pending} setPending={setPending} bnKeys />
        </Animated.View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
          <Icon name="check" size={16} color={C.ok} stroke={2.6} />
          <Txt size={13.5} color={C.ink3}>
            {save.isPending
              ? t("Saving…", "সেভ হচ্ছে…")
              : t(`Saved · ${answered} answered · ${flags.size} flagged`, `সেভ হয়েছে · ${n(answered)}টা উত্তর · ${n(flags.size)}টা চিহ্নিত`)}
          </Txt>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
          {questions.map((x, k) => {
            const ans = isAnswered(x, answers[x.id]);
            const fl = flags.has(x.id);
            const cur = k === i;
            return (
              <Pressable
                key={x.id}
                onPress={() => setI(k)}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={`question ${k + 1}`}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: cur ? "#fff" : fl ? C.accent50 : ans ? C.brand : C.surface,
                  borderWidth: cur || fl ? 2 : 1,
                  borderColor: cur ? C.brand : fl ? C.accent : ans ? C.brand : "#D1D1D6",
                }}
              >
                <Txt size={12} w="700" lh={1.2} color={cur ? C.brand : fl ? C.accent700 : ans ? "#fff" : C.ink3}>
                  {n(k + 1)}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      )}

      <View style={{ flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(ins.bottom, 16) + 8 }}>
        <Button v="sec" icon="left" title={t("Previous", "আগের")} disabled={i === 0} style={{ flex: 1 }} onPress={() => setI(Math.max(0, i - 1))} />
        {lastQ || total === 0 ? (
          <Button title={t("Submit", "জমা দাও")} icon="send" style={{ flex: 1 }} onPress={() => setSheet(true)} />
        ) : (
          <Button title={t("Next", "পরেরটা")} iconRight="right" style={{ flex: 1 }} onPress={() => setI(i + 1)} />
        )}
      </View>

      <Sheet visible={sheet} onClose={() => setSheet(false)}>
        <Txt v="h2" center>
          {say("exam.submit_confirm", { answered, total }).title}
        </Txt>
        {say("exam.submit_confirm", { answered, total }).body ? (
          <Txt v="body" center color={C.ink2}>
            {say("exam.submit_confirm", { answered, total }).body}
          </Txt>
        ) : null}
        <View style={{ flexDirection: "row", gap: 10 }}>
          {[
            [answered, t("answered", "উত্তর দিয়েছো"), C.brand50, C.brand],
            [skipped, t("skipped", "বাদ পড়েছে"), C.surface2, C.ink],
            [flags.size, t("flagged", "চিহ্নিত"), C.accent50, C.accent700],
          ].map(([v, l, bg, fg]) => (
            <View key={String(l)} style={{ flex: 1, minWidth: 0, backgroundColor: bg as string, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 4, alignItems: "center", gap: 2 }}>
              <Txt size={24} w="700" color={fg as string} tabular fit>
                {n(v as number)}
              </Txt>
              <Txt size={13} color={fg as string} center lines={2}>
                {l as string}
              </Txt>
            </View>
          ))}
        </View>
        <Button title={t("Submit now", "এখনই জমা দাও")} loading={submit.isPending} onPress={() => finish(false)} />
        {skipped > 0 ? (
          <Button
            v="tinted"
            title={t(`Review skipped (${skipped})`, `বাদ পড়াগুলো দেখো (${n(skipped)})`)}
            onPress={() => {
              setSheet(false);
              if (firstSkipped >= 0) setI(firstSkipped);
            }}
          />
        ) : null}
      </Sheet>
    </View>
  );
}

export default function Attempt() {
  const { id, sheet } = useLocalSearchParams<{ id: string; sheet?: string }>();
  const q = useAttempt(id);
  const ins = useSafeAreaInsets();
  const a = q.data;
  useEffect(() => {
    if (a && a.status !== "IN_PROGRESS") router.replace({ pathname: "/exam/result/[id]", params: { id: a.id } });
  }, [a]);
  if (q.error) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 40 }}><ErrorState error={q.error} onRetry={() => q.refetch()} /></View>;
  if (!a || a.status !== "IN_PROGRESS") return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 80 }}><Loading /></View>;
  return <Run a={a} openSheet={sheet === "submit"} />;
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../../components/ErrorScreen";
