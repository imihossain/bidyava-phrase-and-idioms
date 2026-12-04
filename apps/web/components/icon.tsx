import { ICON_PATHS, type IconName } from "./icon-paths";

export type { IconName };

/** Lucide-style stroke icon (kit.py `ic`). `fo` + fill give the duotone look of active tabs. */
export function Icon({
  name, size = 20, color = "currentColor", sw = 2, fill = "none", fo, className, style, label,
}: {
  name: IconName; size?: number; color?: string; sw?: number; fill?: string; fo?: number;
  className?: string; style?: React.CSSProperties; label?: string;
}) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill={fill} fillOpacity={fo} stroke={color}
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" className={className} style={style}
      aria-hidden={label ? undefined : true} role={label ? "img" : undefined} aria-label={label}
      dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] }}
    />
  );
}

export type SymColor = "brand" | "orange" | "blue" | "purple" | "pink" | "teal" | "indigo" | "red" | "gray";

/** Settings-style glyph tile: white symbol on a soft gradient square (kit.py `sym`). */
export function Sym({ name, color = "brand", size = 30, className = "" }: { name: IconName; color?: SymColor; size?: number; className?: string }) {
  const k = size === 48 ? " lg" : size === 64 ? " xl" : "";
  const st = !k && size !== 30 ? { width: size, height: size, borderRadius: Math.round(size * 0.27) } : undefined;
  return (
    <div className={`sym ${color}${k} ${className}`} style={st}>
      <Icon name={name} size={Math.round(size * 0.58)} color="#fff" sw={2.2} />
    </div>
  );
}
