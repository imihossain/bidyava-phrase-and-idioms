import { prisma } from "@phrase/db";
import type { api } from "@phrase/shared";
import { errors, json, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { itemRef, itemSummary } from "@/lib/services/common";

/** GET /items/:slug (an id works too) */
export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await getUser(req);
  const it = await prisma.item.findFirst({
    where: { OR: [{ slug: id }, { id }], status: "PUBLISHED" },
    include: {
      category: true,
      examples: { orderBy: { sortOrder: "asc" } },
      equivalents: { include: { equivalent: true } },
    },
  });
  if (!it) throw errors.notFound("Item");
  const p = user ? await prisma.userItemProgress.findUnique({ where: { userId_itemId: { userId: user.id, itemId: it.id } } }) : null;
  const body: api.ItemDetail = {
    ...itemSummary(it, p),
    pronunciation: it.pronunciation,
    explanation: it.explanation,
    origin: it.origin,
    audioUrl: it.audioUrl,
    examples: it.examples.map((e) => ({ id: e.id, sentence: e.sentence, translation: e.translation })),
    equivalents: it.equivalents.filter((e) => e.equivalent.status === "PUBLISHED").map((e) => ({ ...itemRef(e.equivalent), note: e.note })),
    progressDetail: p
      ? {
          status: p.status,
          bookmarked: p.bookmarked,
          dueAt: p.status === "NEW" ? null : p.dueAt.toISOString(),
          intervalDays: p.intervalDays,
          repetitions: p.repetitions,
          correctCount: p.correctCount,
          wrongCount: p.wrongCount,
          lastReviewedAt: p.lastReviewedAt?.toISOString() ?? null,
        }
      : null,
  };
  return json(body);
});
