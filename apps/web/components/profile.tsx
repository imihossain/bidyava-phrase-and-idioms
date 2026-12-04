"use client";
/* Profile pieces: badge medal (screens_b.py medal), level titles. */
import type { BadgeRef } from "@phrase/shared/api";
import { Icon, type IconName, type SymColor } from "./icon";
import { ICON_PATHS } from "./icon-paths";

const BADGE_COLOR: Record<string, SymColor> = {
  flame: "orange", target: "blue", trophy: "orange", cap: "blue", book: "brand", globe: "purple", award: "orange",
  sparkles: "teal", swap: "purple", zap: "orange", bulb: "teal", moon: "indigo", star: "purple", flag: "pink", check: "brand", layers: "brand", chat: "teal",
};

export const badgeIcon = (b: Pick<BadgeRef, "icon">): IconName => (b.icon in ICON_PATHS ? (b.icon as IconName) : "award");
export const badgeColor = (b: Pick<BadgeRef, "icon" | "code">): SymColor =>
  b.code.startsWith("STREAK_30") ? "red" : BADGE_COLOR[b.icon] ?? "brand";

export function Medal({ icon, color, size = 56, locked }: { icon: IconName; color: SymColor; size?: number; locked?: boolean }) {
  return (
    <div className="badge" aria-hidden style={{
      width: size, height: size, background: locked ? "var(--surface-2)" : `var(--g-${color})`,
      boxShadow: `inset 0 0 0 ${Math.max(3, Math.floor(size / 16))}px rgba(255,255,255,.35)${locked ? "" : ",0 6px 14px rgba(0,0,0,.12)"}`,
    }}>
      <Icon name={icon} size={Math.round(size * 0.46)} color={locked ? "var(--ink-3)" : "#fff"} sw={2.2} />
    </div>
  );
}

const TITLES: [number, string, string][] = [
  [1, "Idiom Starter", "নতুন যাত্রী"], [3, "Phrase Finder", "শব্দ সন্ধানী"], [6, "Idiom Explorer", "ইডিয়ম অভিযাত্রী"],
  [10, "Idiom Pro", "ইডিয়ম প্রো"], [15, "Idiom Master", "ইডিয়ম ওস্তাদ"],
];
export function levelTitle(level: number): [string, string] {
  const hit = [...TITLES].reverse().find(([min]) => level >= min) ?? TITLES[0];
  return [hit[1], hit[2]];
}
