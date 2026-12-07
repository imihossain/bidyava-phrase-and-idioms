/** Practice setup (design 13) + level sheet (13b). `?sheet=level` opens the sheet. */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { LevelArt } from "../../../components/art";
import { trackName } from "../../../components/blocks";
import { Icon, type IconName } from "../../../components/Icon";
import { Button, Hero, LargeTitle, LevelChip, Li, List, Screen, Sheet, Sym, Txt, levelLabel } from "../../../components/ui";
import { useHome, useUpdateMe } from "../../../lib/api/hooks";
import type { PracticeLevel, PracticeMode, Track } from "../../../lib/api/types";
import { useApp, useT } from "../../../lib/app";
import { C, levelColorOf, shadow, type GradientName } from "../../../lib/theme";

const LEVELS: { id: PracticeLevel; xp: number; xpText?: [string, string]; en: string; bn: string; short: [string, string] }[] = [
  { id: "AUTO", xp: 2, xpText: ["+1–3 XP", "+১–৩ XP"], en: "Starts Medium · upgrades on 2 right, downgrades on wrong", bn: "মাঝারি থেকে শুরু · পরপর ২টা সঠিক হলে কঠিন, ভুল হলে সহজ", short: ["adapts to your answers", "উত্তর অনুযায়ী লেভেল বদলায়"] },
  { id: "EASY", xp: 1, en: "Starter idioms · 3 options · Bangla hint shown", bn: "শুরুর ইডিয়ম · ৩টা অপশন · বাংলা ইঙ্গিত সাথে থাকে", short: ["3 options · hint always", "৩টা অপশন · হিন্ট সবসময়"] },
  { id: "MEDIUM", xp: 2, en: "Familiar + new · 4 options · hint after a miss", bn: "চেনা + নতুন মিলিয়ে · ৪টা অপশন · ভুল হলে ইঙ্গিত", short: ["4 options · hint after a miss", "৪টা অপশন · ভুল করলে হিন্ট"] },
  { id: "HARD", xp: 3, en: "Hard idioms · close options · no hint · 20 seconds", bn: "কঠিন ইডিয়ম · কাছাকাছি অপশন · ইঙ্গিত নেই · ২০ সেকেন্ড", short: ["close options · 20 s timer", "কাছাকাছি অপশন · ২০ সেকেন্ড"] },
];
const MODES: { id: PracticeMode; icon: IconName; grad: GradientName; en: [string, string]; bn: [string, string] }[] = [
  { id: "FLASHCARD", icon: "layers", grad: "purple", en: ["Flashcards", "Flip and recall"], bn: ["ফ্ল্যাশকার্ড", "উল্টাও, মনে করো"] },
  { id: "QUIZ", icon: "zap", grad: "brand", en: ["Quiz", "MCQ · blanks · pairs"], bn: ["কুইজ", "MCQ · শূন্যস্থান · জোড়া"] },
  { id: "REVIEW", icon: "rotate", grad: "orange", en: ["Review", "Only what's due"], bn: ["রিভিউ", "শুধু বাকি রিভিউ"] },
];
const COUNTS = [5, 10, 15, 20];
const TRACKS: Track[] = ["MIXED", "ENGLISH", "BANGLA"];
const isLevel = (x: unknown): x is PracticeLevel => x === "EASY" || x === "MEDIUM" || x === "HARD" || x === "AUTO";
const isTrack = (x: unknown): x is Track => x === "MIXED" || x === "ENGLISH" || x === "BANGLA";

export default function PracticeSetup() {
  const { t, n, bn } = useT();
  const { prefs, setPrefs } = useApp();
  const p = useLocalSearchParams<{ sheet?: string }>();
  const home = useHome();
  const updateMe = useUpdateMe();
  const [mode, setMode] = useState<PracticeMode>("QUIZ");
  const [level, setLevel] = useState<PracticeLevel>(isLevel(prefs.practiceLevel) ? prefs.practiceLevel : isLevel(home.data?.user?.practiceLevel) ? home.data!.user.practiceLevel : "MEDIUM");
  const [track, setTrack] = useState<Track>(isTrack(prefs.track) ? prefs.track : "MIXED");
  const [count, setCount] = useState(10);
  const [sheet, setSheet] = useState<null | "level" | "track" | "count">(p.sheet === "level" ? "level" : null);
  const [draft, setDraft] = useState<PracticeLevel>(level);
  const due = home.data?.dueCount ?? 0;
  const L = LEVELS.find((l) => l.id === level) ?? LEVELS[1];
  const last = home.data?.user?.practiceLevel ?? prefs.practiceLevel;

  const start = (m: PracticeMode = mode, lv: PracticeLevel = level) =>
    router.push({ pathname: "/practice/session", params: { mode: m, level: lv, track, count: String(count) } });

  const chooseLevel = (lv: PracticeLevel) => {
    setLevel(lv);
    setPrefs({ practiceLevel: lv });
    updateMe.mutate({ practiceLevel: lv });
  };

  return (
    <Screen tabs top={<LargeTitle title={t("Practice", "প্র্যাকটিস")} />}>
      {due > 0 ? (
        <Hero grad="orange" onPress={() => start("REVIEW")} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Txt size={22} w="700" color="#fff">
              {t(`${due} reviews due`, `${n(due)}টা রিভিউ বাকি`)}
            </Txt>
            <Txt size={14} color="rgba(255,255,255,.92)">
              {t("Review now, before you forget", "ভুলে যাওয়ার আগে এখনই রিভিউ করো")}
            </Txt>
          </View>
          <Button sm v="white" icon="rotate" fg={C.accent700} title={t("Review", "রিভিউ")} height={44} onPress={() => start("REVIEW")} />
        </Hero>
      ) : null}

      <View style={{ flexDirection: "row", gap: 10 }}>
        {MODES.map((m) => {
          const on = mode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => setMode(m.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={[
                { flex: 1, minWidth: 0, backgroundColor: on ? "#F2FAF7" : C.surface, borderRadius: 22, paddingVertical: 14, paddingHorizontal: 6, alignItems: "center", gap: 6, borderWidth: 2, borderColor: on ? C.brand : "#D1D1D6" },
                on ? shadow.soft : null,
              ]}
            >
              <Sym icon={m.icon} grad={m.grad} size={48} iconSize={24} />
              <Txt size={16} w="700" center fit={0.75}>
                {bn ? m.bn[0] : m.en[0]}
              </Txt>
              <Txt size={12.5} color={C.ink3} center>
                {bn ? m.bn[1] : m.en[1]}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <List>
        {mode !== "REVIEW" ? (
          <Li
            left={
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.accent50, alignItems: "center", justifyContent: "center" }}>
                <Icon name="zap" size={18} color={C.accent} />
              </View>
            }
            titleNode={
              <View>
                <Txt size={16} w="700">
                  {t("Level", "লেভেল")}
                </Txt>
                <Txt v="cap">{`${t(...L.short)} · ${L.xpText ? t(...L.xpText) : `+${n(L.xp)} XP`}`}</Txt>
              </View>
            }
            right={<LevelChip level={level} label={t(...levelLabel(level))} />}
            onPress={() => {
              setDraft(level);
              setSheet("level");
            }}
          />
        ) : null}
        <Li left={<Sym icon="swap" grad="purple" size={30} />} title={t("Track", "ট্র্যাক")} value={trackName(track, t)} onPress={() => setSheet("track")} />
        <Li
          left={<Sym icon="target" grad="blue" size={30} />}
          title={t("Questions", "প্রশ্ন")}
          value={t(`${count} · ~${Math.ceil(count * 0.6)} min`, `${n(count)}টা · ~${n(Math.ceil(count * 0.6))} মিনিট`)}
          onPress={() => setSheet("count")}
        />
      </List>

      <Button icon="play" title={t(`Start · ${count} questions`, `শুরু করো · ${n(count)}টা প্রশ্ন`)} onPress={() => start()} />

      {/* level sheet (13b) */}
      <Sheet visible={sheet === "level"} onClose={() => setSheet(null)} gap={10}>
        <Txt v="h2">{t("Which level?", "কোন লেভেলে খেলবে?")}</Txt>
        <Txt v="cap">{t("You can change it before every session.", "প্রতিবার শুরুর আগে বদলাতে পারবে।")}</Txt>
        {LEVELS.map((l) => {
          const on = draft === l.id;
          return (
            <Pressable
              key={l.id}
              onPress={() => setDraft(l.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, borderWidth: 2, borderColor: on ? levelColorOf(l.id).fg : C.line, backgroundColor: on ? levelColorOf(l.id).card : C.surface }}
            >
              <LevelArt level={l.id} size={48} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <Txt size={17} w="700">
                    {t(...levelLabel(l.id))}
                  </Txt>
                  {last === l.id ? (
                    <Txt size={12} w="600" color={C.ink3}>
                      {t("last time", "আগেরবার এটা")}
                    </Txt>
                  ) : null}
                </View>
                <Txt size={13} color={C.ink2}>
                  {bn ? l.bn : l.en}
                </Txt>
              </View>
              <Txt size={14} w="700" color={levelColorOf(l.id).fg}>
                {l.xpText ? t(...l.xpText) : `+${n(l.xp)} XP`}
              </Txt>
            </Pressable>
          );
        })}
        <Button
          title={t(`Start · ${levelLabel(draft)[0]} · ${count} questions`, `শুরু করো · ${levelLabel(draft)[1]} · ${n(count)}টা প্রশ্ন`)}
          onPress={() => {
            chooseLevel(draft);
            setSheet(null);
            start(mode, draft);
          }}
        />
      </Sheet>

      <Sheet visible={sheet === "track"} onClose={() => setSheet(null)} gap={8}>
        <Txt v="h2">{t("Track", "ট্র্যাক")}</Txt>
        <List>
          {TRACKS.map((tr) => (
            <Li
              key={tr}
              title={trackName(tr, t)}
              chev={false}
              right={tr === track ? <Icon name="check" size={20} color={C.brand} stroke={2.6} /> : null}
              onPress={() => {
                setTrack(tr);
                setSheet(null);
              }}
            />
          ))}
        </List>
      </Sheet>

      <Sheet visible={sheet === "count"} onClose={() => setSheet(null)} gap={8}>
        <Txt v="h2">{t("How many questions?", "কয়টা প্রশ্ন?")}</Txt>
        <List>
          {COUNTS.map((c) => (
            <Li
              key={c}
              title={t(`${c} questions`, `${n(c)}টা প্রশ্ন`)}
              value={t(`~${Math.ceil(c * 0.6)} min`, `~${n(Math.ceil(c * 0.6))} মিনিট`)}
              chev={false}
              right={c === count ? <Icon name="check" size={20} color={C.brand} stroke={2.6} /> : null}
              onPress={() => {
                setCount(c);
                setSheet(null);
              }}
            />
          ))}
        </List>
      </Sheet>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
