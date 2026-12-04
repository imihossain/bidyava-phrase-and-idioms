/** Badges (design 34): earned count + next badge, filter, 3-column grid. */
import { useState } from "react";
import { View } from "react-native";
import { BadgeMedal, EmptyState, Q } from "../../components/blocks";
import { Icon } from "../../components/Icon";
import { Card, Progress, Screen, Seg, TopBar, Txt } from "../../components/ui";
import { useBadges } from "../../lib/api/hooks";
import type { BadgesResponse } from "../../lib/api/types";
import { useT } from "../../lib/app";
import { C, ratio } from "../../lib/theme";

type F = "ALL" | "EARNED" | "LOCKED";

function Body({ d }: { d: BadgesResponse }) {
  const { t, n, bn, name } = useT();
  const [f, setF] = useState<F>("ALL");
  const items = d.items ?? [];
  const next = items.find((b) => !b.earned);
  const list = items.filter((b) => (f === "ALL" ? true : f === "EARNED" ? b.earned : !b.earned));
  return (
    <>
      <Card kind="peach" pad={18} style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <BadgeMedal icon="award" earned size={60} />
        <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
          <Txt size={18} w="700">
            {t(`${d.earned} of ${d.total} earned`, `${n(d.total)}টার মধ্যে ${n(d.earned)}টা পেয়েছো`)}
          </Txt>
          <Progress value={ratio(d.earned, d.total)} color={C.accent} />
          {next ? (
            <Txt size={14} color={C.ink3}>
              {t("Next: ", "পরেরটা: ")}
              <Txt size={14} w="700" color={C.ink}>
                {name(next)}
              </Txt>
              {(bn ? next.descriptionBn : next.descriptionEn) ? ` — ${bn ? next.descriptionBn : next.descriptionEn}` : ""}
            </Txt>
          ) : null}
        </View>
      </Card>
      <Seg
        items={[
          { id: "ALL", label: t("All", "সব") },
          { id: "EARNED", label: t("Earned", "পেয়েছো") },
          { id: "LOCKED", label: t("Locked", "লক করা") },
        ]}
        value={f}
        onChange={setF}
      />
      {list.length === 0 ? <EmptyState icon="award" title={t("Nothing here yet", "এখানে এখনো কিছু নেই")} /> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {list.map((b) => (
          <View
            key={b.id}
            accessibilityLabel={`${name(b)}${b.earned ? "" : " (locked)"}`}
            style={{ width: "31%", minWidth: 0, backgroundColor: b.earned ? C.surface : "#E9E9EC", borderRadius: 22, paddingVertical: 16, paddingHorizontal: 6, alignItems: "center", gap: 8 }}
          >
            <BadgeMedal icon={b.icon} earned={b.earned} size={60} />
            <Txt size={14} w={b.earned ? "700" : "500"} color={b.earned ? C.ink : C.ink3} center lines={2}>
              {name(b)}
            </Txt>
            {b.earned ? null : <Icon name="lock" size={14} color={C.ink3} />}
          </View>
        ))}
      </View>
    </>
  );
}

export default function Badges() {
  const { t } = useT();
  const q = useBadges();
  return (
    <Screen top={<TopBar title={t("Badges", "ব্যাজ")} />}>
      <Q q={q}>{(d) => <Body d={d} />}</Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../components/ErrorScreen";
