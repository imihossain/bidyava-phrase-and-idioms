/** Admin helpers: serializers, slugs, equivalents, CSV import, question generation, mission day merge. */
import { prisma, type Prisma } from "@phrase/db";
import { generateQuestions, hashString, levelFromXp, dateToDay, type GenItem } from "@phrase/core";
import type { api } from "@phrase/shared";
import { categoryRef, itemRef, type Tx } from "./common";
import { QUESTION_INCLUDE, adminQuestion } from "./questions";

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

export const ADMIN_ITEM_INCLUDE = {
  category: true,
  examples: { orderBy: { sortOrder: "asc" } },
  equivalents: { include: { equivalent: true } },
  _count: { select: { questions: true } },
} satisfies Prisma.ItemInclude;
export type AdminItemRow = Prisma.ItemGetPayload<{ include: typeof ADMIN_ITEM_INCLUDE }>;

export function adminItem(i: AdminItemRow): api.AdminItem {
  return {
    ...itemRef(i),
    type: i.type,
    difficulty: i.difficulty,
    category: categoryRef(i.category),
    pronunciation: i.pronunciation,
    explanation: i.explanation,
    origin: i.origin,
    audioUrl: i.audioUrl,
    examples: i.examples.map((e) => ({ id: e.id, sentence: e.sentence, translation: e.translation })),
    equivalents: i.equivalents.map((e) => ({ ...itemRef(e.equivalent), note: e.note })),
    status: i.status,
    categoryId: i.categoryId,
    questionCount: i._count.questions,
    createdAt: i.createdAt.toISOString(),
    updatedAt: i.updatedAt.toISOString(),
  };
}

export function slugify(text: string, lang: "EN" | "BN"): string {
  const base = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (base && lang === "EN") return base;
  return `bn-${hashString(text).toString(36)}`;
}

export async function uniqueSlug(db: Tx | typeof prisma, slug: string, exceptId?: string) {
  let s = slug;
  for (let i = 2; ; i++) {
    const hit = await db.item.findUnique({ where: { slug: s }, select: { id: true } });
    if (!hit || hit.id === exceptId) return s;
    s = `${slug}-${i}`;
  }
}

export async function setEquivalents(tx: Tx, itemId: string, ids: string[]) {
  await tx.itemEquivalent.deleteMany({ where: { OR: [{ itemId }, { equivalentId: itemId }] } });
  const clean = [...new Set(ids.filter((x) => x !== itemId))];
  if (!clean.length) return;
  await tx.itemEquivalent.createMany({
    data: clean.flatMap((e) => [
      { itemId, equivalentId: e },
      { itemId: e, equivalentId: itemId },
    ]),
    skipDuplicates: true,
  });
}

export async function setExamples(tx: Tx, itemId: string, examples: { sentence: string; translation?: string | null }[]) {
  await tx.itemExample.deleteMany({ where: { itemId } });
  if (examples.length)
    await tx.itemExample.createMany({
      data: examples.map((e, i) => ({ itemId, sentence: e.sentence, translation: e.translation ?? null, sortOrder: i })),
    });
}

// ---------------------------------------------------------------------------
// CSV import
// ---------------------------------------------------------------------------

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else q = false;
      } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const ENUM = {
  lang: ["EN", "BN"],
  type: ["IDIOM", "PHRASE", "PROVERB"],
  difficulty: ["BEGINNER", "INTERMEDIATE", "ADVANCED"],
  status: ["DRAFT", "PUBLISHED", "ARCHIVED"],
} as const;

export async function importItemsCsv(csv: string, opts: { publish?: boolean; dryRun?: boolean }): Promise<api.AdminImportResponse> {
  const rows = parseCsv(csv);
  const out: api.AdminImportResponse = { created: 0, updated: 0, skipped: 0, dryRun: !!opts.dryRun, errors: [] };
  if (rows.length < 2) {
    out.errors.push({ row: 1, message: "CSV needs a header row and at least one data row" });
    return out;
  }
  const header = rows[0].map((h) => h.trim().toLowerCase());
  for (const need of ["lang", "text", "meaning_en", "meaning_bn"]) {
    if (!header.includes(need)) out.errors.push({ row: 1, message: `missing column "${need}"` });
  }
  if (out.errors.length) return out;
  const cats = await prisma.category.findMany();
  const catBy = new Map<string, string>();
  for (const c of cats) {
    catBy.set(c.slug.toLowerCase(), c.id);
    catBy.set(c.nameEn.toLowerCase(), c.id);
  }
  for (let r = 1; r < rows.length; r++) {
    const rowNo = r + 1;
    const get = (k: string) => (rows[r][header.indexOf(k)] ?? "").trim();
    const up = (k: string) => get(k).toUpperCase();
    const lang = up("lang");
    const type = up("type") || "IDIOM";
    const difficulty = up("difficulty") || "BEGINNER";
    const status = up("status") || (opts.publish ? "PUBLISHED" : "DRAFT");
    const text = get("text");
    const meaningEn = get("meaning_en");
    const meaningBn = get("meaning_bn");
    const bad =
      !(ENUM.lang as readonly string[]).includes(lang) ? "lang must be EN or BN"
      : !(ENUM.type as readonly string[]).includes(type) ? "type must be IDIOM, PHRASE or PROVERB"
      : !(ENUM.difficulty as readonly string[]).includes(difficulty) ? "difficulty must be BEGINNER, INTERMEDIATE or ADVANCED"
      : !(ENUM.status as readonly string[]).includes(status) ? "status must be DRAFT, PUBLISHED or ARCHIVED"
      : !text ? "text is required"
      : !meaningEn || !meaningBn ? "meaning_en and meaning_bn are required"
      : null;
    if (bad) {
      out.errors.push({ row: rowNo, message: bad });
      out.skipped++;
      continue;
    }
    const catKey = get("category").toLowerCase();
    const categoryId = catKey ? (catBy.get(catKey) ?? null) : null;
    if (catKey && !categoryId) out.errors.push({ row: rowNo, message: `unknown category "${get("category")}" (imported without one)` });
    const slug = slugify(text, lang as "EN" | "BN");
    const data = {
      lang: lang as "EN" | "BN",
      type: type as "IDIOM",
      difficulty: difficulty as "BEGINNER",
      status: status as "DRAFT",
      text,
      meaningEn,
      meaningBn,
      categoryId,
      explanation: get("explanation") || null,
      origin: get("origin") || null,
      pronunciation: get("pronunciation") || null,
    };
    const existing = await prisma.item.findUnique({ where: { slug } });
    if (existing) out.updated++;
    else out.created++;
    if (opts.dryRun) continue;
    await prisma.$transaction(async (tx) => {
      const it = await tx.item.upsert({ where: { slug }, create: { slug, ...data }, update: data });
      const ex = get("example");
      if (ex) await setExamples(tx, it.id, [{ sentence: ex, translation: get("example_translation") || null }]);
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Question generation
// ---------------------------------------------------------------------------

export async function generateForItems(b: api.GenerateQuestionsBody): Promise<api.GenerateQuestionsResponse> {
  const where: Prisma.ItemWhereInput = b.itemIds?.length
    ? { id: { in: b.itemIds } }
    : { status: { not: "ARCHIVED" }, ...(b.lang ? { lang: b.lang } : {}), ...(b.categoryId ? { categoryId: b.categoryId } : {}) };
  const include = { examples: { orderBy: { sortOrder: "asc" } }, equivalents: true } satisfies Prisma.ItemInclude;
  const toGen = (i: Prisma.ItemGetPayload<{ include: typeof include }>): GenItem => ({
    id: i.id,
    lang: i.lang,
    text: i.text,
    meaningEn: i.meaningEn,
    meaningBn: i.meaningBn,
    categoryId: i.categoryId,
    difficulty: i.difficulty,
    examples: i.examples.map((e) => ({ sentence: e.sentence })),
    equivalentIds: i.equivalents.map((e) => e.equivalentId),
  });
  const items = (await prisma.item.findMany({ where, include })).map(toGen);
  const pool = (await prisma.item.findMany({ where: { status: { not: "ARCHIVED" } }, include })).map(toGen);
  const gen = generateQuestions(items, { types: b.types, pool, seed: `admin-${Date.now()}` });
  const skipExisting = b.skipExisting ?? true;
  const existing = skipExisting
    ? await prisma.question.findMany({ where: { itemId: { in: items.map((i) => i.id) } }, select: { itemId: true, type: true, lang: true } })
    : [];
  const has = new Set(existing.map((e) => `${e.itemId}:${e.type}:${e.lang}`));
  const status = b.status ?? "DRAFT";
  const byType: Record<string, number> = {};
  const created: string[] = [];
  let skipped = 0;
  for (const g of gen) {
    const key = `${g.itemId}:${g.type}:${g.lang}`;
    if (has.has(key)) {
      skipped++;
      continue;
    }
    has.add(key);
    const q = await prisma.question.create({
      data: {
        itemId: g.itemId,
        type: g.type,
        lang: g.lang,
        prompt: g.prompt,
        correctAnswer: g.correctAnswer,
        explanation: g.explanation,
        difficulty: g.difficulty,
        status,
        options: { create: g.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey, sortOrder: o.sortOrder })) },
      },
    });
    created.push(q.id);
    const t = g.bridge ? "BRIDGE" : g.type;
    byType[t] = (byType[t] ?? 0) + 1;
  }
  const rows = await prisma.question.findMany({ where: { id: { in: created } }, include: QUESTION_INCLUDE });
  return { created: created.length, skipped, byType, questions: rows.map(adminQuestion) };
}

export async function replaceOptions(tx: Tx, questionId: string, options: NonNullable<api.AdminQuestionBody["options"]>) {
  await tx.questionOption.deleteMany({ where: { questionId } });
  if (options.length)
    await tx.questionOption.createMany({
      data: options.map((o, i) => ({ questionId, text: o.text, isCorrect: o.isCorrect ?? false, matchKey: o.matchKey ?? null, sortOrder: o.sortOrder ?? i })),
    });
}

// ---------------------------------------------------------------------------
// Exams
// ---------------------------------------------------------------------------

export const ADMIN_EXAM_INCLUDE = {
  questions: { orderBy: { sortOrder: "asc" }, include: { question: { include: QUESTION_INCLUDE } } },
  _count: { select: { attempts: true } },
} satisfies Prisma.ExamInclude;
export type AdminExamRow = Prisma.ExamGetPayload<{ include: typeof ADMIN_EXAM_INCLUDE }>;

export function adminExam(e: AdminExamRow): api.AdminExam {
  return {
    id: e.id,
    slug: e.slug,
    titleEn: e.titleEn,
    titleBn: e.titleBn,
    descriptionEn: e.descriptionEn,
    descriptionBn: e.descriptionBn,
    track: e.track,
    difficulty: e.difficulty,
    durationMin: e.durationMin,
    passPercent: e.passPercent,
    isFree: e.isFree,
    shuffleQuestions: e.shuffleQuestions,
    maxAttempts: e.maxAttempts,
    isWeekly: e.isWeekly,
    status: e.status,
    publishedAt: e.publishedAt?.toISOString() ?? null,
    createdAt: e.createdAt.toISOString(),
    attemptCount: e._count.attempts,
    questions: e.questions.map((q) => ({ questionId: q.questionId, sortOrder: q.sortOrder, marks: q.marks, question: adminQuestion(q.question) })),
  };
}

export async function replaceExamQuestions(tx: Tx, examId: string, qs: { questionId: string; marks?: number }[]) {
  await tx.examQuestion.deleteMany({ where: { examId } });
  const seen = new Set<string>();
  const data = qs.filter((q) => !seen.has(q.questionId) && seen.add(q.questionId)).map((q, i) => ({ examId, questionId: q.questionId, sortOrder: i, marks: q.marks ?? 1 }));
  if (data.length) await tx.examQuestion.createMany({ data });
}

// ---------------------------------------------------------------------------
// Missions
// ---------------------------------------------------------------------------

export const ADMIN_MISSION_INCLUDE = {
  days: { orderBy: { dayNumber: "asc" }, include: { tasks: { orderBy: { sortOrder: "asc" }, include: { items: true, exam: { select: { slug: true } } } } } },
} satisfies Prisma.MissionInclude;
export type AdminMissionRow = Prisma.MissionGetPayload<{ include: typeof ADMIN_MISSION_INCLUDE }>;

export async function missionRuns(ids: string[]) {
  const g = await prisma.userMission.groupBy({ by: ["missionId", "status"], where: { missionId: { in: ids } }, _count: { _all: true } });
  return (id: string) => {
    const r = g.filter((x) => x.missionId === id);
    const n = (s: string) => r.filter((x) => x.status === s).reduce((a, x) => a + x._count._all, 0);
    return { active: n("ACTIVE"), completed: n("COMPLETED"), failed: n("FAILED"), total: r.reduce((a, x) => a + x._count._all, 0) };
  };
}

export function adminMissionBase(m: Prisma.MissionGetPayload<object>, runs: api.AdminMission["runs"]) {
  return {
    id: m.id,
    slug: m.slug,
    titleEn: m.titleEn,
    titleBn: m.titleBn,
    durationDays: m.durationDays,
    track: m.track,
    difficulty: m.difficulty,
    graceDays: m.graceDays,
    xpReward: m.xpReward,
    coverImage: m.coverImage,
    descriptionEn: m.descriptionEn,
    descriptionBn: m.descriptionBn,
    badgeId: m.badgeId,
    status: m.status,
    createdAt: m.createdAt.toISOString(),
    runs,
  };
}

export function adminMission(m: AdminMissionRow, runs: api.AdminMission["runs"]): api.AdminMission {
  return {
    ...adminMissionBase(m, runs),
    days: m.days.map((d) => ({
      id: d.id,
      dayNumber: d.dayNumber,
      titleEn: d.titleEn,
      titleBn: d.titleBn,
      xpReward: d.xpReward,
      tasks: d.tasks.map((t) => ({
        id: t.id,
        type: t.type,
        titleEn: t.titleEn,
        titleBn: t.titleBn,
        targetCount: t.targetCount,
        examId: t.examId,
        examSlug: t.exam?.slug ?? null,
        sortOrder: t.sortOrder,
        itemIds: t.items.map((i) => i.itemId),
      })),
    })),
  };
}

/**
 * Replace the day/task plan. Days and tasks are updated in place by dayNumber / position so running
 * user missions keep their progress; removed days/tasks are deleted.
 */
export async function replaceMissionDays(tx: Tx, missionId: string, days: NonNullable<api.AdminMissionBody["days"]>) {
  const existing = await tx.missionDay.findMany({ where: { missionId }, include: { tasks: { orderBy: { sortOrder: "asc" } } } });
  const keep = new Set(days.map((d) => d.dayNumber));
  await tx.missionDay.deleteMany({ where: { missionId, dayNumber: { notIn: [...keep] } } });
  for (const d of days) {
    const cur = existing.find((x) => x.dayNumber === d.dayNumber);
    const day = cur
      ? await tx.missionDay.update({ where: { id: cur.id }, data: { titleEn: d.titleEn, titleBn: d.titleBn, xpReward: d.xpReward ?? 20 } })
      : await tx.missionDay.create({ data: { missionId, dayNumber: d.dayNumber, titleEn: d.titleEn, titleBn: d.titleBn, xpReward: d.xpReward ?? 20 } });
    const oldTasks = cur?.tasks ?? [];
    for (let i = 0; i < d.tasks.length; i++) {
      const t = d.tasks[i];
      const data = { type: t.type, titleEn: t.titleEn, titleBn: t.titleBn, targetCount: t.targetCount ?? 5, examId: t.examId ?? null, sortOrder: i };
      const task = oldTasks[i]
        ? await tx.missionTask.update({ where: { id: oldTasks[i].id }, data })
        : await tx.missionTask.create({ data: { missionDayId: day.id, ...data } });
      await tx.missionTaskItem.deleteMany({ where: { taskId: task.id } });
      if (t.itemIds?.length) await tx.missionTaskItem.createMany({ data: [...new Set(t.itemIds)].map((itemId) => ({ taskId: task.id, itemId })) });
    }
    const extra = oldTasks.slice(d.tasks.length).map((t) => t.id);
    if (extra.length) await tx.missionTask.deleteMany({ where: { id: { in: extra } } });
  }
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const ADMIN_USER_INCLUDE = { _count: { select: { examAttempts: true, missions: true, certificates: true } } } satisfies Prisma.UserInclude;
export function adminUser(u: Prisma.UserGetPayload<{ include: typeof ADMIN_USER_INCLUDE }>): api.AdminUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    role: u.role,
    track: u.preferredTrack,
    xp: u.xp,
    level: levelFromXp(u.xp),
    currentStreak: u.currentStreak,
    lastActiveOn: u.lastActiveOn ? dateToDay(u.lastActiveOn) : null,
    onboarded: u.onboarded,
    createdAt: u.createdAt.toISOString(),
    counts: { attempts: u._count.examAttempts, missions: u._count.missions, certificates: u._count.certificates },
  };
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------

export const ADMIN_BADGE_INCLUDE = { _count: { select: { users: true } } } satisfies Prisma.BadgeInclude;
export const badgeView = (b: Prisma.BadgeGetPayload<{ include: typeof ADMIN_BADGE_INCLUDE }>) => ({
  id: b.id, code: b.code, nameEn: b.nameEn, nameBn: b.nameBn, icon: b.icon,
  descriptionEn: b.descriptionEn, descriptionBn: b.descriptionBn, criteria: b.criteria ?? null, earnedCount: b._count.users,
});
