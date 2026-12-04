/** Item list for one category (design 11): difficulty chips, A–Z list, bookmark toggles, paging. */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { ErrorState, ItemList } from "../../../components/blocks";
import { Button, Chip, ChipRow, IconBtn, Loading, Screen, TopBar, Txt } from "../../../components/ui";
import { useCategories, useItemPages } from "../../../lib/api/hooks";
import type { Difficulty, Track } from "../../../lib/api/types";
import { useT } from "../../../lib/app";
import { C } from "../../../lib/theme";

export default function CategoryItems() {
  const { slug, track } = useLocalSearchParams<{ slug: string; track?: Track }>();
  const { t, n, name, say } = useT();
  const [diff, setDiff] = useState<Difficulty | undefined>();
  const cats = useCategories();
  const cat = cats.data?.items?.find((c) => c.slug === slug);
  const q = useItemPages({ category: slug, difficulty: diff, track, limit: 30 });
  const items = q.data?.pages.flatMap((p) => p?.items ?? []) ?? [];
  const mastered = items.filter((i) => i.progress?.status === "MASTERED").length;
  const total = diff ? items.length : (cat?.itemCount ?? items.length);

  const chips: { id?: Difficulty; label: string }[] = [
    { label: t("All", "সব") },
    { id: "BEGINNER", label: t("Beginner", "নতুন") },
    { id: "INTERMEDIATE", label: t("Intermediate", "মাঝারি") },
    { id: "ADVANCED", label: t("Advanced", "দক্ষ") },
  ];

  return (
    <Screen
      top={
        <TopBar
          title={cat ? name(cat) : t("Items", "আইটেম")}
          right={<IconBtn icon="zap" label="practice" onPress={() => router.push({ pathname: "/practice/session", params: { mode: "QUIZ", category: slug, ...(track ? { track } : {}) } })} />}
        />
      }
    >
      <ChipRow>
        {chips.map((c) => (
          <Chip key={c.label} label={c.label} on={diff === c.id} onPress={() => setDiff(c.id)} />
        ))}
      </ChipRow>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, paddingHorizontal: 4 }}>
        <Txt size={14} color={C.ink3} lines={1} style={{ flexShrink: 1 }}>
          {t(`${total} items · ${mastered} mastered`, `${n(total)}টা · ${n(mastered)}টা আয়ত্তে`)}
        </Txt>
        <Txt size={14} w="600" color={C.brand}>
          {t("Sort: A–Z", "সাজাও: A–Z")}
        </Txt>
      </View>
      {q.error && !items.length ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <Loading />
      ) : (
        <ItemList items={[...items].sort((a, b) => (a.text ?? "").localeCompare(b.text ?? ""))} empty={say("empty.search", { q: cat ? name(cat) : slug })} />
      )}
      {q.hasNextPage ? <Button v="tinted" title={t("Load more", "আরো দেখাও")} loading={q.isFetchingNextPage} onPress={() => q.fetchNextPage()} /> : null}
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
