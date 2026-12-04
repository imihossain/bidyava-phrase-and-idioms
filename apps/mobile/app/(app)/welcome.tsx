/** Welcome after sign-up (design 08): confirm the name for the certificate, then learn the first 5. */
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Confetti, Sparkle, WaveHand } from "../../components/art";
import { Button, Grad, Input, Screen, Txt } from "../../components/ui";
import { useUpdateMe } from "../../lib/api/hooks";
import { useApp, useT } from "../../lib/app";
import { C } from "../../lib/theme";

export default function Welcome() {
  const { t, say } = useT();
  const { user } = useApp();
  const [name, setName] = useState(user?.name ?? "");
  const upd = useUpdateMe();
  const first = (name || user?.name || "").split(" ")[0];
  const m = say("auth.welcome_new", { name: first });
  const ask = say("auth.name_prompt");
  const save = async (to: "learn" | "home") => {
    if (name.trim() && name.trim() !== user?.name) await upd.mutateAsync({ name: name.trim() }).catch(() => undefined);
    if (to === "home") router.replace("/home");
    else router.replace({ pathname: "/practice/session", params: { mode: "FLASHCARD", count: "5" } });
  };
  return (
    <Screen
      top={
        <View style={{ height: 52, alignItems: "flex-end", justifyContent: "center", paddingHorizontal: 20 }}>
          <Pressable onPress={() => save("home")} hitSlop={10}>
            <Txt size={16} w="500" color={C.ink3}>
              {t("Later", "পরে")}
            </Txt>
          </Pressable>
        </View>
      }
      bottom={<Button title={t("Learn the first 5", "প্রথম ৫টা শিখি")} iconRight="arrow" onPress={() => save("learn")} loading={upd.isPending} />}
    >
      <Grad colors={["#FFF6D6", "#FFE9DA"]} angle={180} style={{ height: 240, borderRadius: 32, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        <Confetti />
        <View style={{ position: "absolute", left: 120, top: 70 }}>
          <Sparkle size={22} />
        </View>
        <WaveHand size={110} />
      </Grad>
      <Txt v="h1" size={28} style={{ marginTop: 8 }}>
        {m.title}
      </Txt>
      {m.body ? (
        <Txt v="body" size={16} color={C.ink2}>
          {m.body}
        </Txt>
      ) : null}
      <Txt size={16} w="600" style={{ marginTop: 6 }}>
        {ask.title}
      </Txt>
      <Input icon="user" value={name} onChangeText={setName} placeholder={t("Your full name", "তোমার পুরো নাম")} autoComplete="name" />
      <Txt v="cap">{t("This name goes on your certificates — you can change it later in Profile.", "সার্টিফিকেটে এই নামটাই থাকবে — পরে প্রোফাইল থেকে বদলানো যাবে।")}</Txt>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
