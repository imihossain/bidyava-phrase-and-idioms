/**
 * Offline state (design 37): a sheet that opens when the device loses its connection, or when a
 * request fails with OfflineError. "Try again" refetches everything that failed.
 */
import NetInfo from "@react-native-community/netinfo";
import { onlineManager, useQueryClient } from "@tanstack/react-query";
import { useGlobalSearchParams } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { useT } from "../lib/app";
import { C } from "../lib/theme";
import { WifiOff } from "./art";
import { Icon } from "./Icon";
import { Button, Sheet, Txt } from "./ui";

const Ctx = createContext<(saved?: number) => void>(() => undefined);
/** call with the number of answers kept on the phone when a save fails offline */
export const useShowOffline = () => useContext(Ctx);

export function OfflineProvider({ children }: { children: ReactNode }) {
  const { say, t, n } = useT();
  const qc = useQueryClient();
  const params = useGlobalSearchParams<{ offline?: string }>();
  const [open, setOpen] = useState(params.offline === "1");
  const [saved, setSaved] = useState<number | undefined>(params.offline === "1" ? 4 : undefined);

  useEffect(() => {
    // keep TanStack's online flag in sync so paused queries resume by themselves
    onlineManager.setEventListener((setOnline) =>
      NetInfo.addEventListener((s) => {
        const online = s.isConnected !== false;
        setOnline(online);
        if (!online) setOpen(true);
      }),
    );
  }, []);

  const show = useCallback((count?: number) => {
    setSaved(count);
    setOpen(true);
  }, []);

  const retry = async () => {
    const s = await NetInfo.fetch().catch(() => null);
    if (s && s.isConnected === false) return;
    setOpen(false);
    qc.refetchQueries({ type: "active", predicate: (q) => q.state.status === "error" });
  };

  const m = say("error.offline");
  return (
    <Ctx.Provider value={show}>
      {children}
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <View style={{ alignItems: "center", gap: 10, paddingTop: 8 }}>
          <WifiOff size={96} />
          <Txt v="h2" center>
            {m.title}
          </Txt>
          {m.body ? (
            <Txt v="body" center color={C.ink2}>
              {m.body}
            </Txt>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center", paddingHorizontal: 12, paddingVertical: 6 }}>
          <Icon name="check" size={20} color={C.ok} stroke={2.6} />
          <Txt size={14} color={C.ink2} style={{ flex: 1 }}>
            {saved != null ? <Txt size={14} w="700">{t(`${saved} answers`, `${n(saved)}টা উত্তর`)}</Txt> : null}
            {saved != null ? " " : ""}
            {t("saved on this phone · none will be lost", "ফোনে সেভ আছে · একটাও হারাবে না")}
          </Txt>
        </View>
        <Button title={t("Try again", "আবার চেষ্টা করো")} icon="rotate" onPress={retry} />
        <Button title={t("OK", "ঠিক আছে")} v="tinted" onPress={() => setOpen(false)} />
      </Sheet>
    </Ctx.Provider>
  );
}
