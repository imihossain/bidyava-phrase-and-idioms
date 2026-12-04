import { prisma } from "@phrase/db";
import { AdminExamPatch } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { ADMIN_EXAM_INCLUDE, adminExam, replaceExamQuestions } from "@/lib/services/admin";

async function find(id: string) {
  const e = await prisma.exam.findFirst({ where: { OR: [{ id }, { slug: id }] }, include: ADMIN_EXAM_INCLUDE });
  if (!e) throw errors.notFound("Exam");
  return e;
}

export const GET = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  return json(adminExam(await find(id)));
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const cur = await find(id);
  const { questions, ...data } = await readJson(req, AdminExamPatch);
  await prisma.$transaction(async (tx) => {
    await tx.exam.update({
      where: { id: cur.id },
      data: { ...data, ...(data.status === "PUBLISHED" && !cur.publishedAt ? { publishedAt: new Date() } : {}) },
    });
    if (questions) await replaceExamQuestions(tx, cur.id, questions);
  });
  return json(adminExam(await find(cur.id)));
});

/** 409 once learners have attempts (archive instead). */
export const DELETE = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const cur = await find(id);
  if (cur._count.attempts > 0) throw errors.conflict("Exam has attempts — set status ARCHIVED instead");
  await prisma.exam.delete({ where: { id: cur.id } });
  return json({ ok: true as const });
});
