/** Onboarding, 3 slides (designs 02–04). `?slide=1..3` opens a given slide. */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Trophy } from "../../components/art";
import { LangSwitch } from "../../components/auth";
import { Icon } from "../../components/Icon";
import { Button, DayDot, Dots, Opt, Screen, Tag, Txt } from "../../components/ui";
import { Flame } from "../../components/art";
import { useApp, useT } from "../../lib/app";
import { C, shadow } from "../../lib/theme";

function Stage({ bg, children }: { bg: string; children: React.ReactNode }) {
  return <View style={{ height: 360, borderRadius: 32, backgroundColor: bg, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>{children}</View>;
}

function WordCard({ tag, tagKind, text, meaning, rot, style }: { tag: string; tagKind: "en" | "bn"; text: string; meaning: string; rot: string; style?: object }) {
  return (
    <View style={[{ width: 250, backgroundColor: "#fff", borderRadius: 26, padding: 18, gap: 6, transform: [{ rotate: rot }] }, shadow.float, style]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Tag label={tag} kind={tagKind} />
        <Icon name="volume" size={18} color={C.ink3} />
      </View>
      <Txt size={23} w="700" style={{ letterSpacing: -0.4 }}>
        {text}
      </Txt>
      <Txt size={13} color={C.ink3}>
        {meaning}
      </Txt>
    </View>
  );
}

function Slide1() {
  const { t } = useT();
  return (
    <Stage bg={C.mint}>
      <WordCard tag={t("English", "ইংলিশ")} tagKind="en" text="Break the ice" meaning="অস্বস্তি কাটিয়ে আলাপ শুরু করা" rot="-5deg" style={{ marginLeft: -40 }} />
      <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.accent, alignItems: "center", justifyContent: "center", marginVertical: -14, zIndex: 2 }}>
        <Icon name="swap" size={22} color={C.ink} stroke={2.4} />
      </View>
      <WordCard tag={t("Bangla", "বাংলা")} tagKind="bn" text="ডুমুরের ফুল" meaning="কালেভদ্রে দেখা যায় এমন" rot="4deg" style={{ marginLeft: 50 }} />
    </Stage>
  );
}

function Slide2() {
  const { t, n } = useT();
  return (
    <Stage bg={C.sky}>
      <View style={[{ width: 300, backgroundColor: "#fff", borderRadius: 28, padding: 16, gap: 10 }, shadow.float]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Txt size={13} color={C.ink3}>
            {t("Question 4 / 10", `প্রশ্ন ${n(4)} / ${n(10)}`)}
          </Txt>
          <View style={{ flexDirection: "row", gap: 5, alignItems: "center", backgroundColor: C.ink, borderRadius: 14, paddingHorizontal: 10, height: 28 }}>
            <Icon name="clock" size={14} color="#fff" />
            <Txt size={13} w="700" color="#fff">
              {n("0:18")}
            </Txt>
          </View>
        </View>
        <Txt size={16} w="600">
          Piece of cake {t("means…", "মানে…")}
        </Txt>
        <Opt k="A" text="মিষ্টি খাবার" />
        <Opt k="B" text="খুব সহজ কাজ" state="ok" />
        <Opt k="C" text="ছোট্ট একটা পুরস্কার" />
      </View>
      <View style={[{ position: "absolute", right: 22, bottom: 22, flexDirection: "row", gap: 4, alignItems: "center", backgroundColor: "#fff", borderRadius: 18, paddingHorizontal: 12, height: 32 }, shadow.soft]}>
        <Flame size={16} />
        <Txt size={14} w="700" color={C.accent700}>
          +{n(2)} XP
        </Txt>
      </View>
    </Stage>
  );
}

function Slide3() {
  const { t, n } = useT();
  return (
    <Stage bg={C.peach}>
      <View style={[{ width: 310, backgroundColor: "#fff", borderRadius: 24, padding: 16, gap: 12 }, shadow.float]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Txt size={16} w="700">
            {t("7-Day English Starter", "৭ দিনের ইংলিশ স্টার্টার")}
          </Txt>
          <Tag label={t("English", "ইংলিশ")} kind="en" />
        </View>
        <View style={{ flexDirection: "row", gap: 5 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <DayDot key={d} label={n(d)} size={36} state={d < 5 ? "done" : d === 5 ? "now" : "todo"} />
          ))}
        </View>
        <Txt size={13} color={C.ink3}>
          {t("Day 5 / 7 · 2 tasks left today", `দিন ${n(5)} / ${n(7)} · আজ আর ${n(2)}টা কাজ বাকি`)}
        </Txt>
      </View>
      <View style={[{ marginTop: 16, width: 230, backgroundColor: "#FFFCF2", borderRadius: 22, borderWidth: 2, borderColor: "#FCE3A0", padding: 14, alignItems: "center", gap: 2 }, shadow.soft]}>
        <Trophy size={64} />
        <Txt size={13} color={C.ink3}>
          {t("Completion certificate", "সমাপনী সার্টিফিকেট")}
        </Txt>
        <Txt size={17} w="600">
          Rahim Uddin
        </Txt>
      </View>
    </Stage>
  );
}

export default function Onboarding() {
  const { t } = useT();
  const { setPrefs } = useApp();
  const p = useLocalSearchParams<{ slide?: string }>();
  const [i, setI] = useState(Math.min(2, Math.max(0, Number(p.slide ?? 1) - 1)));
  const slides = [
    { art: <Slide1 />, title: t("Learn idioms and bagdhara", "শেখো ইডিয়ম আর বাগধারা"), body: t("English idioms, phrases and Bangla bagdhara — meanings in both languages, with real examples and audio.", "ইংলিশ ইডিয়ম, ফ্রেজ আর বাংলা বাগধারা — অর্থ দুই ভাষাতেই, সাথে আসল উদাহরণ আর অডিও।") },
    { art: <Slide2 />, title: t("Daily practice, free exams", "রোজ প্র্যাকটিস, পরীক্ষা একদম ফ্রি"), body: t("Smart review brings back what you're about to forget. Timed exams with leaderboards — all free.", "যা ভুলতে বসেছো, স্মার্ট রিভিউ ঠিক তখনই ফিরিয়ে আনে। টাইমার আর লিডারবোর্ডসহ পরীক্ষা — সব ফ্রি।") },
    { art: <Slide3 />, title: t("Finish a 7 or 15-day mission", "৭ বা ১৫ দিনের মিশন শেষ করো"), body: t("A small plan every day, a streak to keep, and a certificate at the end.", "রোজ ছোট্ট একটা প্ল্যান, টানা স্ট্রিক, আর শেষে একটা সার্টিফিকেট।") },
  ];
  const done = (to: "/track" | "/log-in") => {
    setPrefs({ introSeen: true });
    router.push(to);
  };
  const s = slides[i];
  return (
    <Screen
      scroll={false}
      top={
        <View style={{ height: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20 }}>
          <LangSwitch />
          {i < 2 ? (
            <Pressable onPress={() => done("/track")} accessibilityRole="link" style={({ pressed }) => ({ minHeight: 44, minWidth: 44, justifyContent: "center", paddingHorizontal: 8, opacity: pressed ? 0.6 : 1 })}>
              <Txt size={16} w="500" color={C.ink3}>
                {t("Skip", "বাদ দাও")}
              </Txt>
            </Pressable>
          ) : null}
        </View>
      }
      bottom={
        <>
          <Button title={i < 2 ? t("Next", "পরেরটা") : t("Get started", "শুরু করি")} iconRight="arrow" onPress={() => (i < 2 ? setI(i + 1) : done("/track"))} />
          {i === 0 ? <Button v="sec" title={t("I have an account", "আমার অ্যাকাউন্ট আছে")} onPress={() => done("/log-in")} /> : <View style={{ height: 52 }} />}
        </>
      }
    >
      <Animated.View key={i} entering={FadeIn.duration(250)} style={{ gap: 26 }}>
        <View style={{ marginTop: 8 }}>{s.art}</View>
        <Dots n={3} i={i} />
        <View style={{ gap: 10, paddingHorizontal: 6 }}>
          <Txt v="h1" center>
            {s.title}
          </Txt>
          <Txt v="body" center color={C.ink2}>
            {s.body}
          </Txt>
        </View>
      </Animated.View>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
