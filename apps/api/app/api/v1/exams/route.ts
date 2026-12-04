import { prisma } from "@phrase/db";
import { ExamListQuery } from "@phrase/shared/api";
import { json, readQuery, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { examSummaries } from "@/lib/services/exams";

export const GET = route(async (req) => {
  const q = readQuery(req, ExamListQuery);
  const user = await getUser(req);
  const exams = await prisma.exam.findMany({
    where: { status: "PUBLISHED", ...(q.track ? { track: q.track } : {}), ...(q.difficulty ? { difficulty: q.difficulty } : {}) },
    include: { questions: { select: { marks: true, question: { select: { type: true } } } } },
    orderBy: [{ difficulty: "asc" }, { createdAt: "asc" }],
  });
  return json({ items: await examSummaries(user, exams) });
});
