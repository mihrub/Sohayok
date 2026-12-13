-- AlterTable
ALTER TABLE "SosAlert" ADD COLUMN     "lat" DOUBLE PRECISION,
ADD COLUMN     "lng" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "SupportCase" ADD COLUMN     "anonymous" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "contractId" TEXT;

-- AlterTable
ALTER TABLE "VerificationCase" ADD COLUMN     "provider" TEXT NOT NULL DEFAULT 'simulated';

-- AlterTable
ALTER TABLE "Worker" ADD COLUMN     "previousWage" INTEGER;
