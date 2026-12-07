/** Language setting (EN / BN). */
import { say as sayCopy, type UiLang } from "@phrase/shared/copy";
import { Pressable, View } from "react-native";
import { useToast } from "../../../components/toast";
import { Radio, Screen, Sym, TopBar, Txt } from "../../../components/ui";
import { useUpdateMe } from "../../../lib/api/hooks";
import { useApp, useT } from "../../../lib/app";
import { C, type GradientName } from "../../../lib/theme";

const OPTIONS: { id: UiLang; label: string; sub: string; grad: GradientName; glyph: string }[] = [
  { id: "BN", label: "বাংলা", sub: "Standard Bangla messages", grad: "brand", glyph: "অ" },
  { id: "EN", label: "English", sub: "English app messages", grad: "blue", glyph: "En" },
];

export default function VoiceSetting() {
  const { t, say } = useT();
  const { prefs, setPrefs } = useApp();
  const upd = useUpdateMe();
  const toast = useToast();
  const choose = (uiLang: UiLang) => {
    if (uiLang === prefs.uiLang) return;
    setPrefs({ uiLang });
    upd.mutate({ uiLang }, { onError: () => toast(say("error.save_failed").title, { icon: "x" }) });
  };
  return (
    <Screen top={<TopBar title={t("Language", "ভাষা")} />}>
      {OPTIONS.map((o) => {
        const on = prefs.uiLang === o.id;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => choose(o.id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 14,
              borderRadius: 22,
              borderWidth: on ? 2 : 1.5,
              borderColor: on ? C.brand : "#D1D1D6",
              backgroundColor: on ? C.brand50 : C.surface,
            }}
          >
            <Sym grad={o.grad} size={40}>
              <Txt size={16} w="700" color="#fff">{o.glyph}</Txt>
            </Sym>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Txt size={16} w="700">{o.label}</Txt>
              <Txt size={13} color={C.ink3}>{o.sub}</Txt>
              <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                <View style={{ backgroundColor: C.surface2, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
                  <Txt size={12.5} w="600">{sayCopy("answer.correct", { lang: o.id, seed: "preview" }).title}</Txt>
                </View>
              </View>
            </View>
            <Radio on={on} />
          </Pressable>
        );
      })}
    </Screen>
  );
}
