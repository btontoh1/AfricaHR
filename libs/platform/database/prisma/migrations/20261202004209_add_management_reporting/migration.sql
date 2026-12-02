-- CreateEnum
CREATE TYPE "DecisionStatus" AS ENUM ('OPEN', 'DONE');

-- CreateEnum
CREATE TYPE "CorrespondenceDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "CorrespondenceStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateTable
CREATE TABLE "meeting_minutes" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "meeting_date" TIMESTAMP(3) NOT NULL,
    "attendees" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "meeting_minutes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "decisions" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "meeting_minutes_id" TEXT NOT NULL,
    "decision_text" TEXT NOT NULL,
    "owner_employee_id" TEXT,
    "due_date" TIMESTAMP(3),
    "status" "DecisionStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "decisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "correspondence" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "direction" "CorrespondenceDirection" NOT NULL,
    "counterpart" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "correspondence_date" TIMESTAMP(3) NOT NULL,
    "summary" TEXT,
    "owner_employee_id" TEXT,
    "status" "CorrespondenceStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "correspondence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "meeting_minutes_tenant_id_idx" ON "meeting_minutes"("tenant_id");

-- CreateIndex
CREATE INDEX "meeting_minutes_organization_id_idx" ON "meeting_minutes"("organization_id");

-- CreateIndex
CREATE INDEX "decisions_tenant_id_idx" ON "decisions"("tenant_id");

-- CreateIndex
CREATE INDEX "decisions_meeting_minutes_id_idx" ON "decisions"("meeting_minutes_id");

-- CreateIndex
CREATE INDEX "decisions_owner_employee_id_idx" ON "decisions"("owner_employee_id");

-- CreateIndex
CREATE INDEX "correspondence_tenant_id_idx" ON "correspondence"("tenant_id");

-- CreateIndex
CREATE INDEX "correspondence_organization_id_idx" ON "correspondence"("organization_id");

-- CreateIndex
CREATE INDEX "correspondence_owner_employee_id_idx" ON "correspondence"("owner_employee_id");

-- AddForeignKey
ALTER TABLE "meeting_minutes" ADD CONSTRAINT "meeting_minutes_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_meeting_minutes_id_fkey" FOREIGN KEY ("meeting_minutes_id") REFERENCES "meeting_minutes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_owner_employee_id_fkey" FOREIGN KEY ("owner_employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correspondence" ADD CONSTRAINT "correspondence_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correspondence" ADD CONSTRAINT "correspondence_owner_employee_id_fkey" FOREIGN KEY ("owner_employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RowLevelSecurity
ALTER TABLE "meeting_minutes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "meeting_minutes" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "meeting_minutes"
  USING (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE "decisions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "decisions" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "decisions"
  USING (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE "correspondence" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "correspondence" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "correspondence"
  USING (tenant_id = current_setting('app.current_tenant_id', true));
