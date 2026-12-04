-- AlterTable
ALTER TABLE "Exam" ADD COLUMN     "isWeekly" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "notifyExam" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "notifyMission" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifyStreak" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "reminderEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "reminderTime" TEXT NOT NULL DEFAULT '20:00';
