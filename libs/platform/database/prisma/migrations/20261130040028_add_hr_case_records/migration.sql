-- CreateTable
CREATE TABLE "hr_case_records" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "details" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "hr_case_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_case_record_access_grants" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "case_record_id" TEXT NOT NULL,
    "grantee_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" TEXT,

    CONSTRAINT "hr_case_record_access_grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hr_case_records_tenant_id_idx" ON "hr_case_records"("tenant_id");

-- CreateIndex
CREATE INDEX "hr_case_records_employee_id_idx" ON "hr_case_records"("employee_id");

-- CreateIndex
CREATE INDEX "hr_case_record_access_grants_tenant_id_idx" ON "hr_case_record_access_grants"("tenant_id");

-- CreateIndex
CREATE INDEX "hr_case_record_access_grants_case_record_id_idx" ON "hr_case_record_access_grants"("case_record_id");

-- CreateIndex
CREATE UNIQUE INDEX "hr_case_record_access_grants_tenant_id_case_record_id_grant_key" ON "hr_case_record_access_grants"("tenant_id", "case_record_id", "grantee_user_id");

-- AddForeignKey
ALTER TABLE "hr_case_records" ADD CONSTRAINT "hr_case_records_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_case_record_access_grants" ADD CONSTRAINT "hr_case_record_access_grants_case_record_id_fkey" FOREIGN KEY ("case_record_id") REFERENCES "hr_case_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RowLevelSecurity
ALTER TABLE "hr_case_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "hr_case_records" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "hr_case_records"
  USING (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE "hr_case_record_access_grants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "hr_case_record_access_grants" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "hr_case_record_access_grants"
  USING (tenant_id = current_setting('app.current_tenant_id', true));
