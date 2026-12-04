import type * as T from "./types";

/** One function per endpoint (docs/PLAN.md §7). Implemented by mock.ts and http.ts. */
export interface Api {
  // Auth (Better Auth, /api/auth/*)
  signUp(body: T.SignUpBody): Promise<T.AuthResult>;
  signIn(body: T.SignInBody): Promise<T.AuthResult>;
  signOut(): Promise<void>;
  getSession(): Promise<T.AuthResult | null>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;

  // Me
  getMe(): Promise<T.MeResponse>;
  updateMe(body: T.UpdateMeBody): Promise<T.MeResponse>;
  /** DELETE /me — removes the account (the bearer token dies with it). */
  deleteMe(): Promise<void>;
  registerPushToken(body: T.PushTokenBody): Promise<T.OkResponse>;

  // Home
  getHome(): Promise<T.HomeResponse>;

  // Library
  getCategories(q?: { track?: T.Track }): Promise<T.CategoriesResponse>;
  getItems(q?: T.ItemListQuery): Promise<T.ItemListResponse>;
  getItem(slug: string): Promise<T.ItemDetail>;
  bookmarkItem(id: string, body?: T.BookmarkBody): Promise<T.BookmarkResponse>;
  markLearned(id: string, body?: T.LearnedBody): Promise<T.LearnedResponse>;

  // Practice
  startPractice(body: T.StartPracticeBody): Promise<T.PracticeSessionResponse>;
  answerPractice(sessionId: string, body: T.AnswerPracticeBody): Promise<T.AnswerPracticeResponse>;
  finishPractice(sessionId: string): Promise<T.PracticeSummary>;

  // Exams
  getExams(q?: { track?: T.Track; difficulty?: T.Difficulty }): Promise<T.ExamListResponse>;
  getExam(slug: string): Promise<T.ExamDetail>;
  startExamAttempt(examId: string): Promise<T.ExamAttemptResponse>;
  saveExamAnswers(attemptId: string, body: T.SaveExamAnswersBody): Promise<T.SaveExamAnswersResponse>;
  submitExamAttempt(attemptId: string): Promise<T.ExamAttemptResponse>;
  getExamAttempt(attemptId: string): Promise<T.ExamAttemptResponse>;
  getExamLeaderboard(examId: string, q?: { limit?: number }): Promise<T.LeaderboardResponse>;
  getXpLeaderboard(q?: { period?: "week" | "all"; limit?: number }): Promise<T.LeaderboardResponse>;

  // Missions
  getMissions(q?: { track?: T.Track; duration?: number }): Promise<T.MissionListResponse>;
  getMission(slug: string): Promise<T.MissionDetail>;
  joinMission(missionId: string): Promise<T.JoinMissionResponse>;
  getActiveMissions(): Promise<T.ActiveMissionsResponse>;
  getUserMission(id: string): Promise<T.UserMissionSummary>;
  getMissionToday(userMissionId: string): Promise<T.MissionTodayResponse>;
  abandonMission(userMissionId: string): Promise<T.UserMissionSummary>;
  restartMission(userMissionId: string): Promise<T.UserMissionSummary>;

  // Progress
  getProgress(): Promise<T.ProgressResponse>;
  getBadges(): Promise<T.BadgesResponse>;

  // Certificates
  getCertificates(): Promise<T.CertificateListResponse>;
  getCertificate(id: string): Promise<T.CertificateResponse>;
  getShareLinks(id: string, tone?: T.ShareTone): Promise<T.ShareLinksResponse>;
  logShare(id: string, body: T.LogShareBody): Promise<{ id: string; shareCount: number }>;
  updateCertificate(id: string, body: T.UpdateCertificateBody): Promise<T.CertificateResponse>;
}
