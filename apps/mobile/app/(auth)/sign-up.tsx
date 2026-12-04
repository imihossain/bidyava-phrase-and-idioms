/** Sign up (design 07): name, email, password. Track / level / goal from the previous steps. */
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { ErrorCard, FooterLink, GoogleButton, isEmail, OrDivider, StepHeader } from "../../components/auth";
import { Icon } from "../../components/Icon";
import { Button, FieldRow, Fields, Screen, Strength, Txt } from "../../components/ui";
import { errorKey } from "../../lib/api";
import { useApp, useT } from "../../lib/app";
import { C } from "../../lib/theme";
import type { Said } from "@phrase/shared/copy";

export default function SignUp() {
  const { t, say } = useT();
  const { signUp } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Said | null>(null);
  const pitch = say("auth.signup_pitch");
  const strong = pw.length >= 8 && /[a-zA-Z]/.test(pw) && /\d/.test(pw);

  const submit = async () => {
    setErr(null);
    if (!isEmail(email)) return setErr(say("auth.email_invalid"));
    if (!strong) return setErr(say("auth.password_weak"));
    setBusy(true);
    try {
      await signUp(name || email.split("@")[0], email, pw);
      router.replace("/welcome");
    } catch (e) {
      const k = errorKey(e);
      setErr(say(k.key, k.vars));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      top={<StepHeader step={3} />}
      bottom={
        <View style={{ gap: 4 }}>
          <FooterLink q={t("Already have an account?", "আগে থেকেই অ্যাকাউন্ট আছে?")} link={t("Log in", "লগ ইন করো")} onPress={() => router.replace("/log-in")} />
          <Txt size={12.5} color={C.ink3} center>
            {t("By continuing you agree to our ", "চালিয়ে গেলে তুমি মেনে নিচ্ছো আমাদের ")}
            <Txt size={12.5} w="700" color={C.ink2}>
              {t("Terms", "শর্তাবলি")}
            </Txt>
            {t(" and ", " আর ")}
            <Txt size={12.5} w="700" color={C.ink2}>
              {t("Privacy Policy", "প্রাইভেসি পলিসি")}
            </Txt>
            {t(".", "।")}
          </Txt>
        </View>
      }
    >
      <View style={{ gap: 6 }}>
        <Txt v="h1" size={32}>
          {pitch.title}
        </Txt>
        {pitch.body ? (
          <Txt v="body" size={16} color={C.ink2}>
            {pitch.body}
          </Txt>
        ) : null}
      </View>
      <Fields>
        <FieldRow icon="user" placeholder={t("Your name", "তোমার নাম")} value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
        <FieldRow icon="mail" placeholder="name@gmail.com" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
        <FieldRow
          icon="lock"
          placeholder={t("Password", "পাসওয়ার্ড")}
          value={pw}
          onChangeText={setPw}
          secureTextEntry={!show}
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={submit}
          right={
            <Pressable onPress={() => setShow(!show)} hitSlop={8} accessibilityLabel="show password">
              <Icon name={show ? "eyeoff" : "eye"} size={20} color={C.ink3} />
            </Pressable>
          }
        />
      </Fields>
      {pw ? (
        <View style={{ gap: 6 }}>
          <Strength password={pw} />
          <Txt size={13} w="600" color={strong ? C.ok : C.accent700}>
            {strong ? t("Good password · 8+ characters, letters and numbers", "ভালো পাসওয়ার্ড · ৮+ অক্ষর, অক্ষর আর সংখ্যা আছে") : t("At least 8 characters, with a letter and a number", "কমপক্ষে ৮ অক্ষর, অক্ষর আর সংখ্যা দুটোই")}
          </Txt>
        </View>
      ) : null}
      {err ? <ErrorCard said={err} /> : null}
      <Button title={t("Create free account", "ফ্রি অ্যাকাউন্ট খুলি")} onPress={submit} loading={busy} />
      <OrDivider />
      <GoogleButton onPress={() => setErr(say("auth.google_failed"))} />
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
