-- CreateEnum
CREATE TYPE "GlJournalEntryStatus" AS ENUM ('PENDING', 'APPROVED');

-- AlterTable
ALTER TABLE "gl_journal_entries" ADD COLUMN     "status" "GlJournalEntryStatus" NOT NULL DEFAULT 'APPROVED';
