import { prisma, type Prisma } from "@phrase/db";
import { AdminExamBody, AdminListQuery } from "@phrase/shared/api";
import { errors, json, pageOf, readJson, readQuery, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { ADMIN_EXAM_INCLUDE, adminExam, replaceExamQuestions } from "@/lib/services/admin";

export const GET = route(async (req) => {
  await requireStaff(req);
  const q = readQuery(req, AdminListQuery);
  const limit = q.limit ?? 50;
  const where: Prisma.ExamWhereInput = {
    ...(q.status ? { status: q.status } : {}),
    ...(q.q ? { OR: [{ titleEn: { contains: q.q, mode: "insensitive" } }, { titleBn: { contains: q.q } }, { slug: { contains: q.q } }] } : {}),
  };
  const rows = await prisma.exam.findMany({
    where,
    include: { _count: { select: { attempts: true, questions: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
  });
  const page = pageOf(rows, limit);
  return json({
    items: page.items.map((e) => {
      const { questions: _q, ...rest } = adminExam({ ...e, questions: [] });
      return { ...rest, questionCount: e._count.questions };
    }),
    nextCursor: page.nextCursor,
  });
});

export const POST = route(async (req) => {
  await requireStaff(req);
  const { questions, ...data } = await readJson(req, AdminExamBody);
  if (await prisma.exam.findUnique({ where: { slug: data.slug } })) throw errors.conflict("Slug already used");
  const id = await prisma.$transaction(async (tx) => {
    const e = await tx.exam.create({ data: { ...data, publishedAt: data.status === "PUBLISHED" ? new Date() : null } });
    if (questions) await replaceExamQuestions(tx, e.id, questions);
    return e.id;
  });
  return json(adminExam(await prisma.exam.findUniqueOrThrow({ where: { id }, include: ADMIN_EXAM_INCLUDE })), 201);
});
