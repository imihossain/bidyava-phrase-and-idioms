/**
 * Idempotent seed: `pnpm db:seed` (re-running never duplicates rows and never wipes learner data).
 *  - 3 categories (Easy, Medium, Hard), 200 EN idioms/phrases/proverbs + 229 BN বাগধারা/প্রবাদ (PUBLISHED) with examples, 77 EN⇄BN equivalents
 *  - auto-generated PUBLISHED questions of every type (+ MIXED bridge questions, MATCH sets per category) via
 *    @phrase/core; near-synonyms ("sense groups") are kept out of each other's distractors
 *  - 16 exams (track × difficulty, themes, weekly, a 50-question mock), 9 missions, 15 badges
 *  - accounts: learner demo@phraseidioms.app / demo12345, admin admin@phraseidioms.app / admin12345
 *    (credential accounts hashed with Better Auth's own scrypt hasher)
 *  - demo progress: streak, xp, SRS state, an ACTIVE mission on day 3, a COMPLETED mission + certificate,
 *    finished exam attempts (with answers for the review screen)
 *  - 22 extra learners with exam scores so leaderboards / joined counts are not empty
 */
import { PrismaClient, Prisma, type Difficulty, type Lang, type QuestionType, type Track } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import {
  addDays,
  dayToDate,
  examXp,
  generateBridge,
  generateCertificateCode,
  generateForItem,
  generateMatch,
  gradeExam,
  hashString,
  localDate,
  MATCH_RIGHT_OFFSET,
  seededRng,
  shuffle,
  zonedMidnight,
  type AnswerInput,
  type GenItem,
  type GenQuestion,
} from "@phrase/core";
import { ALLOWED_ICONS, badges, banglaItems, categories, englishItems, equivalents, type SeedItem } from "./seed-data";
import { moreBanglaItems } from "./seed-data/bangla";
import { moreEnglishItems } from "./seed-data/english";
import { moreEquivalents, senseGroups } from "./seed-data/links";

const prisma = new PrismaClient();
const TZ = "Asia/Dhaka";
const now = new Date();
const today = localDate(now, TZ);
/** a moment on `day` (local) at hh:00 */
const at = (day: string, hh = 12) => new Date(zonedMidnight(day, TZ).getTime() + hh * 3600_000);

const qid = (key: string) => `q_${hashString(key).toString(36)}${hashString(`${key}#2`).toString(36)}`;
const GEN_SEED = "seed-v1";

/** original content first (mission day 1–3 items and the demo's progress stay stable), new content after */
const allEnglish: SeedItem[] = [...englishItems, ...moreEnglishItems];
const allBangla: SeedItem[] = [...banglaItems, ...moreBanglaItems];
const allItems: SeedItem[] = [...allEnglish, ...allBangla];
const allEquivalents: [string, string, string?][] = [...equivalents, ...moreEquivalents];
const seedBySlug = new Map(allItems.map((i) => [i.slug, i]));

/** slug → slugs it must never be a distractor for */
const senseOf = new Map<string, Set<string>>();
for (const g of senseGroups)
  for (const s of g) {
    const set = senseOf.get(s) ?? new Set<string>();
    g.forEach((x) => x !== s && set.add(x));
    senseOf.set(s, set);
  }

function toBnDigits(n: number | string) {
  return String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[Number(c)]);
}

// ---------------------------------------------------------------------------
// Content: categories, items, equivalents
// ---------------------------------------------------------------------------

const DIFF_CAT: Record<Difficulty, string> = { BEGINNER: "easy", INTERMEDIATE: "medium", ADVANCED: "hard" };
const LEGACY_CATEGORY_SLUGS = [
  "emotions", "work-study", "people", "time-chance", "money",
  "talk-secrets", "trouble", "animals-nature", "wisdom", "effort-success",
];

async function seedCategories() {
  const map = new Map<string, string>();
  for (const [i, c] of categories.entries()) {
    if (!ALLOWED_ICONS.has(c.icon)) throw new Error(`category ${c.slug}: icon "${c.icon}" is not in the app icon set`);
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { nameEn: c.nameEn, nameBn: c.nameBn, icon: c.icon, sortOrder: i },
      create: { slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn, icon: c.icon, sortOrder: i },
    });
    map.set(c.slug, row.id);
  }
  return map;
}

async function seedItems(catIds: Map<string, string>) {
  const ids = new Map<string, string>();
  for (const it of allItems) {
    const data = {
      type: it.type,
      lang: it.lang,
      text: it.text,
      pronunciation: it.pronunciation ?? null,
      meaningEn: it.meaningEn,
      meaningBn: it.meaningBn,
      explanation: it.explanation ?? null,
      origin: it.origin ?? null,
      difficulty: it.difficulty,
      categoryId: catIds.get(DIFF_CAT[it.difficulty]) ?? null,
      status: "PUBLISHED" as const,
    };
    const row = await prisma.item.upsert({ where: { slug: it.slug }, update: data, create: { slug: it.slug, ...data } });
    ids.set(it.slug, row.id);
    const have = await prisma.itemExample.findMany({ where: { itemId: row.id }, orderBy: { sortOrder: "asc" } });
    const same = have.length === it.examples.length && have.every((h, i) => h.sentence === it.examples[i][0] && h.translation === it.examples[i][1]);
    if (!same) {
      await prisma.itemExample.deleteMany({ where: { itemId: row.id } });
      await prisma.itemExample.createMany({
        data: it.examples.map(([sentence, translation], i) => ({ itemId: row.id, sentence, translation, sortOrder: i })),
      });
    }
  }
  for (const [a, b, note] of allEquivalents) {
    const ia = ids.get(a);
    const ib = ids.get(b);
    if (!ia || !ib) throw new Error(`equivalent pair not found: ${a} ⇄ ${b}`);
    for (const [x, y] of [
      [ia, ib],
      [ib, ia],
    ]) {
      await prisma.itemEquivalent.upsert({
        where: { itemId_equivalentId: { itemId: x, equivalentId: y } },
        update: { note: note ?? null },
        create: { itemId: x, equivalentId: y, note: note ?? null },
      });
    }
  }
  return ids;
}

// ---------------------------------------------------------------------------
// Questions (generated by @phrase/core)
// ---------------------------------------------------------------------------

interface ItemMeta {
  slug: string;
  lang: Lang;
  difficulty: Difficulty;
  category: string | null;
  seed: boolean;
}

interface QuestionBank {
  qs: GenQuestion[];
  /** MATCH key → the item ids in the set */
  matchItems: Map<string, string[]>;
  meta: Map<string, ItemMeta>;
}

const ALL_TYPES: QuestionType[] = ["MCQ_MEANING", "MCQ_REVERSE", "FILL_BLANK", "TRUE_FALSE"];

async function seedQuestions(catSlugById: Map<string, string>): Promise<QuestionBank> {
  const rows = await prisma.item.findMany({
    where: { status: "PUBLISHED" },
    include: { examples: { orderBy: { sortOrder: "asc" } }, equivalents: true },
    orderBy: { slug: "asc" },
  });
  const gen = new Map<string, GenItem>();
  const meta = new Map<string, ItemMeta>();
  for (const i of rows) {
    gen.set(i.id, {
      id: i.id,
      lang: i.lang,
      text: i.text,
      meaningEn: i.meaningEn,
      meaningBn: i.meaningBn,
      categoryId: i.categoryId,
      difficulty: i.difficulty,
      examples: i.examples,
      equivalentIds: i.equivalents.map((e) => e.equivalentId),
    });
    meta.set(i.id, { slug: i.slug, lang: i.lang, difficulty: i.difficulty, category: i.categoryId ? (catSlugById.get(i.categoryId) ?? null) : null, seed: seedBySlug.has(i.slug) });
  }
  // distractors come from the curated seed content only (never from test / admin scratch items)
  const seedPool = [...gen.values()].filter((g) => meta.get(g.id)!.seed);
  const excluded = (id: string) => {
    const m = meta.get(id)!;
    const sense = senseOf.get(m.slug) ?? new Set<string>();
    return (x: GenItem) => !sense.has(meta.get(x.id)!.slug);
  };
  const poolFor = (id: string) => {
    const keep = excluded(id);
    const p = seedPool.filter(keep);
    return meta.get(id)!.seed ? p : [...p, gen.get(id)!];
  };

  const qs: GenQuestion[] = [];
  for (const it of gen.values()) {
    qs.push(...generateForItem(it, poolFor(it.id), ALL_TYPES, GEN_SEED));
    for (const eqId of it.equivalentIds ?? []) {
      const eq = gen.get(eqId);
      if (!eq || eq.lang === it.lang) continue;
      // bridge distractors: same language as the answer, minus its near-synonyms and the prompt's other equivalents
      const others = new Set(it.equivalentIds);
      const pool = poolFor(eq.id).filter((x) => x.id === eq.id || !others.has(x.id));
      const bq = generateBridge(it, eq, pool, GEN_SEED);
      if (bq) qs.push(bq);
    }
  }
  // MATCH: sets of 4 per language + category, never two near-synonyms in one set
  const matchItems = new Map<string, string[]>();
  const byGroup = new Map<string, GenItem[]>();
  for (const g of seedPool) {
    const k = `${g.lang}:${meta.get(g.id)!.category}`;
    byGroup.set(k, [...(byGroup.get(k) ?? []), g]);
  }
  for (const list of byGroup.values()) {
    let rest = list.slice().sort((a, b) => meta.get(a.id)!.slug.localeCompare(meta.get(b.id)!.slug));
    while (rest.length >= 3) {
      const group: GenItem[] = [];
      for (const c of rest) {
        if (group.length === 4) break;
        const cs = meta.get(c.id)!.slug;
        if (group.some((g) => senseOf.get(meta.get(g.id)!.slug)?.has(cs))) continue;
        group.push(c);
      }
      if (group.length < 3) break;
      rest = rest.filter((r) => !group.includes(r));
      const m = generateMatch(group, GEN_SEED);
      if (m) {
        qs.push(m);
        matchItems.set(m.key, group.map((g) => g.id));
      }
    }
  }

  // write: create new, refresh unanswered ones whose content changed, archive stale seed questions
  const existing = await prisma.question.findMany({
    where: { id: { startsWith: "q_" } },
    include: { options: { orderBy: { sortOrder: "asc" } }, _count: { select: { examAnswers: true, practiceAnswers: true, examQuestions: true } } },
  });
  const byId = new Map(existing.map((q) => [q.id, q]));
  const sig = (q: { type: string; lang: string; prompt: string; correctAnswer: string | null; explanation: string | null; difficulty: string; itemId: string | null }, opts: { text: string; isCorrect: boolean; matchKey: string | null; sortOrder: number }[]) =>
    JSON.stringify([q.type, q.lang, q.prompt, q.correctAnswer, q.explanation, q.difficulty, q.itemId, opts.map((o) => [o.text, o.isCorrect, o.matchKey, o.sortOrder])]);
  const toCreate: GenQuestion[] = [];
  let refreshed = 0;
  let republished = 0;
  const live = new Set<string>();
  for (const q of qs) {
    const id = qid(q.key);
    live.add(id);
    const ex = byId.get(id);
    if (!ex) {
      toCreate.push(q);
      continue;
    }
    const changed = sig(ex, ex.options) !== sig(q, q.options);
    const answered = ex._count.examAnswers + ex._count.practiceAnswers > 0;
    if (changed && !answered) {
      await prisma.$transaction([
        prisma.questionOption.deleteMany({ where: { questionId: id } }),
        prisma.question.update({
          where: { id },
          data: { itemId: q.itemId, type: q.type, lang: q.lang, prompt: q.prompt, correctAnswer: q.correctAnswer, explanation: q.explanation, difficulty: q.difficulty, status: "PUBLISHED" },
        }),
        prisma.questionOption.createMany({ data: q.options.map((o, i) => ({ id: `${id}_o${i}`, questionId: id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey, sortOrder: o.sortOrder })) }),
      ]);
      refreshed++;
    } else if (ex.status !== "PUBLISHED") {
      await prisma.question.update({ where: { id }, data: { status: "PUBLISHED" } });
      republished++;
    }
  }
  for (let i = 0; i < toCreate.length; i += 500) {
    const chunk = toCreate.slice(i, i + 500);
    await prisma.question.createMany({
      data: chunk.map((q) => ({ id: qid(q.key), itemId: q.itemId, type: q.type, lang: q.lang, prompt: q.prompt, correctAnswer: q.correctAnswer, explanation: q.explanation, difficulty: q.difficulty, status: "PUBLISHED" as const })),
      skipDuplicates: true,
    });
    await prisma.questionOption.createMany({
      data: chunk.flatMap((q) => q.options.map((o, j) => ({ id: `${qid(q.key)}_o${j}`, questionId: qid(q.key), text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey, sortOrder: o.sortOrder }))),
      skipDuplicates: true,
    });
  }
  // older generator runs grouped MATCH sets differently; keep any that an exam uses, archive the rest
  const stale = existing.filter((q) => !live.has(q.id) && q._count.examQuestions === 0 && q.status === "PUBLISHED").map((q) => q.id);
  if (stale.length) await prisma.question.updateMany({ where: { id: { in: stale } }, data: { status: "ARCHIVED" } });
  console.log(`  questions: ${qs.length} generated · ${toCreate.length} new · ${refreshed} refreshed · ${republished} republished · ${stale.length} stale archived`);
  return { qs, matchItems, meta };
}

// ---------------------------------------------------------------------------
// Exams
// ---------------------------------------------------------------------------

interface ExamBase {
  slug: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  track: Track;
  difficulty: Difficulty;
  durationMin: number;
  passPercent: number;
  maxAttempts: number | null;
  /** weekly challenge (hero on the exam list) */
  isWeekly?: boolean;
  count: number;
}

/** the three original exams: question sets chosen by a filter (kept for a fresh database) */
interface ExamSpec extends ExamBase {
  filter: (q: GenQuestion) => boolean;
}

/** newer exams: one question per item, types rotated, optional bridge + MATCH questions */
interface PickSpec extends ExamBase {
  langs: Lang[];
  diffs: Difficulty[];
  categories?: string[];
  bridges?: number;
  match?: number;
  types?: QuestionType[];
  /** a short lead for the description */
  leadEn: string;
  leadBn: string;
}

const D = { B: "BEGINNER", I: "INTERMEDIATE", A: "ADVANCED" } as const;

function describe(s: Omit<PickSpec, "descriptionEn" | "descriptionBn">): Pick<ExamBase, "descriptionEn" | "descriptionBn"> {
  const tries = s.maxAttempts == null ? "unlimited attempts" : s.maxAttempts === 1 ? "1 attempt" : `${s.maxAttempts} attempts`;
  const triesBn = s.maxAttempts == null ? "যতবার খুশি দেওয়া যাবে" : `${toBnDigits(s.maxAttempts)} বার চেষ্টা`;
  return {
    descriptionEn: `${s.leadEn} ${s.count} questions, ${s.durationMin} minutes, pass mark ${s.passPercent}%, ${tries}.`,
    descriptionBn: `${s.leadBn} ${toBnDigits(s.count)}টা প্রশ্ন, সময় ${toBnDigits(s.durationMin)} মিনিট, পাস ${toBnDigits(s.passPercent)}%, ${triesBn}।`,
  };
}

const pickSpecs: PickSpec[] = (
  [
    { slug: "english-idioms-intermediate", titleEn: "English Idioms — Intermediate", titleBn: "ইংরেজি ইডিয়ম — মাঝারি", track: "ENGLISH", difficulty: D.I, durationMin: 15, passPercent: 65, maxAttempts: null, count: 20, langs: ["EN"], diffs: [D.I], match: 1,
      leadEn: "Everyday idioms a step up from the basics.", leadBn: "বেসিকের পরের ধাপের রোজকার ইডিয়ম।" },
    { slug: "english-idioms-advanced", titleEn: "English Idioms — Advanced", titleBn: "ইংরেজি ইডিয়ম — কঠিন", track: "ENGLISH", difficulty: D.A, durationMin: 18, passPercent: 70, maxAttempts: 3, count: 25, langs: ["EN"], diffs: [D.A], match: 1,
      types: ["FILL_BLANK", "MCQ_REVERSE", "MCQ_MEANING", "FILL_BLANK", "MCQ_REVERSE", "TRUE_FALSE"],
      leadEn: "The tricky idioms interviewers and IELTS examiners love.", leadBn: "ইন্টারভিউ আর আইইএলটিএস-এর কঠিন ইডিয়ম।" },
    { slug: "bagdhara-intermediate", titleEn: "Bangla Bagdhara — Intermediate", titleBn: "বাগধারা — মাঝারি", track: "BANGLA", difficulty: D.I, durationMin: 15, passPercent: 65, maxAttempts: null, count: 20, langs: ["BN"], diffs: [D.I], match: 1,
      leadEn: "Common বাগধারা and প্রবাদ from the SSC/HSC lists.", leadBn: "এসএসসি/এইচএসসির তালিকার প্রচলিত বাগধারা ও প্রবাদ।" },
    { slug: "bagdhara-advanced", titleEn: "Bangla Bagdhara — Advanced", titleBn: "বাগধারা — কঠিন", track: "BANGLA", difficulty: D.A, durationMin: 18, passPercent: 75, maxAttempts: 2, count: 25, langs: ["BN"], diffs: [D.A], match: 1,
      types: ["FILL_BLANK", "MCQ_REVERSE", "MCQ_MEANING", "FILL_BLANK", "MCQ_REVERSE", "TRUE_FALSE"],
      leadEn: "Hard বাগধারা that appear in BCS and admission tests.", leadBn: "বিসিএস ও ভর্তি পরীক্ষায় আসা কঠিন বাগধারা।" },
    { slug: "mixed-beginner-warmup", titleEn: "Mixed Warm-up — Beginner", titleBn: "মিক্সড ওয়ার্ম-আপ — সহজ", track: "MIXED", difficulty: D.B, durationMin: 12, passPercent: 50, maxAttempts: null, count: 15, langs: ["EN", "BN"], diffs: [D.B], bridges: 4,
      leadEn: "An easy mix of English idioms and Bangla বাগধারা.", leadBn: "ইংরেজি ইডিয়ম আর বাংলা বাগধারার সহজ মিশ্রণ।" },
    { slug: "mixed-advanced-challenge", titleEn: "Mixed Challenge — Advanced", titleBn: "মিক্সড চ্যালেঞ্জ — কঠিন", track: "MIXED", difficulty: D.A, durationMin: 20, passPercent: 80, maxAttempts: 2, count: 25, langs: ["EN", "BN"], diffs: [D.A], bridges: 6,
      types: ["FILL_BLANK", "MCQ_REVERSE", "MCQ_MEANING", "TRUE_FALSE"],
      leadEn: "The hardest items in both languages, with EN⇄BN bridges.", leadBn: "দুই ভাষার সবচেয়ে কঠিন আইটেম, সঙ্গে ইংরেজি⇄বাংলা সেতুবন্ধ।" },
    { slug: "theme-animals-nature", titleEn: "Theme: Animals & Nature", titleBn: "থিম: প্রাণী ও প্রকৃতি", track: "MIXED", difficulty: D.B, durationMin: 10, passPercent: 50, maxAttempts: null, count: 15, langs: ["EN", "BN"], diffs: [D.B, D.I], bridges: 3,
      leadEn: "Cats, dogs, crocodiles and frogs’ umbrellas.", leadBn: "বিড়াল, কুকুর, কুমির আর ব্যাঙের ছাতা।" },
    { slug: "theme-money-matters", titleEn: "Theme: Money Matters", titleBn: "থিম: টাকা-পয়সা", track: "MIXED", difficulty: D.I, durationMin: 15, passPercent: 60, maxAttempts: null, count: 20, langs: ["EN", "BN"], diffs: [D.B, D.I, D.A], bridges: 3, match: 1,
      leadEn: "Idioms and বাগধারা about money, value and spending.", leadBn: "টাকা, দাম আর খরচ নিয়ে ইডিয়ম ও বাগধারা।" },
    { slug: "theme-feelings-english", titleEn: "Theme: Feelings & Emotions (English)", titleBn: "থিম: আবেগ ও অনুভূতি (ইংরেজি)", track: "ENGLISH", difficulty: D.B, durationMin: 10, passPercent: 60, maxAttempts: 5, count: 15, langs: ["EN"], diffs: [D.B, D.I, D.A], match: 1,
      leadEn: "Happy, nervous, angry or sad — say it like a native.", leadBn: "খুশি, নার্ভাস, রাগ বা মন খারাপ — ইংরেজিতে ঠিকঠাক বলো।" },
    { slug: "theme-proverbs-wisdom", titleEn: "Theme: Proverbs & Wisdom", titleBn: "থিম: জ্ঞান ও প্রবাদ", track: "MIXED", difficulty: D.I, durationMin: 15, passPercent: 65, maxAttempts: null, count: 20, langs: ["EN", "BN"], diffs: [D.B, D.I, D.A], bridges: 6,
      leadEn: "Proverbs in both languages and their matching pairs.", leadBn: "দুই ভাষার প্রবাদ আর তাদের জোড়া।" },
    { slug: "theme-people-character-bn", titleEn: "Theme: People & Character (Bagdhara)", titleBn: "থিম: মানুষ ও স্বভাব (বাগধারা)", track: "BANGLA", difficulty: D.I, durationMin: 15, passPercent: 65, maxAttempts: 5, count: 20, langs: ["BN"], diffs: [D.B, D.I, D.A], match: 1,
      leadEn: "বাগধারা that describe people — the lazy, the clever and the two-faced.", leadBn: "মানুষের স্বভাব নিয়ে বাগধারা — অলস, চালাক আর কপট।" },
    { slug: "weekly-idiom-sprint", titleEn: "Weekly Idiom Sprint", titleBn: "সাপ্তাহিক ইডিয়ম স্প্রিন্ট", track: "MIXED", difficulty: D.I, durationMin: 12, passPercent: 60, maxAttempts: 1, isWeekly: true, count: 20, langs: ["EN", "BN"], diffs: [D.B, D.I], bridges: 4,
      leadEn: "One shot per week — climb the leaderboard.", leadBn: "সপ্তাহে একবারই সুযোগ — লিডারবোর্ডে ওঠো।" },
    { slug: "bagdhara-model-test", titleEn: "Bagdhara Model Test (SSC/HSC)", titleBn: "বাগধারা মডেল টেস্ট (এসএসসি/এইচএসসি)", track: "BANGLA", difficulty: D.I, durationMin: 25, passPercent: 60, maxAttempts: null, count: 30, langs: ["BN"], diffs: [D.B, D.I, D.A], match: 2,
      leadEn: "A board-exam style set across every category.", leadBn: "সব বিষয় মিলিয়ে বোর্ড পরীক্ষার ধাঁচে প্রশ্ন।" },
    { slug: "full-mock-test", titleEn: "Full Mock Test", titleBn: "পূর্ণাঙ্গ মডেল টেস্ট", track: "MIXED", difficulty: D.I, durationMin: 45, passPercent: 60, maxAttempts: 3, count: 50, langs: ["EN", "BN"], diffs: [D.B, D.I, D.A], bridges: 8, match: 2,
      leadEn: "The long one: English, Bangla and bridge questions at every level.", leadBn: "লম্বা পরীক্ষা: সব স্তরের ইংরেজি, বাংলা আর সেতুবন্ধ প্রশ্ন।" },
  ] as Omit<PickSpec, "descriptionEn" | "descriptionBn">[]
).map((s) => ({ ...s, ...describe(s) }));

function pickQuestions(s: PickSpec, bank: QuestionBank): GenQuestion[] {
  const { qs, meta, matchItems } = bank;
  const rng = seededRng(`exam:${s.slug}`);
  const fits = (id: string | null, checkDiff = true) => {
    const m = id ? meta.get(id) : undefined;
    return !!m && m.seed && s.langs.includes(m.lang) && (!checkDiff || s.diffs.includes(m.difficulty)) && (!s.categories || (!!m.category && s.categories.includes(m.category)));
  };
  const used = new Set<string>();
  const matches: GenQuestion[] = [];
  for (const m of shuffle(qs.filter((q) => q.type === "MATCH" && s.diffs.includes(q.difficulty)), rng)) {
    if (matches.length >= (s.match ?? 0)) break;
    const group = matchItems.get(m.key) ?? [];
    if (!group.length || !group.every((id) => fits(id, false)) || group.some((id) => used.has(id))) continue;
    matches.push(m);
    group.forEach((id) => used.add(id));
  }
  const bridges: GenQuestion[] = [];
  for (const b of shuffle(qs.filter((q) => q.bridge && fits(q.itemId)), rng)) {
    if (bridges.length >= (s.bridges ?? 0)) break;
    const eq = b.key.split(":BRIDGE:")[1];
    if (used.has(b.itemId!) || used.has(eq)) continue;
    bridges.push(b);
    used.add(b.itemId!).add(eq);
  }
  const byItem = new Map<string, GenQuestion[]>();
  for (const q of qs) if (!q.bridge && q.type !== "MATCH" && q.itemId && fits(q.itemId)) byItem.set(q.itemId, [...(byItem.get(q.itemId) ?? []), q]);
  const items = shuffle([...byItem.keys()].filter((id) => !used.has(id)), rng);
  let ordered = items;
  if (s.langs.length > 1) {
    const en = items.filter((id) => meta.get(id)!.lang === "EN");
    const bn = items.filter((id) => meta.get(id)!.lang === "BN");
    ordered = [];
    while (en.length || bn.length) {
      if (en.length) ordered.push(en.shift()!);
      if (bn.length) ordered.push(bn.shift()!);
    }
  }
  const types = s.types ?? ["MCQ_MEANING", "FILL_BLANK", "MCQ_REVERSE", "TRUE_FALSE"];
  const regular: GenQuestion[] = [];
  const need = s.count - matches.length - bridges.length;
  for (const [i, id] of ordered.entries()) {
    if (regular.length >= need) break;
    const avail = byItem.get(id)!;
    for (let k = 0; k < types.length; k++) {
      const q = avail.find((x) => x.type === types[(i + k) % types.length]);
      if (q) {
        regular.push(q);
        break;
      }
    }
  }
  // spread the bridge questions through the paper, MATCH at the end
  const out = regular.slice();
  bridges.forEach((b, i) => out.splice(Math.min(out.length, Math.round(((i + 1) * out.length) / (bridges.length + 1)) + i), 0, b));
  return [...out, ...matches];
}

async function seedExams(bank: QuestionBank) {
  const { qs } = bank;
  const nonMatch = (q: GenQuestion) => q.type !== "MATCH";
  const specs: ExamSpec[] = [
    {
      slug: "english-idioms-basics",
      titleEn: "English Idioms — Basics",
      titleBn: "ইংরেজি ইডিয়ম — বেসিক",
      descriptionEn: "15 questions on everyday English idioms. 10 minutes, pass mark 60%.",
      descriptionBn: "রোজকার ইংরেজি ইডিয়ম নিয়ে ১৫টা প্রশ্ন। সময় ১০ মিনিট, পাস ৬০%।",
      track: "ENGLISH",
      difficulty: "BEGINNER",
      durationMin: 10,
      passPercent: 60,
      maxAttempts: null,
      count: 15,
      filter: (q) => q.lang === "EN" && !q.bridge && nonMatch(q) && q.difficulty !== "ADVANCED",
    },
    {
      slug: "bagdhara-basics",
      titleEn: "Bangla Bagdhara — Basics",
      titleBn: "বাগধারা — বেসিক",
      descriptionEn: "15 questions on common Bangla বাগধারা and প্রবাদ. 10 minutes, pass mark 60%.",
      descriptionBn: "প্রচলিত বাগধারা ও প্রবাদ নিয়ে ১৫টা প্রশ্ন। সময় ১০ মিনিট, পাস ৬০%।",
      track: "BANGLA",
      difficulty: "BEGINNER",
      durationMin: 10,
      passPercent: 60,
      maxAttempts: null,
      count: 15,
      filter: (q) => q.lang === "BN" && !q.bridge && nonMatch(q) && q.difficulty !== "ADVANCED",
    },
    {
      slug: "en-bn-bridge-test",
      titleEn: "EN ⇄ BN Bridge Test",
      titleBn: "ইংরেজি ⇄ বাংলা সেতুবন্ধ পরীক্ষা",
      descriptionEn: "20 mixed questions, including matching idioms with their Bangla equivalents. 15 minutes, 3 attempts.",
      descriptionBn: "২০টা মিশ্র প্রশ্ন, ইংরেজি ইডিয়মের বাংলা সমার্থক মেলানোসহ। সময় ১৫ মিনিট, ৩ বার চেষ্টা।",
      track: "MIXED",
      difficulty: "INTERMEDIATE",
      durationMin: 15,
      passPercent: 65,
      maxAttempts: 3,
      isWeekly: true,
      count: 20,
      filter: (q) => q.bridge || (q.type !== "MATCH" && q.difficulty !== "BEGINNER"),
    },
  ];
  const out = new Map<string, string>();
  const upsertExam = async (s: ExamBase) => {
    const data = {
      titleEn: s.titleEn,
      titleBn: s.titleBn,
      descriptionEn: s.descriptionEn,
      descriptionBn: s.descriptionBn,
      track: s.track,
      difficulty: s.difficulty,
      durationMin: s.durationMin,
      passPercent: s.passPercent,
      maxAttempts: s.maxAttempts,
      isWeekly: s.isWeekly ?? false,
      isFree: true,
      shuffleQuestions: true,
      status: "PUBLISHED" as const,
    };
    const exam = await prisma.exam.upsert({ where: { slug: s.slug }, update: data, create: { slug: s.slug, ...data, publishedAt: now } });
    out.set(s.slug, exam.id);
    // keep the exam's question set stable once seeded (attempts reference it)
    return { exam, empty: (await prisma.examQuestion.count({ where: { examId: exam.id } })) === 0 };
  };
  const writeQuestions = (examId: string, picked: GenQuestion[]) =>
    prisma.examQuestion.createMany({
      data: picked.map((q, i) => ({ examId, questionId: qid(q.key), sortOrder: i, marks: q.type === "MATCH" ? 2 : 1 })),
      skipDuplicates: true,
    });

  for (const s of specs) {
    const { exam, empty } = await upsertExam(s);
    if (!empty) continue;
    const rng = seededRng(`exam:${s.slug}`);
    let pool = shuffle(qs.filter(s.filter), rng);
    if (s.track === "MIXED") {
      // half bridge questions, half alternating EN/BN
      const bridges = pool.filter((q) => q.bridge).slice(0, s.count / 2);
      const rest = pool.filter((q) => !q.bridge);
      const en = rest.filter((q) => q.lang === "EN");
      const bnq = rest.filter((q) => q.lang === "BN");
      const others: GenQuestion[] = [];
      while (others.length < s.count - bridges.length && (en.length || bnq.length)) {
        const src = others.length % 2 === 0 ? (en.length ? en : bnq) : bnq.length ? bnq : en;
        others.push(src.shift()!);
      }
      pool = [...bridges, ...others];
    }
    const picked = pool.slice(0, s.count);
    // one MATCH question (2 marks) in each single-language exam
    if (s.track !== "MIXED") {
      const m = qs.find((q) => q.type === "MATCH" && q.lang === (s.track === "ENGLISH" ? "EN" : "BN"));
      if (m) picked[picked.length - 1] = m;
    }
    await writeQuestions(exam.id, picked);
  }
  for (const s of pickSpecs) {
    const { exam, empty } = await upsertExam(s);
    if (!empty) continue;
    const picked = pickQuestions(s, bank);
    if (picked.length < Math.min(15, s.count)) throw new Error(`exam ${s.slug}: only ${picked.length} questions available`);
    await writeQuestions(exam.id, picked);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Badges + missions
// ---------------------------------------------------------------------------

const moreBadges = [
  { code: "MISSION_7_EN_ADV", nameEn: "Idiom Ace", nameBn: "ইডিয়ম এস", descriptionEn: "Complete the 7-Day Advanced English Idioms mission", descriptionBn: "৭ দিনের কঠিন ইংরেজি ইডিয়ম মিশন শেষ করো", icon: "zap", criteria: { mission: "7-day-english-advanced" } },
  { code: "MISSION_15_BN_PREP", nameEn: "Exam-ready", nameBn: "পরীক্ষার জন্য তৈরি", descriptionEn: "Complete the 15-Day Bagdhara Exam Prep", descriptionBn: "১৫ দিনের বাগধারা পরীক্ষা-প্রস্তুতি শেষ করো", icon: "cap", criteria: { mission: "15-day-bagdhara-exam-prep" } },
  { code: "MISSION_7_MIX_PROV", nameEn: "Proverb Pairs", nameBn: "প্রবাদের জোড়া", descriptionEn: "Complete the 7-Day Proverb Pairs mission", descriptionBn: "৭ দিনের প্রবাদ-জোড়া মিশন শেষ করো", icon: "sparkles", criteria: { mission: "7-day-proverb-pairs" } },
];

async function seedBadges() {
  const ids = new Map<string, string>();
  for (const b of [...badges, ...moreBadges]) {
    const data = {
      nameEn: b.nameEn,
      nameBn: b.nameBn,
      descriptionEn: b.descriptionEn,
      descriptionBn: b.descriptionBn,
      icon: b.icon,
      criteria: b.criteria as Prisma.InputJsonValue,
    };
    const row = await prisma.badge.upsert({ where: { code: b.code }, update: data, create: { code: b.code, ...data } });
    ids.set(b.code, row.id);
  }
  return ids;
}

interface MissionSpec {
  slug: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  durationDays: number;
  track: Track;
  difficulty: Difficulty;
  badge: string;
  exam: string;
  perDay: number;
  items: SeedItem[];
  /** day number → exam slug for a mid-mission mini exam */
  miniExams?: Record<number, string>;
}

const diffRank: Record<string, number> = { BEGINNER: 0, INTERMEDIATE: 1, ADVANCED: 2 };
const byDifficulty = (list: SeedItem[]) => list.slice().sort((a, b) => diffRank[a.difficulty] - diffRank[b.difficulty]);
/** one item per category in turn, so a day isn't all from one theme */
function roundRobin(list: SeedItem[]): SeedItem[] {
  const groups = new Map<string, SeedItem[]>();
  for (const i of list) groups.set(i.category, [...(groups.get(i.category) ?? []), i]);
  const queues = [...groups.values()];
  const out: SeedItem[] = [];
  while (queues.some((q) => q.length)) for (const q of queues) if (q.length) out.push(q.shift()!);
  return out;
}
/** a beginner → intermediate → advanced ramp of `n` items, skipping `exclude` */
function ramp(list: SeedItem[], exclude: Set<string>, counts: [number, number, number]): SeedItem[] {
  const pool = list.filter((i) => !exclude.has(i.slug));
  return (["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const).flatMap((d, k) => roundRobin(pool.filter((i) => i.difficulty === d)).slice(0, counts[k]));
}

function mixedOrder(pairs = allEquivalents): SeedItem[] {
  // equivalent pairs first (EN, BN, EN, BN …), then the rest interleaved
  const out: SeedItem[] = [];
  const used = new Set<string>();
  for (const [a, b] of pairs) {
    if (used.has(a) || used.has(b)) continue;
    out.push(seedBySlug.get(a)!, seedBySlug.get(b)!);
    used.add(a).add(b);
  }
  const en = byDifficulty(allEnglish.filter((i) => !used.has(i.slug)));
  const bnl = byDifficulty(allBangla.filter((i) => !used.has(i.slug)));
  while (en.length || bnl.length) {
    if (en.length) out.push(en.shift()!);
    if (bnl.length) out.push(bnl.shift()!);
  }
  return out;
}

async function seedMissions(itemIds: Map<string, string>, examIds: Map<string, string>, badgeIds: Map<string, string>, catNames: Map<string, string>) {
  const enStarter = byDifficulty(englishItems); // unchanged: the demo's active run uses days 1–3
  const bnStarter = byDifficulty(banglaItems); // unchanged: the demo's finished run + certificate
  const enStarterSet = new Set(enStarter.slice(0, 30).map((i) => i.slug));
  const bnStarterSet = new Set(bnStarter.slice(0, 30).map((i) => i.slug));
  const en15 = ramp(allEnglish, enStarterSet, [16, 24, 16]);
  const bn15 = ramp(allBangla, bnStarterSet, [16, 24, 16]);
  const bnPrepExclude = new Set([...bnStarterSet, ...bn15.map((i) => i.slug)]);
  const bnPrep = ramp(allBangla, bnPrepExclude, [0, 40, 30]);
  const enAdvanced = roundRobin(allEnglish.filter((i) => i.difficulty === "ADVANCED"));
  // EN-proverb ⇄ BN pairs only (EN, BN, EN, BN …)
  const proverbPairs = allEquivalents
    .filter(([a, b]) => seedBySlug.get(a)?.type === "PROVERB" && seedBySlug.has(b))
    .flatMap(([a, b]) => [seedBySlug.get(a)!, seedBySlug.get(b)!]);

  const specs: MissionSpec[] = [
    {
      slug: "7-day-english-starter",
      titleEn: "7-Day English Starter",
      titleBn: "৭ দিনের ইংলিশ স্টার্টার",
      descriptionEn: "Five everyday English idioms a day for a week, with quick practice and a final test.",
      descriptionBn: "এক সপ্তাহ, প্রতিদিন ৫টা রোজকার ইংরেজি ইডিয়ম — সঙ্গে ছোট প্র্যাকটিস আর শেষে একটা টেস্ট।",
      durationDays: 7,
      track: "ENGLISH",
      difficulty: "BEGINNER",
      badge: "MISSION_7_EN",
      exam: "english-idioms-basics",
      perDay: 5,
      items: enStarter,
    },
    {
      slug: "15-day-english-idioms",
      titleEn: "15-Day English Idioms Challenge",
      titleBn: "১৫ দিনের ইংলিশ ইডিয়ম চ্যালেঞ্জ",
      descriptionEn: "Fifteen days, four idioms a day — from easy favourites to the tricky ones interviewers love.",
      descriptionBn: "১৫ দিন, প্রতিদিন ৪টা ইডিয়ম — সহজ থেকে কঠিন, ইন্টারভিউয়ের প্রিয়গুলোসহ।",
      durationDays: 15,
      track: "ENGLISH",
      difficulty: "INTERMEDIATE",
      badge: "MISSION_15_EN",
      exam: "english-idioms-basics",
      perDay: 4,
      items: en15,
    },
    {
      slug: "7-day-bagdhara-starter",
      titleEn: "7-Day Bagdhara Starter",
      titleBn: "৭ দিনের বাগধারা স্টার্টার",
      descriptionEn: "Five common Bangla বাগধারা a day for a week — the ones you meet in exams and everyday talk.",
      descriptionBn: "এক সপ্তাহ, প্রতিদিন ৫টা প্রচলিত বাগধারা — পরীক্ষায় আর রোজকার কথায় যেগুলো লাগে।",
      durationDays: 7,
      track: "BANGLA",
      difficulty: "BEGINNER",
      badge: "MISSION_7_BN",
      exam: "bagdhara-basics",
      perDay: 5,
      items: bnStarter,
    },
    {
      slug: "15-day-bagdhara-challenge",
      titleEn: "15-Day Bagdhara Challenge",
      titleBn: "১৫ দিনের বাগধারা চ্যালেঞ্জ",
      descriptionEn: "Fifteen days of বাগধারা and প্রবাদ, from easy to advanced, with a final test.",
      descriptionBn: "১৫ দিনে বাগধারা আর প্রবাদ — সহজ থেকে কঠিন, শেষে একটা টেস্ট।",
      durationDays: 15,
      track: "BANGLA",
      difficulty: "INTERMEDIATE",
      badge: "MISSION_15_BN",
      exam: "bagdhara-basics",
      perDay: 4,
      items: bn15,
    },
    {
      slug: "7-day-mixed-bridge",
      titleEn: "7-Day Mixed Bridge",
      titleBn: "৭ দিনের মিক্সড সেতুবন্ধ",
      descriptionEn: "Learn English idioms side by side with their Bangla equivalents — two pairs a day.",
      descriptionBn: "ইংরেজি ইডিয়ম আর তার বাংলা সমার্থক পাশাপাশি — প্রতিদিন দুই জোড়া।",
      durationDays: 7,
      track: "MIXED",
      difficulty: "BEGINNER",
      badge: "MISSION_7_MIX",
      exam: "en-bn-bridge-test",
      perDay: 4,
      items: mixedOrder(),
    },
    {
      slug: "15-day-bilingual-challenge",
      titleEn: "15-Day Bilingual Challenge",
      titleBn: "১৫ দিনের দ্বিভাষিক চ্যালেঞ্জ",
      descriptionEn: "Fifteen days alternating English idioms and Bangla বাগধারা, ending with the bridge test.",
      descriptionBn: "১৫ দিন ধরে ইংরেজি ইডিয়ম আর বাংলা বাগধারা পালা করে, শেষে সেতুবন্ধ পরীক্ষা।",
      durationDays: 15,
      track: "MIXED",
      difficulty: "INTERMEDIATE",
      badge: "MISSION_15_MIX",
      exam: "en-bn-bridge-test",
      perDay: 4,
      items: mixedOrder(),
    },
    {
      slug: "7-day-english-advanced",
      titleEn: "7-Day Advanced English Idioms",
      titleBn: "৭ দিনের কঠিন ইংরেজি ইডিয়ম",
      descriptionEn: "Five hard idioms a day — Achilles’ heel to the elephant in the room — and the advanced test at the end.",
      descriptionBn: "প্রতিদিন ৫টা কঠিন ইডিয়ম — শেষে কঠিন স্তরের টেস্ট।",
      durationDays: 7,
      track: "ENGLISH",
      difficulty: "ADVANCED",
      badge: "MISSION_7_EN_ADV",
      exam: "english-idioms-advanced",
      perDay: 5,
      items: enAdvanced,
    },
    {
      slug: "15-day-bagdhara-exam-prep",
      titleEn: "15-Day Bagdhara Exam Prep",
      titleBn: "১৫ দিনের বাগধারা পরীক্ষা-প্রস্তুতি",
      descriptionEn: "For SSC, HSC and BCS: five বাগধারা a day, a mini test after days 5 and 10, and a full model test.",
      descriptionBn: "এসএসসি, এইচএসসি ও বিসিএসের জন্য: প্রতিদিন ৫টা বাগধারা, ৫ আর ১০ নম্বর দিনে ছোট পরীক্ষা, শেষে মডেল টেস্ট।",
      durationDays: 15,
      track: "BANGLA",
      difficulty: "ADVANCED",
      badge: "MISSION_15_BN_PREP",
      exam: "bagdhara-model-test",
      perDay: 5,
      items: bnPrep,
      miniExams: { 5: "bagdhara-intermediate", 10: "theme-people-character-bn" },
    },
    {
      slug: "7-day-proverb-pairs",
      titleEn: "7-Day Proverb Pairs",
      titleBn: "৭ দিনের প্রবাদ-জোড়া",
      descriptionEn: "Two English proverbs and their Bangla twins every day — “No pain, no gain” meets “কষ্ট না করলে কেষ্ট মেলে না”.",
      descriptionBn: "প্রতিদিন দুটো ইংরেজি প্রবাদ আর তাদের বাংলা জোড়া — “No pain, no gain” আর “কষ্ট না করলে কেষ্ট মেলে না”।",
      durationDays: 7,
      track: "MIXED",
      difficulty: "INTERMEDIATE",
      badge: "MISSION_7_MIX_PROV",
      exam: "theme-proverbs-wisdom",
      perDay: 4,
      items: proverbPairs,
    },
  ];
  const out = new Map<string, string>();
  const shortfalls: string[] = [];
  for (const s of specs) {
    if (s.items.length < (s.durationDays - 1) * s.perDay) shortfalls.push(`${s.slug}: ${s.items.length} items for ${(s.durationDays - 1) * s.perDay} slots`);
    const data = {
      titleEn: s.titleEn,
      titleBn: s.titleBn,
      descriptionEn: s.descriptionEn,
      descriptionBn: s.descriptionBn,
      durationDays: s.durationDays,
      track: s.track,
      difficulty: s.difficulty,
      graceDays: s.durationDays >= 15 ? 2 : 1,
      xpReward: s.durationDays >= 15 ? 500 : 200,
      badgeId: badgeIds.get(s.badge) ?? null,
      status: "PUBLISHED" as const,
    };
    const m = await prisma.mission.upsert({ where: { slug: s.slug }, update: data, create: { slug: s.slug, ...data } });
    out.set(s.slug, m.id);
    for (let d = 1; d <= s.durationDays; d++) {
      const slice: SeedItem[] = [];
      for (let k = 0; k < s.perDay; k++) slice.push(s.items[((d - 1) * s.perDay + k) % s.items.length]);
      const cat = catNames.get(DIFF_CAT[slice[0].difficulty]) ?? "";
      const last = d === s.durationDays;
      const mini = s.miniExams?.[d];
      const titleEn = last ? `Day ${d}: Final test` : mini ? `Day ${d}: ${cat.split("|")[0]} + mini test` : `Day ${d}: ${cat.split("|")[0]}`;
      const titleBn = last ? `দিন ${toBnDigits(d)}: চূড়ান্ত পরীক্ষা` : mini ? `দিন ${toBnDigits(d)}: ${cat.split("|")[1] ?? ""} + ছোট পরীক্ষা` : `দিন ${toBnDigits(d)}: ${cat.split("|")[1] ?? ""}`;
      const day = await prisma.missionDay.upsert({
        where: { missionId_dayNumber: { missionId: m.id, dayNumber: d } },
        update: { titleEn, titleBn, xpReward: 20 },
        create: { missionId: m.id, dayNumber: d, titleEn, titleBn, xpReward: 20 },
      });
      type T = { type: "LEARN_ITEMS" | "PRACTICE" | "QUIZ" | "REVIEW" | "EXAM"; titleEn: string; titleBn: string; targetCount: number; examId?: string; items?: SeedItem[] };
      const tasks: T[] = [];
      if (!last) {
        tasks.push({ type: "LEARN_ITEMS", titleEn: `Learn ${slice.length} new items`, titleBn: `${toBnDigits(slice.length)}টা নতুন শেখো`, targetCount: slice.length, items: slice });
        if (d % 2 === 1) tasks.push({ type: "PRACTICE", titleEn: "Get 8 practice answers right", titleBn: "প্র্যাকটিসে ৮টা সঠিক উত্তর দাও", targetCount: 8 });
        else tasks.push({ type: "QUIZ", titleEn: "Get 5 quiz answers right", titleBn: "কুইজে ৫টা সঠিক উত্তর দাও", targetCount: 5 });
        if (d >= 3) tasks.push({ type: "REVIEW", titleEn: "Review 5 due items", titleBn: "৫টা রিভিউ করো", targetCount: 5 });
        if (mini) tasks.push({ type: "EXAM", titleEn: "Pass the mini test", titleBn: "ছোট পরীক্ষায় পাস করো", targetCount: 1, examId: examIds.get(mini) });
      } else {
        tasks.push({ type: "REVIEW", titleEn: "Review 5 due items", titleBn: "৫টা রিভিউ করো", targetCount: 5 });
        tasks.push({ type: "EXAM", titleEn: "Pass the final test", titleBn: "চূড়ান্ত পরীক্ষায় পাস করো", targetCount: 1, examId: examIds.get(s.exam) });
      }
      for (const [i, t] of tasks.entries()) {
        const id = `mt_${s.slug}_${d}_${i}`;
        const tdata = { missionDayId: day.id, type: t.type, titleEn: t.titleEn, titleBn: t.titleBn, targetCount: t.targetCount, examId: t.examId ?? null, sortOrder: i };
        await prisma.missionTask.upsert({ where: { id }, update: tdata, create: { id, ...tdata } });
        if (t.items) {
          const want = t.items.map((it) => itemIds.get(it.slug)!);
          const have = (await prisma.missionTaskItem.findMany({ where: { taskId: id }, select: { itemId: true } })).map((x) => x.itemId);
          if (have.length !== want.length || !want.every((w) => have.includes(w))) {
            await prisma.missionTaskItem.deleteMany({ where: { taskId: id } });
            await prisma.missionTaskItem.createMany({ data: want.map((itemId) => ({ taskId: id, itemId })), skipDuplicates: true });
          }
        }
      }
    }
  }
  if (shortfalls.length) throw new Error(`missions without enough items:\n${shortfalls.join("\n")}`);
  return out;
}

// ---------------------------------------------------------------------------
// Accounts + progress
// ---------------------------------------------------------------------------

async function upsertUser(email: string, name: string, password: string | null, extra: Partial<Prisma.UserCreateInput> = {}) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { name, ...(extra.role ? { role: extra.role } : {}) },
    create: { email, name, emailVerified: true, onboarded: true, ...extra },
  });
  if (password) {
    const hash = await hashPassword(password);
    await prisma.account.upsert({
      where: { providerId_accountId: { providerId: "credential", accountId: user.id } },
      update: { password: hash },
      create: { providerId: "credential", accountId: user.id, userId: user.id, password: hash },
    });
  }
  return user;
}

/** Create every UserMissionDay + UserMissionTask for a run. `statusOf(n)` decides each day's state. */
async function createRun(
  userId: string,
  missionId: string,
  startDay: string,
  status: "ACTIVE" | "COMPLETED",
  dayState: (n: number) => { status: "LOCKED" | "AVAILABLE" | "COMPLETED" | "MISSED"; taskProgress?: (type: string, target: number, i: number) => number },
) {
  const mission = await prisma.mission.findUniqueOrThrow({ where: { id: missionId }, include: { days: { include: { tasks: true }, orderBy: { dayNumber: "asc" } } } });
  const days = mission.days.map((d) => ({ d, st: dayState(d.dayNumber) }));
  const completedDays = days.filter((x) => x.st.status === "COMPLETED");
  const unlocked = days.filter((x) => addDays(startDay, x.d.dayNumber - 1) <= today);
  const run = await prisma.userMission.create({
    data: {
      userId,
      missionId,
      status,
      currentDay: status === "COMPLETED" ? mission.durationDays : Math.max(1, unlocked.length),
      startedAt: at(startDay, 9),
      completedAt: status === "COMPLETED" ? at(addDays(startDay, mission.durationDays - 1), 21) : null,
      lastProgressAt: completedDays.length ? at(addDays(startDay, completedDays[completedDays.length - 1].d.dayNumber - 1), 20) : null,
    },
  });
  for (const { d, st } of days) {
    const unlocksOn = addDays(startDay, d.dayNumber - 1);
    const done = st.status === "COMPLETED";
    await prisma.userMissionDay.create({
      data: {
        userMissionId: run.id,
        missionDayId: d.id,
        dayNumber: d.dayNumber,
        unlocksOn: dayToDate(unlocksOn),
        status: st.status,
        completedAt: done ? at(unlocksOn, 20) : null,
        tasks: {
          create: d.tasks
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((t, i) => {
              const progress = done ? t.targetCount : Math.min(t.targetCount, st.taskProgress?.(t.type, t.targetCount, i) ?? 0);
              const completed = progress >= t.targetCount;
              return { missionTaskId: t.id, progress, completed, completedAt: completed ? at(unlocksOn, 19) : null };
            }),
        },
      },
    });
  }
  return run;
}

async function seedDemoProgress(demoId: string, missionIds: Map<string, string>, examIds: Map<string, string>, badgeIds: Map<string, string>) {
  if ((await prisma.userMission.count({ where: { userId: demoId } })) > 0) {
    console.log("  demo progress: already seeded");
    return;
  }
  const rng = seededRng("demo-progress");
  const xpEvents: { source: "PRACTICE" | "EXAM" | "MISSION_DAY" | "MISSION_COMPLETE" | "STREAK_BONUS"; amount: number; createdAt: Date; refId?: string }[] = [];

  // --- daily activity: 12-day streak ending yesterday, today 7/10 so far, scattered older days
  const activity: { day: string; answered: number; correct: number; learned: number; xp: number }[] = [];
  for (let back = 45; back >= 0; back--) {
    const day = addDays(today, -back);
    let answered = 0;
    if (back === 0) answered = 7;
    else if (back <= 12) answered = 10 + Math.floor(rng() * 12);
    else if (back === 13) answered = 0; // the gap before the current streak
    else if (back >= 14 && back <= 34) answered = 10 + Math.floor(rng() * 10); // older 21-day streak (longest)
    else answered = rng() < 0.4 ? 4 + Math.floor(rng() * 10) : 0;
    if (!answered) continue;
    const correct = Math.round(answered * (0.7 + rng() * 0.25));
    const xp = correct * 2 + 5;
    activity.push({ day, answered, correct, learned: Math.min(5, Math.floor(answered / 3)), xp });
    xpEvents.push({ source: "PRACTICE", amount: xp, createdAt: at(day, 20) });
  }
  await prisma.dailyActivity.createMany({
    data: activity.map((a) => ({
      userId: demoId,
      date: dayToDate(a.day),
      xp: a.xp,
      itemsLearned: a.learned,
      questionsAnswered: a.answered,
      correctAnswers: a.correct,
      minutes: Math.max(3, Math.round(a.answered * 0.6)),
    })),
    skipDuplicates: true,
  });
  xpEvents.push({ source: "STREAK_BONUS", amount: 50, createdAt: at(addDays(today, -28), 21) });
  xpEvents.push({ source: "STREAK_BONUS", amount: 50, createdAt: at(addDays(today, -21), 21) });
  xpEvents.push({ source: "STREAK_BONUS", amount: 50, createdAt: at(addDays(today, -6), 21) });

  // --- completed mission: 7-day Bagdhara starter, started 30 days ago (+ certificate)
  const bnMission = missionIds.get("7-day-bagdhara-starter")!;
  const bnStart = addDays(today, -30);
  const doneRun = await createRun(demoId, bnMission, bnStart, "COMPLETED", () => ({ status: "COMPLETED" }));
  for (let d = 0; d < 7; d++) xpEvents.push({ source: "MISSION_DAY", amount: 20, createdAt: at(addDays(bnStart, d), 20), refId: doneRun.id });
  xpEvents.push({ source: "MISSION_COMPLETE", amount: 200, createdAt: at(addDays(bnStart, 6), 21), refId: doneRun.id });

  const bnExamId = examIds.get("bagdhara-basics")!;
  const bnExam = await prisma.exam.findUniqueOrThrow({ where: { id: bnExamId }, include: { questions: true } });
  const totalMarks = bnExam.questions.reduce((s, q) => s + q.marks, 0);
  const score = totalMarks - 2;
  const pct = Math.round((score / totalMarks) * 1000) / 10;
  const examAt = at(addDays(bnStart, 6), 18);
  const attempt = await prisma.examAttempt.create({
    data: {
      examId: bnExamId,
      userId: demoId,
      status: "SUBMITTED",
      startedAt: examAt,
      expiresAt: new Date(examAt.getTime() + bnExam.durationMin * 60000),
      submittedAt: new Date(examAt.getTime() + 6 * 60000 + 40000),
      score,
      totalMarks,
      percentage: pct,
      passed: true,
      xpEarned: Math.floor(pct / 10) + 20,
    },
  });
  xpEvents.push({ source: "EXAM", amount: attempt.xpEarned, createdAt: examAt, refId: attempt.id });

  const demo = await prisma.user.findUniqueOrThrow({ where: { id: demoId } });
  const code = generateCertificateCode(seededRng(`cert:${demoId}`));
  const mission = await prisma.mission.findUniqueOrThrow({ where: { id: bnMission } });
  const learnedBn = await prisma.missionTaskItem.count({ where: { task: { missionDay: { missionId: bnMission } } } });
  const cert = await prisma.certificate.create({
    data: {
      code,
      userId: demoId,
      userMissionId: doneRun.id,
      holderName: demo.name ?? "Demo Learner",
      missionTitle: mission.titleEn,
      track: mission.track,
      stats: { items: learnedBn, accuracy: 91, daysDone: 7, daysTotal: 7, finalScore: score, finalTotal: totalMarks, difficulty: mission.difficulty },
      isPublic: true,
      views: 14,
      issuedAt: at(addDays(bnStart, 6), 21),
    },
  });
  await prisma.certificateShare.createMany({
    data: [
      { certificateId: cert.id, target: "LINKEDIN_POST", tone: "professional", createdAt: at(addDays(bnStart, 6), 22) },
      { certificateId: cert.id, target: "FACEBOOK", tone: "proud", createdAt: at(addDays(bnStart, 7), 10) },
    ],
  });

  // --- active mission: 7-day English starter on day 3 (days 1–2 done, day 3 partly done)
  const enStart = addDays(today, -2);
  const activeRun = await createRun(demoId, missionIds.get("7-day-english-starter")!, enStart, "ACTIVE", (n) => {
    if (n <= 2) return { status: "COMPLETED" };
    if (n === 3) return { status: "AVAILABLE", taskProgress: (type) => (type === "LEARN_ITEMS" ? 2 : type === "PRACTICE" ? 3 : 0) };
    return { status: "LOCKED" };
  });
  for (let d = 0; d < 2; d++) xpEvents.push({ source: "MISSION_DAY", amount: 20, createdAt: at(addDays(enStart, d), 20), refId: activeRun.id });

  // --- SRS state: BN items from the finished mission (mostly reviewing/mastered), EN items from days 1–3
  const bnTaskItems = await prisma.missionTaskItem.findMany({ where: { task: { missionDay: { missionId: bnMission } } }, select: { itemId: true } });
  const enTaskItems = await prisma.missionTaskItem.findMany({
    where: { task: { missionDay: { missionId: missionIds.get("7-day-english-starter")!, dayNumber: { lte: 3 } } } },
    select: { itemId: true, task: { select: { missionDay: { select: { dayNumber: true } } } } },
  });
  const progressRows: Prisma.UserItemProgressCreateManyInput[] = [];
  bnTaskItems.forEach(({ itemId }, i) => {
    const mastered = i % 3 === 0;
    const due = i % 5 === 1; // a few due now
    progressRows.push({
      userId: demoId,
      itemId,
      status: mastered ? "MASTERED" : "REVIEW",
      easeFactor: mastered ? 2.7 : 2.4,
      intervalDays: mastered ? 24 : 6,
      repetitions: mastered ? 5 : 3,
      dueAt: due ? new Date(now.getTime() - (i + 1) * 3600_000) : new Date(now.getTime() + ((i % 9) + 2) * 86400_000),
      correctCount: mastered ? 6 : 3,
      wrongCount: i % 4 === 0 ? 1 : 0,
      bookmarked: i === 2 || i === 7,
      lastReviewedAt: at(addDays(today, -((i % 6) + 1)), 20),
    });
  });
  const seenEn = new Set<string>();
  enTaskItems.forEach(({ itemId, task }, i) => {
    if (seenEn.has(itemId)) return;
    seenEn.add(itemId);
    const dayN = task.missionDay.dayNumber;
    if (dayN === 3 && i % 5 >= 2) return; // day 3: only 2 learned so far
    progressRows.push({
      userId: demoId,
      itemId,
      status: "LEARNING",
      easeFactor: 2.5,
      intervalDays: 1,
      repetitions: 1,
      dueAt: dayN === 1 ? new Date(now.getTime() - 2 * 3600_000) : new Date(now.getTime() + 86400_000),
      correctCount: 1,
      wrongCount: i % 3 === 0 ? 1 : 0,
      bookmarked: i === 0,
      lastReviewedAt: at(addDays(enStart, dayN - 1), 20),
    });
  });
  await prisma.userItemProgress.createMany({ data: progressRows, skipDuplicates: true });

  // --- badges
  const earned: [string, string][] = [
    ["FIRST_PRACTICE", addDays(today, -45)],
    ["STREAK_7", addDays(today, -28)],
    ["MISSION_7_BN", addDays(bnStart, 6)],
    ["MASTERED_10", addDays(today, -10)],
  ];
  await prisma.userBadge.createMany({
    data: earned.filter(([c]) => badgeIds.has(c)).map(([c, day]) => ({ userId: demoId, badgeId: badgeIds.get(c)!, earnedAt: at(day, 21) })),
    skipDuplicates: true,
  });

  await prisma.xpEvent.createMany({ data: xpEvents.map((e) => ({ userId: demoId, ...e })) });
  const xp = xpEvents.reduce((s, e) => s + e.amount, 0);
  await prisma.user.update({
    where: { id: demoId },
    data: { xp, currentStreak: 12, longestStreak: 21, lastActiveOn: dayToDate(addDays(today, -1)) },
  });
  console.log(`  demo progress: xp ${xp}, streak 12, active mission day 3, certificate ${code}`);
}

type ExamWithQuestions = Prisma.ExamGetPayload<{ include: { questions: { include: { question: { include: { options: true } } } } } }>;

/** an answer for one exam question: right, or plausibly wrong */
function answerFor(q: ExamWithQuestions["questions"][number]["question"], right: boolean): { input: AnswerInput; selectedOptionId: string | null; answerText: string | null } {
  const opts = q.options.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  if (q.type === "MATCH") {
    const left = opts.filter((o) => o.sortOrder < MATCH_RIGHT_OFFSET);
    const rightOpts = opts.filter((o) => o.sortOrder >= MATCH_RIGHT_OFFSET);
    let pairs = left.map((l) => ({ leftId: l.id, rightId: rightOpts.find((r) => r.matchKey === l.matchKey)?.id ?? "" }));
    if (!right && pairs.length >= 2) pairs = pairs.map((p, i) => (i < 2 ? { leftId: p.leftId, rightId: pairs[1 - i].rightId } : p));
    return { input: { matches: pairs }, selectedOptionId: null, answerText: `match:${JSON.stringify(pairs)}` };
  }
  const pick = right ? opts.find((o) => o.isCorrect) : opts.find((o) => !o.isCorrect);
  return { input: { selectedOptionId: pick?.id ?? null }, selectedOptionId: pick?.id ?? null, answerText: null };
}

async function createGradedAttempt(userId: string, exam: ExamWithQuestions, wrongIdx: Set<number>, startedAt: Date, minutes: number, firstPass: boolean) {
  const eqs = exam.questions.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const answers = eqs.map((eq, i) => ({ eq, ...answerFor(eq.question, !wrongIdx.has(i)) }));
  const grade = gradeExam(
    eqs.map((eq) => ({ questionId: eq.questionId, marks: eq.marks, difficulty: eq.question.difficulty, question: { type: eq.question.type, correctAnswer: eq.question.correctAnswer, options: eq.question.options } })),
    new Map(answers.map((a) => [a.eq.questionId, a.input])),
    exam.passPercent,
  );
  const xp = examXp(grade.percentage, grade.passed, firstPass && grade.passed);
  const graded = new Map(grade.perQuestion.map((p) => [p.questionId, p]));
  const attempt = await prisma.examAttempt.create({
    data: {
      examId: exam.id,
      userId,
      status: "SUBMITTED",
      startedAt,
      expiresAt: new Date(startedAt.getTime() + exam.durationMin * 60000),
      submittedAt: new Date(startedAt.getTime() + minutes * 60000),
      score: grade.score,
      totalMarks: grade.totalMarks,
      percentage: grade.percentage,
      passed: grade.passed,
      xpEarned: xp,
      answers: {
        create: answers.map((a) => ({
          questionId: a.eq.questionId,
          selectedOptionId: a.selectedOptionId,
          answerText: a.answerText,
          isCorrect: graded.get(a.eq.questionId)!.isCorrect,
          marksAwarded: graded.get(a.eq.questionId)!.marksAwarded,
        })),
      },
    },
  });
  return attempt;
}

const EXAM_INCLUDE = { questions: { include: { question: { include: { options: true } } } } } as const;

/** finished attempts with full answers, so result / review / leaderboard screens have data */
async function seedDemoExamAttempts(demoId: string) {
  const plan: { slug: string; tries: { pct: number; daysAgo: number; minutes: number }[] }[] = [
    { slug: "mixed-beginner-warmup", tries: [{ pct: 0.93, daysAgo: 8, minutes: 7 }] },
    { slug: "bagdhara-intermediate", tries: [{ pct: 0.5, daysAgo: 6, minutes: 13 }, { pct: 0.8, daysAgo: 4, minutes: 11 }] },
    { slug: "english-idioms-intermediate", tries: [{ pct: 0.86, daysAgo: 3, minutes: 9 }] },
    { slug: "english-idioms-advanced", tries: [{ pct: 0.56, daysAgo: 2, minutes: 16 }] },
    { slug: "theme-animals-nature", tries: [{ pct: 0.87, daysAgo: 1, minutes: 6 }] },
  ];
  let added = 0;
  let xp = 0;
  for (const p of plan) {
    const exam = await prisma.exam.findUnique({ where: { slug: p.slug }, include: EXAM_INCLUDE });
    if (!exam || (await prisma.examAttempt.count({ where: { userId: demoId, examId: exam.id } })) > 0) continue;
    let passedBefore = false;
    for (const [t, tr] of p.tries.entries()) {
      const n = exam.questions.length;
      const rng = seededRng(`demo-exam:${p.slug}:${t}`);
      const wrong = new Set(shuffle([...Array(n).keys()], rng).slice(0, Math.round(n * (1 - tr.pct))));
      const startedAt = at(addDays(today, -tr.daysAgo), 18 + t);
      const a = await createGradedAttempt(demoId, exam, wrong, startedAt, tr.minutes, !passedBefore);
      passedBefore ||= !!a.passed;
      await prisma.xpEvent.create({ data: { userId: demoId, source: "EXAM", amount: a.xpEarned, refId: a.id, createdAt: startedAt } });
      xp += a.xpEarned;
      added++;
    }
  }
  if (xp) await prisma.user.update({ where: { id: demoId }, data: { xp: { increment: xp } } });
  console.log(`  demo exam attempts: ${added} new (+${xp} xp)`);
}

const LEARNERS = [
  "Rahim Uddin",
  "Farhana Akter",
  "Tanvir Hasan",
  "Sadia Islam",
  "Arif Chowdhury",
  "Mitu Das",
  "Imran Hossain",
  "Priya Saha",
  "Kamal Ahmed",
  "Rupa Begum",
  "Shakil Mahmud",
  "Nabila Karim",
  // added with the bigger content set
  "Ayesha Siddika",
  "Mahmudul Hasan",
  "Jannatul Ferdous",
  "Rakib Hossain",
  "Tahmina Akter",
  "Sabbir Ahmed",
  "Fahim Rahman",
  "Sumaiya Khan",
  "Riyad Chowdhury",
  "Moumita Roy",
];

async function seedLearners(missionIds: Map<string, string>) {
  const rng = seededRng("learners");
  const users: { id: string; email: string }[] = [];
  for (const [i, name] of LEARNERS.entries()) {
    const email = `learner${i + 1}@phraseidioms.app`;
    const found = await prisma.user.findUnique({ where: { email } });
    if (found) {
      users.push({ id: found.id, email });
      continue;
    }
    const tracks: Track[] = ["ENGLISH", "BANGLA", "MIXED"];
    const user = await prisma.user.create({
      data: { email, name, emailVerified: true, onboarded: true, preferredTrack: tracks[i % 3], createdAt: at(addDays(today, -60 - i), 10) },
    });
    users.push({ id: user.id, email });
    const events: Prisma.XpEventCreateManyInput[] = [];
    for (let back = 0; back < 40; back++) {
      if (rng() < 0.45) continue;
      events.push({ userId: user.id, source: "PRACTICE", amount: 10 + Math.floor(rng() * 40), createdAt: at(addDays(today, -back), 19) });
    }
    // finished / dropped runs so mission cards show joined counts and completion rates
    const slugs = [...missionIds.keys()];
    const runSlug = slugs[i % slugs.length];
    const runStatus = i % 3 === 2 ? "FAILED" : "COMPLETED";
    const len = runSlug.startsWith("15") ? 15 : 7;
    await prisma.userMission.create({
      data: {
        userId: user.id,
        missionId: missionIds.get(runSlug)!,
        status: runStatus,
        currentDay: len,
        startedAt: at(addDays(today, -40 + (i % 12)), 9),
        completedAt: runStatus === "COMPLETED" ? at(addDays(today, -40 + (i % 12) + len - 1), 21) : null,
      },
    });
    await prisma.xpEvent.createMany({ data: events });
    const xp = events.reduce((s, e) => s + e.amount, 0);
    const streak = Math.floor(rng() * 15);
    await prisma.user.update({
      where: { id: user.id },
      data: { xp, currentStreak: streak, longestStreak: streak + Math.floor(rng() * 10), lastActiveOn: streak ? dayToDate(addDays(today, -1)) : null },
    });
  }
  return users;
}

/** score-only attempts (no answers) for every learner × exam they "took"; idempotent per learner + exam */
async function seedLearnerAttempts(users: { id: string; email: string }[], examIds: Map<string, string>) {
  const exams = await prisma.exam.findMany({ where: { id: { in: [...examIds.values()] } }, include: { questions: true } });
  const ease: Record<Difficulty, [number, number]> = { BEGINNER: [0.55, 0.45], INTERMEDIATE: [0.45, 0.52], ADVANCED: [0.35, 0.57] };
  const taken = new Set((await prisma.examAttempt.findMany({ where: { userId: { in: users.map((u) => u.id) } }, select: { userId: true, examId: true } })).map((a) => `${a.userId}:${a.examId}`));
  let created = 0;
  for (const u of users) {
    const events: Prisma.XpEventCreateManyInput[] = [];
    for (const exam of exams) {
      if (taken.has(`${u.id}:${exam.id}`)) continue;
      const rate = exam.isWeekly ? 80 : 65;
      if (hashString(`${u.email}:${exam.slug}`) % 100 >= rate) continue;
      const rng = seededRng(`${u.email}:${exam.slug}`);
      const totalMarks = exam.questions.reduce((s, q) => s + q.marks, 0);
      const [lo, spread] = ease[exam.difficulty];
      const score = Math.max(1, Math.min(totalMarks, Math.round(totalMarks * (lo + rng() * spread))));
      const pct = Math.round((score / totalMarks) * 1000) / 10;
      const passed = pct >= exam.passPercent;
      const startedAt = at(addDays(today, -(exam.isWeekly ? Math.floor(rng() * 4) : Math.floor(rng() * 20) + 1)), 9 + Math.floor(rng() * 12));
      const xpEarned = examXp(pct, passed, passed);
      const a = await prisma.examAttempt.create({
        data: {
          examId: exam.id,
          userId: u.id,
          status: "SUBMITTED",
          startedAt,
          expiresAt: new Date(startedAt.getTime() + exam.durationMin * 60000),
          submittedAt: new Date(startedAt.getTime() + Math.round(exam.durationMin * (0.35 + rng() * 0.6) * 60000)),
          score,
          totalMarks,
          percentage: pct,
          passed,
          xpEarned,
        },
      });
      events.push({ userId: u.id, source: "EXAM", amount: xpEarned, refId: a.id, createdAt: startedAt });
      created++;
    }
    if (events.length) {
      await prisma.xpEvent.createMany({ data: events });
      await prisma.user.update({ where: { id: u.id }, data: { xp: { increment: events.reduce((s, e) => s + (e.amount as number), 0) } } });
    }
  }
  console.log(`  learners: ${users.length}, exam attempts: ${created} new`);
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

async function report() {
  const items = await prisma.item.groupBy({ by: ["lang"], where: { status: "PUBLISHED", slug: { in: [...seedBySlug.keys()] } }, _count: true });
  const cats = await prisma.category.count({ where: { slug: { in: categories.map((c) => c.slug) } } });
  const types = await prisma.question.groupBy({ by: ["type"], where: { status: "PUBLISHED" }, _count: true, orderBy: { type: "asc" } });
  const pairs = (await prisma.itemEquivalent.count()) / 2;
  console.log(`  items: ${items.map((i) => `${i.lang} ${i._count}`).join(" · ")} · categories ${cats} · equivalent pairs ${pairs}`);
  console.log(`  published questions: ${types.reduce((s, t) => s + t._count, 0)} (${types.map((t) => `${t.type} ${t._count}`).join(", ")})`);
  const exams = await prisma.exam.findMany({ where: { status: "PUBLISHED", slug: { in: ["english-idioms-basics", "bagdhara-basics", "en-bn-bridge-test", ...pickSpecs.map((s) => s.slug)] } }, include: { questions: true }, orderBy: { createdAt: "asc" } });
  console.log(`  exams: ${exams.length}`);
  for (const e of exams)
    console.log(`    ${e.slug.padEnd(28)} ${e.track.padEnd(7)} ${e.difficulty.padEnd(12)} ${String(e.questions.length).padStart(2)} q · ${String(e.durationMin).padStart(2)} min · pass ${e.passPercent}% · ${e.maxAttempts ?? "∞"} tries${e.isWeekly ? " · weekly" : ""}`);
  const missions = await prisma.mission.findMany({ where: { status: "PUBLISHED", slug: { not: { startsWith: "t-" } } }, include: { days: true }, orderBy: { createdAt: "asc" } });
  console.log(`  missions: ${missions.length} (${missions.map((m) => `${m.slug} ${m.days.length}d`).join(", ")})`);
}

async function main() {
  const t0 = Date.now();
  console.log(`Seeding (today in ${TZ}: ${today})`);
  const catIds = await seedCategories();
  const catNames = new Map(categories.map((c) => [c.slug, `${c.nameEn}|${c.nameBn}`]));
  const catSlugById = new Map([...catIds.entries()].map(([slug, id]) => [id, slug]));
  const itemIds = await seedItems(catIds);
  await prisma.category.deleteMany({ where: { slug: { in: LEGACY_CATEGORY_SLUGS }, items: { none: {} } } });
  console.log(`  items: ${allEnglish.length} EN + ${allBangla.length} BN, ${allEquivalents.length} equivalent pairs`);
  const bank = await seedQuestions(catSlugById);
  const examIds = await seedExams(bank);
  const badgeIds = await seedBadges();
  const missionIds = await seedMissions(itemIds, examIds, badgeIds, catNames);
  console.log(`  exams: ${examIds.size}, missions: ${missionIds.size}, badges: ${badgeIds.size}`);

  const demo = await upsertUser("demo@phraseidioms.app", "Nusrat Jahan", "demo12345", {
    preferredTrack: "MIXED",
    level: "INTERMEDIATE",
    uiLang: "BN",
    dailyGoal: 10,
    practiceLevel: "MEDIUM",
    createdAt: at(addDays(today, -50), 10),
  });
  await upsertUser("admin@phraseidioms.app", "Admin", "admin12345", { role: "ADMIN", uiLang: "EN", preferredTrack: "ENGLISH" });
  await seedDemoProgress(demo.id, missionIds, examIds, badgeIds);
  await seedDemoExamAttempts(demo.id);
  const learners = await seedLearners(missionIds);
  await seedLearnerAttempts(learners, examIds);
  await report();
  console.log(`Accounts: demo@phraseidioms.app / demo12345 · admin@phraseidioms.app / admin12345 (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
