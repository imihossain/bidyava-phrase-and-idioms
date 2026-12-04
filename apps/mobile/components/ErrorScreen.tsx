/**
 * Route-level error boundary (Expo Router `ErrorBoundary` export). One bad field from the API shows
 * this friendly screen for that route only, with "try again" and a way back, instead of taking down
 * the whole app. Works above the providers too (useT falls back to Bangla without AppProvider).
 */
import { router, type ErrorBoundaryProps } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useT } from "../lib/app";
import { C } from "../lib/theme";
import { Icon } from "./Icon";
import { Button, Txt } from "./ui";

export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const { say, t } = useT();
  const ins = useSafeAreaInsets();
  const m = say("error.generic");
  useEffect(() => {
    if (__DEV__) console.warn("[screen error]", error?.message);
  }, [error]);
  const leave = () => {
    try {
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch {
      // navigator not mounted (root layout failed): retrying is all we can do
    }
    void retry();
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 60, paddingHorizontal: 24, paddingBottom: Math.max(ins.bottom, 16) + 8 }}>
      <View style={{ flex: 1, alignItems: "center", gap: 10 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.bad50, alignItems: "center", justifyContent: "center", marginBottom: 6 }}>
          <Icon name="info" size={34} color={C.bad} />
        </View>
        <Txt v="h2" center>
          {m.title}
        </Txt>
        {m.body ? (
          <Txt v="body" center>
            {m.body}
          </Txt>
        ) : null}
        {__DEV__ && error?.message ? (
          <Txt size={12} color={C.ink3} center lines={3} style={{ marginTop: 8 }}>
            {error.message}
          </Txt>
        ) : null}
      </View>
      <View style={{ gap: 10 }}>
        <Button icon="rotate" title={t("Try again", "আবার চেষ্টা করো")} onPress={() => void retry()} />
        <Button v="sec" icon="left" title={t("Go back", "ফিরে যাও")} onPress={leave} />
      </View>
    </View>
  );
}

/** re-export from a route / layout file: `export { ErrorBoundary } from "…/components/ErrorScreen";` */
export const ErrorBoundary = ErrorScreen;
