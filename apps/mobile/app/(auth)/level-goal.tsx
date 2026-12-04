/** Level & daily goal (design 06). */
import { router } from "expo-router";
import { View } from "react-native";
import { Bell } from "../../components/art";
import { StepHeader } from "../../components/auth";
import { Icon } from "../../components/Icon";
import { Button, Li, List, Screen, Seg, Toggle, Txt } from "../../components/ui";
import { useApp, useT } from "../../lib/app";
import type { Difficulty } from "../../lib/api/types";
import { C } from "../../lib/theme";

export default function LevelGoal() {
  const { t, n } = useT();
  const { prefs, setPrefs } = useApp();
  const goals: [number, string, string, number][] = [
    [5, "Light", "হালকা", 3],
    [10, "Regular", "নিয়মিত", 6],
    [20, "Serious", "সিরিয়াস", 12],
    [30, "Intense", "জোরেশোরে", 18],
  ];
  return (
    <Screen top={<StepHeader step={2} />} bottom={<Button title={t("Continue", "চালিয়ে যাও")} onPress={() => router.push("/sign-up")} />}>
      <Txt v="h1" size={32} style={{ marginBottom: 4 }}>
        {t("Set your pace", "তোমার গতি ঠিক করো")}
      </Txt>
      <Txt v="over">{t("Your level", "তোমার লেভেল")}</Txt>
      <Seg<Difficulty>
        items={[
          { id: "BEGINNER", label: t("New", "নতুন") },
          { id: "INTERMEDIATE", label: t("Medium", "মাঝারি") },
          { id: "ADVANCED", label: t("Skilled", "দক্ষ") },
        ]}
        value={prefs.level}
        onChange={(level) => setPrefs({ level })}
      />
      <Txt v="over">{t("Daily goal · how many a day", "দৈনিক লক্ষ্য · দিনে কয়টা")}</Txt>
      <List>
        {goals.map(([g, en, bn, min]) => {
          const on = prefs.dailyGoal === g;
          return (
            <Li
              key={g}
              onPress={() => setPrefs({ dailyGoal: g })}
              chev={false}
              left={
                <Txt size={22} w="700" color={on ? C.brand : C.ink} style={{ width: 44 }}>
                  {n(g)}
                </Txt>
              }
              titleNode={
                <View>
                  <Txt size={17} w="600">
                    {t(en, bn)}
                  </Txt>
                  <Txt v="cap">{t(`~${min} min a day`, `দিনে ~${n(min)} মিনিট`)}</Txt>
                </View>
              }
              right={on ? <Icon name="check" size={22} color={C.brand} stroke={2.6} /> : null}
            />
          );
        })}
      </List>
      <List>
        <Li
          left={
            <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: C.accent50, alignItems: "center", justifyContent: "center" }}>
              <Bell size={20} />
            </View>
          }
          title={t("Daily reminder", "রোজকার রিমাইন্ডার")}
          sub={t("8:00 PM", `রাত ${n("8:00")}`)}
          right={<Toggle value={prefs.reminder} onChange={(reminder) => setPrefs({ reminder })} />}
        />
      </List>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
