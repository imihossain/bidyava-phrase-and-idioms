/** Tiny toast: `const toast = useToast(); toast("Copied")`. Floats above the tab bar, fades out. */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Animated, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, shadow } from "../lib/theme";
import { Icon, type IconName } from "./Icon";
import { Txt } from "./ui";

type Toast = (text: string, opts?: { icon?: IconName; sub?: string }) => void;
const Ctx = createContext<Toast>(() => undefined);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const ins = useSafeAreaInsets();
  const [msg, setMsg] = useState<{ text: string; sub?: string; icon: IconName } | null>(null);
  const a = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback<Toast>(
    (text, opts) => {
      setMsg({ text, sub: opts?.sub, icon: opts?.icon ?? "check" });
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(a, { toValue: 1, duration: 180, useNativeDriver: false }).start();
      timer.current = setTimeout(() => Animated.timing(a, { toValue: 0, duration: 220, useNativeDriver: false }).start(() => setMsg(null)), 2400);
    },
    [a],
  );
  return (
    <Ctx.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View
          pointerEvents="none"
          style={{ position: "absolute", left: 16, right: 16, top: ins.top + 8, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }] }}
        >
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: C.ink, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 16, ...shadow.float }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.okFill, alignItems: "center", justifyContent: "center" }}>
              <Icon name={msg.icon} size={16} color="#fff" stroke={3} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt size={15} w="600" color="#fff">
                {msg.text}
              </Txt>
              {msg.sub ? (
                <Txt size={13} color="rgba(255,255,255,.75)">
                  {msg.sub}
                </Txt>
              ) : null}
            </View>
          </View>
        </Animated.View>
      ) : null}
    </Ctx.Provider>
  );
}
