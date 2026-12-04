/** TanStack Query hooks over `api`. Query keys are grouped so mutations can invalidate whole areas. */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "./index";
import type * as T from "./types";

export const qk = {
  me: ["me"] as const,
  home: ["home"] as const,
  categories: (track?: T.Track) => ["categories", track ?? null] as const,
  items: (q: T.ItemListQuery) => ["items", q] as const,
  item: (slug: string) => ["item", slug] as const,
  exams: (q: object) => ["exams", q] as const,
  exam: (slug: string) => ["exam", slug] as const,
  attempt: (id: string) => ["attempt", id] as const,
  examBoard: (id: string) => ["leaderboard", "exam", id] as const,
  xpBoard: (period: "week" | "all") => ["leaderboard", "xp", period] as const,
  missions: (q: object) => ["missions", q] as const,
  mission: (slug: string) => ["mission", slug] as const,
  activeMissions: ["userMissions", "active"] as const,
  userMission: (id: string) => ["userMissions", id] as const,
  missionToday: (id: string) => ["userMissions", id, "today"] as const,
  progress: ["progress"] as const,
  badges: ["badges"] as const,
  certificates: ["certificates"] as const,
  certificate: (id: string) => ["certificates", id] as const,
  /** filled by the session screen when it finishes (no GET endpoint for a summary) */
  practiceSummary: (id: string) => ["practiceSummary", id] as const,
  shareLinks: (id: string, tone?: T.ShareTone) => ["certificates", id, "share", tone ?? "professional"] as const,
};

/** After anything that changes XP / goal / streak / missions. */
export function invalidateLearning(qc: QueryClient) {
  for (const k of [qk.home, qk.me, qk.progress, qk.badges, ["userMissions"], ["missions"], ["items"], ["item"], ["exams"], ["exam"], qk.certificates])
    qc.invalidateQueries({ queryKey: k });
}

// ---- me / home ---------------------------------------------------------------------------------
export const useMe = (enabled = true) => useQuery({ queryKey: qk.me, queryFn: () => api.getMe(), enabled });
export const useHome = () => useQuery({ queryKey: qk.home, queryFn: () => api.getHome() });
export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: T.UpdateMeBody) => api.updateMe(b),
    onSuccess: (me) => {
      qc.setQueryData(qk.me, me);
      qc.invalidateQueries({ queryKey: qk.home });
    },
  });
}

// ---- library -----------------------------------------------------------------------------------
export const useCategories = (track?: T.Track) => useQuery({ queryKey: qk.categories(track), queryFn: () => api.getCategories({ track }) });
export const useItems = (q: T.ItemListQuery, enabled = true) => useQuery({ queryKey: qk.items(q), queryFn: () => api.getItems(q), enabled });
/** cursor-paginated item list (`{ items, nextCursor }`) */
export const useItemPages = (q: T.ItemListQuery, enabled = true) =>
  useInfiniteQuery({
    queryKey: ["items", "pages", q],
    queryFn: ({ pageParam }) => api.getItems({ ...q, cursor: pageParam ?? undefined }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    enabled,
  });
export const useItem = (slug: string) => useQuery({ queryKey: qk.item(slug), queryFn: () => api.getItem(slug), enabled: !!slug });
export function useBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; bookmarked?: boolean }) => api.bookmarkItem(v.id, { bookmarked: v.bookmarked }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["items"] });
      qc.invalidateQueries({ queryKey: ["item"] });
    },
  });
}
export function useMarkLearned() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string } & T.LearnedBody) => api.markLearned(v.id, { learned: v.learned, userMissionTaskId: v.userMissionTaskId }),
    onSuccess: () => invalidateLearning(qc),
  });
}

// ---- practice ----------------------------------------------------------------------------------
export const useStartPractice = () => useMutation({ mutationFn: (b: T.StartPracticeBody) => api.startPractice(b) });
export const useAnswerPractice = () =>
  useMutation({ mutationFn: (v: { sessionId: string; body: T.AnswerPracticeBody }) => api.answerPractice(v.sessionId, v.body) });
export function useFinishPractice() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (sessionId: string) => api.finishPractice(sessionId), onSuccess: () => invalidateLearning(qc) });
}

// ---- exams -------------------------------------------------------------------------------------
export const useExams = (q: { track?: T.Track; difficulty?: T.Difficulty } = {}) => useQuery({ queryKey: qk.exams(q), queryFn: () => api.getExams(q) });
export const useExam = (slug: string) => useQuery({ queryKey: qk.exam(slug), queryFn: () => api.getExam(slug), enabled: !!slug });
export const useAttempt = (id: string) => useQuery({ queryKey: qk.attempt(id), queryFn: () => api.getExamAttempt(id), enabled: !!id });
export function useStartAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (examId: string) => api.startExamAttempt(examId),
    onSuccess: (a) => qc.setQueryData(qk.attempt(a.id), a),
  });
}
export const useSaveAnswers = () =>
  useMutation({ mutationFn: (v: { attemptId: string; answers: T.ExamAnswerInput[] }) => api.saveExamAnswers(v.attemptId, { answers: v.answers }) });
export function useSubmitAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (attemptId: string) => api.submitExamAttempt(attemptId),
    onSuccess: (a) => {
      qc.setQueryData(qk.attempt(a.id), a);
      invalidateLearning(qc);
      qc.invalidateQueries({ queryKey: ["leaderboard"] });
    },
  });
}
export const useExamBoard = (examId: string) =>
  useQuery({ queryKey: qk.examBoard(examId), queryFn: () => api.getExamLeaderboard(examId, { limit: 20 }), enabled: !!examId });
export const useXpBoard = (period: "week" | "all") => useQuery({ queryKey: qk.xpBoard(period), queryFn: () => api.getXpLeaderboard({ period, limit: 20 }) });

// ---- missions ----------------------------------------------------------------------------------
export const useMissions = (q: { track?: T.Track; duration?: number } = {}) => useQuery({ queryKey: qk.missions(q), queryFn: () => api.getMissions(q) });
export const useMission = (slug: string) => useQuery({ queryKey: qk.mission(slug), queryFn: () => api.getMission(slug), enabled: !!slug });
export const useActiveMissions = () => useQuery({ queryKey: qk.activeMissions, queryFn: () => api.getActiveMissions() });
export const useUserMission = (id: string) => useQuery({ queryKey: qk.userMission(id), queryFn: () => api.getUserMission(id), enabled: !!id });
export const useMissionToday = (id: string) => useQuery({ queryKey: qk.missionToday(id), queryFn: () => api.getMissionToday(id), enabled: !!id });
export function useJoinMission() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (missionId: string) => api.joinMission(missionId), onSuccess: () => invalidateLearning(qc) });
}

export function useLeaveMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; restart?: boolean }) => (v.restart ? api.restartMission(v.id) : api.abandonMission(v.id)),
    onSuccess: () => invalidateLearning(qc),
  });
}

// ---- progress / certificates -------------------------------------------------------------------
export const useProgress = () => useQuery({ queryKey: qk.progress, queryFn: () => api.getProgress() });
export const useBadges = () => useQuery({ queryKey: qk.badges, queryFn: () => api.getBadges() });
export const useCertificates = () => useQuery({ queryKey: qk.certificates, queryFn: () => api.getCertificates() });
export const useCertificate = (id: string) => useQuery({ queryKey: qk.certificate(id), queryFn: () => api.getCertificate(id), enabled: !!id });
export const useShareLinks = (id: string, tone?: T.ShareTone) =>
  useQuery({ queryKey: qk.shareLinks(id, tone), queryFn: () => api.getShareLinks(id, tone), enabled: !!id, placeholderData: (p) => p });
export const useLogShare = () => useMutation({ mutationFn: (v: { id: string; body: T.LogShareBody }) => api.logShare(v.id, v.body) });
export function useUpdateCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; body: T.UpdateCertificateBody }) => api.updateCertificate(v.id, v.body),
    onSuccess: (c) => qc.setQueryData(qk.certificate(c.id), c),
  });
}
