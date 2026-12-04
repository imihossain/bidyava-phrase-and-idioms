/** Answer review (design 26): all / wrong / flagged, your answer vs the right one, add the misses to practice. */
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { EmptyState, Q } from "../../../../components/blocks";
import { Icon } from "../../../../components/Icon";
import { examFlags } from "../../../../components/quiz";
import { useToast } from "../../../../components/toast";
import { Button, Card, Chip, ChipRow, Screen, Tag, TopBar, Txt } from "../../../../components/ui";
import { useAttempt, useMarkLearned } from "../../../../lib/api/hooks";
import type { ExamAttemptQuestion, ExamAttemptResponse } from "../../../../lib/api/types";
import { useT } from "../../../../lib/app";
import { C } from "../../../../lib/theme";

type F = "ALL" | "WRONG" | "FLAGGED";

/** human text of what the learner answered */
function answerText(q: ExamAttemptQuestion) {
  const a = q.answer;
  if (!a) return null;
  if (a.selectedOptionId) return (q.options ?? []).find((o) => o.id === a.selectedOptionId)?.text ?? null;
  if (a.answerText) return a.answerText;
  if (a.matches?.length && q.match) return a.matches.map((m) => `${q.match!.left.find((l) => l.id === m.leftId)?.text} → ${q.match!.right.find((r) => r.id === m.rightId)?.text}`).join("\n");
  return null;
}

function Row({ label, text, ok }: { label: string; text: string; ok: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 14, backgroundColor: ok ? C.ok50 : C.bad50 }}>
      <Icon name={ok ? "check" : "x"} size={18} color={ok ? C.ok : C.bad} stroke={2.6} />
      <Txt size={15.5} w="500" style={{ flex: 1, minWidth: 0 }}>
        {text}
      </Txt>
      <Txt size={12.5} w="600" color={ok ? C.ok : C.badInk} style={{ flexShrink: 0, maxWidth: "35%" }} lines={2}>
        {label}
      </Txt>
    </View>
  );
}

function Body({ a }: { a: ExamAttemptResponse }) {
  const { t, n } = useT();
  const toast = useToast();
  const learn = useMarkLearned();
  const [f, setF] = useState<F>("WRONG");
  const flags = examFlags.get(a.id) ?? new Set<string>();
  const questions = a.questions ?? [];
  const wrong = questions.filter((q) => q.review && !q.review.isCorrect);
  const list = f === "ALL" ? questions : f === "WRONG" ? wrong : questions.filter((q) => flags.has(q.id));
  const wrongItems = [...new Set(wrong.map((q) => q.review?.item?.id).filter(Boolean) as string[])];
  const addAll = async () => {
    await Promise.all(wrongItems.map((id) => learn.mutateAsync({ id, learned: true }).catch(() => null)));
    toast(t(`${wrongItems.length} added to your reviews`, `${n(wrongItems.length)}টা রিভিউয়ের তালিকায় যোগ হলো`), { icon: "rotate" });
  };
  return (
    <>
      <ChipRow>
        <Chip label={`${t("All", "সব")} ${n(questions.length)}`} on={f === "ALL"} onPress={() => setF("ALL")} />
        <Chip label={`${t("Wrong", "ভুল")} ${n(wrong.length)}`} on={f === "WRONG"} onPress={() => setF("WRONG")} />
        <Chip label={`${t("Flagged", "চিহ্নিত")} ${n(flags.size)}`} on={f === "FLAGGED"} onPress={() => setF("FLAGGED")} />
      </ChipRow>
      {list.length === 0 ? <EmptyState icon="check" title={f === "WRONG" ? t("No wrong answers!", "একটাও ভুল নেই!") : t("Nothing here", "এখানে কিছু নেই")} /> : null}
      {list.map((q) => {
        const no = questions.indexOf(q) + 1;
        const r = q.review;
        const mine = answerText(q);
        return (
          <Card key={q.id} pad={18} gap={10}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Txt size={14} color={C.ink3}>
                {t(`Question ${no}`, `প্রশ্ন ${n(no)}`)}
              </Txt>
              {r ? <Tag label={r.isCorrect ? t("Right", "ঠিক") : t("Wrong", "ভুল")} kind={r.isCorrect ? "ok" : "bad"} /> : null}
            </View>
            <Txt size={(q.prompt ?? "").length > 60 ? 17 : 20} w="700">
              {q.prompt ?? ""}
            </Txt>
            {r && !r.isCorrect ? <Row label={t("your answer", "তোমার উত্তর")} text={mine ?? t("(skipped)", "(বাদ পড়েছে)")} ok={false} /> : null}
            {r?.correctAnswer ? <Row label={t("correct", "সঠিক")} text={r.correctAnswer} ok /> : null}
            {r?.explanation ? (
              <Txt size={14} color={C.ink2} lh={1.5}>
                {r.explanation}
              </Txt>
            ) : null}
          </Card>
        );
      })}
      {wrongItems.length ? (
        <Button icon="plus" loading={learn.isPending} title={t(`Add ${wrongItems.length} misses to practice`, `ভুল ${n(wrongItems.length)}টা প্র্যাকটিসে যোগ করো`)} onPress={addAll} />
      ) : null}
    </>
  );
}

export default function Review() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useT();
  const q = useAttempt(id);
  return (
    <Screen top={<TopBar title={t("Check answers", "উত্তর মিলিয়ে দেখো")} />}>
      <Q q={q}>{(a) => <Body a={a} />}</Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../../components/ErrorScreen";
