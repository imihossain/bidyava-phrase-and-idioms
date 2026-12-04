/** Profile (design 33): name + track, XP level, stats, 15-week heatmap, certificates, badge preview. */
import { router } from "expo-router";
import { View } from "react-native";
import { BadgeMedal, Q, levelTitle, trackTagFor } from "../../components/blocks";
import { Flame } from "../../components/art";
import { Icon } from "../../components/Icon";
import { Avatar, Button, Card, IconBtn, Li, List, Progress, Screen, TopBar, Txt } from "../../components/ui";
import { useCertificates, useMe, useProgress } from "../../lib/api/hooks";
import type { ProgressResponse } from "../../lib/api/types";
import { useT } from "../../lib/app";
import { fmtDate, grouped } from "../../lib/format";
import { C, HEAT, num } from "../../lib/theme";

function Heatmap({ days: raw }: { days: ProgressResponse["heatmap"] | null | undefined }) {
  const days = raw ?? [];
  // 15 columns (weeks) × 7 rows, oldest first, column-major like GitHub
  const cols = Array.from({ length: Math.ceil(days.length / 7) }, (_, c) => days.slice(c * 7, c * 7 + 7));
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {cols.map((col, c) => (
        <View key={c} style={{ flex: 1, minWidth: 0, gap: 4 }}>
          {col.map((d) => (
            <View key={d.date} accessibilityLabel={`${d.date}: ${d.xp} XP`} style={{ width: "100%", aspectRatio: 1, borderRadius: 4, backgroundColor: HEAT[Math.max(0, Math.min(4, Math.round(num(d.intensity))))] }} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Stat3({ value, label, color, flame }: { value: string; label: string; color?: string; flame?: boolean }) {
  return (
    <Card style={{ flex: 1, minWidth: 0, alignItems: "center" }} gap={2} pad={12}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, maxWidth: "100%" }}>
        {flame ? <Flame size={22} /> : null}
        <Txt size={24} w="700" color={color} fit tabular style={{ flexShrink: 1 }}>
          {value}
        </Txt>
      </View>
      <Txt size={13.5} color={C.ink3} center lines={2}>
        {label}
      </Txt>
    </Card>
  );
}

function Body({ p }: { p: ProgressResponse }) {
  const { t, n, bn, name } = useT();
  const me = useMe();
  const certs = useCertificates();
  const u = me.data;
  const since = fmtDate(p.memberSince, bn, { m: true, y: true });
  const active = (p.heatmap ?? []).filter((d) => d.xp > 0 || d.questions > 0).length;
  const fmt = (x: number | null | undefined) => n(grouped(x));
  const xp = p.xp ?? { xp: 0, level: 1, nextLevelXp: 0, progress: 0 };
  const totals = p.totals ?? ({} as Partial<ProgressResponse["totals"]>);
  const badges = p.badges ?? { earned: 0, total: 0, recent: [] };
  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 4 }}>
        <Avatar name={u?.name} size={68} />
        <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
          <Txt size={22} w="700" lines={2}>
            {u?.name ?? "—"}
          </Txt>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {u ? trackTagFor(u.track, t) : null}
            <Txt size={14} color={C.ink3} style={{ flexShrink: 1 }}>
              {t(`Member since ${since}`, `${since} থেকে আছো`)}
            </Txt>
          </View>
        </View>
      </View>
      <Card pad={16} gap={10}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <Txt size={17} w="700" style={{ flexShrink: 1 }} lines={1}>
            {t(`Level ${xp.level}`, `লেভেল ${n(xp.level)}`)} · {levelTitle(xp.level, t)}
          </Txt>
          <Txt size={13.5} color={C.ink3} tabular>
            {fmt(xp.xp)} / {fmt(xp.nextLevelXp)} XP
          </Txt>
        </View>
        <Progress value={xp.progress} color={C.accent} height={7} />
      </Card>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Stat3 flame value={n(p.streak?.current ?? 0)} label={t("day streak", "দিনের স্ট্রিক")} />
        <Stat3 value={n(totals.mastered ?? 0)} label={t("mastered", "আয়ত্তে এসেছে")} color={C.ok} />
        <Stat3 value={n(totals.examsTaken ?? 0)} label={t("exams taken", "পরীক্ষা দিয়েছো")} />
      </View>
      <Card pad={16} gap={12}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <Txt size={14.5} w="600" color={C.ink3}>
            {t("Activity · last 15 weeks", "অ্যাক্টিভিটি · গত ১৫ সপ্তাহ")}
          </Txt>
          <Txt size={14} color={C.ink3}>
            {t(`${active} active days`, `${n(active)} দিন সক্রিয়`)}
          </Txt>
        </View>
        <Heatmap days={p.heatmap} />
      </Card>
      {certs.data?.items?.length ? (
        <List header={t("Certificates", "সার্টিফিকেট")}>
          {certs.data.items.map((c) => (
            <Li
              key={c.id}
              left={
                <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: C.brand50, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="award" size={18} color={C.brand} />
                </View>
              }
              title={c.missionTitle}
              sub={`${c.code} · ${fmtDate(c.issuedAt, false, { d: true, m: true, y: true, short: true })}`}
              onPress={() => router.push({ pathname: "/certificate/[id]", params: { id: c.id } })}
            />
          ))}
        </List>
      ) : null}
      <Card pad={16} gap={12}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <Txt size={14.5} w="600" color={C.ink3} style={{ flexShrink: 1 }}>
            {t("Badges", "ব্যাজ")} · {n(badges.earned)} / {n(badges.total)}
          </Txt>
          <Button sm v="tinted" title={t("See all", "সব দেখো")} iconRight="right" onPress={() => router.push("/badges")} />
        </View>
        {!(badges.recent ?? []).length ? (
          <Txt v="cap">{t("Finish your first practice to earn a badge.", "প্রথম প্র্যাকটিস শেষ করলেই প্রথম ব্যাজ।")}</Txt>
        ) : null}
        <View style={{ flexDirection: "row" }}>
          {(badges.recent ?? []).slice(0, 4).map((b) => (
            <View key={b.id} style={{ flex: 1, minWidth: 0, alignItems: "center", gap: 6 }}>
              <BadgeMedal icon={b.icon} earned size={56} />
              <Txt size={12.5} color={C.ink2} center lines={1}>
                {name(b)}
              </Txt>
            </View>
          ))}
        </View>
      </Card>
    </>
  );
}

export default function Profile() {
  const { t } = useT();
  const q = useProgress();
  return (
    <Screen top={<TopBar title={t("Profile", "প্রোফাইল")} right={<IconBtn icon="settings" label="settings" onPress={() => router.push("/settings")} />} />}>
      <Q q={q}>{(p) => <Body p={p} />}</Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
