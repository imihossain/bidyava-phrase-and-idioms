/** Practice summary (design 20). Reads the summary the session screen put in the query cache. */
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { Flame, Trophy } from "../../../components/art";
import { EmptyState } from "../../../components/blocks";
import { Icon } from "../../../components/Icon";
import { Button, Card, IconBtn, LevelChip, Li, List, Screen, Sym, Txt, levelLabel } from "../../../components/ui";
import { qk } from "../../../lib/api/hooks";
import type { PracticeSummary } from "../../../lib/api/types";
import { useT } from "../../../lib/app";
import { C } from "../../../lib/theme";

export default function Summary() {
  const { id, um, category } = useLocalSearchParams<{ id: string; um?: string; category?: string }>();
  const { t, n, say } = useT();
  const qc = useQueryClient();
  const s = qc.getQueryData<PracticeSummary>(qk.practiceSummary(id));
  const done = () => router.replace("/home");

  if (!s)
    return (
      <Screen top={<View style={{ height: 52 }} />}>
        <EmptyState icon="info" title={say("error.not_found").title} body={say("error.not_found").body} action={<Button sm title={t("Home", "হোম")} onPress={done} />} />
      </Screen>
    );

  const great = (s.accuracy ?? 0) >= 70;
  const items = s.items ?? [];
  const m = great ? say("practice.summary_great") : say("practice.summary_low");
  const mt = s.missionTask;
  const again = () => router.replace({ pathname: "/practice/session", params: { mode: s.mode, ...(s.level ? { level: s.level } : {}), track: s.track, count: String(s.total), ...(category ? { category } : {}) } });
  const dayDone = mt?.dayCompleted && um;

  return (
    <Screen
      top={
        <View style={{ height: 52, paddingHorizontal: 16, justifyContent: "center" }}>
          <IconBtn icon="x" flat label="close" onPress={done} />
        </View>
      }
      bottom={
        dayDone ? (
          <Button
            title={mt!.missionCompleted ? t("See your certificate", "সার্টিফিকেট দেখো") : t("Finish the day", "দিন শেষ করো")}
            iconRight="arrow"
            onPress={() => router.replace(mt!.missionCompleted ? { pathname: "/mission/complete/[id]", params: { id: um! } } : { pathname: "/mission/day-complete", params: { id: um! } })}
          />
        ) : (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Button v="sec" title={t("Practice again", "আবার প্র্যাকটিস")} style={{ flex: 1 }} onPress={again} />
            <Button title={t("Done", "শেষ")} style={{ flex: 1 }} onPress={um ? () => router.replace({ pathname: "/mission/today/[id]", params: { id: um } }) : done} />
          </View>
        )
      }
    >
      <View style={{ alignItems: "center", gap: 8 }}>
        <Trophy size={130} />
        <Txt v="h1" center>
          {m.title}
        </Txt>
        {m.body ? (
          <Txt v="body" center color={C.ink2}>
            {m.body}
          </Txt>
        ) : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 4 }}>
          <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: C.surface2, justifyContent: "center" }}>
            <Txt size={14} w="600" color={C.ink2} lines={1}>
              {t(`${s.correct} of ${s.total} right`, `${n(s.total)}টায় ${n(s.correct)}টা ঠিক`)}
            </Txt>
          </View>
          {s.level ? <LevelChip level={s.level} label={t(...levelLabel(s.level))} /> : null}
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Card kind="peach" style={{ flex: 1, minWidth: 0, alignItems: "center" }} gap={2} pad={12}>
          <Txt size={26} w="700" color={C.accent700} fit tabular center>
            +{n(s.xpEarned)}
          </Txt>
          <Txt size={14} color={C.accent700}>
            XP
          </Txt>
        </Card>
        <Card kind="mint" style={{ flex: 1, minWidth: 0, alignItems: "center" }} gap={2} pad={12}>
          <Txt size={26} w="700" color={C.brand} fit tabular center>
            {n(s.masteredCount ?? 0)}
          </Txt>
          <Txt size={14} color={C.brand} lines={1}>
            {t("mastered", "আয়ত্তে")}
          </Txt>
        </Card>
        <Card kind="rose" style={{ flex: 1, minWidth: 0, alignItems: "center" }} gap={2} pad={12}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, maxWidth: "100%" }}>
            <Flame size={22} />
            <Txt size={26} w="700" color={C.badInk} fit tabular style={{ flexShrink: 1 }}>
              {n(s.streak?.current ?? 0)}
            </Txt>
          </View>
          <Txt size={14} color={C.badInk} center lines={2}>
            {t("day streak", "দিনের স্ট্রিক")}
          </Txt>
        </Card>
      </View>

      {s.leveledUp ? (
        <Card kind="lemon" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Icon name="star" size={22} color={C.accent} />
          <Txt size={15} w="600" style={{ flex: 1, minWidth: 0 }}>
            {t(`Level up! You're now level ${s.xp?.level ?? ""}`, `লেভেল আপ! এখন লেভেল ${n(s.xp?.level ?? 0)}`)}
          </Txt>
        </Card>
      ) : null}

      {mt ? (
        <Card kind="mint" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Sym icon="flag" grad="brand" size={40} iconSize={20} />
          <Txt size={15} color={C.brand} style={{ flex: 1 }}>
            <Txt size={15} w="700" color={C.brand}>
              {mt.completed ? t("Mission task done: ", "মিশনের কাজ শেষ: ") : t("Mission task: ", "মিশনের কাজ: ")}
            </Txt>
            {t(`${mt.progress}/${mt.targetCount}`, `${n(mt.progress)}/${n(mt.targetCount)}`)}
          </Txt>
          {mt.completed ? <Icon name="check" size={22} color={C.brand} stroke={2.6} /> : null}
        </Card>
      ) : null}

      {items.length ? (
        <List>
          {items.map((r, k) => {
            const days = Math.max(1, r.intervalDays ?? 1);
            return (
              <Li
                key={`${r.item.id}${k}`}
                chev={false}
                onPress={() => router.push(`/item/${r.item.slug}`)}
                title={r.item.text}
                sub={days <= 1 ? t("Review again tomorrow", "কাল আবার রিভিউ") : t(`Review again in ${days} days`, `${n(days)} দিন পরে আবার রিভিউ`)}
                right={
                  <View style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: "center", backgroundColor: r.isCorrect ? C.ok50 : C.bad50 }}>
                    <Txt size={13} w="600" color={r.isCorrect ? C.ok : C.badInk}>
                      {r.isCorrect ? t("Good", "ভালো") : t("Missed", "ভুল হয়েছে")}
                    </Txt>
                  </View>
                }
              />
            );
          })}
        </List>
      ) : null}
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
