/** Exam list (design 21): track chips, weekly challenge hero, practice exam cards. */
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { EmptyState, Q, trackTagFor } from "../../../components/blocks";
import { Icon } from "../../../components/Icon";
import { Avatar, Button, Card, Chip, ChipRow, Hero, IconBtn, LargeTitle, Screen, Tag, Txt } from "../../../components/ui";
import { useExams } from "../../../lib/api/hooks";
import type { ExamSummary, Track } from "../../../lib/api/types";
import { useT } from "../../../lib/app";
import { C } from "../../../lib/theme";

const diffLabel = (d: string | null | undefined): [string, string] => DIFF[d ?? ""] ?? DIFF.BEGINNER;

type F = "ALL" | Track | "MODEL";
const DIFF: Record<string, [string, string]> = { BEGINNER: ["Beginner", "নতুন"], INTERMEDIATE: ["Intermediate", "মাঝারি"], ADVANCED: ["Advanced", "দক্ষ"] };

/** weekly challenge hero: `weekly` flag from the API */
const isWeekly = (e: ExamSummary) => !!e.weekly;

/** time left until the weekly round closes (`endsAt`, next Saturday 00:00 in the user's time zone) */
function weekLeft(endsAt: string | null | undefined) {
  const ms = endsAt ? Date.parse(endsAt) - Date.now() : 0;
  const h = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 3_600_000)) : 0;
  return { d: Math.floor(h / 24), h: h % 24 };
}

function ExamCard({ e }: { e: ExamSummary }) {
  const { t, n, pick } = useT();
  const go = () => router.push(`/exam/${e.slug}`);
  return (
    <Card pad={18} gap={10} onPress={go}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        {trackTagFor(e.track, t)}
        {e.myAttempts === 0 && e.track === "ENGLISH" ? <Tag label={t("Popular", "জনপ্রিয়")} kind="warn" icon="flame" /> : null}
        <View style={{ flex: 1 }} />
        {e.isFree ? <Tag label={t("Free", "ফ্রি")} kind="ok" /> : null}
      </View>
      <Txt size={19} w="700">
        {pick(e)}
      </Txt>
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: 14, rowGap: 4, flexWrap: "wrap" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Icon name="file" size={15} color={C.ink3} />
          <Txt size={14} color={C.ink3}>
            {t(`${e.questionCount} questions`, `${n(e.questionCount)}টা প্রশ্ন`)}
          </Txt>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Icon name="clock" size={15} color={C.ink3} />
          <Txt size={14} color={C.ink3}>
            {t(`${e.durationMin} min`, `${n(e.durationMin)} মিনিট`)}
          </Txt>
        </View>
        <Txt size={14} color={C.ink3}>
          {t(...diffLabel(e.difficulty))}
        </Txt>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 2 }}>
        <Txt size={14} color={C.ink3} lines={1} style={{ flexShrink: 1 }}>
          {e.myBest ? (
            <>
              {t("Best ", "সেরা ")}
              <Txt size={14} w="700" color={e.myBest.passed ? C.ok : C.badInk} tabular>
                {n(e.myBest.score)}/{n(e.totalMarks)}
              </Txt>
            </>
          ) : e.inProgressAttemptId ? (
            t("In progress", "চলছে")
          ) : (
            t("Not taken yet", "এখনো দাওনি")
          )}
        </Txt>
        {e.locked ? (
          <Tag label={t("No attempts left", "চেষ্টা শেষ")} kind="gray" icon="lock" />
        ) : (
          <Button sm v="sec" title={e.inProgressAttemptId ? t("Resume", "চালিয়ে যাও") : t("Start", "শুরু")} iconRight="right" height={40} onPress={go} />
        )}
      </View>
    </Card>
  );
}

export default function Exams() {
  const { t, n, pick } = useT();
  const [f, setF] = useState<F>("ALL");
  const q = useExams(f === "ALL" || f === "MODEL" ? {} : { track: f });
  const chips: { id: F; label: string }[] = [
    { id: "ALL", label: t("All", "সব") },
    { id: "ENGLISH", label: t("English", "ইংলিশ") },
    { id: "BANGLA", label: t("Bangla", "বাংলা") },
    { id: "MIXED", label: t("Mixed", "মিক্সড") },
    { id: "MODEL", label: t("Model tests", "মডেল টেস্ট") },
  ];
  return (
    <Screen tabs top={<LargeTitle title={t("Exams", "পরীক্ষা")} right={<IconBtn icon="trophy" label="leaderboard" onPress={() => router.push("/leaderboard")} />} />}>
      <ChipRow>
        {chips.map((c) => (
          <Chip key={c.id} label={c.label} on={f === c.id} onPress={() => setF(c.id)} />
        ))}
      </ChipRow>
      <Q q={q}>
        {(d) => {
          const items = d.items ?? [];
          const all = f === "MODEL" ? items.filter((e) => /model|মডেল/i.test(`${e.titleEn ?? ""} ${e.titleBn ?? ""}`)) : items;
          const hero = f === "ALL" ? all.find(isWeekly) : undefined;
          const rest = all.filter((e) => e !== hero);
          const wl = weekLeft(hero?.endsAt);
          return (
            <>
              {hero ? (
                <Hero grad="purple" onPress={() => router.push(`/exam/${hero.slug}`)}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <Tag label={t("Weekly challenge", "সাপ্তাহিক চ্যালেঞ্জ")} kind="glass" />
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                      <Icon name="clock" size={14} color="rgba(255,255,255,.9)" />
                      <Txt size={13} color="rgba(255,255,255,.9)" lines={1}>
                        {t(`Ends in ${wl.d}d ${wl.h}h`, `শেষ হবে ${n(wl.d)} দিন ${n(wl.h)} ঘণ্টায়`)}
                      </Txt>
                    </View>
                  </View>
                  <Txt size={24} w="700" color="#fff">
                    {pick(hero)}
                  </Txt>
                  <Txt size={14} color="rgba(255,255,255,.88)">
                    {t(`${hero.questionCount} mixed questions · ${hero.durationMin} min`, `${n(hero.questionCount)}টা মিক্সড প্রশ্ন · ${n(hero.durationMin)} মিনিট`)}
                  </Txt>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 6 }}>
                    <View style={{ flexDirection: "row", flexShrink: 0 }}>
                      {["Nusrat", "Tanvir", "Farhan"].map((nm, k) => (
                        <View key={nm} style={{ marginLeft: k ? -10 : 0, borderWidth: 2, borderColor: "#9B5DE5", borderRadius: 18 }}>
                          <Avatar name={nm} size={32} grad={(["orange", "blue", "green"] as const)[k]} />
                        </View>
                      ))}
                    </View>
                    <Button sm v="white" fg="#7B3FD0" height={44} style={{ flexShrink: 1 }} title={hero.myAttempts ? t("See result", "ফলাফল দেখো") : t("Join free", "ফ্রি-তে যোগ দাও")} onPress={() => router.push(`/exam/${hero.slug}`)} />
                  </View>
                </Hero>
              ) : null}
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, paddingHorizontal: 4, marginTop: 4 }}>
                <Txt size={15} w="600" color={C.ink3} lines={1} style={{ flexShrink: 1 }}>
                  {t("Practice exams", "প্র্যাকটিস পরীক্ষা")}
                </Txt>
                <Txt size={14} color={C.ink3}>
                  {t("Sort: Popular", "সাজাও: জনপ্রিয়")}
                </Txt>
              </View>
              {rest.length ? rest.map((e) => <ExamCard key={e.id} e={e} />) : <EmptyState icon="clipboard" title={t("No exams here yet", "এখানে এখনো কোনো পরীক্ষা নেই")} />}
            </>
          );
        }}
      </Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
