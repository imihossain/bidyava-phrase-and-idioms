/** Mission list (design 28): active run hero(s), duration filter, mission cards. */
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { EmptyState, Q, missionIcon, missionUnits, useCompact } from "../../../components/blocks";
import { Icon } from "../../../components/Icon";
import { Button, Hero, IconBtn, LargeTitle, Progress, Screen, Seg, Sym, Txt } from "../../../components/ui";
import { useActiveMissions, useMissions } from "../../../lib/api/hooks";
import type { MissionSummary, UserMissionSummary } from "../../../lib/api/types";
import { useT } from "../../../lib/app";
import { C, pct as pctOf, trackColorOf } from "../../../lib/theme";

type D = "ALL" | "7" | "15";

function ActiveHero({ run }: { run: UserMissionSummary }) {
  const { t, n, pick } = useT();
  const total = run.mission?.durationDays ?? 0;
  const pct = pctOf(run.daysCompleted, total);
  const today = run.today;
  const go = () => router.push({ pathname: "/mission/today/[id]", params: { id: run.id } });
  return (
    <Hero onPress={go}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ backgroundColor: "rgba(255,255,255,.22)", borderRadius: 14, paddingHorizontal: 10, height: 28, justifyContent: "center", flexShrink: 1 }}>
          <Txt size={13.5} w="600" color="#fff" lines={1} tabular>
            {t(`Active · Day ${run.currentDay} / ${total}`, `চলছে · দিন ${n(run.currentDay)} / ${n(total)}`)}
          </Txt>
        </View>
        <Txt size={14} color="rgba(255,255,255,.85)" tabular>
          {n(pct)}%
        </Txt>
      </View>
      <Txt size={24} w="700" color="#fff">
        {pick(run.mission)}
      </Txt>
      <Progress value={pct / 100} glass style={{ marginVertical: 6 }} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <Txt size={14} color="rgba(255,255,255,.9)" style={{ flex: 1, minWidth: 0 }}>
          {today
            ? t(`Today: ${today.tasksDone} of ${today.tasksTotal} tasks`, `আজ: ${n(today.tasksTotal)}টার মধ্যে ${n(today.tasksDone)}টা কাজ`)
            : t("Today's tasks are done", "আজকের কাজ শেষ")}
        </Txt>
        <Button sm v="white" title={t("Continue", "চালিয়ে যাও")} height={44} onPress={go} style={{ paddingHorizontal: 22 }} />
      </View>
    </Hero>
  );
}

function MissionCard({ m }: { m: MissionSummary }) {
  const { t, n, pick } = useT();
  const k = useCompact();
  const tc = trackColorOf(m.track);
  const trackLabel = m.track === "ENGLISH" ? t("English", "ইংলিশ") : m.track === "BANGLA" ? t("Bangla", "বাংলা") : t("Mixed", "মিক্সড");
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/mission/${m.slug}`)}
      style={({ pressed }) => ({ backgroundColor: tc.pastel, borderRadius: 24, opacity: pressed ? 0.85 : 1 })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 16 }}>
        <Sym icon={missionIcon(m.track)} grad={tc.grad} size={56} />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Txt size={13} w="600" color={tc.fg}>
              {trackLabel}
            </Txt>
            <View style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 9, height: 22, justifyContent: "center" }}>
              <Txt size={12.5} w="500" color={C.ink2}>
                {t(`${m.durationDays} days`, `${n(m.durationDays)} দিন`)}
              </Txt>
            </View>
          </View>
          <Txt size={18} w="700" lines={2}>
            {pick(m)}
          </Txt>
          <Txt size={13.5} color={C.ink3} lines={2}>
            {missionUnits(m.track, m.itemCount ?? 0, t, n)} · {t(`${k(m.joinedCount)} joined`, `${k(m.joinedCount)} জন`)}
          </Txt>
        </View>
        <Icon name="right" size={18} color={C.ink3} />
      </View>
    </Pressable>
  );
}

export default function Missions() {
  const { t, say } = useT();
  const [d, setD] = useState<D>("ALL");
  const active = useActiveMissions();
  const q = useMissions(d === "ALL" ? {} : { duration: Number(d) });
  const runs = active.data?.items ?? [];
  return (
    <Screen tabs top={<LargeTitle title={t("Missions", "মিশন")} right={<IconBtn icon="award" label="badges" onPress={() => router.push("/badges")} />} />}>
      {runs.map((r) => (
        <ActiveHero key={r.id} run={r} />
      ))}
      <Seg
        items={[
          { id: "ALL", label: t("All", "সব") },
          { id: "7", label: t("7 days", "৭ দিন") },
          { id: "15", label: t("15 days", "১৫ দিন") },
        ]}
        value={d}
        onChange={setD}
      />
      <Q q={q}>
        {(res) => {
          const list = (res.items ?? []).filter((m) => m.myRun?.status !== "ACTIVE");
          if (!list.length) {
            const e = say("empty.missions");
            return <EmptyState icon="flag" title={e.title} body={e.body} />;
          }
          return (
            <>
              {list.map((m) => (
                <MissionCard key={m.id} m={m} />
              ))}
            </>
          );
        }}
      </Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
