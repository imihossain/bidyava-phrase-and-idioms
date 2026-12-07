/**
 * Practice session (designs 14–19): flashcards with self-rating, MCQ / reverse / fill blank /
 * true-false / match, HARD 20 s timer, inline feedback panel (16/17), then the summary (20).
 * Params: mode, level, track, count, category, userMissionTaskId, um (user mission id, for "day complete").
 */
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, { Easing, FadeIn, FadeInDown, SlideInDown, interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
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

function Header({ i, done, total, combo, timer }: { i: number; done: number; total: number; combo: number; timer: number | null }) {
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
        <View style={{ width: `${ratio(Math.min(done, total), total) * 100}%`, height: "100%", backgroundColor: C.brand, borderRadius: 3 }} />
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

function Flashcard({ q, flipped, onToggle }: { q: PracticeQuestion; flipped: boolean; onToggle: () => void }) {
  const { t, bn } = useT();
  const c = q.card!;
  const it = c.item;
  const lvl = levelOfDifficulty(it.difficulty);
  const primary = it.lang === "BN" ? it.meaningEn : bn ? it.meaningBn : it.meaningEn;
  const secondary = it.lang === "BN" ? it.meaningBn : bn ? it.meaningEn : it.meaningBn;

  const progress = useSharedValue(flipped ? 1 : 0);
  useEffect(() => {
    progress.value = withTiming(flipped ? 1 : 0, { duration: 520, easing: Easing.out(Easing.cubic) });
  }, [flipped, progress]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1400 },
      { scale: interpolate(progress.value, [0, 0.5, 1], [1, 0.96, 1]) },
      { rotateY: `${interpolate(progress.value, [0, 1], [0, 180])}deg` },
    ],
    opacity: progress.value < 0.5 ? 1 : 0,
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1400 },
      { scale: interpolate(progress.value, [0, 0.5, 1], [1, 0.96, 1]) },
      { rotateY: `${interpolate(progress.value, [0, 1], [180, 360])}deg` },
    ],
    opacity: progress.value >= 0.5 ? 1 : 0,
  }));

  const faceStyle = {
    position: "absolute" as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 22,
    alignItems: "center" as const,
    gap: 10,
    backfaceVisibility: "hidden" as const,
  };

  const frontShadow = {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.line,
  };

  const backShadow = {
    backgroundColor: C.mint,
    borderWidth: 1.5,
    borderColor: "rgba(11, 138, 111, 0.22)",
  };

  const titleSize = (it.text ?? "").length > 28 ? 24 : (it.text ?? "").length > 18 ? 28 : 34;

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ expanded: flipped }}
      accessibilityLabel={flipped ? t("Show front of card", "কার্ডের সামনের দিক দেখাও") : t("Flip card to see answer", "উত্তর দেখতে কার্ড উল্টাও")}
      style={{ flex: 1, minHeight: 360 }}
    >
      <Animated.View pointerEvents={flipped ? "none" : "auto"} style={[faceStyle, frontShadow, frontStyle]}>
        <View style={{ alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <View style={{ flexDirection: "row", gap: 6, flexShrink: 1 }}>
            {langTag(it.lang, t)}
            <LevelChip level={lvl} label={t(...levelLabel(lvl))} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: C.surface2, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
            <Icon name="rotate" size={12} color={C.ink3} />
            <Txt size={12} w="600" color={C.ink3} fit={0.8}>{t("Tap to flip", "উল্টাতে চাপো")}</Txt>
          </View>
        </View>
        <ScrollView style={{ flex: 1, alignSelf: "stretch" }} contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 16, paddingVertical: 8 }} showsVerticalScrollIndicator={false}>
          <Txt size={titleSize} w="700" center style={{ letterSpacing: -0.6, maxWidth: "100%" }}>
            {it.text}
          </Txt>
          <SpeakBtn text={it.text} lang={it.lang} bg={C.brand50} />
          <Txt size={13.5} color={C.ink3} center style={{ marginTop: 4 }}>
            {t("Try to recall the meaning, then tap to flip", "অর্থটা মনে করার চেষ্টা করো, তারপর উল্টাও")}
          </Txt>
        </ScrollView>
      </Animated.View>

      <Animated.View pointerEvents={flipped ? "auto" : "none"} style={[faceStyle, backShadow, backStyle]}>
        <View style={{ alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Txt size={13} w="700" color={C.brand} lines={1} style={{ flex: 1 }}>
            {it.text}
          </Txt>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(11, 138, 111, 0.12)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
            <Icon name="rotate" size={12} color={C.brand} />
            <Txt size={12} w="600" color={C.brand} fit={0.8}>{t("Tap to flip back", "সামনে ফিরতে চাপো")}</Txt>
          </View>
        </View>
        <Divider style={{ alignSelf: "stretch", backgroundColor: "rgba(11, 138, 111, 0.16)" }} />
        <ScrollView style={{ flex: 1, alignSelf: "stretch" }} contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 6 }} showsVerticalScrollIndicator={false}>
          <Txt size={22} w="700" center style={{ maxWidth: "100%" }}>
            {primary}
          </Txt>
          <Txt size={16} color={C.ink2} center style={{ maxWidth: "100%" }}>
            {secondary}
          </Txt>
          {c.example ? (
            <View style={{ backgroundColor: "#FFFFFF", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, marginTop: 4, alignSelf: "stretch" }}>
              <Txt size={14.5} color={C.ink2} center>
                “{c.example.sentence}”
              </Txt>
            </View>
          ) : null}
          {c.equivalent ? (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "rgba(11, 138, 111, 0.1)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, maxWidth: "100%", marginTop: 2 }}>
              <Icon name="swap" size={13} color={C.brand} />
              <Txt size={13.5} w="600" color={C.brand} center style={{ flexShrink: 1 }}>
                {c.equivalent.text}
              </Txt>
            </View>
          ) : null}
        </ScrollView>
      </Animated.View>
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
  const [flipped, setFlipped] = useState(false);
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
  const total = s?.totalQuestions ?? s?.questions?.length ?? 0;
  const flash = !!q?.card;

  // reset per question + HARD timer
  useEffect(() => {
    if (!q) return;
    startedAt.current = Date.now();
    setValue(null);
    setPending(null);
    setRes(null);
    setRevealed(false);
    setFlipped(false);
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
          setS((prev) => {
            if (!prev) return prev;
            const hasNext = r.nextQuestion && !prev.questions.some((x) => x.id === r.nextQuestion!.id);
            return {
              ...prev,
              ...(r.currentLevel !== undefined ? { currentLevel: r.currentLevel } : {}),
              ...(r.hintPolicy !== undefined ? { hintPolicy: r.hintPolicy } : {}),
              ...(r.timeLimitSec !== undefined ? { timeLimitSec: r.timeLimitSec } : {}),
              ...(r.xpPerCorrect !== undefined ? { xpPerCorrect: r.xpPerCorrect } : {}),
              questions: hasNext ? [...prev.questions, r.nextQuestion!] : prev.questions,
            };
          });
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

  const lvl: PracticeLevel = (s.level === "AUTO" ? s.currentLevel : s.level) ?? "MEDIUM";
  const showHint = s.hintPolicy === "ALWAYS" || (s.hintPolicy === "AFTER_WRONG" && (wrongOnce || q.type === "FILL_BLANK"));
  const review: QReview | null = res ? { isCorrect: res.isCorrect, correctOptionId: res.correctOptionId, correctMatches: res.correctMatches } : null;
  const last = i + 1 >= total;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <Header i={i} done={i + (res || revealed ? 1 : 0)} total={total} combo={combo} timer={res ? null : timer} />
      {flash ? (
        <View style={{ flex: 1, paddingHorizontal: 16, paddingBottom: Math.max(ins.bottom, 16) + 8, gap: 14 }}>
          <Flashcard
            q={q}
            flipped={flipped}
            onToggle={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
              setFlipped((f) => !f);
              setRevealed(true);
            }}
          />
          {revealed ? (
            <Animated.View entering={FadeInDown.duration(200)} style={{ backgroundColor: C.surface, borderRadius: 24, padding: 12, gap: 10, borderWidth: 1, borderColor: C.line }}>
              <Txt size={13} w="600" color={C.ink2} center>
                {say("srs.prompt").title}
              </Txt>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {RATINGS.map((r) => (
                  <Pressable
                    key={r.id}
                    disabled={answer.isPending}
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => undefined);
                      submit(false, r.id);
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => ({ flex: 1, minWidth: 0, height: 60, paddingHorizontal: 4, borderRadius: 16, backgroundColor: r.bg, borderWidth: 1.5, borderColor: r.fg + "38", alignItems: "center", justifyContent: "center", gap: 2, transform: [{ scale: pressed ? 0.97 : 1 }], opacity: answer.isPending ? 0.6 : 1 })}
                  >
                    <Txt size={15} w="700" color={r.fg} fit={0.75}>
                      {t(r.en, r.bn)}
                    </Txt>
                    <Txt size={11.5} w="600" color={r.fg} lh={1.2} fit={0.8} style={{ opacity: 0.85 }}>
                      {t(`${r.days}d`, `${n(r.days)} দিন`)}
                    </Txt>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          ) : (
            <Button
              title={t("Show meaning", "অর্থ দেখাও")}
              v="dark"
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                setFlipped(true);
                setRevealed(true);
              }}
            />
          )}
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 14 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {s.track === "MIXED" ? <Tag label={t("Mixed", "মিক্সড")} kind="mix" /> : langTag(q.lang, t)}
              {s.level ? (
                <LevelChip
                  level={s.level === "AUTO" ? "AUTO" : lvl}
                  label={s.level === "AUTO" ? t(`Auto · ${levelLabel(lvl)[0]}`, `অটো · ${levelLabel(lvl)[1]}`) : t(...levelLabel(lvl))}
                />
              ) : (
                <Tag label={t("Review", "রিভিউ")} kind="warn" />
              )}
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
