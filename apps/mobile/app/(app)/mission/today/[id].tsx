/** Mission today (design 30): week strip, day title + ring, today's tasks, today's items, next unlock. */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { EmptyState, Q } from "../../../../components/blocks";
import { Icon, type IconName } from "../../../../components/Icon";
import { useToast } from "../../../../components/toast";
import { Button, Card, Check, DayDot, IconBtn, Ring, Screen, Sheet, Sym, TopBar, Txt } from "../../../../components/ui";
import { useLeaveMission, useMissionToday } from "../../../../lib/api/hooks";
import type { MissionTodayResponse, UserTask } from "../../../../lib/api/types";
import { useT } from "../../../../lib/app";
import { C, ratio, type GradientName } from "../../../../lib/theme";

const WD_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WD_BN = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
const WDF_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WDF_BN = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const TASK: Record<UserTask["type"], [IconName, GradientName]> = {
  LEARN_ITEMS: ["book", "blue"],
  REVIEW: ["rotate", "orange"],
  QUIZ: ["zap", "brand"],
  PRACTICE: ["layers", "purple"],
  EXAM: ["clipboard", "indigo"],
};
/** "2026-12-03" → weekday index, in local time */
const wd = (day: string | null | undefined) => {
  const d = day ? new Date(`${day.slice(0, 10)}T00:00:00`).getDay() : NaN;
  return Number.isFinite(d) ? d : 0;
};

function TaskRow({ task, um, first }: { task: UserTask; um: string; first: boolean }) {
  const { t, n, pick } = useT();
  const [ic, gr] = TASK[task.type] ?? TASK.QUIZ;
  const start = () => {
    if (task.type === "EXAM" && task.examSlug) return router.push(`/exam/${task.examSlug}`);
    const p = task.practice;
    router.push({
      pathname: "/practice/session",
      params: p
        ? { mode: p.mode, track: p.track, count: String(p.count), userMissionTaskId: p.userMissionTaskId, um }
        : { mode: task.type === "REVIEW" ? "REVIEW" : "QUIZ", count: String(task.targetCount), userMissionTaskId: task.id, um },
    });
  };
  return (
    <Pressable
      onPress={task.completed ? undefined : start}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingRight: 14, paddingLeft: 14, borderTopWidth: first ? 0 : 0.5, borderColor: C.sep, backgroundColor: pressed && !task.completed ? "#F2F2F4" : "transparent" })}
    >
      <Check on={task.completed} size={24} />
      <Sym icon={ic} grad={task.completed ? "gray" : gr} size={36} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={16.5} w="600" color={task.completed ? C.ink3 : C.ink} style={task.completed ? { textDecorationLine: "line-through" } : undefined}>
          {pick(task)}
        </Txt>
        <Txt size={13.5} color={C.ink3} tabular>
          {task.completed
            ? t(`${task.progress} / ${task.targetCount} done`, `${n(task.progress)} / ${n(task.targetCount)} শেষ`)
            : task.type === "EXAM"
              ? t("Pass to finish the mission", "পাস করলেই মিশন শেষ")
              : t(`${task.progress} / ${task.targetCount}`, `${n(task.progress)} / ${n(task.targetCount)}`)}
        </Txt>
      </View>
      {task.completed ? null : <Button sm title={task.progress ? t("Resume", "চালাও") : t("Start", "শুরু")} height={40} onPress={start} style={{ paddingHorizontal: 14, flexShrink: 0 }} />}
    </Pressable>
  );
}

function Body({ d, onMore }: { d: MissionTodayResponse; onMore: () => void }) {
  const { t, n, pick, bn, say } = useT();
  const run = d.userMission;
  const day = d.day;
  const days = run.days ?? [];
  const total = run.mission?.durationDays ?? days.length;
  const start = Math.max(0, Math.min((run.currentDay ?? 1) - 4, total - 7));
  const strip = days.slice(start, start + 7);
  const allDone = !!day && day.tasksTotal > 0 && day.tasksDone >= day.tasksTotal;
  const dayInfo = days.find((x) => x.dayNumber === day?.dayNumber);
  const items = d.items ?? [];
  if (run.status === "FAILED" || run.status === "ABANDONED") {
    const m = say("mission.failed");
    return (
      <EmptyState icon="flag" title={m.title} body={m.body} action={<Button icon="rotate" title={t("Start again", "আবার শুরু করো")} onPress={onMore} />} />
    );
  }
  const grace = run.missedDays > 0 && day?.isCatchUp ? say("mission.grace_used", { left: run.graceLeft }) : null;
  return (
    <>
      <Card pad={12} style={{ flexDirection: "row", justifyContent: "space-between", gap: 2 }}>
        {strip.map((x) => {
          const now = x.dayNumber === day?.dayNumber;
          return (
            <View key={x.dayNumber} style={{ flex: 1, minWidth: 0, alignItems: "center", gap: 6 }}>
              <Txt size={12} color={C.ink3} lines={1} fit={0.8}>
                {(bn ? WD_BN : WD_EN)[wd(x.unlocksOn)]}
              </Txt>
              {x.status === "LOCKED" && !now ? (
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.surface2, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="lock" size={16} color={C.ink3} />
                </View>
              ) : (
                <DayDot size={36} label={n(x.dayNumber)} state={x.status === "COMPLETED" ? "done" : now ? "now" : x.status === "MISSED" ? "missed" : "todo"} />
              )}
            </View>
          );
        })}
      </Card>
      {grace ? (
        <Card kind="peach" gap={2}>
          <Txt size={15} w="600">
            {grace.title}
          </Txt>
          {grace.body ? (
            <Txt size={13.5} color={C.ink2}>
              {grace.body}
            </Txt>
          ) : null}
        </Card>
      ) : null}
      {day ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 4 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt size={14} color={C.ink3}>
                {t(`Day ${day.dayNumber}`, `দিন ${n(day.dayNumber)}`)}
                {dayInfo ? ` · ${(bn ? WDF_BN : WDF_EN)[wd(dayInfo.unlocksOn)]}` : ""}
              </Txt>
              <Txt size={24} w="700" style={{ letterSpacing: -0.4 }}>
                {pick(day)}
              </Txt>
            </View>
            <Ring value={ratio(day.tasksDone, day.tasksTotal)} size={60} thick={6} inner={C.bg}>
              <Txt size={15} w="700" tabular fit={0.7} style={{ maxWidth: 46 }}>
                {n(day.tasksDone)}/{n(day.tasksTotal)}
              </Txt>
            </Ring>
          </View>
          <Card pad={0} gap={0}>
            {(day.tasks ?? []).map((task, i) => (
              <TaskRow key={task.id} task={task} um={run.id} first={i === 0} />
            ))}
          </Card>
          {allDone ? (
            <Button
              icon="check"
              v="ok"
              title={t("Day done — see summary", "দিন শেষ — দেখো")}
              onPress={() => router.push(run.status === "COMPLETED" ? { pathname: "/mission/complete/[id]", params: { id: run.id } } : { pathname: "/mission/day-complete", params: { id: run.id } })}
            />
          ) : null}
        </>
      ) : (
        <Card kind="mint" pad={18} gap={4}>
          <Txt size={18} w="700">
            {t("All caught up", "আজকের সব কাজ শেষ")}
          </Txt>
          <Txt size={14} color={C.ink2}>
            {t("Come back when the next day opens.", "পরের দিন খুললে আবার এসো।")}
          </Txt>
        </Card>
      )}
      {items.length ? (
        <>
          <Txt size={15} w="600" color={C.ink3} style={{ paddingHorizontal: 4, marginTop: 4 }}>
            {run.mission.track === "BANGLA" ? t("Today's bagdhara", "আজকের বাগধারা") : t("Today's idioms", "আজকের ইডিয়ম")}
          </Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {items.slice(0, 5).map((it) => (
              <Pressable
                key={it.id}
                onPress={() => router.push(`/item/${it.slug}`)}
                accessibilityRole="button"
                style={({ pressed }) => ({ backgroundColor: pressed ? C.brand50 : C.surface, borderRadius: 20, borderWidth: 1.5, borderColor: "#D1D1D6", paddingHorizontal: 14, paddingVertical: 6, minHeight: 44, maxWidth: "100%", justifyContent: "center" })}
              >
                <Txt size={16} w="500" lines={2}>
                  {it.text}
                </Txt>
              </Pressable>
            ))}
            {items.length > 5 ? (
              <View style={{ backgroundColor: C.surface2, borderRadius: 20, paddingHorizontal: 14, minHeight: 44, justifyContent: "center" }}>
                <Txt size={16} w="600">
                  +{n(items.length - 5)}
                </Txt>
              </View>
            ) : null}
          </View>
        </>
      ) : null}
      {run.nextUnlock ? (
        <Card kind="lav" style={{ flexDirection: "row", alignItems: "center", gap: 12 }} pad={16}>
          <Sym icon="lock" grad="purple" size={32} />
          <Txt size={14.5} color="#5B2C91" style={{ flex: 1 }}>
            {t(
              `Day ${run.nextUnlock.dayNumber} opens at midnight. Take a little rest now!`,
              `দিন ${n(run.nextUnlock.dayNumber)} খুলবে কাল রাত ১২টায়। এখন একটু বিশ্রাম নাও!`,
            )}
          </Txt>
        </Card>
      ) : null}
    </>
  );
}

export default function MissionToday() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, pick } = useT();
  const toast = useToast();
  const q = useMissionToday(id);
  const leave = useLeaveMission();
  const [more, setMore] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const run = q.data?.userMission;
  const restart = () =>
    leave.mutate(
      { id, restart: true },
      {
        onSuccess: (r) => {
          setMore(false);
          router.replace({ pathname: "/mission/today/[id]", params: { id: r.id } });
        },
      },
    );
  return (
    <Screen
      top={<TopBar title={run ? pick(run.mission) : undefined} onBack={() => (router.canGoBack() ? router.back() : router.replace("/missions"))} right={<IconBtn icon="more" label="more" onPress={() => setMore(true)} />} />}
      overlay={
        <Sheet visible={more} onClose={() => (setMore(false), setConfirm(false))}>
          {confirm ? (
            <>
              <Txt v="h2" center>
                {t("Leave this mission?", "মিশন ছেড়ে দেবে?")}
              </Txt>
              <Txt v="body" color={C.ink2} center>
                {t("Your XP stays. You can join again any time.", "তোমার XP থেকে যাবে। যেকোনো সময় আবার যোগ দিতে পারবে।")}
              </Txt>
              <Button
                v="bad"
                loading={leave.isPending}
                title={t("Leave mission", "মিশন ছেড়ে দাও")}
                onPress={() =>
                  leave.mutate(
                    { id },
                    {
                      onSuccess: () => {
                        setMore(false);
                        toast(t("You left the mission", "মিশন ছেড়ে দিয়েছো"), { icon: "flag" });
                        router.replace("/missions");
                      },
                    },
                  )
                }
              />
              <Button v="gray" title={t("Stay", "থাকছি")} onPress={() => setConfirm(false)} />
            </>
          ) : (
            <>
              {run ? (
                <Button v="gray" icon="info" title={t("Mission details", "মিশনের বিস্তারিত")} onPress={() => (setMore(false), router.push(`/mission/${run.mission.slug}`))} />
              ) : null}
              <Button v="gray" icon="rotate" loading={leave.isPending} title={t("Start again from day 1", "দিন ১ থেকে আবার শুরু")} onPress={restart} />
              <Button v="danger" icon="logout" title={t("Leave mission", "মিশন ছেড়ে দাও")} onPress={() => setConfirm(true)} />
            </>
          )}
        </Sheet>
      }
    >
      <Q q={q}>{(d) => <Body d={d} onMore={restart} />}</Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../../components/ErrorScreen";
