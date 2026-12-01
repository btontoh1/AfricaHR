-- CreateEnum
CREATE TYPE "PerformanceReviewCycleType" AS ENUM ('STANDARD', 'PROBATION');

-- AlterTable
ALTER TABLE "performance_review_cycles" ADD COLUMN     "type" "PerformanceReviewCycleType" NOT NULL DEFAULT 'STANDARD';

-- AlterTable
ALTER TABLE "performance_reviews" ADD COLUMN     "development_plan" TEXT,
ADD COLUMN     "employee_responded_at" TIMESTAMP(3),
ADD COLUMN     "employee_response" TEXT,
ADD COLUMN     "training_needs" TEXT;
