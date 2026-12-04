/** Forgot password (design 07d): email → reset link (Better Auth forget-password). */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Padlock } from "../../components/art";
import { ErrorCard, FooterLink, isEmail } from "../../components/auth";
import { Button, Input, Screen, TopBar, Txt } from "../../components/ui";
import { api, errorKey } from "../../lib/api";
import { useT } from "../../lib/app";
import { C } from "../../lib/theme";
import type { Said } from "@phrase/shared/copy";

export default function ForgotPassword() {
  const { t, say } = useT();
  const p = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(p.email ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Said | null>(null);
  const send = async () => {
    setErr(null);
    if (!isEmail(email)) return setErr(say("auth.email_invalid"));
    setBusy(true);
    try {
      await api.requestPasswordReset(email.trim());
      router.replace({ pathname: "/reset-sent", params: { email: email.trim() } });
    } catch (e) {
      const k = errorKey(e);
      setErr(say(k.key, k.vars));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen top={<TopBar />} bottom={<FooterLink q={t("Remembered it?", "মনে পড়ে গেছে?")} link={t("Log in", "লগ ইন করো")} onPress={() => router.replace("/log-in")} />}>
      <View style={{ alignItems: "center", marginVertical: 8 }}>
        <Padlock size={120} />
      </View>
      <Txt v="h1" size={30}>
        {t("Forgot your password?", "পাসওয়ার্ড ভুলে গেছো?")}
      </Txt>
      <Txt v="body" size={16} color={C.ink2}>
        {t("No worries. Enter your email — we'll send a link to set a new password.", "কোনো চিন্তা নেই। তোমার ইমেইল দাও — নতুন পাসওয়ার্ড দেওয়ার একটা লিংক পাঠিয়ে দেবো।")}
      </Txt>
      <Input icon="mail" placeholder="name@gmail.com" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" onSubmitEditing={send} err={!!err} />
      {err ? <ErrorCard said={err} /> : null}
      <Button title={t("Send link", "লিংক পাঠাও")} onPress={send} loading={busy} />
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
