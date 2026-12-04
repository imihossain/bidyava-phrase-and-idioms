/** Exam detail (design 22): facts, rules, previous attempts, start / resume. */
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { Q, mmss, trackTagFor } from "../../../components/blocks";
import { Icon, type IconName } from "../../../components/Icon";
import { Button, Card, LevelChip, Li, List, Screen, Tag, TopBar, Txt, levelLabel } from "../../../components/ui";
import { useExam, useStartAttempt } from "../../../lib/api/hooks";
import type { ExamDetail } from "../../../lib/api/types";
import { useT } from "../../../lib/app";
import { fmtDate as fmtDay, grouped } from "../../../lib/format";
import { C, levelOfDifficulty } from "../../../lib/theme";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ width: "50%", paddingVertical: 10, paddingHorizontal: 4, gap: 2 }}>
      <Txt size={13} color={C.ink3}>
        {label}
      </Txt>
      <Txt size={18} w="700" tabular>
        {value}
      </Txt>
    </View>
  );
}

function Body({ e }: { e: ExamDetail }) {
  const { t, n, pick, bn } = useT();
  const start = useStartAttempt();
  const lvl = levelOfDifficulty(e.difficulty);
  const attempts = e.attempts ?? [];
  const desc = bn ? e.descriptionBn : e.descriptionEn;
  const rules: [IconName, string][] = [
    ["clock", t("The timer keeps running even if you leave the app", "অ্যাপ থেকে বের হলেও টাইমার চলতে থাকবে")],
    ["check", t("Answers save by themselves — come back any time before the time is up", "উত্তর নিজে থেকেই সেভ হয় — সময় শেষের আগে যেকোনো সময় ফিরে আসতে পারবে")],
    ["shield", t("No negative marking", "নেগেটিভ মার্কিং নেই")],
  ];
  const go = () => {
    if (e.inProgressAttemptId) return router.push({ pathname: "/exam/attempt/[id]", params: { id: e.inProgressAttemptId } });
    start.mutate(e.id, { onSuccess: (a) => router.push({ pathname: "/exam/attempt/[id]", params: { id: a.id } }) });
  };
  const fmtDate = (iso: string) => fmtDay(iso, bn);
  return (
    <>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {trackTagFor(e.track, t)}
        {e.isFree ? <Tag label={t("Free", "ফ্রি")} kind="ok" /> : null}
        <LevelChip level={lvl} label={t(...levelLabel(lvl))} />
      </View>
      <Txt v="h1">{pick(e)}</Txt>
      {desc ? (
        <Txt v="body" color={C.ink2}>
          {desc}
        </Txt>
      ) : null}
      <Card pad={12} style={{ flexDirection: "row", flexWrap: "wrap" }} gap={0}>
        <Fact label={t("Questions", "প্রশ্ন")} value={t(`${e.questionCount} questions`, `${n(e.questionCount)}টা MCQ`)} />
        <Fact label={t("Time limit", "সময়সীমা")} value={t(`${e.durationMin} min`, `${n(e.durationMin)} মিনিট`)} />
        <Fact label={t("Pass mark", "পাস মার্ক")} value={`${n(e.passPercent)}%`} />
        <Fact label={t("Taken by", "আগের চেষ্টা")} value={n(grouped(e.participants))} />
      </Card>
      <List header={t("Rules", "নিয়ম")}>
        {rules.map(([ic, txt]) => (
          <Li key={ic} left={<Icon name={ic} size={20} color={C.brand} />} title={txt} />
        ))}
      </List>
      {attempts.length ? (
        <List header={t("Your attempts", "তোমার চেষ্টা")}>
          {[...attempts].reverse().map((a, k) => {
            const no = attempts.length - k;
            const dur = a.submittedAt ? (new Date(a.submittedAt).getTime() - new Date(a.startedAt).getTime()) / 1000 : null;
            return (
              <Li
                key={a.id}
                title={t(`Attempt ${no}`, `চেষ্টা ${n(no)}`)}
                sub={`${fmtDate(a.startedAt)}${dur ? ` · ${n(mmss(dur))} ${t("min", "মিনিট")}` : ""}`}
                right={
                  a.status === "IN_PROGRESS" ? (
                    <Tag label={t("In progress", "চলছে")} kind="warn" />
                  ) : (
                    <Txt size={16} w="700" color={a.passed ? C.ok : C.badInk} tabular>
                      {n(a.score)}/{n(a.totalMarks)}
                    </Txt>
                  )
                }
                onPress={() => router.push({ pathname: a.status === "IN_PROGRESS" ? "/exam/attempt/[id]" : "/exam/result/[id]", params: { id: a.id } })}
              />
            );
          })}
        </List>
      ) : null}
      <View style={{ height: 8 }} />
      {e.locked ? (
        <Button v="gray" icon="lock" title={t("No attempts left", "আর চেষ্টা বাকি নেই")} disabled />
      ) : (
        <Button
          icon="play"
          loading={start.isPending}
          title={e.inProgressAttemptId ? t("Resume exam", "পরীক্ষা চালিয়ে যাও") : t("Start exam", "পরীক্ষা শুরু করো")}
          onPress={go}
        />
      )}
      {e.myAttempts ? <Button v="tinted" icon="trophy" title={t("Leaderboard", "লিডারবোর্ড")} onPress={() => router.push({ pathname: "/leaderboard", params: { exam: e.id } })} /> : null}
    </>
  );
}

export default function ExamScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const q = useExam(slug);
  return (
    <Screen top={<TopBar />}>
      <Q q={q}>{(e) => <Body e={e} />}</Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
