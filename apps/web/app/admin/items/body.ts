import type { AdminItem, AdminItemBody } from "@phrase/shared/api";

/** Full update body from a loaded item (the save hook takes a full body). */
export const itemToBody = (i: AdminItem, patch: Partial<AdminItemBody> = {}): AdminItemBody => ({
  slug: i.slug, type: i.type, lang: i.lang, text: i.text, pronunciation: i.pronunciation, meaningEn: i.meaningEn, meaningBn: i.meaningBn,
  explanation: i.explanation, origin: i.origin, difficulty: i.difficulty, audioUrl: i.audioUrl, categoryId: i.categoryId, status: i.status,
  examples: i.examples.map((e) => ({ sentence: e.sentence, translation: e.translation ?? undefined })), equivalentIds: i.equivalents.map((e) => e.id),
  ...patch,
});
