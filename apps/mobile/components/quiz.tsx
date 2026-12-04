/**
 * Question renderers shared by practice and exams (designs 15, 18, 19, 23, 26).
 * Controlled: `value` is the learner's answer, `review` (after checking) colours right/wrong.
 */
import { Pressable, View } from "react-native";
import type { MatchPair, QuestionPublic } from "../lib/api/types";
import { useT } from "../lib/app";
import { C, shadow } from "../lib/theme";
import { SpeakBtn } from "./blocks";
import { Opt, Txt, type OptState } from "./ui";

export interface QAnswer {
  selectedOptionId?: string | null;
  answerText?: string | null;
  matches?: MatchPair[];
}
export interface QReview {
  isCorrect: boolean;
  correctOptionId: string | null;
  correctMatches: MatchPair[] | null;
}

const KEYS = ["A", "B", "C", "D", "E", "F"];
const BN_KEYS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ"];
const BLANK = /_{3,}/;

export const isAnswered = (q: QuestionPublic, a?: QAnswer | null) =>
  !!a && (q.type === "MATCH" ? (a.matches?.length ?? 0) >= (q.match?.left.length ?? 0) && (a.matches?.length ?? 0) > 0 : !!(a.selectedOptionId || a.answerText));

/** the big prompt card: idiom (with speaker) or meaning */
function PromptCard({ q }: { q: QuestionPublic }) {
  const isIdiom = q.type === "MCQ_MEANING" || q.type === "TRUE_FALSE";
  const prompt = q.prompt ?? "";
  return (
    <View style={[{ backgroundColor: C.surface, borderRadius: 26, padding: 20, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 84 }, shadow.soft]}>
      <Txt size={prompt.length > 80 ? 18 : prompt.length > 40 ? 20 : 26} w="700" style={{ flex: 1, minWidth: 0, letterSpacing: -0.5 }}>
        {prompt}
      </Txt>
      {isIdiom && prompt ? <SpeakBtn text={prompt.split("\n")[0]} lang={q.lang} bg={C.brand50} /> : null}
    </View>
  );
}

function Choices({ q, value, onChange, review, disabled, bnKeys }: { q: QuestionPublic; value?: QAnswer | null; onChange: (a: QAnswer) => void; review?: QReview | null; disabled?: boolean; bnKeys?: boolean }) {
  const sel = value?.selectedOptionId;
  const keys = bnKeys && q.lang === "BN" ? BN_KEYS : KEYS;
  return (
    <View style={{ gap: 10 }}>
      {(q.options ?? []).map((o, i) => {
        let state: OptState = sel === o.id ? "sel" : "idle";
        if (review) {
          if (o.id === review.correctOptionId) state = "ok";
          else if (o.id === sel) state = "bad";
          else state = "dim";
        }
        return <Opt key={o.id} k={keys[i] ?? String(i + 1)} text={o.text} state={state} disabled={disabled || !!review} onPress={() => onChange({ selectedOptionId: o.id })} />;
      })}
    </View>
  );
}

function FillBlank({ q, value, onChange, review, disabled, showHint }: { q: QuestionPublic; value?: QAnswer | null; onChange: (a: QAnswer) => void; review?: QReview | null; disabled?: boolean; showHint: boolean }) {
  const { t } = useT();
  const options = q.options ?? [];
  const chosen = options.find((o) => o.id === value?.selectedOptionId);
  const [before, after] = (q.prompt ?? "").split(BLANK);
  const fillColor = review ? (review.isCorrect ? C.ok : C.bad) : C.brand;
  return (
    <View style={{ gap: 14 }}>
      <View style={[{ backgroundColor: C.surface, borderRadius: 24, padding: 20, gap: 10 }, shadow.soft]}>
        <Txt size={20} lh={1.6} w="500">
          {before}
          <Txt size={20} w="700" color={chosen ? fillColor : C.ink3} style={{ textDecorationLine: "underline" }}>
            {chosen ? ` ${chosen.text} ` : " ________ "}
          </Txt>
          {after ?? ""}
        </Txt>
        {showHint && q.hint ? (
          <Txt size={14} color={C.ink3}>
            {t("Hint: ", "ইঙ্গিত: ")}
            {q.hint}
          </Txt>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
        {options.map((o) => {
          const on = o.id === value?.selectedOptionId;
          const right = review && o.id === review.correctOptionId;
          return (
            <Pressable
              key={o.id}
              disabled={disabled || !!review}
              onPress={() => onChange({ selectedOptionId: on ? null : o.id })}
              accessibilityRole="button"
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                minHeight: 44,
                maxWidth: "100%",
                borderRadius: 22,
                justifyContent: "center",
                backgroundColor: right ? C.ok50 : on ? C.brand50 : C.surface,
                borderWidth: on || right ? 2 : 1,
                borderColor: right ? C.okFill : on ? C.brand : C.line,
                opacity: on && !review ? 0.5 : 1,
              }}
            >
              <Txt size={16} w="600" color={right ? C.ok : C.ink}>
                {o.text}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Match({ q, value, onChange, review, disabled, pending, setPending }: { q: QuestionPublic; value?: QAnswer | null; onChange: (a: QAnswer) => void; review?: QReview | null; disabled?: boolean; pending: string | null; setPending: (id: string | null) => void }) {
  const { t, n } = useT();
  const pairs = value?.matches ?? [];
  const left = q.match?.left ?? [];
  const right = q.match?.right ?? [];
  const leftOf = (rid: string) => pairs.find((p) => p.rightId === rid)?.leftId;
  const pairIndex = (lid?: string) => (lid ? pairs.findIndex((p) => p.leftId === lid) : -1);
  const okPair = (p?: MatchPair) => !!p && !!review?.correctMatches?.some((c) => c.leftId === p.leftId && c.rightId === p.rightId);

  const tapLeft = (id: string) => {
    if (disabled || review) return;
    if (pairs.some((p) => p.leftId === id)) {
      onChange({ matches: pairs.filter((p) => p.leftId !== id) });
      setPending(null);
    } else setPending(pending === id ? null : id);
  };
  const tapRight = (id: string) => {
    if (disabled || review || !pending) return;
    onChange({ matches: [...pairs.filter((p) => p.rightId !== id && p.leftId !== pending), { leftId: pending, rightId: id }] });
    setPending(null);
  };
  const tile = (key: string, text: string, state: "idle" | "sel" | "paired" | "ok" | "bad", onPress: () => void) => {
    const s = {
      idle: [C.surface, C.line, 1, C.ink],
      sel: ["#E8F6F1", C.brand, 2, C.ink],
      paired: ["#EEF7F3", "#A7E3BF", 2, C.ink3],
      ok: [C.ok50, C.okFill, 2, C.ok],
      bad: [C.bad50, C.bad, 2, C.badInk],
    }[state] as [string, string, number, string];
    return (
      <Pressable key={key} onPress={onPress} accessibilityRole="button" style={{ minHeight: 64, borderRadius: 18, backgroundColor: s[0], borderColor: s[1], borderWidth: s[2], alignItems: "center", justifyContent: "center", padding: 10 }}>
        <Txt size={15} w="500" color={s[3]} center>
          {text}
        </Txt>
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
          {left.map((o) => {
            const i = pairIndex(o.id);
            const st = review ? (okPair(pairs[i]) ? "ok" : "bad") : pending === o.id ? "sel" : i >= 0 ? "paired" : "idle";
            return tile(o.id, o.text, st, () => tapLeft(o.id));
          })}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
          {right.map((o) => {
            const lid = leftOf(o.id);
            const p = pairs.find((x) => x.rightId === o.id);
            const st = review ? (okPair(p) ? "ok" : "bad") : lid ? "paired" : "idle";
            return tile(o.id, o.text, st, () => tapRight(o.id));
          })}
        </View>
      </View>
      <Txt size={14} color={C.ink3} center>
        {t(`${pairs.length} of ${left.length} matched`, `${n(left.length)}টার মধ্যে ${n(pairs.length)}টা মিলেছে`)}
      </Txt>
    </View>
  );
}

/** one question, any type except flashcards */
export function QuestionView({
  q,
  value,
  onChange,
  review,
  disabled,
  showHint = false,
  pending = null,
  setPending = () => undefined,
  bnKeys,
}: {
  q: QuestionPublic;
  value?: QAnswer | null;
  onChange: (a: QAnswer) => void;
  review?: QReview | null;
  disabled?: boolean;
  showHint?: boolean;
  pending?: string | null;
  setPending?: (id: string | null) => void;
  /** ক খ গ ঘ option keys for Bangla questions (exams) */
  bnKeys?: boolean;
}) {
  const { bn } = useT();
  if (q.type === "MATCH")
    return (
      <View style={{ gap: 16 }}>
        <Txt size={24} w="700" style={{ letterSpacing: -0.4 }}>
          {q.prompt || (bn ? q.instructionBn : q.instructionEn)}
        </Txt>
        <Match q={q} value={value} onChange={onChange} review={review} disabled={disabled} pending={pending} setPending={setPending} />
      </View>
    );
  if (q.type === "FILL_BLANK") return <FillBlank q={q} value={value} onChange={onChange} review={review} disabled={disabled} showHint={showHint} />;
  return (
    <View style={{ gap: 18 }}>
      <PromptCard q={q} />
      {showHint && q.hint ? (
        <Txt size={14} color={C.ink3}>
          {bn ? "ইঙ্গিত: " : "Hint: "}
          {q.hint}
        </Txt>
      ) : null}
      <Choices q={q} value={value} onChange={onChange} review={review} disabled={disabled} bnKeys={bnKeys} />
    </View>
  );
}

/** flagged question ids per exam attempt (kept for the app session; the API has no flag field) */
export const examFlags = new Map<string, Set<string>>();
