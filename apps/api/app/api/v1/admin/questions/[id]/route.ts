import { prisma } from "@phrase/db";
import { AdminQuestionPatch } from "@phrase/shared/api";
import { errors, json, readJson, route } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { replaceOptions } from "@/lib/services/admin";
import { QUESTION_INCLUDE, adminQuestion } from "@/lib/services/questions";

export const GET = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const q = await prisma.question.findUnique({ where: { id }, include: QUESTION_INCLUDE });
  if (!q) throw errors.notFound("Question");
  return json(adminQuestion(q));
});

/** `options` (when sent) replaces all options. */
export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const { options, ...data } = await readJson(req, AdminQuestionPatch);
  await prisma.$transaction(async (tx) => {
    await tx.question.update({ where: { id }, data });
    if (options) await replaceOptions(tx, id, options);
  });
  return json(adminQuestion(await prisma.question.findUniqueOrThrow({ where: { id }, include: QUESTION_INCLUDE })));
});

/** 409 while the question is in an exam (archive it instead). */
export const DELETE = route<{ id: string }>(async (req, { id }) => {
  await requireStaff(req);
  const n = await prisma.examQuestion.count({ where: { questionId: id } });
  if (n > 0) throw errors.conflict(`Used in ${n} exam(s) — set status ARCHIVED instead`);
  await prisma.question.delete({ where: { id } });
  return json({ ok: true as const });
});
