"use client";
/* Message language setting (English / Bangla). */
import { say as sayCopy, type UiLang } from "@phrase/shared/copy";
import { Topbar } from "@/components/kit";
import { useI18n } from "@/lib/i18n";

const ROWS: { id: UiLang; name: string; desc: string; mono: string; grad: string }[] = [
  { id: "BN", name: "বাংলা", desc: "Standard Bangla messages", mono: "অ", grad: "brand" },
  { id: "EN", name: "English", desc: "English app messages", mono: "En", grad: "blue" },
];

export default function VoiceSetting() {
  const { t, lang, setLang } = useI18n();
  const sample = (key: "answer.correct" | "answer.wrong", l: UiLang) => sayCopy(key, { lang: l, seed: "voice-preview" }).title;
  return (
    <div className="page">
      <Topbar title={t("Language", "ভাষা")} backHref="/settings" />
      <div className="col g10" role="radiogroup" aria-label={t("Language", "ভাষা")}>
        {ROWS.map((r) => {
          const on = lang === r.id;
          return (
            <button key={r.id} type="button" role="radio" aria-checked={on} className={`select${on ? " on" : ""}`} style={{ padding: "12px 14px", gap: 12, textAlign: "left", cursor: "pointer" }} onClick={() => setLang(r.id)}>
              <div className={`sym ${r.grad}`} style={{ width: 40, height: 40, borderRadius: 11, fontWeight: 800, fontSize: 16 }}>{r.mono}</div>
              <div className="grow col g6" style={{ minWidth: 0 }}>
                <div className="row g8 wrap"><div className="h3">{r.name}</div><span className="cap">· {r.desc}</span></div>
                <div className="row g6 wrap">
                  <span className="tag gray">{sample("answer.correct", r.id)}</span>
                  <span className="tag gray">{sample("answer.wrong", r.id)}</span>
                </div>
              </div>
              <span className={`radio${on ? " on" : ""}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
