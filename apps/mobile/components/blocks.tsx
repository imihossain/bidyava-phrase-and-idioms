/** Domain building blocks shared by several screens. */
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { ItemSummary, MissionRef, Track, UserMissionSummary } from "../lib/api/types";
import { errorKey } from "../lib/api";
import { useBookmark } from "../lib/api/hooks";
import { useT } from "../lib/app";
import { speak } from "../lib/speak";
import { C, gradColors, trackColorOf, type GradientName } from "../lib/theme";
import { Icon, type IconName } from "./Icon";
import { Button, DayDot, Grad, Hero, List, Loading, Tag, Txt } from "./ui";

/** loading / error wrapper for a query */
export function Q<T>({ q, children, label }: { q: { data?: T; isLoading: boolean; error: unknown; refetch: () => unknown }; children: (d: T) => ReactNode; label?: string }) {
  if (q.data !== undefined) return <>{children(q.data)}</>;
  if (q.error) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  return <Loading label={label} />;
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { say, t } = useT();
  const k = errorKey(error);
  const m = say(k.key, k.vars);
  // ErrorState itself must never throw
  return (
    <View style={{ alignItems: "center", gap: 8, padding: 28 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.bad50, alignItems: "center", justifyContent: "center" }}>
        <Icon name={k.key === "error.offline" ? "wifioff" : "info"} size={26} color={C.bad} />
      </View>
      <Txt v="h3" center>
        {m.title}
      </Txt>
      {m.body ? (
        <Txt v="cap" center>
          {m.body}
        </Txt>
      ) : null}
      {onRetry ? <Button sm v="tinted" icon="rotate" title={t("Try again", "আবার চেষ্টা করো")} onPress={onRetry} style={{ alignSelf: "center", marginTop: 6 }} /> : null}
    </View>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: "center", gap: 8, padding: 28 }}>
      <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: C.brand50, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={28} color={C.brand} />
      </View>
      <Txt v="h3" center>
        {title}
      </Txt>
      {body ? (
        <Txt v="cap" center>
          {body}
        </Txt>
      ) : null}
      {action}
    </View>
  );
}

/** round speaker button */
export function SpeakBtn({ text, lang, size = 44, color = C.brand, bg = "#fff" }: { text: string; lang: "EN" | "BN"; size?: number; color?: string; bg?: string }) {
  return (
    <Pressable
      onPress={() => speak(text, lang)}
      accessibilityRole="button"
      accessibilityLabel="Play pronunciation"
      hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}
    >
      <Icon name="volume" size={size * 0.48} color={color} />
    </Pressable>
  );
}

export const langTag = (lang: "EN" | "BN" | string | null | undefined, t: (en: string, bn: string) => string) =>
  lang === "EN" ? <Tag label={t("English", "ইংলিশ")} kind="en" /> : <Tag label={t("Bangla", "বাংলা")} kind="bn" />;

export const trackTagFor = (tr: Track | string | null | undefined, t: (en: string, bn: string) => string) =>
  tr === "ENGLISH" || tr === "BANGLA" ? langTag(tr === "ENGLISH" ? "EN" : "BN", t) : <Tag label={t("Mixed", "মিক্সড")} kind="mix" />;

export const trackName = (tr: Track | string | null | undefined, t: (en: string, bn: string) => string) =>
  tr === "ENGLISH" ? t("English", "ইংলিশ") : tr === "BANGLA" ? t("Bangla", "বাংলা") : t("Mixed", "মিক্সড");

/** BN UI: the meaning in the other language (EN item → Bangla, BN item → English). EN UI: English. */
export const meaningOf = (it: { lang: "EN" | "BN"; meaningEn?: string | null; meaningBn?: string | null }, bnUi: boolean) =>
  (bnUi && it.lang === "EN" ? it.meaningBn || it.meaningEn : it.meaningEn || it.meaningBn) ?? "";

const STATUS: Record<string, [string, string, string, string]> = {
  NEW: ["New", "নতুন", C.surface2, C.ink2],
  LEARNING: ["Learning", "শিখছি", C.accent50, C.accent700],
  REVIEW: ["Review", "রিভিউ", C.en50, C.en],
  MASTERED: ["Mastered", "আয়ত্তে", C.ok50, C.ok],
};
export function StatusTag({ status }: { status?: string | null }) {
  const { t } = useT();
  const s = STATUS[status ?? "NEW"] ?? STATUS.NEW;
  return (
    <View style={{ height: 22, paddingHorizontal: 8, borderRadius: 11, backgroundColor: s[2], justifyContent: "center", alignSelf: "flex-start" }}>
      <Txt size={11.5} w="600" color={s[3]}>
        {t(s[0], s[1])}
      </Txt>
    </View>
  );
}

/** one item in a list (library, mission day): text + language tag, meaning, status, bookmark */
export function ItemRow({ it, right, onPress, onBookmark }: { it: ItemSummary; right?: ReactNode; onPress?: () => void; onBookmark?: () => void }) {
  const { bn, t } = useT();
  const saved = !!it.progress?.bookmarked;
  return (
    <Pressable
      onPress={onPress ?? (() => router.push(`/item/${it.slug}`))}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: pressed ? "#F2F2F4" : "transparent" })}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Txt size={17} w="600" style={{ flexShrink: 1 }}>
            {it.text ?? ""}
          </Txt>
          {langTag(it.lang, t)}
        </View>
        <Txt size={14} color={C.ink3} lines={1}>
          {meaningOf(it, bn)}
        </Txt>
      </View>
      {right ?? (
        <>
          <StatusTag status={it.progress?.status} />
          {onBookmark ? (
            <Pressable
              onPress={onBookmark}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={saved ? "Remove bookmark" : "Bookmark"}
              style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? C.brand50 : "transparent" })}
            >
              <Icon name="bookmark" size={22} color={saved ? C.brand : "#D1D1D6"} fill={saved ? C.brand : undefined} />
            </Pressable>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

/** green mission hero with day dots (home + missions tab) */
export function MissionHero({ run, onPress }: { run: UserMissionSummary; onPress?: () => void }) {
  const { t, n, pick } = useT();
  const total = Math.max(1, run.mission?.durationDays ?? run.days?.length ?? 1);
  const today = run.today;
  const days = run.days?.length ? run.days : Array.from({ length: Math.min(total, 60) }, (_, i) => ({ dayNumber: i + 1, status: "LOCKED" as const }));
  const window = total > 7 ? days.slice(Math.max(0, Math.min(run.currentDay - 4, total - 7)), Math.max(0, Math.min(run.currentDay - 4, total - 7)) + 7) : days;
  const go = onPress ?? (() => router.push(`/mission/today/${run.id}`));
  return (
    <Hero onPress={go}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ backgroundColor: "rgba(255,255,255,.22)", borderRadius: 14, paddingHorizontal: 10, height: 28, justifyContent: "center", flexShrink: 1 }}>
          <Txt size={13.5} w="600" color="#fff" lines={1} tabular>
            {t("Mission", "মিশন")} · {t("Day", "দিন")} {n(run.currentDay)} / {n(total)}
          </Txt>
        </View>
        <Icon name="right" size={20} color="#fff" />
      </View>
      <Txt size={24} w="700" color="#fff" style={{ letterSpacing: -0.4 }}>
        {pick(run.mission)}
      </Txt>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 4, marginVertical: 4 }}>
        {window.map((d) => (
          <DayDot
            key={d.dayNumber}
            glass
            size={34}
            label={n(d.dayNumber)}
            state={d.status === "COMPLETED" ? "done" : d.dayNumber === run.currentDay ? "now" : "todo"}
          />
        ))}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <Txt size={14} color="rgba(255,255,255,.9)" style={{ flex: 1 }}>
          {today
            ? today.tasksDone >= today.tasksTotal
              ? t("All of today's tasks done", "আজকের সব কাজ শেষ")
              : t(`${today.tasksDone} of ${today.tasksTotal} tasks done today`, `আজ ${n(today.tasksTotal)}টার মধ্যে ${n(today.tasksDone)}টা কাজ শেষ`)
            : t("Next day unlocks soon", "পরের দিন শিগগিরই খুলবে")}
        </Txt>
        <Button sm v="white" title={t("Open", "খোলো")} onPress={go} height={40} style={{ paddingHorizontal: 18 }} />
      </View>
    </Hero>
  );
}

export const missionGrad = (m: Pick<MissionRef, "track"> | null | undefined) => trackColorOf(m?.track).grad;

/** grouped list of ItemRows with bookmark toggles, or an empty state */
export function ItemList({ items, empty }: { items: ItemSummary[] | null | undefined; empty: { title: string; body?: string } }) {
  const bm = useBookmark();
  if (!items?.length) return <EmptyState icon="search" title={empty.title} body={empty.body} />;
  return (
    <List>
      {items.map((it) => (
        <ItemRow key={it.id} it={it} onBookmark={() => bm.mutate({ id: it.id, bookmarked: !it.progress?.bookmarked })} />
      ))}
    </List>
  );
}


/** 754 → "12:34" */
export const mmss = (sec: number | null | undefined) => {
  const s = Number.isFinite(Number(sec)) ? Math.max(0, Number(sec)) : 0;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

/** 8200 → "8.2k" / "৮.২ হাজার" */
export function useCompact() {
  const { t, n } = useT();
  return (raw: number | null | undefined) => {
    const x = Number.isFinite(Number(raw)) ? Number(raw) : 0;
    return x >= 1000 ? t(`${(x / 1000).toFixed(1).replace(/\.0$/, "")}k`, `${n((x / 1000).toFixed(1).replace(/\.0$/, ""))} হাজার`) : n(x);
  };
}

export const MISSION_ICON: Record<Track, IconName> = { ENGLISH: "target", BANGLA: "book", MIXED: "swap" };
export const missionIcon = (track: string | null | undefined): IconName => MISSION_ICON[track as Track] ?? "flag";

/** "150 bagdhara" / "70 pairs" / "120 idioms" */
export function missionUnits(track: Track | string, count: number, t: (en: string, bn: string) => string, n: (x: number | string) => string) {
  if (track === "MIXED") {
    const p = Math.round(count / 2);
    return t(`${p} pairs`, `${n(p)} জোড়া`);
  }
  return track === "BANGLA" ? t(`${count} bagdhara`, `${n(count)}টা বাগধারা`) : t(`${count} idioms`, `${n(count)}টা ইডিয়ম`);
}

const BADGE_LOOK: Record<string, [IconName, GradientName]> = {
  flame: ["flame", "orange"],
  book: ["book", "brand"],
  target: ["target", "blue"],
  star: ["star", "gold"],
  swap: ["swap", "purple"],
  flag: ["flag", "pink"],
  zap: ["zap", "orange"],
  layers: ["bulb", "teal"],
  bulb: ["bulb", "teal"],
  moon: ["moon", "indigo"],
  trophy: ["trophy", "gold"],
  award: ["award", "orange"],
  sun: ["sun", "orange"],
  cap: ["cap", "indigo"],
};

/** round badge medal; grey outline when locked */
export function BadgeMedal({ icon, earned, size = 72 }: { icon: string | null | undefined; earned: boolean; size?: number }) {
  const [ic, gr] = BADGE_LOOK[icon ?? ""] ?? [(icon as IconName) || "award", "orange"];
  if (!earned)
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: "#E9E9EC", alignItems: "center", justifyContent: "center" }}>
        <Icon name={ic === "bulb" && icon === "layers" ? "layers" : ic} size={size * 0.42} color="#A1A1A6" />
      </View>
    );
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, padding: 3, backgroundColor: gradColors(gr)[0] + "66" }}>
      <Grad name={gr} style={{ flex: 1, borderRadius: size / 2, alignItems: "center", justifyContent: "center" }}>
        <Icon name={ic} size={size * 0.4} color="#fff" stroke={2.2} />
      </Grad>
    </View>
  );
}

/** XP level → title */
export function levelTitle(level: number, t: (en: string, bn: string) => string) {
  if (level < 3) return t("Newcomer", "নবাগত");
  if (level < 5) return t("Word collector", "শব্দ সংগ্রাহক");
  if (level < 10) return t("Idiom explorer", "ইডিয়ম অভিযাত্রী");
  if (level < 15) return t("Phrase expert", "ফ্রেজ বিশারদ");
  return t("Idiom master", "ইডিয়ম মাস্টার");
}
