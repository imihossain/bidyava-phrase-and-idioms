/** Reset link sent (design 07e): open mail app, resend after a 60 s cooldown. */
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, View } from "react-native";
import { Envelope } from "../../components/art";
import { Icon } from "../../components/Icon";
import { useToast } from "../../components/toast";
import { Button, Screen, TopBar, Txt } from "../../components/ui";
import { api } from "../../lib/api";
import { useT } from "../../lib/app";
import { C } from "../../lib/theme";

export default function ResetSent() {
  const { t, n, say } = useT();
  const toast = useToast();
  const p = useLocalSearchParams<{ email?: string }>();
  const email = p.email ?? "rahim@gmail.com";
  const [left, setLeft] = useState(42);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const m = say("auth.reset_sent", { email });
  const [before, after] = (m.body ?? "").split(email);
  const openMail = () => Linking.openURL(Platform.OS === "ios" ? "message://" : "mailto:").catch(() => undefined);
  const resend = async () => {
    await api.requestPasswordReset(email).catch(() => undefined);
    setLeft(60);
    toast(t("Link sent again", "আবার পাঠানো হয়েছে"));
  };
  return (
    <Screen top={<TopBar onBack={() => router.replace("/log-in")} />} bottom={<>
      <Button title={t("Open mail app", "মেইল অ্যাপ খোলো")} icon="mail" onPress={openMail} />
      <Button v="tinted" disabled={left > 0} title={left > 0 ? `${t("Send again", "আবার পাঠাও")} · ${n(`0:${String(left).padStart(2, "0")}`)}` : t("Send again", "আবার পাঠাও")} onPress={resend} style={left > 0 ? { backgroundColor: "transparent" } : undefined} />
    </>}>
      <View style={{ alignItems: "center", marginTop: 24, marginBottom: 8 }}>
        <Envelope size={160} />
      </View>
      <Txt v="h1" size={30} center>
        {m.title}
      </Txt>
      <Txt v="body" size={16} center color={C.ink2}>
        {before}
        {m.body?.includes(email) ? (
          <Txt size={16} w="700" color={C.ink}>
            {email}
          </Txt>
        ) : null}
        {after}
      </Txt>
      <View style={{ flexDirection: "row", gap: 10, backgroundColor: C.surface, borderRadius: 20, padding: 14, alignItems: "center" }}>
        <Icon name="info" size={20} color={C.ink3} />
        <Txt size={14} color={C.ink2} style={{ flex: 1 }}>
          {t("No email? Check your spam or promotions folder too.", "মেইল না পেলে স্প্যাম বা প্রোমোশন ফোল্ডারটাও একবার দেখো।")}
        </Txt>
      </View>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
