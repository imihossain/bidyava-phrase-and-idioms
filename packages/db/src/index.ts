import { PrismaClient } from "@prisma/client";

// One client per process; reused across Next.js hot reloads in dev.
const g = globalThis as unknown as { __prisma?: PrismaClient };
export const prisma =
  g.__prisma ??
  new PrismaClient({
    log: process.env.PRISMA_LOG ? ["query", "warn", "error"] : ["warn", "error"],
    // Interactive transactions (practice answer, exam submit, mission progress) touch many tables.
    // Prisma's default 5 s timeout closed them under load ("Transaction not found" → HTTP 500).
    transactionOptions: { maxWait: 10_000, timeout: 20_000 },
  });
if (process.env.NODE_ENV !== "production") g.__prisma = prisma;

export * from "@prisma/client";
