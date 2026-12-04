/**
 * Practice session (designs 14–19): flashcards with self-rating, MCQ / reverse / fill blank /
 * true-false / match, HARD 20 s timer, inline feedback panel (16/17), then the summary (20).
 * Params: mode, level, track, count, category, userMissionTaskId, um (user mission id, for "day complete").
 */
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, { FadeIn, FadeInDown, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CheckBadge, Flame, Sparkle, XBadge } from "../../../components/art";
import { ErrorState, SpeakBtn, langTag } from "../../../components/blocks";
import { Icon } from "../../../components/Icon";
import { useShowOffline } from "../../../components/Offline";
import { QuestionView, isAnswered, type QAnswer, type QReview } from "../../../components/quiz";
import { Button, Divider, LevelChip, Loading, Pill, Tag, Txt, levelLabel } from "../../../components/ui";
import { ApiError, OfflineError } from "../../../lib/api";
import { qk, useAnswerPractice, useFinishPractice, useStartPractice } from "../../../lib/api/hooks";
import type { AnswerPracticeResponse, FlashRating, PracticeLevel, PracticeMode, PracticeQuestion, PracticeSessionResponse, Track } from "../../../lib/api/types";
import { useT } from "../../../lib/app";
import { C, levelOfDifficulty, ratio } from "../../../lib/theme";
const RATINGS: { id: FlashRating; en: string; bn: string; days: number; bg: string; fg: string }[] = [
  { id: "AGAIN", en: "Again", bn: "আবার", days: 1, bg: C.rose, fg: C.badInk },
  { id: "HARD", en: "Hard", bn: "কঠিন", days: 2, bg: C.peach, fg: C.accent700 },
  { id: "GOOD", en: "Good", bn: "ভালো", days: 4, bg: C.mint, fg: C.brand },
  { id: "EASY", en: "Easy", bn: "সহজ", days: 9, bg: C.sky, fg: C.en },
];

function Header({ i, total, combo, timer }: { i: number; total: number; combo: number; timer: number | null }) {
  const { n } = useT();
  return (
    <View style={{ height: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16 }}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/practice"))}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="close"
        style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? C.surface2 : "transparent" })}
      >
        <Icon name="x" size={26} color={C.ink} />
      </Pressable>
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: "rgba(118,118,128,.16)", overflow: "hidden" }}>
        <View style={{ width: `${ratio(Math.min(i, total), total) * 100}%`, height: "100%", backgroundColor: C.brand, borderRadius: 3 }} />
      </View>
      {timer != null ? (
        <Pill kind="timer" style={timer <= 5 ? { backgroundColor: C.bad } : undefined}>
          <Icon name="clock" size={14} color="#fff" />
          <Txt size={14} w="700" color="#fff" tabular>
            {n(`0:${String(timer).padStart(2, "0")}`)}
          </Txt>
        </Pill>
      ) : null}
      {combo >= 2 ? (
        <Pill kind="fire">
          <Flame size={18} />
          <Txt size={15} w="700" color={C.accent700} tabular>
            x{n(combo)}
          </Txt>
        </Pill>
      ) : null}
      <Txt size={15} w="600" color={C.ink3} tabular>
        {n(Math.min(i + 1, total))}/{n(total)}
      </Txt>
    </View>
  );
}

function Flashcard({ q, revealed, onReveal }: { q: PracticeQuestion; revealed: boolean; onReveal: () => void }) {
  const { t, bn } = useT();
  const c = q.card!;
  const it = c.item;
  const lvl = levelOfDifficulty(it.difficulty);
  const primary = it.lang === "BN" ? it.meaningEn : bn ? it.meaningBn : it.meaningEn;
  const secondary = it.lang === "BN" ? it.meaningBn : bn ? it.meaningEn : it.meaningBn;
  return (
    <Pressable onPress={revealed ? undefined : onReveal} style={{ flex: 1, backgroundColor: C.surface, borderRadius: 30, padding: 22, alignItems: "center", justifyContent: "center", gap: 14 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {langTag(it.lang, t)}
        <LevelChip level={lvl} label={t(...levelLabel(lvl))} />
      </View>
      <Txt size={(it.text ?? "").length > 22 ? 28 : 36} w="700" center style={{ letterSpacing: -0.8 }}>
        {it.text}
      </Txt>
      <SpeakBtn text={it.text} lang={it.lang} bg={C.brand50} />
      {revealed ? (
        <Animated.View entering={FadeIn.duration(220)} style={{ alignSelf: "stretch", alignItems: "center", gap: 10 }}>
          <Divider style={{ alignSelf: "stretch", marginVertical: 6 }} />
          <Txt size={22} w="700" center>
            {primary}
          </Txt>
          <Txt size={16} color={C.ink2} center>
            {secondary}
          </Txt>
          {c.example ? (
            <View style={{ backgroundColor: C.lemon, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, marginTop: 4 }}>
              <Txt size={14.5} color="#7A5B00" center>
                “{c.example.sentence}”
              </Txt>
            </View>
          ) : null}
          {c.equivalent ? (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, maxWidth: "100%" }}>
              <Icon name="swap" size={13} color={C.ink3} />
              <Txt size={14} color={C.ink3} center style={{ flexShrink: 1 }}>
                {c.equivalent.text}
              </Txt>
            </View>
          ) : null}
        </Animated.View>
      ) : (
        <Txt size={14} color={C.ink3} style={{ marginTop: 18 }}>
          {t("Tap to see the meaning", "অর্থ দেখতে চাপো")}
        </Txt>
      )}
    </Pressable>
  );
}

function Feedback({ res, combo, onNext, last }: { res: AnswerPracticeResponse; combo: number; onNext: () => void; last: boolean }) {
  const { t, n, say } = useT();
  const ins = useSafeAreaInsets();
  const ok = res.isCorrect;
  const m = ok ? (combo >= 3 ? say("answer.combo", { n: combo }) : say("answer.correct")) : say("answer.wrong");
  const ex = res.explanation;
  return (
    <Animated.View
      entering={SlideInDown.duration(260)}
      style={{ backgroundColor: ok ? "#E7F7EC" : "#FFECEC", borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 20, paddingTop: 18, paddingBottom: Math.max(ins.bottom, 16) + 8, gap: 10 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        {ok ? <CheckBadge size={52} /> : <XBadge size={52} />}
        <Txt size={21} w="700" color={ok ? C.ok : C.badInk} style={{ flex: 1, minWidth: 0 }}>
          {m.title}
        </Txt>
        {ok && res.xpEarned > 0 ? (
          <Pill kind="white">
            <Sparkle size={18} />
            <Txt size={15} w="700" color={C.accent700} tabular>
              +{n(res.xpEarned)} XP
            </Txt>
          </Pill>
        ) : null}
      </View>
      {!ok && res.correctAnswer ? (
        <Txt size={15} color={C.ink}>
          {t("Answer: ", "সঠিক উত্তর: ")}
          <Txt size={15} w="700">
            {res.correctAnswer}
          </Txt>
        </Txt>
      ) : null}
      {ex ? (
        <Txt size={15} color={ok ? "#1D5F32" : C.ink2} lh={1.5}>
          {ex}
        </Txt>
      ) : null}
      {!ok && res.hint ? (
        <Txt size={14} color={C.ink2}>
          {t("Hint: ", "ইঙ্গিত: ")}
          {res.hint}
        </Txt>
      ) : null}
      {!ok && m.body ? (
        <Txt size={14} color={C.ink3}>
          {m.body}
        </Txt>
      ) : null}
      <Button v={ok ? "ok" : "bad"} title={last ? t("See results", "ফলাফল দেখো") : ok ? t("Continue", "চালিয়ে যাও") : t("Got it", "বুঝেছি")} onPress={onNext} />
    </Animated.View>
  );
}

export default function PracticeSession() {
  const p = useLocalSearchParams<{ mode?: PracticeMode; level?: PracticeLevel; track?: Track; count?: string; category?: string; userMissionTaskId?: string; um?: string }>();
  const { t, n, bn, say } = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const showOffline = useShowOffline();
  const start = useStartPractice();
  const answer = useAnswerPractice();
  const finish = useFinishPractice();
  const [s, setS] = useState<PracticeSessionResponse | null>(null);
  const [i, setI] = useState(0);
  const [value, setValue] = useState<QAnswer | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [res, setRes] = useState<AnswerPracticeResponse | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [combo, setCombo] = useState(0);
  const [wrongOnce, setWrongOnce] = useState(false);
  const [timer, setTimer] = useState<number | null>(null);
  const startedAt = useRef(Date.now());
  const once = useRef(false);

  const begin = () =>
    start.mutate(
      {
        mode: p.mode ?? "QUIZ",
        level: p.level,
        track: p.track,
        count: p.count ? Number(p.count) : undefined,
        category: p.category || undefined,
        userMissionTaskId: p.userMissionTaskId || undefined,
      },
      { onSuccess: (r) => setS(r) },
    );
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = s?.questions?.[i];
  const total = s?.questions?.length ?? 0;
  const flash = !!q?.card;

  // reset per question + HARD timer
  useEffect(() => {
    if (!q) return;
    startedAt.current = Date.now();
    setValue(null);
    setPending(null);
    setRes(null);
    setRevealed(false);
    setTimer(s?.timeLimitSec && !q.card ? s.timeLimitSec : null);
  }, [q?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (timer == null || res) return;
    if (timer <= 0) {
      submit(true);
      return;
    }
    const h = setTimeout(() => setTimer((x) => (x == null ? x : x - 1)), 1000);
    return () => clearTimeout(h);
  }, [timer, res]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (timedOut = false, rating?: FlashRating) => {
    if (!s || !q || answer.isPending) return;
    answer.mutate(
      {
        sessionId: s.sessionId,
        body: {
          questionId: q.id,
          ...(rating ? { rating } : timedOut ? {} : { selectedOptionId: value?.selectedOptionId ?? undefined, answerText: value?.answerText ?? undefined, matches: value?.matches }),
          timeMs: Math.min(3_600_000, Date.now() - startedAt.current),
        },
      },
      {
        onSuccess: (r) => {
          setCombo((c) => (r.isCorrect ? c + 1 : 0));
          if (!r.isCorrect) setWrongOnce(true);
          if (rating) next();
          else setRes(r);
        },
        onError: (e) => {
          if (e instanceof OfflineError) showOffline(i);
        },
      },
    );
  };

  const next = () => {
    if (!s) return;
    if (i + 1 < total) setI(i + 1);
    else
      finish.mutate(s.sessionId, {
        onSuccess: (sum) => {
          qc.setQueryData(qk.practiceSummary(s.sessionId), sum);
          router.replace({ pathname: "/practice/summary", params: { id: s.sessionId, ...(p.um ? { um: p.um } : {}), mode: s.mode, ...(p.category ? { category: p.category } : {}) } });
        },
        onError: (e) => (e instanceof OfflineError ? showOffline(total) : undefined),
      });
  };

  // REVIEW with nothing due: the API answers 409, which is an empty state, not an error
  const nothingDue = start.error instanceof ApiError && start.error.status === 409;
  if (start.error && !nothingDue) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 40 }}><ErrorState error={start.error} onRetry={begin} /></View>;
  if (!s || !q)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 80 }}>
        {nothingDue || (s && !s.questions?.length) ? (
          <View style={{ padding: 28, alignItems: "center", gap: 12 }}>
            <Txt v="h3" center>{say("empty.due").title}</Txt>
            {say("empty.due").body ? <Txt v="cap" center>{say("empty.due").body}</Txt> : null}
            <Button sm v="tinted" icon="left" title={t("Back", "ফিরে যাও")} style={{ alignSelf: "center" }} onPress={() => (router.canGoBack() ? router.back() : router.replace("/practice"))} />
          </View>
        ) : (
          <Loading label={t("Getting questions ready…", "প্রশ্ন সাজানো হচ্ছে…")} />
        )}
      </View>
    );

  const lvl: PracticeLevel = s.level ?? "MEDIUM";
  const showHint = s.hintPolicy === "ALWAYS" || (s.hintPolicy === "AFTER_WRONG" && (wrongOnce || q.type === "FILL_BLANK"));
  const review: QReview | null = res ? { isCorrect: res.isCorrect, correctOptionId: res.correctOptionId, correctMatches: res.correctMatches } : null;
  const last = i + 1 >= total;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <Header i={i} total={total} combo={combo} timer={res ? null : timer} />
      {flash ? (
        <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: Math.max(ins.bottom, 16) + 8, gap: 14 }}>
          <Flashcard q={q} revealed={revealed} onReveal={() => setRevealed(true)} />
          {revealed ? (
            <Animated.View entering={FadeInDown.duration(200)} style={{ gap: 12 }}>
              <Txt size={14} color={C.ink3} center>
                {bn ? q.instructionBn : q.instructionEn}
              </Txt>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {RATINGS.map((r) => (
                  <Pressable
                    key={r.id}
                    disabled={answer.isPending}
                    onPress={() => submit(false, r.id)}
                    accessibilityRole="button"
                    style={({ pressed }) => ({ flex: 1, minWidth: 0, height: 64, borderRadius: 20, backgroundColor: r.bg, borderWidth: 1.5, borderColor: r.fg + "33", alignItems: "center", justifyContent: "center", opacity: pressed || answer.isPending ? 0.7 : 1 })}
                  >
                    <Txt size={16} w="700" color={r.fg} fit={0.75}>
                      {t(r.en, r.bn)}
                    </Txt>
                    <Txt size={12} color={r.fg} lh={1.2}>
                      {t(`${r.days}d`, `${n(r.days)} দিন`)}
                    </Txt>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          ) : (
            <Button title={t("Show meaning", "অর্থ দেখাও")} v="dark" onPress={() => setRevealed(true)} />
          )}
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 14 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {s.track === "MIXED" ? <Tag label={t("Mixed", "মিক্সড")} kind="mix" /> : langTag(q.lang, t)}
              {s.level ? <LevelChip level={lvl} label={t(...levelLabel(lvl))} /> : <Tag label={t("Review", "রিভিউ")} kind="warn" />}
              <Txt size={14} color={C.ink3} style={{ flexShrink: 1 }}>
                {bn ? q.instructionBn : q.instructionEn}
              </Txt>
            </View>
            <Animated.View key={q.id} entering={FadeIn.duration(200)}>
              <QuestionView q={q} value={value} onChange={setValue} review={review} showHint={showHint} pending={pending} setPending={setPending} disabled={answer.isPending} />
            </Animated.View>
          </ScrollView>
          {res ? (
            <Feedback res={res} combo={combo} onNext={next} last={last} />
          ) : (
            <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(ins.bottom, 16) + 8 }}>
              <Button title={t("Check", "চেক করো")} disabled={!isAnswered(q, value)} loading={answer.isPending} onPress={() => submit()} />
            </View>
          )}
        </>
      )}
      {finish.isPending ? (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: 0, backgroundColor: "rgba(242,242,247,.8)", justifyContent: "center" }}>
          <Loading label={t("Saving…", "সেভ হচ্ছে…")} />
        </View>
      ) : null}
    </View>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
