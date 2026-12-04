/** Day complete (design 31): flame, "Day N complete", XP / streak / learned, next day card, reminder toggle. */
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { Q } from "../../../components/blocks";
import { Bell, Flame } from "../../../components/art";
import { Button, Card, IconBtn, Screen, Stat, TopBar, Toggle, Txt } from "../../../components/ui";
import { useMe, useMissionToday, useProgress } from "../../../lib/api/hooks";
import type { MissionTodayResponse } from "../../../lib/api/types";
import { useApp, useT } from "../../../lib/app";
import { C } from "../../../lib/theme";

function Body({ d }: { d: MissionTodayResponse }) {
  const { t, n, pick, say } = useT();
  const { prefs, setPrefs } = useApp();
  const me = useMe();
  const prog = useProgress();
  const run = d.userMission;
  const days = run.days ?? [];
  const done = [...days].reverse().find((x) => x.status === "COMPLETED");
  const dayNo = done?.dayNumber ?? Math.max(1, (run.currentDay ?? 1) - 1);
  const next = run.nextUnlock ? days.find((x) => x.dayNumber === run.nextUnlock!.dayNumber) : days.find((x) => x.status !== "COMPLETED");
  const left = Math.max(0, (run.mission?.durationDays ?? 0) - (run.daysCompleted ?? 0));
  const m = say("mission.day_done", { day: dayNo, next: next?.dayNumber ?? dayNo + 1 });
  const tot = prog.data?.totals;
  const learned = tot ? (tot.learning ?? 0) + (tot.review ?? 0) + (tot.mastered ?? 0) : null;
  return (
    <>
      <View style={{ alignItems: "center", gap: 8, marginTop: 8 }}>
        <Animated.View entering={ZoomIn.springify()} style={{ width: 152, height: 152, borderRadius: 76, backgroundColor: "#FFF4EB", alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: 128, height: 128, borderRadius: 64, backgroundColor: C.peach, alignItems: "center", justifyContent: "center" }}>
            <Flame size={74} />
          </View>
        </Animated.View>
        <Txt size={30} w="700" center style={{ marginTop: 8 }}>
          {m.title}
        </Txt>
        <Txt size={15} color={C.ink3} center>
          {left > 0 ? t(`${left} days to go · `, `আর ${n(left)} দিন বাকি · `) : ""}
          <Txt size={15} w="700">
            {pick(run.mission)}
          </Txt>
        </Txt>
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Stat value={`+${n(d.dayXp ?? 0)}`} label="XP" color={C.accent700} />
        <Stat value={n(me.data?.streak?.current ?? 0)} label={t("day streak", "দিনের স্ট্রিক")} color={C.bad} />
        <Stat value={learned == null ? "—" : n(learned)} label={t("learned", "শেখা হয়েছে")} color={C.ok} />
      </View>
      {next && run.status === "ACTIVE" ? (
        <Card pad={18} gap={6}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <Txt size={14} color={C.ink3}>
              {run.nextUnlock ? t("Tomorrow", "কাল") : t("Up next", "এরপর")} · {t(`Day ${next.dayNumber}`, `দিন ${n(next.dayNumber)}`)}
            </Txt>
            {run.nextUnlock ? (
              <View style={{ backgroundColor: C.surface2, borderRadius: 12, paddingHorizontal: 10, height: 26, justifyContent: "center" }}>
                <Txt size={12.5} w="500" color={C.ink2}>
                  {t("Opens at midnight", "খুলবে রাত ১২টায়")}
                </Txt>
              </View>
            ) : null}
          </View>
          <Txt size={19} w="700">
            {pick(next)}
          </Txt>
          {m.body ? (
            <Txt size={14} color={C.ink3}>
              {m.body}
            </Txt>
          ) : null}
        </Card>
      ) : null}
      <Card pad={16} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: C.peach, alignItems: "center", justifyContent: "center" }}>
          <Bell size={20} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt size={16.5} w="600">
            {t("Daily reminder", "রোজকার রিমাইন্ডার")}
          </Txt>
          <Txt size={13.5} color={C.ink3}>
            {t("Every day at 8:00 PM", "প্রতিদিন রাত ৮:০০")}
          </Txt>
        </View>
        <Toggle value={prefs.reminder} onChange={(v) => setPrefs({ reminder: v })} />
      </Card>
    </>
  );
}

export default function DayComplete() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useT();
  const q = useMissionToday(id);
  const back = () => router.replace({ pathname: "/mission/today/[id]", params: { id } });
  return (
    <Screen
      top={<TopBar left={<IconBtn icon="x" flat label="close" onPress={back} />} />}
      bottom={<Button title={t("Back to mission", "মিশনে ফিরে যাও")} onPress={back} />}
    >
      <Q q={q}>{(d) => <Body d={d} />}</Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
