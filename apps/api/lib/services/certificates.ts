/** Certificates (PLAN §6.6): serializer, share links (packages/shared/share.ts), public verify. */
import { prisma, type Prisma } from "@phrase/db";
import { certificateShareInput, localDate, normalizeCertificateCode, toShareTrack, type CertificateStats } from "@phrase/core";
import { ogText, shareCaption, shareLinks, shareTones, verifyUrl, type ShareTone } from "@phrase/shared/share";
import type { api } from "@phrase/shared";
import { clientIp, errors } from "../http";
import { once } from "../ratelimit";

export const CERT_INCLUDE = {
  userMission: { select: { mission: { select: { slug: true } } } },
  _count: { select: { shares: true } },
} satisfies Prisma.CertificateInclude;
export type CertRow = Prisma.CertificateGetPayload<{ include: typeof CERT_INCLUDE }>;

const statsOf = (c: { stats: Prisma.JsonValue }): CertificateStats => {
  const s = (c.stats ?? {}) as Partial<CertificateStats>;
  return {
    items: s.items ?? 0,
    accuracy: s.accuracy ?? 0,
    daysDone: s.daysDone ?? 0,
    daysTotal: s.daysTotal ?? 0,
    finalScore: s.finalScore ?? null,
    finalTotal: s.finalTotal ?? null,
    ...(s.difficulty ? { difficulty: s.difficulty } : {}),
  };
};

export const shareInputOf = (c: CertRow | Prisma.CertificateGetPayload<object>) =>
  certificateShareInput({ code: c.code, holderName: c.holderName, missionTitle: c.missionTitle, track: c.track, stats: statsOf(c), issuedAt: c.issuedAt });

export function certificateResponse(c: CertRow): api.CertificateResponse {
  return {
    id: c.id,
    code: c.code,
    holderName: c.holderName,
    missionTitle: c.missionTitle,
    track: c.track,
    shareTrack: toShareTrack(c.track),
    stats: statsOf(c) as api.CertificateStats,
    isPublic: c.isPublic,
    views: c.views,
    revokedAt: c.revokedAt?.toISOString() ?? null,
    revokeReason: c.revokeReason,
    issuedAt: c.issuedAt.toISOString(),
    verifyUrl: verifyUrl(c.code),
    pdfUrl: c.pdfUrl,
    imageUrl: c.imageUrl,
    userMissionId: c.userMissionId,
    missionSlug: c.userMission?.mission.slug ?? null,
    shareCount: c._count.shares,
  };
}

export async function ownCertificate(userId: string, idOrCode: string): Promise<CertRow> {
  const code = normalizeCertificateCode(idOrCode);
  const c = await prisma.certificate.findFirst({
    where: { OR: [{ id: idOrCode }, ...(code ? [{ code }] : [])] },
    include: CERT_INCLUDE,
  });
  if (!c || c.userId !== userId) throw errors.notFound("Certificate", "certificate.not_found");
  return c;
}

export function shareLinksFor(c: CertRow, tone: ShareTone = "professional"): api.ShareLinksResponse {
  const input = shareInputOf(c);
  const caption = shareCaption(input, tone);
  return { tone, tones: shareTones, caption, ...shareLinks(input, caption), og: ogText(input) };
}

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|linkedinbot|twitterbot|whatsapp|telegram|discord|preview|curl\/|wget|headless/i;

/** Public verify. Returns [status, body]. Counts a view once per IP per day (owner and bots excluded). */
export async function verifyCertificate(req: Request, rawCode: string, viewerId: string | null): Promise<[number, api.VerifyResponse]> {
  const code = normalizeCertificateCode(rawCode);
  const c = code ? await prisma.certificate.findUnique({ where: { code } }) : null;
  if (!c) {
    const shown = code ?? rawCode.toUpperCase();
    return [
      404,
      {
        state: "not_found",
        code: shown,
        messageKey: "certificate.not_found",
        error: { code: "NOT_FOUND", message: "Certificate not found", messageKey: "certificate.not_found" },
      },
    ];
  }
  const core = { code: c.code, missionTitle: c.missionTitle, issuedAt: c.issuedAt.toISOString() };
  if (c.revokedAt) return [200, { state: "revoked", certificate: { ...core, revokedAt: c.revokedAt.toISOString(), revokeReason: c.revokeReason } }];

  let views = c.views;
  const ua = req.headers.get("user-agent") ?? "";
  if (viewerId !== c.userId && !BOT_RE.test(ua)) {
    const day = localDate(new Date(), "UTC");
    if (await once(`cert-view:${c.id}:${clientIp(req)}:${day}`, 86400)) {
      views = (await prisma.certificate.update({ where: { id: c.id }, data: { views: { increment: 1 } } })).views;
    }
  }
  if (!c.isPublic) return [200, { state: "private", certificate: core }];
  const input = shareInputOf(c);
  const [holder, topics] = await Promise.all([
    prisma.user.findUnique({ where: { id: c.userId }, select: { createdAt: true } }),
    // English category names of the mission's items, most items first
    prisma.missionTaskItem.findMany({
      where: { task: { missionDay: { mission: { userRuns: { some: { id: c.userMissionId } } } } } },
      select: { item: { select: { id: true, category: { select: { nameEn: true, sortOrder: true } } } } },
    }),
  ]);
  const byTopic = new Map<string, { n: number; order: number; seen: Set<string> }>();
  for (const { item } of topics) {
    if (!item.category) continue;
    const t = byTopic.get(item.category.nameEn) ?? { n: 0, order: item.category.sortOrder, seen: new Set<string>() };
    if (!t.seen.has(item.id)) (t.seen.add(item.id), t.n++);
    byTopic.set(item.category.nameEn, t);
  }
  const coveredTopics = [...byTopic.entries()].sort((x, y) => y[1].n - x[1].n || x[1].order - y[1].order).map(([name]) => name);
  return [
    200,
    {
      state: "valid",
      certificate: {
        ...core,
        holderName: c.holderName,
        track: c.track,
        shareTrack: toShareTrack(c.track),
        stats: statsOf(c) as api.CertificateStats,
        views,
        verifyUrl: verifyUrl(c.code),
        pdfUrl: c.pdfUrl,
        imageUrl: c.imageUrl,
        og: ogText(input),
        coveredTopics,
        memberSince: (holder?.createdAt ?? c.issuedAt).toISOString(),
      },
    },
  ];
}
