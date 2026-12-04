/** Everything behind sign-in. Signed-out users go to log in (or onboarding on first launch). */
import { Redirect, Stack } from "expo-router";
import { View } from "react-native";
import { Loading } from "../../components/ui";
import { useApp } from "../../lib/app";
import { C } from "../../lib/theme";

export default function AppLayout() {
  const { status, prefs } = useApp();
  if (status === "loading")
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: "center" }}>
        <Loading />
      </View>
    );
  if (status === "signedOut") return <Redirect href={prefs.introSeen ? "/log-in" : "/onboarding"} />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />;
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
