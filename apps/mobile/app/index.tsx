/** Launch: splash while the session is restored, then home / log in / onboarding. */
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useApp } from "../lib/app";
import { SplashView } from "./splash";

export default function Index() {
  const { status, prefs } = useApp();
  const [minDone, setMinDone] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setMinDone(true), 900);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!minDone || status === "loading") return;
    if (status === "signedIn") router.replace("/home");
    else router.replace(prefs.introSeen ? "/log-in" : "/onboarding");
  }, [minDone, status, prefs.introSeen]);
  return <SplashView />;
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../components/ErrorScreen";
