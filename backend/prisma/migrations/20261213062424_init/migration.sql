-- CreateEnum
CREATE TYPE "Role" AS ENUM ('HOUSEHOLD', 'WORKER', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "Lang" AS ENUM ('bn', 'en');

-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('LOGIN', 'CONTRACT_ACCEPT');

-- CreateEnum
CREATE TYPE "WorkerStatus" AS ENUM ('DRAFT', 'PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "Badge" AS ENUM ('bronze', 'silver', 'gold');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('female', 'male');

-- CreateEnum
CREATE TYPE "OnboardingChannel" AS ENUM ('app', 'phone_call', 'assisted_centre');

-- CreateEnum
CREATE TYPE "PayoutChannel" AS ENUM ('bkash', 'nagad', 'dbbl');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('auto_approved', 'needs_review', 'blocked_review', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('open', 'contracted', 'cancelled');

-- CreateEnum
CREATE TYPE "ContractStatus" AS ENUM ('draft', 'signed', 'active', 'ended', 'replaced', 'cancelled');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('pending', 'active', 'expired', 'cancelled');

-- CreateEnum
CREATE TYPE "PaymentKind" AS ENUM ('subscription', 'salary');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('bkash', 'nagad', 'card', 'cash');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('initiated', 'succeeded', 'failed');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('pending', 'paid');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('open', 'handled');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('published', 'flagged', 'removed');

-- CreateEnum
CREATE TYPE "FinanceKind" AS ENUM ('advance', 'loan');

-- CreateEnum
CREATE TYPE "FinanceStatus" AS ENUM ('pending', 'approved', 'rejected', 'repaid');

-- CreateEnum
CREATE TYPE "CaseStatus" AS ENUM ('open', 'in_progress', 'resolved');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "role" "Role",
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "language" "Lang" NOT NULL DEFAULT 'bn',
    "displayName" TEXT,
    "consentVersion" TEXT,
    "consentAt" TIMESTAMP(3),
    "totpSecretEnc" TEXT,
    "totpLastStep" INTEGER,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mfaVerifiedAt" TIMESTAMP(3),
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpChallenge" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "contextId" TEXT,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OtpChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Consent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "language" "Lang" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Consent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Household" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nameBn" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,
    "addressEnc" TEXT,
    "addressVerifiedAt" TIMESTAMP(3),
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Household_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Worker" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nameBn" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "age" INTEGER NOT NULL,
    "areaId" TEXT NOT NULL,
    "plateNo" SERIAL NOT NULL,
    "services" TEXT[],
    "languages" TEXT[],
    "yearsExperience" INTEGER NOT NULL,
    "preferredStart" TEXT NOT NULL DEFAULT '08:00',
    "preferredEnd" TEXT NOT NULL DEFAULT '17:00',
    "expectedWage" INTEGER NOT NULL,
    "availableFrom" DATE NOT NULL,
    "visibleFields" TEXT[],
    "badge" "Badge",
    "tier" INTEGER NOT NULL DEFAULT 1,
    "trustScore" INTEGER NOT NULL DEFAULT 0,
    "trustScorePrev" INTEGER,
    "status" "WorkerStatus" NOT NULL DEFAULT 'DRAFT',
    "onboardingChannel" "OnboardingChannel" NOT NULL DEFAULT 'app',
    "voiceOnboarded" BOOLEAN NOT NULL DEFAULT false,
    "emergencyContactEnc" TEXT,
    "payoutChannel" "PayoutChannel",
    "payoutAccountEnc" TEXT,
    "walletBalance" INTEGER NOT NULL DEFAULT 0,
    "savingsBalance" INTEGER NOT NULL DEFAULT 0,
    "childrenInSchool" INTEGER NOT NULL DEFAULT 0,
    "isMother" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Worker_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationCase" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "status" "VerificationStatus" NOT NULL,
    "nidHash" TEXT,
    "nidEnc" TEXT,
    "dobEnc" TEXT,
    "parentNameEnc" TEXT,
    "ocr" JSONB NOT NULL,
    "faceMatch" DOUBLE PRECISION NOT NULL,
    "liveness" BOOLEAN NOT NULL,
    "tamper" TEXT NOT NULL,
    "registry" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "duplicate" TEXT NOT NULL,
    "duplicateOfWorkerId" TEXT,
    "flags" JSONB NOT NULL,
    "imageSha256" TEXT[],
    "policeClearanceAt" TIMESTAMP(3),
    "localReferenceAt" TIMESTAMP(3),
    "localReferenceEnc" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "decidedById" TEXT,
    "decisionNote" TEXT,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "VerificationCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "services" TEXT[],
    "schedule" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,
    "flat" TEXT NOT NULL,
    "tasks" TEXT[],
    "hoursPerDay" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "specialNeeds" TEXT,
    "language" TEXT NOT NULL,
    "genderPreference" TEXT NOT NULL,
    "fairLow" INTEGER NOT NULL,
    "fairMid" INTEGER NOT NULL,
    "fairHigh" INTEGER NOT NULL,
    "floor" INTEGER NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'open',
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "wage" INTEGER NOT NULL,
    "floor" INTEGER NOT NULL,
    "rangeLow" INTEGER NOT NULL,
    "rangeHigh" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "duties" JSONB NOT NULL,
    "leave" JSONB NOT NULL,
    "notice" JSONB NOT NULL,
    "trialDay" BOOLEAN NOT NULL DEFAULT true,
    "replacementGuarantee" BOOLEAN NOT NULL DEFAULT true,
    "status" "ContractStatus" NOT NULL DEFAULT 'draft',
    "householdAcceptedAt" TIMESTAMP(3),
    "workerAcceptedAt" TIMESTAMP(3),
    "activatedAt" TIMESTAMP(3),
    "startDate" DATE,
    "endedAt" TIMESTAMP(3),
    "endReason" TEXT,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "contractId" TEXT,
    "pricePerQuarter" INTEGER NOT NULL,
    "welfareShare" INTEGER NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'pending',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "contractId" TEXT,
    "subscriptionId" TEXT,
    "kind" "PaymentKind" NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BDT',
    "status" "PaymentStatus" NOT NULL DEFAULT 'initiated',
    "provider" TEXT NOT NULL,
    "providerRef" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "period" TEXT,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payout" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "paymentId" TEXT,
    "amount" INTEGER NOT NULL,
    "channel" "PayoutChannel" NOT NULL,
    "status" "PayoutStatus" NOT NULL,
    "paidAt" TIMESTAMP(3),
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payslip" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "gross" INTEGER NOT NULL,
    "deductions" INTEGER NOT NULL DEFAULT 0,
    "net" INTEGER NOT NULL,
    "confirmedDays" INTEGER NOT NULL,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payslip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shift" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "start" TEXT NOT NULL,
    "end" TEXT NOT NULL,
    "checkInAt" TIMESTAMP(3),
    "checkInMethod" TEXT,
    "checkInLat" DOUBLE PRECISION,
    "checkInLng" DOUBLE PRECISION,
    "checkOutAt" TIMESTAMP(3),
    "checkOutMethod" TEXT,
    "checkOutLat" DOUBLE PRECISION,
    "checkOutLng" DOUBLE PRECISION,
    "codeAttempts" INTEGER NOT NULL DEFAULT 0,
    "confirmationChannel" TEXT,
    "confirmationResult" TEXT,
    "confirmationAt" TIMESTAMP(3),
    "voiceNote" TEXT,
    "welfarePaid" BOOLEAN,
    "welfareSafe" BOOLEAN,
    "overtimeAlertAt" TIMESTAMP(3),
    "householdRating" INTEGER,
    "ratedAt" TIMESTAMP(3),
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Shift_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotlineCall" (
    "id" TEXT NOT NULL,
    "workerId" TEXT,
    "callerPhoneMasked" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "scenario" TEXT,
    "keys" TEXT[],
    "key" TEXT NOT NULL,
    "transcript" TEXT,
    "sentiment" TEXT,
    "distress" TEXT,
    "topics" TEXT[],
    "handoff" BOOLEAN NOT NULL,
    "welfarePaid" BOOLEAN,
    "welfareSafe" BOOLEAN,
    "outcome" JSONB NOT NULL,
    "shiftId" TEXT,
    "caseId" TEXT,
    "providerCallId" TEXT,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HotlineCall_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SosAlert" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "shiftId" TEXT,
    "areaId" TEXT,
    "status" "AlertStatus" NOT NULL DEFAULT 'open',
    "assignedToId" TEXT,
    "handledAt" TIMESTAMP(3),
    "emergencyContactNotifiedAt" TIMESTAMP(3),
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SosAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyAlert" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "shiftId" TEXT,
    "workerId" TEXT,
    "detail" JSONB NOT NULL,
    "severity" TEXT NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'open',
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "contractId" TEXT,
    "householdId" TEXT,
    "authorBn" TEXT NOT NULL,
    "authorEn" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "textBn" TEXT NOT NULL,
    "textEn" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'published',
    "flagReason" JSONB,
    "appealedAt" TIMESTAMP(3),
    "appealText" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HouseholdRating" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "safe" BOOLEAN NOT NULL,
    "respectful" BOOLEAN NOT NULL,
    "paysOnTime" BOOLEAN NOT NULL,
    "rating" INTEGER NOT NULL,
    "month" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HouseholdRating_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LessonAttempt" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LessonAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificate" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "lessonId" TEXT,
    "titleBn" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceRequest" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "kind" "FinanceKind" NOT NULL,
    "amount" INTEGER NOT NULL,
    "consentToDeduct" BOOLEAN NOT NULL,
    "status" "FinanceStatus" NOT NULL DEFAULT 'pending',
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "note" TEXT,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinanceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BenefitGrant" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BenefitGrant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportCase" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "openedById" TEXT,
    "workerId" TEXT,
    "householdId" TEXT,
    "type" TEXT NOT NULL,
    "descriptionEnc" TEXT,
    "ownerBn" TEXT NOT NULL,
    "ownerEn" TEXT NOT NULL,
    "status" "CaseStatus" NOT NULL DEFAULT 'open',
    "priority" TEXT NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,
    "source" TEXT NOT NULL,
    "ivrScenario" TEXT,
    "legalAidReferred" BOOLEAN NOT NULL DEFAULT false,
    "synthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "SupportCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CallbackRequest" (
    "id" TEXT NOT NULL,
    "phoneEnc" TEXT NOT NULL,
    "phoneMasked" TEXT NOT NULL,
    "preferredTime" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CallbackRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actorRole" "Role",
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Counter" (
    "key" TEXT NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "Counter_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "OtpChallenge_phone_purpose_createdAt_idx" ON "OtpChallenge"("phone", "purpose", "createdAt");

-- CreateIndex
CREATE INDEX "Consent_userId_idx" ON "Consent"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Household_userId_key" ON "Household"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Worker_userId_key" ON "Worker"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Worker_plateNo_key" ON "Worker"("plateNo");

-- CreateIndex
CREATE INDEX "Worker_status_areaId_idx" ON "Worker"("status", "areaId");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationCase_code_key" ON "VerificationCase"("code");

-- CreateIndex
CREATE INDEX "VerificationCase_status_idx" ON "VerificationCase"("status");

-- CreateIndex
CREATE INDEX "VerificationCase_nidHash_idx" ON "VerificationCase"("nidHash");

-- CreateIndex
CREATE INDEX "VerificationCase_workerId_submittedAt_idx" ON "VerificationCase"("workerId", "submittedAt");

-- CreateIndex
CREATE INDEX "Booking_householdId_createdAt_idx" ON "Booking"("householdId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Contract_code_key" ON "Contract"("code");

-- CreateIndex
CREATE INDEX "Contract_workerId_status_idx" ON "Contract"("workerId", "status");

-- CreateIndex
CREATE INDEX "Contract_householdId_status_idx" ON "Contract"("householdId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Contract_bookingId_workerId_key" ON "Contract"("bookingId", "workerId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_contractId_key" ON "Subscription"("contractId");

-- CreateIndex
CREATE INDEX "Subscription_householdId_status_idx" ON "Subscription"("householdId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_providerRef_key" ON "Payment"("providerRef");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_idempotencyKey_key" ON "Payment"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "Payout_paymentId_key" ON "Payout"("paymentId");

-- CreateIndex
CREATE INDEX "Payout_workerId_createdAt_idx" ON "Payout"("workerId", "createdAt");

-- CreateIndex
CREATE INDEX "Payslip_workerId_month_idx" ON "Payslip"("workerId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "Payslip_contractId_month_key" ON "Payslip"("contractId", "month");

-- CreateIndex
CREATE INDEX "Shift_workerId_date_idx" ON "Shift"("workerId", "date");

-- CreateIndex
CREATE INDEX "Shift_date_idx" ON "Shift"("date");

-- CreateIndex
CREATE UNIQUE INDEX "Shift_contractId_date_key" ON "Shift"("contractId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "HotlineCall_providerCallId_key" ON "HotlineCall"("providerCallId");

-- CreateIndex
CREATE INDEX "HotlineCall_createdAt_idx" ON "HotlineCall"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SosAlert_code_key" ON "SosAlert"("code");

-- CreateIndex
CREATE INDEX "SosAlert_status_createdAt_idx" ON "SosAlert"("status", "createdAt");

-- CreateIndex
CREATE INDEX "SafetyAlert_status_createdAt_idx" ON "SafetyAlert"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SafetyAlert_kind_shiftId_key" ON "SafetyAlert"("kind", "shiftId");

-- CreateIndex
CREATE INDEX "Review_workerId_date_idx" ON "Review"("workerId", "date");

-- CreateIndex
CREATE INDEX "Review_status_idx" ON "Review"("status");

-- CreateIndex
CREATE UNIQUE INDEX "HouseholdRating_contractId_month_key" ON "HouseholdRating"("contractId", "month");

-- CreateIndex
CREATE INDEX "LessonAttempt_workerId_lessonId_idx" ON "LessonAttempt"("workerId", "lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_workerId_lessonId_key" ON "Certificate"("workerId", "lessonId");

-- CreateIndex
CREATE INDEX "FinanceRequest_workerId_createdAt_idx" ON "FinanceRequest"("workerId", "createdAt");

-- CreateIndex
CREATE INDEX "FinanceRequest_status_idx" ON "FinanceRequest"("status");

-- CreateIndex
CREATE INDEX "BenefitGrant_kind_createdAt_idx" ON "BenefitGrant"("kind", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupportCase_code_key" ON "SupportCase"("code");

-- CreateIndex
CREATE INDEX "SupportCase_openedById_createdAt_idx" ON "SupportCase"("openedById", "createdAt");

-- CreateIndex
CREATE INDEX "SupportCase_status_idx" ON "SupportCase"("status");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consent" ADD CONSTRAINT "Consent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Household" ADD CONSTRAINT "Household_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Worker" ADD CONSTRAINT "Worker_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationCase" ADD CONSTRAINT "VerificationCase_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payout" ADD CONSTRAINT "Payout_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payout" ADD CONSTRAINT "Payout_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payslip" ADD CONSTRAINT "Payslip_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payslip" ADD CONSTRAINT "Payslip_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shift" ADD CONSTRAINT "Shift_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shift" ADD CONSTRAINT "Shift_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotlineCall" ADD CONSTRAINT "HotlineCall_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SosAlert" ADD CONSTRAINT "SosAlert_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HouseholdRating" ADD CONSTRAINT "HouseholdRating_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HouseholdRating" ADD CONSTRAINT "HouseholdRating_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonAttempt" ADD CONSTRAINT "LessonAttempt_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceRequest" ADD CONSTRAINT "FinanceRequest_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BenefitGrant" ADD CONSTRAINT "BenefitGrant_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "Worker"("id") ON DELETE CASCADE ON UPDATE CASCADE;
