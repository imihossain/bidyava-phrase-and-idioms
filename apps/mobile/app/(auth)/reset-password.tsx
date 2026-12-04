/**
 * New password (design 07f). Opened from the email link: phraseidioms://reset-password?token=…
 * (`?token=expired` shows the expired-link state in mock mode).
 */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { KeyArt } from "../../components/art";
import { ErrorCard } from "../../components/auth";
import { Icon } from "../../components/Icon";
import { useToast } from "../../components/toast";
import { Button, FieldRow, Fields, Screen, Strength, Txt } from "../../components/ui";
import { api, errorKey } from "../../lib/api";
import { useT } from "../../lib/app";
import { C } from "../../lib/theme";
import type { Said } from "@phrase/shared/copy";

function Rule({ ok, label }: { ok: boolean; label: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: ok ? C.okFill : C.surface2, alignItems: "center", justifyContent: "center" }}>
        <Icon name="check" size={13} color={ok ? "#fff" : C.ink3} stroke={3} />
      </View>
      <Txt size={14.5} color={ok ? C.ink : C.ink3}>
        {label}
      </Txt>
    </View>
  );
}

export default function ResetPassword() {
  const { t, say } = useT();
  const toast = useToast();
  const p = useLocalSearchParams<{ token?: string }>();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Said | null>(null);
  const r1 = pw.length >= 8;
  const r2 = /[a-zA-Z]/.test(pw) && /\d/.test(pw);
  const r3 = !!pw && pw === pw2;
  const submit = async () => {
    setErr(null);
    setBusy(true);
    try {
      await api.resetPassword(p.token ?? "", pw);
      const m = say("auth.password_changed");
      toast(m.title, { sub: m.body });
      router.replace("/log-in");
    } catch (e) {
      const k = errorKey(e);
      setErr(say(k.key, k.vars));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen
      top={
        <View style={{ height: 52, justifyContent: "center", paddingHorizontal: 20 }}>
          <Pressable onPress={() => router.replace("/log-in")} accessibilityRole="link" style={({ pressed }) => ({ alignSelf: "flex-start", minHeight: 44, justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
            <Txt size={17} color={C.brand}>
              {t("Cancel", "বাতিল")}
            </Txt>
          </Pressable>
        </View>
      }
      bottom={<Button title={t("Change password", "পাসওয়ার্ড বদলাও")} onPress={submit} loading={busy} disabled={!(r1 && r2 && r3)} />}
    >
      <View style={{ alignItems: "center", marginVertical: 4 }}>
        <KeyArt size={110} />
      </View>
      <Txt v="h1" size={30}>
        {t("Set a new password", "নতুন পাসওয়ার্ড দাও")}
      </Txt>
      <Txt v="body" size={16} color={C.ink2}>
        {t("Something you'll remember but nobody else can guess.", "এমন কিছু দাও যা তুমি মনে রাখবে, কিন্তু অন্য কেউ আন্দাজ করতে পারবে না।")}
      </Txt>
      <Fields>
        <FieldRow
          icon="lock"
          placeholder={t("New password", "নতুন পাসওয়ার্ড")}
          value={pw}
          onChangeText={setPw}
          secureTextEntry={!show}
          autoComplete="new-password"
          right={
            <Pressable onPress={() => setShow(!show)} hitSlop={4} accessibilityRole="button" accessibilityLabel="show password" style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
              <Icon name={show ? "eyeoff" : "eye"} size={20} color={C.ink3} />
            </Pressable>
          }
        />
        <FieldRow icon="lock" placeholder={t("Type it again", "আবার লেখো")} value={pw2} onChangeText={setPw2} secureTextEntry={!show} autoComplete="new-password" />
      </Fields>
      {pw ? (
        <View style={{ gap: 6 }}>
          <Strength password={pw} />
          <Txt size={13} w="600" color={r1 && r2 ? C.ok : C.accent700}>
            {r1 && r2 ? t("Very strong password", "খুব শক্ত পাসওয়ার্ড") : t("Not strong enough yet", "এখনো যথেষ্ট শক্ত না")}
          </Txt>
        </View>
      ) : null}
      <View style={{ gap: 10, backgroundColor: C.surface, borderRadius: 20, padding: 16 }}>
        <Rule ok={r1} label={t("At least 8 characters", "কমপক্ষে ৮ অক্ষর")} />
        <Rule ok={r2} label={t("Both letters and numbers", "অক্ষর আর সংখ্যা দুটোই")} />
        <Rule ok={r3} label={t("Same password in both boxes", "দুই ঘরে একই পাসওয়ার্ড")} />
      </View>
      {err ? <ErrorCard said={err} /> : null}
      {err && p.token === "expired" ? <Button v="tinted" title={t("Get a new link", "নতুন লিংক নাও")} onPress={() => router.replace("/forgot-password")} /> : null}
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
