/** Leaderboard (design 27): this week / all time XP, or one exam's best scores; podium, list, my row. */
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { EmptyState, Q } from "../../components/blocks";
import { Avatar, Card, Grad, Screen, Seg, TopBar, Txt } from "../../components/ui";
import { useExamBoard, useExams, useXpBoard } from "../../lib/api/hooks";
import type { LeaderboardEntry, LeaderboardResponse } from "../../lib/api/types";
import { useT } from "../../lib/app";
import { grouped } from "../../lib/format";
import { C, num, type GradientName } from "../../lib/theme";

type Tab = "week" | "all" | "exam";
const AV: GradientName[] = ["orange", "blue", "green", "red", "blue", "purple", "teal", "pink", "indigo"];
const MEDAL: Record<number, readonly [string, string]> = { 1: ["#FFD54A", "#F5A623"], 2: ["#E4E6EB", "#B9BDC6"], 3: ["#F2B27A", "#D9823F"] };

function useFmt(isExam: boolean) {
  const { n } = useT();
  return (e: LeaderboardEntry) => (isExam ? `${n(num(e.score))}/${n(e.totalMarks ?? 0)}` : n(grouped(e.score)));
}

function Medal({ rank }: { rank: number }) {
  const { n } = useT();
  return (
    <Grad colors={MEDAL[rank] ?? MEDAL[3]} style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "rgba(255,255,255,.7)" }}>
      <Txt size={17} w="700" color={rank === 1 ? "#8A5A00" : rank === 2 ? "#5E6270" : "#7A3E10"}>
        {n(rank)}
      </Txt>
    </Grad>
  );
}

function Podium({ top, isExam }: { top: LeaderboardEntry[]; isExam: boolean }) {
  const fmt = useFmt(isExam);
  const order = [top[1], top[0], top[2]];
  const h = [150, 206, 114];
  const lift = [56, 0, 92];
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10, marginTop: 8 }}>
      {order.map((e, k) =>
        e ? (
          <View key={e.userId} style={{ flex: 1, minWidth: 0, alignItems: "center", paddingTop: lift[k] }}>
            <View style={{ borderWidth: 3, borderColor: "#fff", borderRadius: 60 }}>
              <Avatar name={e.name} size={k === 1 ? 60 : 52} grad={AV[(Math.max(1, num(e.rank, 1)) - 1) % AV.length]} />
            </View>
            <Txt size={15} w="600" style={{ marginTop: 6, maxWidth: "100%" }} lines={1} center>
              {e.name || "—"}
            </Txt>
            <Txt size={13.5} color={C.ink3} style={{ marginBottom: 10 }} lines={1} tabular>
              {fmt(e)}
              {isExam ? "" : " XP"}
            </Txt>
            {k === 1 ? (
              <Grad name="brand" style={{ alignSelf: "stretch", height: h[k], borderTopLeftRadius: 20, borderTopRightRadius: 20, alignItems: "center", paddingTop: 10 }}>
                <Medal rank={e.rank} />
              </Grad>
            ) : (
              <View style={{ alignSelf: "stretch", height: h[k] - lift[k], borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: C.brand50, alignItems: "center", paddingTop: 10 }}>
                <Medal rank={e.rank} />
              </View>
            )}
          </View>
        ) : (
          <View key={k} style={{ flex: 1 }} />
        ),
      )}
    </View>
  );
}

function Board({ d, isExam }: { d: LeaderboardResponse; isExam: boolean }) {
  const { t, n } = useT();
  const fmt = useFmt(isExam);
  const all = d.items ?? [];
  if (!all.length) return <EmptyState icon="trophy" title={t("No one here yet", "এখানে এখনো কেউ নেই")} body={t("Be the first on the board.", "বোর্ডে প্রথম নাম তোমার হোক।")} />;
  const podium = all.slice(0, 3);
  const rest = all.slice(3);
  const me = d.me;
  const meInList = me && all.some((e) => e.isMe);
  return (
    <>
      <Podium top={podium} isExam={isExam} />
      {rest.length ? (
        <Card pad={0} gap={0} style={{ marginTop: -14, borderTopLeftRadius: 22, borderTopRightRadius: 22 }}>
          {rest.map((e, k) => (
            <View
              key={e.userId}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderTopWidth: k ? 0.5 : 0,
                borderColor: C.sep,
                marginLeft: k ? 16 : 0,
                paddingLeft: k ? 0 : 16,
                backgroundColor: e.isMe ? C.brand50 : undefined,
              }}
            >
              <Txt size={16} w="700" color={C.ink3} style={{ minWidth: 24 }} tabular>
                {n(e.rank)}
              </Txt>
              <Avatar name={e.name} size={36} grad={AV[(Math.max(1, num(e.rank, 1)) - 1) % AV.length]} />
              <Txt size={16} w="500" style={{ flex: 1, minWidth: 0 }} lines={1}>
                {e.isMe ? t("You · ", "তুমি · ") : ""}
                {e.name}
              </Txt>
              <Txt size={16} w="700" tabular style={{ flexShrink: 0 }}>
                {fmt(e)}
              </Txt>
            </View>
          ))}
        </Card>
      ) : null}
      {me && !meInList ? (
        <Grad name="brand" style={{ borderRadius: 26, padding: 16, flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6 }}>
          <Txt size={17} w="700" color="#fff" tabular>
            #{n(me.rank)}
          </Txt>
          <Avatar name={me.name} size={36} grad="orange" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt size={17} w="600" color="#fff" lines={1}>
              {t("You · ", "তুমি · ")}
              {me.name}
            </Txt>
            <Txt size={12.5} color="rgba(255,255,255,.85)" lines={1}>
              {isExam
                ? t(`${me.percentage ?? 0}% best score`, `সেরা স্কোর ${n(Math.round(me.percentage ?? 0))}%`)
                : t(`of ${grouped(d.total)} learners`, `${n(grouped(d.total))} জনের মধ্যে`)}
            </Txt>
          </View>
          <Txt size={17} w="700" color="#fff" tabular style={{ flexShrink: 0 }}>
            {fmt(me)}
          </Txt>
        </Grad>
      ) : null}
    </>
  );
}

function ExamBoard({ examId }: { examId: string }) {
  const { t } = useT();
  const q = useExamBoard(examId);
  if (!examId) return <EmptyState icon="clipboard" title={t("Take an exam first", "আগে একটা পরীক্ষা দাও")} />;
  return <Q q={q}>{(d) => <Board d={d} isExam />}</Q>;
}

export default function Leaderboard() {
  const { exam } = useLocalSearchParams<{ exam?: string }>();
  const { t } = useT();
  const [tab, setTab] = useState<Tab>(exam ? "exam" : "week");
  const week = useXpBoard("week");
  const all = useXpBoard("all");
  const exams = useExams({});
  const examId = exam ?? exams.data?.items?.find((e) => (e.myAttempts ?? 0) > 0)?.id ?? "";
  return (
    <Screen top={<TopBar title={t("Leaderboard", "লিডারবোর্ড")} />}>
      <Seg
        items={[
          { id: "week", label: t("This week", "এই সপ্তাহ") },
          { id: "all", label: t("All time", "সব সময়") },
          { id: "exam", label: t("This exam", "এই পরীক্ষা") },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "exam" ? <ExamBoard examId={examId} /> : <Q q={tab === "week" ? week : all}>{(d) => <Board d={d} isExam={false} />}</Q>}
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
