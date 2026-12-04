/** Choose learning track (design 05). Saved in prefs, sent with sign-up. */
import { router } from "expo-router";
import { View } from "react-native";
import { StepHeader } from "../../components/auth";
import { Icon } from "../../components/Icon";
import { Button, Radio, Screen, Select, Sym, Txt } from "../../components/ui";
import { useApp, useT } from "../../lib/app";
import type { Track } from "../../lib/api/types";
import { C } from "../../lib/theme";

export default function ChooseTrack() {
  const { t } = useT();
  const { prefs, setPrefs } = useApp();
  const opts: { id: Track; glyph: string; grad: "blue" | "brand" | "purple"; title: string; sub: string; best?: boolean }[] = [
    { id: "ENGLISH", glyph: "Aa", grad: "blue", title: t("English", "ইংলিশ"), sub: t("Idioms & phrases · “Break the ice”", "ইডিয়ম ও ফ্রেজ · “Break the ice”") },
    { id: "BANGLA", glyph: "অ", grad: "brand", title: t("Bangla", "বাংলা"), sub: t("Bagdhara & proverbs · “ডুমুরের ফুল”", "বাগধারা ও প্রবাদ · “ডুমুরের ফুল”") },
    { id: "MIXED", glyph: "", grad: "purple", title: t("Mixed", "মিক্সড"), sub: t("Both, side by side · Once in a blue moon ⇄ ডুমুরের ফুল", "দুটোই, পাশাপাশি · Once in a blue moon ⇄ ডুমুরের ফুল"), best: true },
  ];
  return (
    <Screen top={<StepHeader step={1} />} bottom={<Button title={t("Continue", "চালিয়ে যাও")} onPress={() => router.push("/level-goal")} />}>
      <View style={{ gap: 6, marginBottom: 6 }}>
        <Txt v="h1" size={32}>
          {t("What do you want to learn?", "কী শিখতে চাও?")}
        </Txt>
        <Txt v="body" size={16} color={C.ink2}>
          {t("Pick one — you can change it any time in Settings.", "একটা বেছে নাও — পরে সেটিংস থেকে যখন খুশি বদলানো যাবে।")}
        </Txt>
      </View>
      {opts.map((o) => (
        <Select key={o.id} on={prefs.track === o.id} onPress={() => setPrefs({ track: o.id })}>
          <Sym grad={o.grad} size={44} icon={o.glyph ? undefined : "swap"}>
            {o.glyph ? (
              <Txt size={o.glyph === "অ" ? 24 : 18} w="700" color="#fff">
                {o.glyph}
              </Txt>
            ) : null}
          </Sym>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <Txt size={18} w="600">
                {o.title}
              </Txt>
              {o.best ? (
                <View style={{ backgroundColor: C.accent50, borderRadius: 10, paddingHorizontal: 8, height: 22, justifyContent: "center" }}>
                  <Txt size={12} w="600" color={C.accent700}>
                    {t("Best", "সবচেয়ে ভালো")}
                  </Txt>
                </View>
              ) : null}
            </View>
            <Txt size={14} color={C.ink3}>
              {o.sub}
            </Txt>
          </View>
          <Radio on={prefs.track === o.id} />
        </Select>
      ))}
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center", backgroundColor: C.brand50, borderRadius: 20, padding: 14 }}>
        <Icon name="bulb" size={20} color={C.brand} />
        <Txt size={14} color={C.brand700} style={{ flex: 1 }}>
          {t("Meanings are always shown in both Bangla and English.", "অর্থ সবসময় বাংলা আর ইংলিশ — দুই ভাষাতেই দেখাবে।")}
        </Txt>
      </View>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
