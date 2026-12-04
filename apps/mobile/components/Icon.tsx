import { memo } from "react";
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from "react-native-svg";
import { C } from "../lib/theme";
import { ICONS } from "./icons-data";

export type IconName = keyof typeof ICONS;

/** Icon names used by seeded / admin-entered data that this set spells differently. */
const ALIAS: Record<string, IconName> = {
  coins: "tag",
  money: "tag",
  wallet: "tag",
  alert: "info",
  "alert-triangle": "info",
  warning: "info",
  "message-circle": "chat",
  message: "chat",
  "graduation-cap": "cap",
  people: "users",
  "book-open": "book",
};

const EL: Record<string, any> = { path: Path, circle: Circle, line: Line, polyline: Polyline, polygon: Polygon, rect: Rect };

/** Lucide icon from design/src/kit.py (24×24, round caps). */
export const Icon = memo(function Icon({
  name,
  size = 22,
  color = C.ink,
  stroke = 2,
  fill = "none",
  fillOpacity,
}: {
  name: IconName;
  size?: number;
  color?: string;
  stroke?: number;
  fill?: string;
  fillOpacity?: number;
}) {
  // Names can come from the API (e.g. Category.icon) and may not exist in this set: alias or fall back, never crash.
  const els = (ICONS[name] ?? ICONS[ALIAS[name as string] ?? "book"]) as unknown as [string, Record<string, string>][];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill} fillOpacity={fillOpacity} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {els.map(([tag, attrs], i) => {
        const Comp = EL[tag];
        if (!Comp) return null;
        const { fill: f, ...rest } = attrs;
        return <Comp key={i} {...rest} {...(f ? { fill: f === "currentColor" ? color : f } : null)} />;
      })}
    </Svg>
  );
});
