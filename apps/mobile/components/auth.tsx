/** Shared bits for the onboarding / auth flow. */
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { Said } from "@phrase/shared/copy";
import { useApp, useT } from "../lib/app";
import { C } from "../lib/theme";
import { Icon } from "./Icon";
import { Button, IconBtn, Txt } from "./ui";

/** back button + progress bar + "১/৩" */
export function StepHeader({ step, total = 3, onBack }: { step: number; total?: number; onBack?: () => void }) {
  const { n } = useT();
  return (
    <View style={{ height: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16 }}>
      <IconBtn icon="left" label="back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/onboarding")))} />
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: "rgba(118,118,128,.16)", overflow: "hidden" }}>
        <View style={{ width: `${(step / total) * 100}%`, height: "100%", borderRadius: 3, backgroundColor: C.brand }} />
      </View>
      <Txt size={14} w="600" color={C.ink3}>
        {n(step)}/{n(total)}
      </Txt>
    </View>
  );
}

/** red error card: message from say() */
export function ErrorCard({ said }: { said: Said }) {
  return (
    <View style={{ flexDirection: "row", gap: 12, padding: 16, borderRadius: 20, backgroundColor: C.bad50 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.bad, alignItems: "center", justifyContent: "center" }}>
        <Icon name="x" size={16} color="#fff" stroke={3} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Txt size={16} w="700" color={C.badInk}>
          {said.title}
        </Txt>
        {said.body ? (
          <Txt size={14} color={C.badInk} lh={1.45}>
            {said.body}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

export function OrDivider() {
  const { t } = useT();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
      <Txt size={13} color={C.ink3}>
        {t("or", "অথবা")}
      </Txt>
      <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
    </View>
  );
}

function GoogleG({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </Svg>
  );
}

/** Google sign-in is not wired yet (needs the API's OAuth redirect); shows the friendly failure copy. */
export function GoogleButton({ onPress }: { onPress: () => void }) {
  const { t } = useT();
  return <Button v="sec" title={t("Continue with Google", "Google দিয়ে চালিয়ে যাও")} leading={<GoogleG />} onPress={onPress} />;
}

/** "Already have an account? Log in" style footer link */
export function FooterLink({ q, link, onPress }: { q: string; link: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ alignItems: "center", justifyContent: "center", minHeight: 44, paddingVertical: 6, borderRadius: 12, opacity: pressed ? 0.6 : 1 })} accessibilityRole="link">
      <Txt size={14} color={C.ink3} center>
        {q}{" "}
        <Txt size={14} w="700" color={C.brand}>
          {link}
        </Txt>
      </Txt>
    </Pressable>
  );
}

/** small EN / বাং switch for the very first screens */
export function LangSwitch() {
  const { prefs, setPrefs } = useApp();
  const bn = prefs.uiLang === "BN";
  return (
    <Pressable
      onPress={() => setPrefs({ uiLang: bn ? "EN" : "BN" })}
      accessibilityRole="button"
      accessibilityLabel="Switch language"
      hitSlop={7}
      style={({ pressed }) => ({ height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: pressed ? C.line : C.surface, borderWidth: 1.5, borderColor: "#D1D1D6", flexDirection: "row", alignItems: "center", gap: 5 })}
    >
      <Icon name="globe" size={14} color={C.ink2} />
      <Txt size={13} w="600" color={C.ink2}>
        {bn ? "EN" : "বাংলা"}
      </Txt>
    </Pressable>
  );
}

export const isEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());
