/** Log in (design 07b) with the wrong-password state (07c). `?err=1` previews the error. */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { ErrorCard, FooterLink, GoogleButton, isEmail, OrDivider } from "../../components/auth";
import { Icon } from "../../components/Icon";
import { Button, Divider, FieldRow, Screen, TopBar, Txt } from "../../components/ui";
import { ApiError, errorKey } from "../../lib/api";
import { useApp, useT } from "../../lib/app";
import { C } from "../../lib/theme";
import type { Said } from "@phrase/shared/copy";

export default function LogIn() {
  const { t, say } = useT();
  const { signIn } = useApp();
  const p = useLocalSearchParams<{ err?: string; email?: string }>();
  const [email, setEmail] = useState(p.email ?? (p.err ? "rahim@gmail.com" : ""));
  const [pw, setPw] = useState(p.err ? "wrongpass" : "");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Said | null>(p.err ? say("auth.login_failed", { left: 2 }) : null);
  const [pwBad, setPwBad] = useState(!!p.err);
  const head = say("auth.login_title");

  const submit = async () => {
    setErr(null);
    setPwBad(false);
    if (!isEmail(email)) return setErr(say("auth.email_invalid"));
    setBusy(true);
    try {
      await signIn(email, pw);
      router.replace("/home");
    } catch (e) {
      const k = errorKey(e);
      setErr(say(k.key, k.vars));
      setPwBad(e instanceof ApiError && e.status === 401);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      top={<TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace("/onboarding"))} />}
      bottom={<FooterLink q={t("New here?", "নতুন এখানে?")} link={t("Create a free account", "ফ্রি অ্যাকাউন্ট খোলো")} onPress={() => router.push("/track")} />}
    >
      <View style={{ gap: 6 }}>
        <Txt v="h1" size={32}>
          {head.title}
        </Txt>
        {head.body ? (
          <Txt v="body" size={16} color={C.ink2}>
            {head.body}
          </Txt>
        ) : null}
      </View>
      <View style={{ backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.line }}>
        <FieldRow icon="mail" placeholder="name@gmail.com" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
        {pwBad ? null : <Divider style={{ marginLeft: 48 }} />}
        <View style={pwBad ? { borderWidth: 2, borderColor: C.bad, borderRadius: 14, margin: -1 } : null}>
          <FieldRow
            icon="lock"
            err={pwBad}
            placeholder={t("Password", "পাসওয়ার্ড")}
            value={pw}
            onChangeText={setPw}
            secureTextEntry={!show}
            autoComplete="current-password"
            textContentType="password"
            onSubmitEditing={submit}
            right={
              <Pressable onPress={() => setShow(!show)} hitSlop={4} accessibilityRole="button" accessibilityLabel="show password" style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
                <Icon name={show ? "eyeoff" : "eye"} size={20} color={C.ink3} />
              </Pressable>
            }
          />
        </View>
      </View>
      {err ? <ErrorCard said={err} /> : null}
      <Pressable onPress={() => router.push({ pathname: "/forgot-password", params: { email } })} accessibilityRole="link" style={({ pressed }) => ({ alignSelf: "flex-end", minHeight: 44, justifyContent: "center", paddingHorizontal: 4, opacity: pressed ? 0.6 : 1 })}>
        <Txt size={15} w="600" color={C.brand}>
          {t("Forgot password?", "পাসওয়ার্ড ভুলে গেছো?")}
        </Txt>
      </Pressable>
      <Button title={t("Log in", "লগ ইন")} onPress={submit} loading={busy} />
      {err ? null : (
        <>
          <OrDivider />
          <GoogleButton onPress={() => setErr(say("auth.google_failed"))} />
        </>
      )}
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
