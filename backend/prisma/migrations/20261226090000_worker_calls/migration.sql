-- CreateEnum
CREATE TYPE "WorkerCallStatus" AS ENUM ('queued', 'calling', 'available', 'unavailable', 'no_answer', 'failed', 'skipped');

-- AlterTable
ALTER TABLE "Worker" ADD COLUMN     "callsAllowedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "WorkerCall" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "status" "WorkerCallStatus" NOT NULL DEFAULT 'queued',
    "provider" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "providerRef" TEXT,
    "hookTokenHash" TEXT NOT NULL,
    "pressedKey" TEXT,
    "durationSec" INTEGER,
    "askedAt" TIMESTAMP(3) NOT NULL,
    "checkedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkerCall_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WorkerCall_requestId_key" ON "WorkerCall"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkerCall_hookTokenHash_key" ON "WorkerCall"("hookTokenHash");

-- CreateIndex
CREATE INDEX "WorkerCall_workerId_askedAt_idx" ON "WorkerCall"("workerId", "askedAt");

-- CreateIndex
CREATE INDEX "WorkerCall_status_askedAt_idx" ON "WorkerCall"("status", "askedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WorkerCall_bookingId_workerId_key" ON "WorkerCall"("bookingId", "workerId");

-- AddForeignKey
ALTER TABLE "WorkerCall" ADD CONSTRAINT "WorkerCall_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkerCall" ADD CONSTRAINT "WorkerCall_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The labelled demo helpers take demo calls. Real helpers choose for themselves.
UPDATE "Worker" SET "callsAllowedAt" = "createdAt" WHERE "synthetic";
