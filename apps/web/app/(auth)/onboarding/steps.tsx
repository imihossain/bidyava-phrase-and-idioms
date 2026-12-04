"use client";
import { Progress } from "@/components/art";
import { BackBtn } from "@/components/kit";
import { useI18n } from "@/lib/i18n";

export function StepBar({ n, back }: { n: number; back?: string }) {
  const { n: num } = useI18n();
  return (
    <div className="topbar">
      <BackBtn href={back} />
      <div className="grow"><Progress pct={n * 33.34} /></div>
      <span className="cap" style={{ fontWeight: 700 }}>{num(n)}/{num(3)}</span>
    </div>
  );
}
