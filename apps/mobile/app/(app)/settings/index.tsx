/** Settings (design 36): learning prefs, notifications, app (language, message style, dark mode, account), log out. */
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { trackName } from "../../../components/blocks";
import { useToast } from "../../../components/toast";
import { Button, LEVEL_LABEL, Li, List, Radio, Screen, Sheet, Sym, Toggle, TopBar, Txt, levelLabel } from "../../../components/ui";
import type { IconName } from "../../../components/Icon";
import { useMe, useUpdateMe } from "../../../lib/api/hooks";
import type { Difficulty, PracticeLevel, Track, UpdateMeBody } from "../../../lib/api/types";
import { useApp, useT } from "../../../lib/app";
import { C, type GradientName } from "../../../lib/theme";

type T = (en: string, bn: string) => string;
type Choice = { id: string; label: string; sub?: string };
type Pick = { title: string; value: string; items: Choice[]; apply: (id: string) => void };

const LEVELS: Record<Difficulty, [string, string]> = { BEGINNER: ["New", "নতুন"], INTERMEDIATE: ["Medium", "মাঝারি"], ADVANCED: ["Skilled", "দক্ষ"] };
const VOICE_NAME: Record<string, [string, string]> = {
  MIXED: ["Mixed", "মিক্সড"],
  SHUDDHO: ["Standard", "শুদ্ধ"],
  DHAKAIYA: ["Dhakaiya", "ঢাকাইয়া"],
  CHATGAIYA: ["Chatgaiya", "চাটগাঁইয়া"],
  SYLHETI: ["Sylheti", "সিলেটি"],
};

function Ico({ icon, grad }: { icon: IconName; grad: GradientName }) {
  return <Sym icon={icon} grad={grad} size={30} />;
}

function ChoiceSheet({ pick, onClose }: { pick: Pick | null; onClose: () => void }) {
  return (
    <Sheet visible={!!pick} onClose={onClose} gap={10}>
      {pick ? (
        <>
          <Txt size={20} w="700" style={{ marginBottom: 4 }}>
            {pick.title}
          </Txt>
          {pick.items.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: c.id === pick.value }}
              onPress={() => {
                pick.apply(c.id);
                onClose();
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 14,
                borderRadius: 16,
                borderWidth: c.id === pick.value ? 2 : 1.5,
                borderColor: c.id === pick.value ? C.brand : "#D1D1D6",
                backgroundColor: c.id === pick.value ? C.brand50 : C.surface,
              }}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Txt size={16.5} w="600">
                  {c.label}
                </Txt>
                {c.sub ? (
                  <Txt size={13.5} color={C.ink3}>
                    {c.sub}
                  </Txt>
                ) : null}
              </View>
              <Radio on={c.id === pick.value} />
            </Pressable>
          ))}
        </>
      ) : null}
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <List header={title}>{children}</List>;
}

export default function Settings() {
  const { t, n, say } = useT();
  const { prefs, setPrefs, signOut, deleteAccount, user } = useApp();
  const me = useMe();
  const upd = useUpdateMe();
  const toast = useToast();
  const [pick, setPick] = useState<Pick | null>(null);
  const [sheet, setSheet] = useState<"logout" | "account" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const u = me.data;

  const track: Track = u?.track ?? prefs.track;
  const level: Difficulty = u?.level ?? prefs.level;
  const pLevel: PracticeLevel = u?.practiceLevel ?? prefs.practiceLevel;
  const goal = u?.dailyGoal ?? prefs.dailyGoal;
  const email = u?.email ?? user?.email ?? "";

  const save = (b: UpdateMeBody) => {
    setPrefs(b as Partial<typeof prefs>);
    upd.mutate(b, { onError: () => toast(say("error.save_failed").title, { icon: "x" }) });
  };
  const L = (p: [string, string] | undefined) => (p ? t(p[0], p[1]) : "");
  const [rh0, rm0] = (u?.reminderTime ?? "20:00").split(":").map(Number);
  const rh = Number.isFinite(rh0) ? rh0 : 20;
  const rm = Number.isFinite(rm0) ? rm0 : 0;
  const remEn = `${((rh + 11) % 12) + 1}:${String(rm).padStart(2, "0")} ${rh < 12 ? "am" : "pm"}`;
  const remBn = `${rh < 12 ? "সকাল" : rh < 17 ? "দুপুর" : rh < 19 ? "বিকেল" : "রাত"} ${n(((rh + 11) % 12) + 1)}:${n(String(rm).padStart(2, "0"))}`;
  const delMsg = say("account.delete_confirm");
  const logout = say("auth.logout_confirm");

  return (
    <Screen top={<TopBar title={t("Settings", "সেটিংস")} />}>
      <Section title={t("Learning", "শিখছি")}>
        <Li
          left={<Ico icon="globe" grad="purple" />}
          title={t("Learning track", "শেখার ট্র্যাক")}
          value={trackName(track, t)}
          onPress={() =>
            setPick({
              title: t("Learning track", "শেখার ট্র্যাক"),
              value: track,
              items: [
                { id: "ENGLISH", label: trackName("ENGLISH", t), sub: t("English idioms & phrases", "ইংলিশ ইডিয়ম আর ফ্রেজ") },
                { id: "BANGLA", label: trackName("BANGLA", t), sub: t("Bangla bagdhara", "বাংলা বাগধারা") },
                { id: "MIXED", label: trackName("MIXED", t), sub: t("Half and half, plus EN ⇄ BN pairs", "অর্ধেক-অর্ধেক, সাথে EN ⇄ BN জোড়া") },
              ],
              apply: (id) => save({ track: id as Track }),
            })
          }
        />
        <Li
          left={<Ico icon="target" grad="blue" />}
          title={t("Level", "লেভেল")}
          value={L(LEVELS[level] ?? LEVELS.INTERMEDIATE)}
          onPress={() =>
            setPick({
              title: t("Level", "লেভেল"),
              value: level,
              items: (Object.keys(LEVELS) as Difficulty[]).map((id) => ({ id, label: L(LEVELS[id]) })),
              apply: (id) => save({ level: id as Difficulty }),
            })
          }
        />
        <Li
          left={<Ico icon="gauge" grad="orange" />}
          title={t("Practice level", "প্র্যাকটিসের লেভেল")}
          value={L(levelLabel(pLevel))}
          onPress={() =>
            setPick({
              title: t("Practice level", "প্র্যাকটিসের লেভেল"),
              value: pLevel,
              items: (["EASY", "MEDIUM", "HARD"] as PracticeLevel[]).map((id) => ({ id, label: L(LEVEL_LABEL[id]) })),
              apply: (id) => save({ practiceLevel: id as PracticeLevel }),
            })
          }
        />
        <Li
          left={<Ico icon="zap" grad="brand" />}
          title={t("Daily goal", "দৈনিক লক্ষ্য")}
          value={t(`${goal} a day`, `${n(goal)}টা`)}
          onPress={() =>
            setPick({
              title: t("Daily goal", "দৈনিক লক্ষ্য"),
              value: String(goal),
              items: [5, 10, 20, 30].map((g) => ({ id: String(g), label: t(`${g} a day`, `দিনে ${n(g)}টা`), sub: t(`about ${Math.round(g * 0.6)} min`, `প্রায় ${n(Math.round(g * 0.6))} মিনিট`) })),
              apply: (id) => save({ dailyGoal: Number(id) }),
            })
          }
        />
      </Section>

      <Section title={t("Notifications", "নোটিফিকেশন")}>
        <Li
          left={<Ico icon="bell" grad="red" />}
          title={t(`Daily reminder · ${remEn}`, `রোজকার রিমাইন্ডার · ${remBn}`)}
          right={<Toggle value={u?.reminderEnabled ?? prefs.reminder} onChange={(reminder) => setPrefs({ reminder })} />}
        />
        <Li
          left={<Ico icon="flag" grad="pink" />}
          title={t("Mission alerts", "মিশন অ্যালার্ট")}
          right={<Toggle value={u?.notifyMission ?? prefs.missionAlerts} onChange={(missionAlerts) => setPrefs({ missionAlerts })} />}
        />
      </Section>

      <Section title={t("App", "অ্যাপ")}>
        <Li
          left={<Ico icon="globe" grad="blue" />}
          title={t("App language", "অ্যাপের ভাষা")}
          value={prefs.uiLang === "BN" ? "বাংলা" : "English"}
          onPress={() =>
            setPick({
              title: t("App language", "অ্যাপের ভাষা"),
              value: prefs.uiLang,
              items: [
                { id: "BN", label: "বাংলা", sub: "Bangla" },
                { id: "EN", label: "English", sub: "ইংলিশ" },
              ],
              apply: (id) => save({ uiLang: id as "EN" | "BN" }),
            })
          }
        />
        <Li left={<Ico icon="chat" grad="teal" />} title={t("Message style", "মেসেজের স্টাইল")} value={L(VOICE_NAME[prefs.voice] ?? VOICE_NAME.MIXED)} onPress={() => router.push("/settings/voice")} />
        <Li
          left={<Ico icon="moon" grad="indigo" />}
          title={t("Dark mode", "ডার্ক মোড")}
          right={<Toggle value={false} onChange={() => toast(t("Coming soon", "শিগগিরই আসছে"), { icon: "moon" })} />}
        />
        <Li left={<Ico icon="key" grad="gray" />} title={t("Account", "অ্যাকাউন্ট")} sub={email} onPress={() => setSheet("account")} />
      </Section>

      <Button v="danger" icon="logout" title={t("Log out", "লগ আউট")} onPress={() => setSheet("logout")} style={{ marginTop: 6 }} />

      <ChoiceSheet pick={pick} onClose={() => setPick(null)} />

      <Sheet visible={sheet === "logout"} onClose={() => setSheet(null)}>
        <Txt size={22} w="700" center>
          {logout.title}
        </Txt>
        {logout.body ? (
          <Txt size={15} color={C.ink2} center>
            {logout.body}
          </Txt>
        ) : null}
        <Button
          v="bad"
          title={t("Log out", "লগ আউট")}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await signOut();
            } finally {
              setBusy(false);
              setSheet(null);
            }
          }}
        />
        <Button v="gray" title={t("Stay", "থাকি")} onPress={() => setSheet(null)} />
      </Sheet>

      <Sheet visible={sheet === "account"} onClose={() => setSheet(null)}>
        <Txt size={20} w="700">
          {t("Account", "অ্যাকাউন্ট")}
        </Txt>
        <List>
          <Li title={t("Name", "নাম")} sub={u?.name ?? user?.name ?? "—"} />
          <Li title={t("Email", "ইমেইল")} sub={email} />
        </List>
        <Button v="danger" icon="trash" title={t("Delete account", "অ্যাকাউন্ট মুছে ফেলো")} onPress={() => setSheet("delete")} />
        <Button v="gray" title={t("Close", "বন্ধ করো")} onPress={() => setSheet(null)} />
      </Sheet>

      <Sheet visible={sheet === "delete"} onClose={() => setSheet(null)}>
        <Txt size={20} w="700">
          {delMsg.title}
        </Txt>
        {delMsg.body ? <Txt color={C.ink2}>{delMsg.body}</Txt> : null}
        <Button
          v="bad"
          icon="trash"
          title={t("Delete my account", "অ্যাকাউন্ট মুছে ফেলো")}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await deleteAccount();
              router.replace("/log-in");
            } catch {
              toast(say("error.server").title, { icon: "x" });
            } finally {
              setBusy(false);
              setSheet(null);
            }
          }}
        />
        <Button v="gray" title={t("Cancel", "বাতিল")} onPress={() => setSheet(null)} />
      </Sheet>
    </Screen>
  );
}



/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
