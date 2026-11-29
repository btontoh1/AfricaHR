-- CreateTable
CREATE TABLE "kpi_scorecard_templates" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "kpi_scorecard_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kpi_scorecard_lines" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "measurement_method" TEXT NOT NULL,
    "target_description" TEXT NOT NULL,
    "weight" DECIMAL(65,30) NOT NULL,
    "evidence_required" BOOLEAN NOT NULL DEFAULT true,
    "attributable_to_staff_by_default" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kpi_scorecard_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kpi_scorecard_assignments" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "weight" DECIMAL(65,30) NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "kpi_scorecard_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "kpi_scorecard_templates_organization_id_name_key" ON "kpi_scorecard_templates"("organization_id", "name");
CREATE INDEX "kpi_scorecard_templates_tenant_id_idx" ON "kpi_scorecard_templates"("tenant_id");

-- CreateIndex
CREATE INDEX "kpi_scorecard_lines_tenant_id_idx" ON "kpi_scorecard_lines"("tenant_id");
CREATE INDEX "kpi_scorecard_lines_template_id_idx" ON "kpi_scorecard_lines"("template_id");

-- CreateIndex
CREATE INDEX "kpi_scorecard_assignments_tenant_id_idx" ON "kpi_scorecard_assignments"("tenant_id");
CREATE INDEX "kpi_scorecard_assignments_employee_id_idx" ON "kpi_scorecard_assignments"("employee_id");
CREATE INDEX "kpi_scorecard_assignments_template_id_idx" ON "kpi_scorecard_assignments"("template_id");

-- AddForeignKey
ALTER TABLE "kpi_scorecard_templates" ADD CONSTRAINT "kpi_scorecard_templates_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "kpi_scorecard_lines" ADD CONSTRAINT "kpi_scorecard_lines_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "kpi_scorecard_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "kpi_scorecard_assignments" ADD CONSTRAINT "kpi_scorecard_assignments_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "kpi_scorecard_assignments" ADD CONSTRAINT "kpi_scorecard_assignments_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "kpi_scorecard_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RowLevelSecurity
ALTER TABLE "kpi_scorecard_templates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kpi_scorecard_templates" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "kpi_scorecard_templates"
  USING (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE "kpi_scorecard_lines" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kpi_scorecard_lines" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "kpi_scorecard_lines"
  USING (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE "kpi_scorecard_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "kpi_scorecard_assignments" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "kpi_scorecard_assignments"
  USING (tenant_id = current_setting('app.current_tenant_id', true));
