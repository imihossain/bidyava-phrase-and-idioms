/**
 * Certificate (design 35) + share sheet (35b) + Facebook paste sheet (35d).
 * Captions, the certificate and the link stay in English; app chrome follows the UI language.
 * `?sheet=share|facebook` opens a sheet on load (used for screenshots and from mission complete).
 */
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, Pressable, Share, TextInput, useWindowDimensions, View } from "react-native";
import { Q } from "../../../components/blocks";
import { Certificate, FacebookLogo, LinkedInLogo, SocialCard } from "../../../components/Certificate";
import { Icon, type IconName } from "../../../components/Icon";
import { useToast } from "../../../components/toast";
import { Button, Card, Chip, ChipRow, IconBtn, Screen, Sheet, Sym, Toggle, TopBar, Txt } from "../../../components/ui";
import { useCertificate, useLogShare, useShareLinks, useUpdateCertificate } from "../../../lib/api/hooks";
import type { CertificateResponse, LogShareBody, ShareLinksResponse, ShareTone } from "../../../lib/api/types";
import { useT } from "../../../lib/app";
import { fontFor, isBn, lineHeightFor } from "../../../lib/fonts";
import { C, type GradientName } from "../../../lib/theme";

type SheetKind = null | "share" | "facebook" | "more";
const TONE_BN: Record<ShareTone, string> = { professional: "প্রফেশনাল", proud: "গর্বিত", short: "ছোট" };
const MONO = { fontFamily: "Menlo", fontVariant: ["tabular-nums"] as const };

function Tile({ label, onPress, logo, icon, grad }: { label: string; onPress: () => void; logo?: React.ReactNode; icon?: IconName; grad?: GradientName }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ flex: 1, minWidth: 0, alignItems: "center", gap: 8, opacity: pressed ? 0.7 : 1 })}>
      {logo ?? <Sym icon={icon} grad={grad} size={54} iconSize={26} />}
      <Txt size={12.5} color={C.ink2} center lines={2}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** square logo tile in the same 58 px box as Sym */
const LogoTile = ({ bg, children }: { bg: string; children: React.ReactNode }) => (
  <View style={{ width: 54, height: 54, borderRadius: 17, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>{children}</View>
);

/**
 * Share.share finished with a share: native resolves `{ action }`; react-native-web resolves whatever
 * navigator.share resolves (undefined) and rejects on cancel, which the callers turn into null.
 */
function shareDone(r: { action: string } | null | undefined | "fallback"): boolean {
  if (r === null || r === "fallback") return false;
  if (r === undefined) return Platform.OS === "web";
  return r.action !== Share.dismissedAction;
}

function useShareActions(c: CertificateResponse, links: ShareLinksResponse | undefined, caption: string, edited: boolean) {
  const { t, say } = useT();
  const toast = useToast();
  const log = useLogShare();
  const tone: LogShareBody["tone"] = edited ? "edited" : links?.tone;
  const track = (target: LogShareBody["target"]) => log.mutate({ id: c.id, body: { target, tone } });
  const url = links?.url ?? c.verifyUrl;
  return {
    url,
    linkedinPost: async () => {
      // web build: no Web Share API, or it failed (not a user cancel) → LinkedIn's composer with the caption, like the web app
      const composer = () => {
        track("LINKEDIN_POST");
        void Linking.openURL(`https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(caption)}`);
        router.push({ pathname: "/certificate/shared/[id]", params: { id: c.id } });
      };
      const web = Platform.OS === "web";
      if (web && (typeof navigator === "undefined" || !("share" in navigator))) return composer();
      const r = await Share.share({ message: caption, url }).catch((e: { name?: string }) => (web && e?.name !== "AbortError" ? "fallback" : null));
      if (r === "fallback") return composer();
      if (shareDone(r)) {
        track("LINKEDIN_POST");
        router.push({ pathname: "/certificate/shared/[id]", params: { id: c.id } });
      }
    },
    addToProfile: () => {
      track("LINKEDIN_PROFILE");
      if (links) void Linking.openURL(links.linkedinAddToProfile);
    },
    copyCaption: async () => {
      await Clipboard.setStringAsync(caption);
      const m = say("share.caption_copied");
      toast(m.title, { sub: t("English caption, with the link", "ইংরেজি ক্যাপশন, লিংকসহ") });
    },
    openFacebook: async () => {
      await Clipboard.setStringAsync(caption);
      track("FACEBOOK");
      if (links) void Linking.openURL(links.facebook);
    },
    copyLink: async () => {
      await Clipboard.setStringAsync(url);
      track("COPY_LINK");
      toast(t("Link copied", "লিংক কপি হয়েছে"), { icon: "check" });
    },
    system: async () => {
      const r = await Share.share({ message: `${caption}`, url }).catch(() => null);
      if (shareDone(r)) track("SYSTEM_SHEET");
    },
  };
}

function Body({ c, sheet, setSheet }: { c: CertificateResponse; sheet: SheetKind; setSheet: (s: SheetKind) => void }) {
  const { t, n, bn } = useT();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520) - 32;
  const [tone, setTone] = useState<ShareTone>("professional");
  const links = useShareLinks(c.id, tone);
  const [caption, setCaption] = useState("");
  const [edited, setEdited] = useState(false);
  const upd = useUpdateCertificate();
  useEffect(() => {
    if (links.data) {
      setCaption(links.data.caption);
      setEdited(false);
    }
  }, [links.data]);
  const a = useShareActions(c, links.data, caption, edited);
  const shortUrl = (c.verifyUrl ?? "").replace(/^https?:\/\//, "");
  const startFacebook = () => {
    void a.copyCaption();
    setSheet("facebook");
  };
  const revoked = !!c.revokedAt;
  return (
    <>
      <View style={{ borderRadius: 20, overflow: "hidden", shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
        <Certificate data={c} width={w} />
      </View>
      {revoked ? (
        <Card kind="rose" gap={4}>
          <Txt size={16} w="700" color={C.badInk}>
            {t("This certificate was revoked", "এই সার্টিফিকেটটা বাতিল করা হয়েছে")}
          </Txt>
          {c.revokeReason ? (
            <Txt size={14} color={C.ink2}>
              {c.revokeReason}
            </Txt>
          ) : null}
        </Card>
      ) : null}
      <Card pad={16} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.brand50, alignItems: "center", justifyContent: "center" }}>
          <Icon name="shield" size={22} color={C.brand} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Txt size={17} w="700">
            {t("Verified certificate", "যাচাই করা সার্টিফিকেট")}
          </Txt>
          <Txt size={14} w="600" color={C.brand} lines={1} style={MONO} selectable>
            {shortUrl}
          </Txt>
        </View>
        <IconBtn icon="file" tint label="copy link" onPress={a.copyLink} />
      </Card>
      {!revoked ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: 6, paddingHorizontal: 4, marginTop: 4 }}>
            <Txt size={20} w="700">
              {t("Share", "শেয়ার করো")}
            </Txt>
            <Txt size={13.5} color={C.ink3}>
              {t("English caption ready", "ইংরেজি ক্যাপশন তৈরি থাকবে")}
            </Txt>
          </View>
          <Card pad={14} style={{ flexDirection: "row", gap: 4 }}>
            <Tile
              label={t("LinkedIn post", "LinkedIn পোস্ট")}
              onPress={() => setSheet("share")}
              logo={
                <LogoTile bg={C.li}>
                  <LinkedInLogo size={30} bg={C.li} />
                </LogoTile>
              }
            />
            <Tile
              label="Facebook"
              onPress={startFacebook}
              logo={
                <LogoTile bg={C.fb}>
                  <FacebookLogo size={32} bg={C.fb} />
                </LogoTile>
              }
            />
            <Tile label={t("Add to profile", "প্রোফাইলে যোগ")} icon="award" grad="indigo" onPress={a.addToProfile} />
            <Tile label={t("Copy link", "লিংক কপি")} icon="share" grad="gray" onPress={a.copyLink} />
          </Card>
          <Card pad={16} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Txt size={17} w="500">
                {t("Public link", "সবার জন্য খোলা লিংক")}
              </Txt>
              <Txt size={13.5} color={C.ink3}>
                {t("When off, the link only says “genuine certificate” — no name or score.", "বন্ধ করলে লিংকে শুধু “আসল সার্টিফিকেট” দেখাবে, নাম আর স্কোর না")}
              </Txt>
            </View>
            <Toggle value={c.isPublic} onChange={(v) => upd.mutate({ id: c.id, body: { isPublic: v } })} />
          </Card>
          {c.views ? (
            <Txt size={13.5} color={C.ink3} center>
              {t(`Opened ${c.views} times`, `লিংকটা ${n(c.views)} বার খোলা হয়েছে`)}
            </Txt>
          ) : null}
          <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
            <Button v="sec" icon="download" title="PDF" style={{ flex: 1 }} disabled={!c.pdfUrl} onPress={() => c.pdfUrl && Linking.openURL(c.pdfUrl)} />
            <Button icon="upload" title={t("Share", "শেয়ার করো")} style={{ flex: 1 }} onPress={() => setSheet("share")} />
          </View>
        </>
      ) : null}

      {/* 35b — share sheet */}
      <Sheet visible={sheet === "share"} onClose={() => setSheet(null)} gap={12}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Txt size={26} w="700">
            {t("Share", "শেয়ার করো")}
          </Txt>
          <IconBtn icon="x" label="close" onPress={() => setSheet(null)} />
        </View>
        <View style={{ borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: C.line }}>
          <SocialCard data={c} width={Math.min(width, 520) - 54} />
          <View style={{ backgroundColor: C.surface2, paddingHorizontal: 12, paddingVertical: 8 }}>
            <Txt size={12.5} color={C.ink3}>
              phraseidioms.app
            </Txt>
            <Txt size={14.5} w="500" lines={1}>
              {links.data?.og.title ?? `${c.holderName} completed the ${c.missionTitle}`}
            </Txt>
          </View>
        </View>
        <Txt size={17} w="700">
          {t("Caption", "ক্যাপশন")}
        </Txt>
        {/* tone chips scroll sideways on small phones instead of pushing out of the sheet */}
        <ChipRow inset={18}>
          {(links.data?.tones ?? [{ id: "professional" as const, label: "Professional" }]).map((x) => (
            <Chip key={x.id} label={bn ? (TONE_BN[x.id] ?? x.label) : x.label} on={tone === x.id && !edited} onPress={() => setTone(x.id)} />
          ))}
        </ChipRow>
        <View style={{ backgroundColor: C.surface2, borderRadius: 18, padding: 14, gap: 8 }}>
          <TextInput
            value={caption}
            onChangeText={(v) => {
              setCaption(v.slice(0, 3000));
              setEdited(true);
            }}
            multiline
            maxLength={3000}
            style={[{ fontFamily: fontFor(caption, "400"), fontSize: 15, lineHeight: lineHeightFor(15, 1.4, isBn(caption)), color: C.ink, minHeight: 130, maxHeight: 190, textAlignVertical: "top", padding: 0 }, { outlineStyle: "none" } as object]}
            accessibilityLabel="caption"
          />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Icon name="edit" size={14} color={C.ink3} />
              <Txt size={13} color={C.ink3}>
                {t("Edit if you like", "চাইলে বদলাও")}
              </Txt>
            </View>
            <Txt size={13} color={C.ink3}>
              {n(caption.length)}/{n(3000)}
            </Txt>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button v="li" title="LinkedIn" style={{ flex: 1 }} leading={<LinkedInLogo size={22} bg={C.li} />} onPress={() => void a.linkedinPost()} />
          <Button v="fb" title="Facebook" style={{ flex: 1 }} leading={<FacebookLogo size={22} bg={C.fb} />} onPress={startFacebook} />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button v="gray" sm height={44} icon="award" title={t("Profile", "প্রোফাইলে যোগ")} style={{ flexGrow: 1, flexBasis: 96, alignSelf: "auto" }} onPress={a.addToProfile} />
          <Button v="gray" sm height={44} icon="share" title={t("Copy link", "লিংক কপি")} style={{ flexGrow: 1, flexBasis: 96, alignSelf: "auto" }} onPress={() => void a.copyLink()} />
          <Button v="gray" sm height={44} icon="more" title={t("More", "আরও")} style={{ flexGrow: 1, flexBasis: 80, alignSelf: "auto" }} onPress={() => void a.system()} />
        </View>
      </Sheet>

      {/* 35d — Facebook paste hint */}
      <Sheet visible={sheet === "facebook"} onClose={() => setSheet(null)}>
        <View style={{ alignItems: "center", gap: 8 }}>
          <FacebookLogo size={64} color={C.fb} bg="#fff" />
          <Txt size={24} w="700" center>
            {t("Just paste on Facebook", "Facebook-এ শুধু Paste করো")}
          </Txt>
          <Txt size={15} color={C.ink2} center>
            {t(
              "Facebook doesn’t let apps fill in your post. Tap and hold the text box, then tap Paste.",
              "Facebook অ্যাপকে নিজে থেকে লেখা বসাতে দেয় না। লেখার ঘরে চেপে ধরে Paste চাপো।",
            )}
          </Txt>
        </View>
        <View style={{ backgroundColor: C.surface2, borderRadius: 20, padding: 14, gap: 12 }}>
          {[t("Caption copied", "ক্যাপশন কপি হয়েছে"), t("Tap and hold the text box", "লেখার ঘরে চেপে ধরো"), t("Tap Paste, then Post", "Paste চাপো, তারপর Post")].map((s, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: i ? "#E5E5EA" : C.okFill, alignItems: "center", justifyContent: "center" }}>
                {i ? (
                  <Txt size={13} w="700" color={C.ink2}>
                    {n(i + 1)}
                  </Txt>
                ) : (
                  <Icon name="check" size={16} color="#fff" stroke={3} />
                )}
              </View>
              <Txt size={16} style={{ flex: 1, minWidth: 0 }}>{s}</Txt>
            </View>
          ))}
        </View>
        <Button
          v="fb"
          title={t("Open Facebook", "Facebook খোলো")}
          iconRight="arrow"
          onPress={() => {
            void a.openFacebook();
            setSheet(null);
          }}
        />
        <Button v="gray" title={t("Cancel", "বাতিল")} onPress={() => setSheet(null)} />
      </Sheet>

      {/* overflow menu */}
      <Sheet visible={sheet === "more"} onClose={() => setSheet(null)} gap={10}>
        <Button v="gray" icon="eye" title={t("Open verify page", "যাচাইয়ের পেজ খোলো")} onPress={() => (setSheet(null), void Linking.openURL(c.verifyUrl))} />
        <Button v="gray" icon="file" title={t("Copy credential ID", "ক্রেডেনশিয়াল আইডি কপি")} onPress={() => (setSheet(null), void Clipboard.setStringAsync(c.code))} />
        {c.missionSlug ? <Button v="gray" icon="flag" title={t("Mission details", "মিশনের বিস্তারিত")} onPress={() => (setSheet(null), router.push(`/mission/${c.missionSlug}`))} /> : null}
        <Button v="gray" title={t("Cancel", "বাতিল")} onPress={() => setSheet(null)} />
      </Sheet>
    </>
  );
}

export default function CertificateScreen() {
  const { id, sheet } = useLocalSearchParams<{ id: string; sheet?: string }>();
  const { t } = useT();
  const q = useCertificate(id);
  const [open, setOpen] = useState<SheetKind>(sheet === "share" || sheet === "facebook" ? sheet : null);
  return (
    <Screen top={<TopBar title={t("Certificate", "সার্টিফিকেট")} right={<IconBtn icon="more" label="more" onPress={() => setOpen("more")} />} />}>
      <Q q={q}>{(c) => <Body c={c} sheet={open} setSheet={setOpen} />}</Q>
    </Screen>
  );
}

/** friendly Bangla retry screen when this route throws (one bad field never takes down the app) */
export { ErrorBoundary } from "../../../components/ErrorScreen";
