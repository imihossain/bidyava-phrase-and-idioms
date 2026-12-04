/** Five tabs with the floating capsule bar from the design (হোম / শিখি / প্র্যাকটিস / পরীক্ষা / মিশন). */
import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, View } from "react-native";
import { Icon, type IconName } from "../../../components/Icon";
import { Txt } from "../../../components/ui";
import { useT } from "../../../lib/app";
import { C, shadow } from "../../../lib/theme";

const TABS: Record<string, { icon: IconName; en: string; bn: string }> = {
  home: { icon: "home", en: "Home", bn: "হোম" },
  learn: { icon: "book", en: "Learn", bn: "শিখি" },
  practice: { icon: "zap", en: "Practice", bn: "প্র্যাকটিস" },
  exams: { icon: "clipboard", en: "Exams", bn: "পরীক্ষা" },
  missions: { icon: "flag", en: "Missions", bn: "মিশন" },
};

function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useT();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingBottom: Math.max(insets.bottom - 6, 12) }}>
      <View
        style={[
          { flexDirection: "row", backgroundColor: "rgba(255,255,255,.96)", borderRadius: 36, padding: 6, borderWidth: 1, borderColor: "rgba(0,0,0,.04)" },
          shadow.float,
        ]}
      >
        {state.routes.map((r, i) => {
          const tab = TABS[r.name];
          if (!tab) return null;
          const on = state.index === i;
          return (
            <Pressable
              key={r.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t(tab.en, tab.bn)}
              onPress={() => navigateToTab(r.key)}
              style={{ flex: 1, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", gap: 1, backgroundColor: on ? C.brand50 : "transparent" }}
            >
              <Icon name={tab.icon} size={22} color={on ? C.brand : C.ink2} stroke={on ? 2.2 : 1.8} />
              <Txt size={11} w={on ? "600" : "500"} color={on ? C.brand : C.ink2} lh={1.2}>
                {t(tab.en, tab.bn)}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="learn" />
      <Tabs.Screen name="practice" />
      <Tabs.Screen name="exams" />
      <Tabs.Screen name="missions" />
    </Tabs>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
