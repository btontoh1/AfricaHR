-- CreateTable
CREATE TABLE "kpi_weekly_submissions" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "week_start" DATE NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "kpi_weekly_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kpi_result_lines" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "assignment_id" TEXT NOT NULL,
    "scorecard_line_id" TEXT,
    "kpi_name" TEXT NOT NULL,
    "measurement_method" TEXT NOT NULL,
    "target_description" TEXT NOT NULL,
    "weight" DECIMAL(65,30) NOT NULL,
    "evidence_required" BOOLEAN NOT NULL,
    "counts_toward_score" BOOLEAN NOT NULL DEFAULT true,
    "actual_result" TEXT NOT NULL,
    "achievement_percent" DECIMAL(65,30),
    "evidence" TEXT,
    "explanation" TEXT,
    "next_action" TEXT,
    "next_action_due_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kpi_result_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kpi_result_comments" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kpi_result_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "kpi_weekly_submissions_tenant_id_idx" ON "kpi_weekly_submissions"("tenant_id");

-- CreateIndex
CREATE INDEX "kpi_weekly_submissions_week_start_idx" ON "kpi_weekly_submissions"("week_start");

-- CreateIndex
CREATE UNIQUE INDEX "kpi_weekly_submissions_employee_id_week_start_key" ON "kpi_weekly_submissions"("employee_id", "week_start");

-- CreateIndex
CREATE INDEX "kpi_result_lines_tenant_id_idx" ON "kpi_result_lines"("tenant_id");

-- CreateIndex
CREATE INDEX "kpi_result_lines_submission_id_idx" ON "kpi_result_lines"("submission_id");

-- CreateIndex
CREATE INDEX "kpi_result_comments_tenant_id_idx" ON "kpi_result_comments"("tenant_id");

-- CreateIndex
CREATE INDEX "kpi_result_comments_submission_id_idx" ON "kpi_result_comments"("submission_id");

-- AddForeignKey
ALTER TABLE "kpi_weekly_submissions" ADD CONSTRAINT "kpi_weekly_submissions_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kpi_result_lines" ADD CONSTRAINT "kpi_result_lines_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "kpi_weekly_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kpi_result_comments" ADD CONSTRAINT "kpi_result_comments_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "kpi_weekly_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RowLevelSecurity
ALTER TABLE "kpi_weekly_submissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kpi_weekly_submissions" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "kpi_weekly_submissions"
  USING (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE "kpi_result_lines" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kpi_result_lines" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "kpi_result_lines"
  USING (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE "kpi_result_comments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kpi_result_comments" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "kpi_result_comments"
  USING (tenant_id = current_setting('app.current_tenant_id', true));
