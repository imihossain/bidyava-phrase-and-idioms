"use client";
/* 06 Level & daily goal. */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Difficulty } from "@phrase/shared/api";
import { Icon } from "@/components/icon";
import { Art } from "@/components/art";
import { Seg, Toggle } from "@/components/kit";
import { DIFF_LABEL, useI18n } from "@/lib/i18n";
import { GOALS, readOnboard, writeOnboard } from "@/lib/onboard";
import { StepBar } from "../steps";

export default function LevelGoal() {
  const { t, n } = useI18n();
  const router = useRouter();
  const [level, setLevel] = useState<Difficulty>("BEGINNER");
  const [goal, setGoal] = useState(10);
  const [rem, setRem] = useState(true);
  useEffect(() => { const o = readOnboard(); setLevel(o.level); setGoal(o.dailyGoal); setRem(o.reminder); }, []);
  return (
    <>
      <StepBar n={2} back="/onboarding/track" />
      <div className="content">
        <h1 className="h1">{t("Set your pace", "তোমার গতি ঠিক করো")}</h1>
        <div className="col g8"><div className="over">{t("Your level", "তোমার লেভেল")}</div>
          <Seg value={level} onChange={setLevel} label={t("Your level", "তোমার লেভেল")}
            options={(Object.keys(DIFF_LABEL) as Difficulty[]).map((d) => ({ id: d, label: t(...DIFF_LABEL[d]) }))} /></div>
        <div className="col g8"><div className="over">{t("Daily goal · items per day", "দৈনিক লক্ষ্য · দিনে কয়টা")}</div>
          <div className="list" role="radiogroup" aria-label={t("Daily goal", "দৈনিক লক্ষ্য")}>
            {GOALS.map(([g, en, bn, min]) => (
              <button type="button" key={g} role="radio" aria-checked={goal === g} className="li tap" style={{ width: "100%" }} onClick={() => setGoal(g)}>
                <div className="h2" style={{ width: 34, color: goal === g ? "var(--brand)" : "var(--ink)" }}>{n(g)}</div>
                <div className="grow"><div className="h3">{t(en, bn)}</div><div className="cap">{t(`~${min} min a day`, `দিনে ~${n(min)} মিনিট`)}</div></div>
                {goal === g && <Icon name="check" size={22} color="var(--brand)" sw={2.6} />}
              </button>
            ))}
          </div></div>
        <div className="list"><div className="li">
          <div className="sym" style={{ background: "var(--c-peach)" }}><Art name="bell" size={20} /></div>
          <div className="grow"><div className="h3">{t("Daily reminder", "রোজকার রিমাইন্ডার")}</div><div className="cap">{t("8:00 PM", `রাত ${n("8:00")}`)}</div></div>
          <Toggle on={rem} onChange={setRem} label={t("Daily reminder", "রোজকার রিমাইন্ডার")} />
        </div></div>
      </div>
      <div className="bottom"><button type="button" className="btn" onClick={() => { writeOnboard({ level, dailyGoal: goal, reminder: rem }); router.push("/signup"); }}>{t("Continue", "চালিয়ে যাও")}</button></div>
    </>
  );
}
