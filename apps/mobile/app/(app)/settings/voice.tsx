/** Message style (design 36b): which Bangla voice app messages use. Learning content stays standard. */
import { preview, type Dialect } from "@phrase/shared/copy";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useToast } from "../../../components/toast";
import { Radio, Screen, Sym, Tag, TopBar, Txt } from "../../../components/ui";
import { Icon } from "../../../components/Icon";
import { useUpdateMe } from "../../../lib/api/hooks";
import type { Voice } from "../../../lib/api/types";
import { useApp, useT } from "../../../lib/app";
import { C, type GradientName } from "../../../lib/theme";

const OK = preview("answer.correct");
const BAD = preview("answer.wrong");

const OPTIONS: { id: Voice; en: string; bn: string; subEn?: string; subBn?: string; grad: GradientName; glyph?: string; samples: string[] }[] = [
  { id: "MIXED", en: "Mixed", bn: "মিক্সড", grad: "purple", samples: [OK.chatgaiya, OK.dhakaiya] },
  ...(
    [
      ["SHUDDHO", "shuddho", "Standard", "শুদ্ধ", "Everyday standard Bangla", "সবার চেনা চলিত বাংলা", "brand", "অ"],
      ["DHAKAIYA", "dhakaiya", "Dhakaiya", "ঢাকাইয়া", "Dhaka hangout talk", "ঢাকার আড্ডার সুর", "orange", "ঢা"],
      ["CHATGAIYA", "chatgaiya", "Chatgaiya", "চাটগাঁইয়া", "Chattogram twang", "চট্টগ্রামের টান", "blue", "চা"],
      ["SYLHETI", "sylheti", "Sylheti", "সিলেটি", "Sweet Sylhet tune", "সিলেটের মিঠা সুর", "teal", "সি"],
    ] as const
  ).map(([id, d, en, bn, subEn, subBn, grad, glyph]) => ({ id, en, bn, subEn, subBn, grad, glyph, samples: [OK[d as Dialect], BAD[d as Dialect]] })),
];

function Sample({ children }: { children: ReactNode }) {
  return (
    <View style={{ backgroundColor: C.surface2, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }}>
      <Txt size={14.5} w="600">
        {children}
      </Txt>
    </View>
  );
}

export default function VoiceSetting() {
  const { t, say } = useT();
  const { prefs, setPrefs } = useApp();
  const upd = useUpdateMe();
  const toast = useToast();
  const choose = (voice: Voice) => {
    if (voice === prefs.voice) return;
    setPrefs({ voice });
    upd.mutate({ voice }, { onError: () => toast(say("error.save_failed").title, { icon: "x" }) });
  };
  return (
    <Screen top={<TopBar title={t("Message style", "মেসেজের স্টাইল")} />}>
      <Txt size={15.5} color={C.ink2} lh={1.5}>
        {t(
          "How should the app talk to you? Idioms, bagdhara and meanings always stay in standard Bangla and English.",
          "অ্যাপ তোমার সাথে কোন সুরে কথা বলবে? ইডিয়ম, বাগধারা আর অর্থ সবসময় শুদ্ধ বাংলা ও ইংলিশেই থাকবে।",
        )}
      </Txt>
      {OPTIONS.map((o) => {
        const on = prefs.voice === o.id;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => choose(o.id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 14,
              borderRadius: 22,
              borderWidth: on ? 2 : 1.5,
              borderColor: on ? C.brand : "#D1D1D6",
              backgroundColor: on ? C.brand50 : C.surface,
            }}
          >
            {o.glyph ? (
              <Sym grad={o.grad} size={40}>
                <Txt size={18} w="700" color="#fff">
                  {o.glyph}
                </Txt>
              </Sym>
            ) : (
              <Sym icon="swap" grad={o.grad} size={40} />
            )}
            <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Txt size={18} w="700">
                  {t(o.en, o.bn)}
                </Txt>
                {o.id === "MIXED" ? <Tag label={t("Best", "সবচেয়ে ভালো")} kind="warn" /> : null}
                {o.subBn ? (
                  <Txt size={14} color={C.ink3}>
                    · {t(o.subEn ?? "", o.subBn)}
                  </Txt>
                ) : null}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {o.samples.map((s, i) => (
                  <Sample key={i}>{s}</Sample>
                ))}
              </View>
            </View>
            <Radio on={on} />
          </Pressable>
        );
      })}
      <View style={{ flexDirection: "row", gap: 12, backgroundColor: C.lemon, borderRadius: 22, padding: 14, marginTop: 4 }}>
        <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: "#FF9500", alignItems: "center", justifyContent: "center" }}>
          <Icon name="bulb" size={18} color="#fff" />
        </View>
        <Txt size={14.5} color="#8A5A00" style={{ flex: 1 }} lh={1.5}>
          {t(
            "Important things — how many minutes to wait, tries left, whether something gets deleted — always stay in standard Bangla so everyone understands.",
            "জরুরি কথা — কত মিনিট অপেক্ষা, কয়বার চেষ্টা বাকি, কিছু মুছে যাবে কিনা — সবসময় শুদ্ধ ভাষায় থাকবে, যাতে সবাই পরিষ্কার বোঝে।",
          )}
        </Txt>
      </View>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
