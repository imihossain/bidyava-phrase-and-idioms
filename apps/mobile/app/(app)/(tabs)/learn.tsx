/** Library (design 10): search, track chips, saved filter, category grid. */
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { ItemList, Q } from "../../../components/blocks";
import type { IconName } from "../../../components/Icon";
import { Chip, ChipRow, IconBtn, LargeTitle, Loading, Screen, SearchInput, Sym, Txt } from "../../../components/ui";
import { useCategories, useItems } from "../../../lib/api/hooks";
import type { Track } from "../../../lib/api/types";
import { useApp, useT } from "../../../lib/app";
import { C, isGradient, pct, shadow, type GradientName } from "../../../lib/theme";

const CAT_TILE: Record<string, [IconName, GradientName]> = {
  emotions: ["smile", "orange"],
  "work-money": ["briefcase", "blue"],
  time: ["clock", "purple"],
  food: ["utensils", "pink"],
  animals: ["paw", "brand"],
  "exam-favourites": ["cap", "indigo"],
};
const TILE_GRADS: GradientName[] = ["teal", "orange", "blue", "purple", "pink", "brand", "indigo"];
/** category tile look: known slugs keep the design's pair, others use their icon (Icon aliases/falls back) and a stable gradient */
const tileFor = (slug: string | null | undefined, icon: string | null | undefined, i: number): [IconName, GradientName] => {
  const known = CAT_TILE[slug ?? ""];
  if (known && isGradient(known[1])) return known;
  return [(icon || "book") as IconName, TILE_GRADS[i % TILE_GRADS.length]];
};

type Filter = "ALL" | "ENGLISH" | "BANGLA" | "SAVED";

/** debounce a value */
function useDebounced<T>(v: T, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const h = setTimeout(() => setD(v), ms);
    return () => clearTimeout(h);
  }, [v, ms]);
  return d;
}

export default function Library() {
  const { t, n, say, name } = useT();
  const { prefs } = useApp();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [text, setText] = useState("");
  const q = useDebounced(text.trim());
  const track: Track | undefined = filter === "ENGLISH" || filter === "BANGLA" ? filter : undefined;
  const cats = useCategories(track);
  const search = useItems({ q, track }, q.length > 0);
  const saved = useItems({ bookmarked: "1" }, filter === "SAVED" && !q);

  const chips: { id: Filter; label: string; icon?: "bookmark" }[] = [
    { id: "ALL", label: t("Mixed · All", "মিক্সড · সব") },
    { id: "ENGLISH", label: t("English", "ইংলিশ") },
    { id: "BANGLA", label: t("Bangla", "বাংলা") },
    { id: "SAVED", label: t("Saved", "সেভ করা"), icon: "bookmark" },
  ];

  return (
    <Screen tabs top={<LargeTitle title={t("Learn", "শিখি")} right={<IconBtn icon="bookmark" label="saved" onPress={() => setFilter(filter === "SAVED" ? "ALL" : "SAVED")} tint={filter === "SAVED"} />} />}>
      <SearchInput value={text} onChangeText={setText} placeholder={t("Search idioms, bagdhara or meanings…", "ইডিয়ম, বাগধারা বা অর্থ খোঁজো…")} returnKeyType="search" />
      <ChipRow>
        {chips.map((c) => (
          <Chip key={c.id} label={c.label} icon={c.icon} on={filter === c.id} onPress={() => setFilter(c.id)} />
        ))}
      </ChipRow>

      {q ? (
        <Q q={search}>{(d) => <ItemList items={d.items} empty={say("empty.search", { q })} />}</Q>
      ) : filter === "SAVED" ? (
        <Q q={saved}>{(d) => <ItemList items={d.items} empty={say("empty.saved")} />}</Q>
      ) : (
        <Q q={cats}>
          {(d) => (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {(d.items ?? []).map((c, i) => {
                const [icon, grad] = tileFor(c.slug, c.icon, i);
                const total = c.itemCount ?? 0;
                const learned = c.learnedCount ?? 0;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => router.push({ pathname: "/category/[slug]", params: { slug: c.slug, ...(track ? { track } : {}) } })}
                    accessibilityRole="button"
                    style={({ pressed }) => [{ width: "47.9%", minWidth: 0, backgroundColor: C.surface, borderRadius: 22, padding: 14, gap: 4, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.8 : 1 }, shadow.soft]}
                  >
                    <Sym icon={icon} grad={grad} size={44} iconSize={22} />
                    <Txt size={16} w="700" style={{ marginTop: 10 }} lines={2}>
                      {name(c)}
                    </Txt>
                    <Txt size={13} color={C.ink3} lines={1}>
                      {prefs.uiLang === "BN" ? `${n(total)}টা · ${c.nameEn ?? ""}` : `${n(total)} items`}
                    </Txt>
                    {learned > 0 && total > 0 ? (
                      <View style={{ marginTop: 6, gap: 4 }} accessibilityLabel={t(`${learned} of ${total} learned`, `${n(total)}টার মধ্যে ${n(learned)}টা শেখা`)}>
                        <View style={{ height: 4, borderRadius: 2, backgroundColor: C.surface2, overflow: "hidden" }}>
                          <View style={{ height: 4, width: `${pct(learned, total)}%`, backgroundColor: C.brand }} />
                        </View>
                        <Txt size={11.5} color={C.ink3} lines={2}>
                          {t(`${learned} learned · ${c.masteredCount ?? 0} mastered`, `${n(learned)}টা শেখা · ${n(c.masteredCount ?? 0)}টা আয়ত্তে`)}
                        </Txt>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </Q>
      )}
      {cats.isFetching && !cats.data ? <Loading /> : null}
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
