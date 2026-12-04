"use client";
/* 36b Message style (voice) — User.voice, MIXED by default. Samples come from the copy deck (messages.json). */
import { say as sayCopy, type Voice } from "@phrase/shared/copy";
import { Sym } from "@/components/icon";
import { Topbar } from "@/components/kit";
import { useI18n } from "@/lib/i18n";

const ROWS: { id: Voice; name: [string, string]; desc: [string, string]; mono?: string; grad?: string }[] = [
  { id: "MIXED", name: ["Mixed", "মিক্সড"], desc: ["A bit of everything — mostly standard", "সব মিলিয়ে — বেশিরভাগ শুদ্ধ"] },
  { id: "SHUDDHO", name: ["Standard", "শুদ্ধ"], desc: ["Everyday standard Bangla", "সবার চেনা চলিত বাংলা"], mono: "অ", grad: "brand" },
  { id: "DHAKAIYA", name: ["Dhakaiya", "ঢাকাইয়া"], desc: ["The Dhaka adda tone", "ঢাকার আড্ডার সুর"], mono: "ঢা", grad: "orange" },
  { id: "CHATGAIYA", name: ["Chatgaiya", "চাটগাঁইয়া"], desc: ["The Chattogram twang", "চট্টগ্রামের টান"], mono: "চা", grad: "blue" },
  { id: "SYLHETI", name: ["Sylheti", "সিলেটি"], desc: ["The sweet Sylhet tune", "সিলেটের মিঠা সুর"], mono: "সি", grad: "teal" },
];

function Bubble({ children }: { children: React.ReactNode }) {
  return <span className="bn" style={{ display: "inline-block", padding: "4px 10px", borderRadius: "12px 12px 12px 4px", background: "var(--surface-2)", fontSize: 12.5, fontWeight: 600, color: "var(--ink)", whiteSpace: "nowrap" }}>{children}</span>;
}

export default function VoiceSetting() {
  const { t, voice, setVoice } = useI18n();
  const sample = (key: "answer.correct" | "answer.wrong", v: Voice) => sayCopy(key, { lang: "BN", voice: v, seed: "voice-preview" }).title;
  return (
    <div className="page">
      <Topbar title={t("Message style", "মেসেজের স্টাইল")} backHref="/settings" />
      <div className="body">{t("How should the app talk to you? Idioms, বাগধারা and meanings always stay in standard Bangla and English.", "অ্যাপ তোমার সাথে কোন সুরে কথা বলবে? ইডিয়ম, বাগধারা আর অর্থ সবসময় শুদ্ধ বাংলা ও ইংলিশেই থাকবে।")}</div>
      <div className="col g10" role="radiogroup" aria-label={t("Message style", "মেসেজের স্টাইল")}>
        {ROWS.map((r) => {
          const on = voice === r.id;
          return (
            <button key={r.id} type="button" role="radio" aria-checked={on} className={`select${on ? " on" : ""}`} style={{ padding: "12px 14px", gap: 12, textAlign: "left", cursor: "pointer" }} onClick={() => setVoice(r.id)}>
              {r.mono ? <div className={`sym ${r.grad}`} style={{ width: 40, height: 40, borderRadius: 11, fontWeight: 800, fontSize: 16 }}>{r.mono}</div> : <Sym name="swap" color="purple" size={40} />}
              <div className="grow col g8" style={{ minWidth: 0 }}>
                <div className="row g8 wrap"><div className="h3">{t(...r.name)}</div>{r.id === "MIXED" ? <span className="tag warn">{t("Best pick", "সবচেয়ে ভালো")}</span> : <span className="cap">· {t(...r.desc)}</span>}</div>
                <div className="row g6 wrap">
                  {r.id === "MIXED"
                    ? <><Bubble>{sample("answer.correct", "CHATGAIYA")}</Bubble><Bubble>{sample("answer.correct", "DHAKAIYA")}</Bubble></>
                    : <><Bubble>{sample("answer.correct", r.id)}</Bubble><Bubble>{sample("answer.wrong", r.id)}</Bubble></>}
                </div>
              </div>
              <span className={`radio${on ? " on" : ""}`} />
            </button>
          );
        })}
      </div>
      <div className="card lemon row g10" style={{ padding: "12px 14px", alignItems: "flex-start" }}>
        <Sym name="bulb" color="orange" />
        <div className="cap" style={{ color: "#6b4a12" }}>{t("Important things — how many minutes to wait, tries left, whether something gets deleted — always stay in standard language so everyone understands.", "জরুরি কথা — কত মিনিট অপেক্ষা, কয়বার চেষ্টা বাকি, কিছু মুছে যাবে কিনা — সবসময় শুদ্ধ ভাষায় থাকবে, যাতে সবাই পরিষ্কার বোঝে।")}</div>
      </div>
    </div>
  );
}
