/**
 * Certificate sharing — caption + share links, built the same way on the app, the web and the server.
 *
 *   const c = { code: "PI-7K2X-91", name: "Rahim Uddin", mission: "7-Day English Starter", track: "EN",
 *               days: 7, items: 70, accuracy: 92, issuedAt: new Date("2026-12-03") };
 *   const caption = shareCaption(c, "professional");
 *   const links = shareLinks(c, caption);
 *
 * What each network allows (checked when this was written — re-check before release):
 *  - LinkedIn app: the native share sheet passes text + URL, so the caption arrives pre-filled.
 *  - LinkedIn web: `feed/?shareActive=true&text=` opens the composer with the caption. It is not a documented
 *    API and may change; `share-offsite/?url=` (URL only) is the documented fallback.
 *  - LinkedIn "Add to profile": the documented Add-to-Profile URL adds the certificate under
 *    Licenses & certifications, with the verify URL and certificate ID.
 *  - Facebook: the platform does not let apps pre-fill the post text. We copy the caption to the clipboard
 *    first and tell the user to paste it; the link preview (og:image + og:title) carries the certificate.
 */
import tpl from "../copy/share.json";

export type Track = "EN" | "BN" | "MIX";
export type ShareTone = keyof typeof tpl.tones;
export type ShareTarget = "LINKEDIN_POST" | "LINKEDIN_PROFILE" | "FACEBOOK" | "COPY_LINK" | "SYSTEM_SHEET";

export interface CertificateShareInput {
  code: string;
  name: string;
  mission: string;
  track: Track;
  days: number;
  items: number;
  accuracy: number;
  issuedAt: Date;
}

const enc = encodeURIComponent;

export function verifyUrl(code: string, withScheme = true): string {
  return `${withScheme ? "https://" : ""}${tpl.org.site}/v/${code}`;
}

function fill(text: string, c: CertificateShareInput): string {
  const vars: Record<string, string | number> = {
    name: c.name,
    first: c.name.trim().split(/\s+/)[0],
    mission: c.mission,
    days: c.days,
    items: c.items,
    unit: tpl.unit[c.track],
    accuracy: c.accuracy,
    url: verifyUrl(c.code),
    hashtags: tpl.hashtags[c.track].join(" "),
  };
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

export function shareCaption(c: CertificateShareInput, tone: ShareTone = tpl.defaultTone as ShareTone): string {
  return fill(tpl.tones[tone].text, c);
}

export const shareTones = Object.entries(tpl.tones).map(([id, t]) => ({ id: id as ShareTone, label: t.label }));

/** og:title / og:description / the badge line on the 1200×630 social card. */
export function ogText(c: CertificateShareInput) {
  return { title: fill(tpl.og.title, c), description: fill(tpl.og.description, c), badge: fill(tpl.og.badge, c) };
}

export function shareLinks(c: CertificateShareInput, caption: string) {
  const url = verifyUrl(c.code);
  const org = tpl.org.linkedinOrganizationId
    ? `organizationId=${enc(tpl.org.linkedinOrganizationId)}`
    : `organizationName=${enc(tpl.org.name)}`;
  return {
    url,
    /** web: composer opens with the caption (caption already contains the URL) */
    linkedinPost: `https://www.linkedin.com/feed/?shareActive=true&text=${enc(caption)}`,
    /** documented fallback: URL only */
    linkedinUrlOnly: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
    /** adds the certificate to the profile's "Licenses & certifications" */
    linkedinAddToProfile:
      `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${enc(c.mission)}&${org}` +
      `&issueYear=${c.issuedAt.getUTCFullYear()}&issueMonth=${c.issuedAt.getUTCMonth() + 1}` +
      `&certUrl=${enc(url)}&certId=${enc(c.code)}`,
    /** link only; the caption goes through the clipboard */
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
  };
}
