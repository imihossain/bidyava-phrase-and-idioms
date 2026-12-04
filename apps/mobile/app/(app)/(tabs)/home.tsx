/** Home (design 09): greeting, daily goal ring, active mission, idiom of the day. */
import { router } from "expo-router";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, Flame, Sparkle } from "../../../components/art";
import { MissionHero, Q, SpeakBtn, langTag, meaningOf } from "../../../components/blocks";
import { Icon } from "../../../components/Icon";
import { Avatar, Button, Card, Hero, Pill, Ring, Txt } from "../../../components/ui";
import { useHome } from "../../../lib/api/hooks";
import { useT } from "../../../lib/app";
import { C, ratio, shadow } from "../../../lib/theme";

export default function Home() {
  const { t, n, say, pick, bn } = useT();
  const q = useHome();
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 120, gap: 14 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={C.brand} />}
      >
        <Q q={q}>
          {(h) => {
            const g = h.goal ?? { target: 0, answered: 0, remaining: 0, done: false };
            const streak = h.streak?.current ?? 0;
            const goalLine = g.done ? say("home.goal_done") : say("home.goal_left", { n: g.remaining ?? 0, streak: streak || 1 });
            return (
              <>
                {/* greeting row */}
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12, height: 60 }}>
                  <Pressable onPress={() => router.push("/profile")} accessibilityLabel="Profile">
                    <Avatar name={h.user?.name} size={46} />
                  </Pressable>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt size={14} color={C.ink3}>
                      {say("home.greet").title}
                    </Txt>
                    <Txt size={18} w="600" lines={1}>
                      {h.user?.firstName || h.user?.name || ""}
                    </Txt>
                  </View>
                  <Pressable onPress={() => router.push("/profile")} accessibilityRole="button" accessibilityLabel="Streak" hitSlop={6}>
                    <Pill kind="white" style={{ height: 40 }}>
                      <Flame size={20} />
                      <Txt size={16} w="700" color={C.accent700} tabular>
                        {n(streak)}
                      </Txt>
                    </Pill>
                  </Pressable>
                  <Pressable onPress={() => router.push("/badges")} accessibilityLabel="Badges" style={[{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }, shadow.soft]}>
                    <Bell size={22} color={C.ink} dot={(h.unreadBadges ?? 0) > 0} />
                  </Pressable>
                </View>

                {/* daily goal */}
                <Card pad={16} style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                  <Ring value={ratio(g.answered, g.target)} size={84} thick={8}>
                    <Txt size={20} w="700" tabular fit={0.7} style={{ maxWidth: 64 }}>
                      {n(Math.min(g.answered ?? 0, g.target ?? 0))}
                      <Txt size={13} color={C.ink3}>
                        /{n(g.target)}
                      </Txt>
                    </Txt>
                  </Ring>
                  <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                    <Txt size={17} w="700">
                      {t("Today's goal", "আজকের লক্ষ্য")}
                    </Txt>
                    <Txt size={14} color={C.ink3}>
                      {goalLine.title}
                    </Txt>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <Button
                        sm
                        height={40}
                        title={g.done ? t("Practice more", "আরো প্র্যাকটিস") : t("Continue", "চালিয়ে যাও")}
                        onPress={() => router.push({ pathname: "/practice/session", params: { mode: h.dueCount > 0 ? "REVIEW" : "QUIZ" } })}
                      />
                      {h.dueCount > 0 ? (
                        <Txt size={14} color={C.ink3} lines={1}>
                          <Txt size={14} w="700">
                            {n(h.dueCount)}
                          </Txt>{" "}
                          {t("reviews due", "রিভিউ বাকি")}
                        </Txt>
                      ) : null}
                    </View>
                  </View>
                </Card>

                {/* mission */}
                {h.activeMission ? (
                  <MissionHero run={h.activeMission} />
                ) : (
                  <Hero grad="orange" onPress={() => router.push("/missions")}>
                    <Txt size={20} w="700" color="#fff">
                      {say("empty.missions").title}
                    </Txt>
                    <Txt size={14} color="rgba(255,255,255,.9)">
                      {say("empty.missions").body}
                    </Txt>
                    <Button sm v="white" title={t("See missions", "মিশন দেখো")} onPress={() => router.push("/missions")} />
                  </Hero>
                )}

                {/* idiom of the day */}
                {h.dailyItem ? (
                  <Card kind={h.dailyItem.lang === "EN" ? "sky" : "mint"} pad={18} gap={10} onPress={() => router.push(`/item/${h.dailyItem!.slug}`)}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Sparkle size={22} />
                      <Txt size={15} w="600" color={h.dailyItem.lang === "EN" ? C.en : C.bn} style={{ flex: 1 }}>
                        {t("Idiom of the day", "আজকের ইডিয়ম")}
                      </Txt>
                      {langTag(h.dailyItem.lang, t)}
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <Txt size={27} w="700" style={{ flex: 1, minWidth: 0, letterSpacing: -0.6 }}>
                        {h.dailyItem.text}
                      </Txt>
                      <SpeakBtn text={h.dailyItem.text} lang={h.dailyItem.lang} color={h.dailyItem.lang === "EN" ? C.en : C.bn} />
                    </View>
                    <Txt size={17} color={C.ink2}>
                      {meaningOf(h.dailyItem, bn)}
                    </Txt>
                    {h.dailyItem.equivalent ? (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <Icon name="swap" size={16} color={C.ink3} />
                        <Txt size={14} color={C.ink3}>
                          {h.dailyItem.equivalent.lang === "BN" ? t("Same in Bangla:", "বাংলায় একই রকম:") : t("Same in English:", "ইংলিশে একই রকম:")}
                        </Txt>
                        <Txt size={15} w="700" color={C.brand} onPress={() => router.push(`/item/${h.dailyItem!.equivalent!.slug}`)}>
                          {h.dailyItem.equivalent.text}
                        </Txt>
                      </View>
                    ) : null}
                  </Card>
                ) : null}

                {/* suggested exam */}
                {h.suggestedExam ? (
                  <Card onPress={() => router.push(`/exam/${h.suggestedExam!.slug}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: C.lav, alignItems: "center", justifyContent: "center" }}>
                      <Icon name="clipboard" size={22} color={C.mix} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt v="cap">{t("Try a free exam", "একটা ফ্রি পরীক্ষা দাও")}</Txt>
                      <Txt size={16} w="600" lines={1}>
                        {pick(h.suggestedExam)}
                      </Txt>
                    </View>
                    <Icon name="right" size={18} color="#C4C4C7" />
                  </Card>
                ) : null}
              </>
            );
          }}
        </Q>
      </ScrollView>
    </View>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
