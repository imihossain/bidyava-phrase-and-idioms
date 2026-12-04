import { prisma, type Prisma } from "@phrase/db";
import { AdminQuestionBody, AdminQuestionQuery } from "@phrase/shared/api";
import { json, pageOf, readJson, readQuery, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { QUESTION_INCLUDE, adminQuestion } from "@/lib/services/questions";

export const GET = route(async (req) => {
  await requireStaff(req);
  const q = readQuery(req, AdminQuestionQuery);
  const limit = q.limit ?? 50;
  const where: Prisma.QuestionWhereInput = {
    ...(q.status ? { status: q.status } : {}),
    ...(q.itemId ? { itemId: q.itemId } : {}),
    ...(q.type ? { type: q.type } : {}),
    ...(q.lang ? { lang: q.lang } : {}),
    ...(q.difficulty ? { difficulty: q.difficulty } : {}),
    ...(q.q ? { OR: [{ prompt: { contains: q.q, mode: "insensitive" } }, { item: { text: { contains: q.q, mode: "insensitive" } } }] } : {}),
  };
  const rows = await prisma.question.findMany({
    where,
    include: QUESTION_INCLUDE,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
  });
  const page = pageOf(rows, limit);
  return json({ items: page.items.map(adminQuestion), nextCursor: page.nextCursor });
});

export const POST = route(async (req) => {
  await requireStaff(req);
  const { options, ...data } = await readJson(req, AdminQuestionBody);
  const q = await prisma.question.create({
    data: {
      ...data,
      options: options ? { create: options.map((o, i) => ({ text: o.text, isCorrect: o.isCorrect ?? false, matchKey: o.matchKey ?? null, sortOrder: o.sortOrder ?? i })) } : undefined,
    },
    include: QUESTION_INCLUDE,
  });
  return json(adminQuestion(q), 201);
});
