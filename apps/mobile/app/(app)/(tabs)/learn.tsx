/** Library (design 10): search, track chips, saved filter, category grid. */
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { ItemList, Q } from "../../../components/blocks";
import { Icon, type IconName } from "../../../components/Icon";
import { Chip, ChipRow, IconBtn, LargeTitle, Loading, Screen, SearchInput, Sym, Txt } from "../../../components/ui";
import { useCategories, useItems } from "../../../lib/api/hooks";
import type { Track } from "../../../lib/api/types";
import { useApp, useT } from "../../../lib/app";
import { C, isGradient, pct, shadow, type GradientName } from "../../../lib/theme";

const CAT_DESC: Record<string, [string, string]> = {
  easy: ["Everyday idioms & basic phrases", "রোজকার সহজ ইডিয়ম ও বাগধারা"],
  medium: ["Common exam & conversation picks", "পরীক্ষা ও কথাবার্তায় প্রচলিত"],
  hard: ["Tricky, literary & BCS-level", "বিসিএস ও উচ্চস্তরের কঠিন বাগধারা"],
};

const CAT_TILE: Record<string, [IconName, GradientName]> = {
  easy: ["sprout", "brand"],
  medium: ["gauge", "orange"],
  hard: ["trophy", "purple"],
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
            <View style={{ gap: 12 }}>
              {(d.items ?? []).map((c, i) => {
                const [icon, grad] = tileFor(c.slug, c.icon, i);
                const total = c.itemCount ?? 0;
                const learned = c.learnedCount ?? 0;
                const mastered = c.masteredCount ?? 0;
                const desc = CAT_DESC[c.slug];
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => router.push({ pathname: "/category/[slug]", params: { slug: c.slug, ...(track ? { track } : {}) } })}
                    accessibilityRole="button"
                    style={({ pressed }) => [{ backgroundColor: C.surface, borderRadius: 22, padding: 16, gap: 12, borderWidth: 1, borderColor: C.line, opacity: pressed ? 0.8 : 1 }, shadow.soft]}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <Sym icon={icon} grad={grad} size={48} iconSize={24} />
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
                          <Txt size={17} w="700" lines={1}>{name(c)}</Txt>
                          <Txt size={12.5} color={C.ink3} lines={1}>{prefs.uiLang === "BN" ? c.nameEn : c.nameBn}</Txt>
                        </View>
                        {desc ? <Txt size={13} color={C.ink2} lines={1}>{t(desc[0], desc[1])}</Txt> : null}
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <Txt size={13} w="600" color={C.ink3}>{prefs.uiLang === "BN" ? `${n(total)}টা` : `${n(total)}`}</Txt>
                        <Icon name="right" size={16} color={C.ink3} />
                      </View>
                    </View>
                    {total > 0 ? (
                      <View style={{ gap: 5 }} accessibilityLabel={t(`${learned} of ${total} learned`, `${n(total)}টার মধ্যে ${n(learned)}টা শেখা`)}>
                        <View style={{ height: 5, borderRadius: 3, backgroundColor: C.surface2, overflow: "hidden" }}>
                          <View style={{ height: 5, width: `${pct(learned, total)}%`, backgroundColor: C.brand }} />
                        </View>
                        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                          <Txt size={12} color={C.ink3}>
                            {learned > 0 ? t(`${n(learned)}/${n(total)} learned`, `${n(learned)}/${n(total)} শেখা`) : t(`${n(total)} items · Start learning`, `${n(total)}টা · শেখা শুরু করো`)}
                          </Txt>
                          {mastered > 0 ? (
                            <Txt size={12} w="600" color={C.ok}>{t(`${n(mastered)} mastered`, `${n(mastered)}টা আয়ত্তে`)}</Txt>
                          ) : null}
                        </View>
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
