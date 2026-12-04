/** Mission complete (design 32): trophy + confetti, stats, certificate preview, open / share. */
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, useWindowDimensions, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ErrorState, Q } from "../../../../components/blocks";
import { Confetti, Trophy } from "../../../../components/art";
import { Certificate } from "../../../../components/Certificate";
import { Button, Grad, IconBtn, Loading, Txt } from "../../../../components/ui";
import { useCertificate, useUserMission } from "../../../../lib/api/hooks";
import type { CertificateResponse, UserMissionSummary } from "../../../../lib/api/types";
import { useT } from "../../../../lib/app";
import { C } from "../../../../lib/theme";

function GlassStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0, backgroundColor: "rgba(255,255,255,.14)", borderRadius: 22, paddingVertical: 14, paddingHorizontal: 6, alignItems: "center", gap: 2 }}>
      <Txt size={24} w="700" color="#fff" fit tabular center>
        {value}
      </Txt>
      <Txt size={13.5} color="rgba(255,255,255,.85)" center lines={1}>
        {label}
      </Txt>
    </View>
  );
}

function Body({ run, cert }: { run: UserMissionSummary; cert: CertificateResponse | undefined }) {
  const { t, n, pick, say } = useT();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520) - 56;
  const m = say("mission.complete");
  const total = run.mission?.durationDays ?? 0;
  const track = run.mission?.track;
  const stats = cert?.stats;
  const unit = track === "BANGLA" ? t("bagdhara", "বাগধারা") : track === "MIXED" ? t("pairs", "জোড়া") : t("idioms", "ইডিয়ম");
  return (
    <>
      <View style={{ alignItems: "center", height: 220, justifyContent: "center" }}>
        <Confetti />
        <Animated.View entering={ZoomIn.springify()} style={{ width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,.14)", alignItems: "center", justifyContent: "center" }}>
          <Trophy size={130} />
        </Animated.View>
      </View>
      <Txt size={28} w="700" color="#fff" center>
        {m.title}
      </Txt>
      <Txt size={15} color="rgba(255,255,255,.88)" center>
        {pick(run.mission)} · {n(run.daysCompleted)}/{n(total)} {t("days", "দিন")}
      </Txt>
      {cert ? (
        <>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
            <GlassStat value={n(track === "MIXED" ? Math.round((stats?.items ?? 0) / 2) : (stats?.items ?? 0))} label={unit} />
            <GlassStat value={`${n(Math.round(stats?.accuracy ?? 0))}%`} label={t("correct", "সঠিক")} />
            <GlassStat value={`+${n(run.mission?.xpReward ?? 0)}`} label="XP" />
          </View>
          <View style={{ backgroundColor: "rgba(255,255,255,.16)", borderRadius: 22, padding: 12, alignItems: "center" }}>
            <Certificate data={cert} width={w} id="done" />
          </View>
        </>
      ) : m.body ? (
        <Txt size={15} color="#fff" center>
          {m.body}
        </Txt>
      ) : null}
    </>
  );
}

export default function MissionComplete() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useT();
  const ins = useSafeAreaInsets();
  const q = useUserMission(id);
  const certId = q.data?.certificateId ?? "";
  const cq = useCertificate(certId);
  const open = (sheet?: string) => certId && router.push({ pathname: "/certificate/[id]", params: sheet ? { id: certId, sheet } : { id: certId } });
  return (
    <Grad name="brand" angle={170} style={{ flex: 1, paddingTop: ins.top }}>
      <View style={{ height: 52, justifyContent: "center", paddingHorizontal: 16 }}>
        <IconBtn icon="x" flat color="#fff" label="close" onPress={() => router.replace("/missions")} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
        <Q q={q}>{(run) => (cq.isLoading && certId ? <Loading /> : cq.error ? <ErrorState error={cq.error} onRetry={() => void cq.refetch()} /> : <Body run={run} cert={cq.data} />)}</Q>
      </ScrollView>
      <View style={{ flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: Math.max(ins.bottom, 16) + 8 }}>
        <Button v="white" icon="award" fg={C.brand} title={t("View certificate", "সার্টিফিকেট দেখো")} style={{ flexGrow: 2, flexBasis: 0, minWidth: 0 }} disabled={!certId} onPress={() => open()} />
        <Button v="accent" icon="upload" title={t("Share", "শেয়ার")} style={{ flexGrow: 1, flexBasis: 0, minWidth: 0 }} disabled={!certId} onPress={() => open("share")} />
      </View>
    </Grad>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../../components/ErrorScreen";
