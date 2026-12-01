-- AlterTable
ALTER TABLE "policies" ADD COLUMN     "owner_employee_id" TEXT,
ADD COLUMN     "review_date" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "policies_owner_employee_id_idx" ON "policies"("owner_employee_id");

-- AddForeignKey
ALTER TABLE "policies" ADD CONSTRAINT "policies_owner_employee_id_fkey" FOREIGN KEY ("owner_employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Cross-tenant sweep for PolicyReviewReminderService - same §5 SECURITY
-- DEFINER escape hatch as find_employees_missing_weekly_report, since no
-- single tenant context covers every tenant's rows.
CREATE FUNCTION find_policies_due_for_review(p_as_of DATE)
RETURNS TABLE (
  "tenantId" TEXT,
  "userId" TEXT,
  "employeeId" TEXT,
  "firstName" TEXT,
  "policyId" TEXT,
  "title" TEXT,
  "reviewDate" TIMESTAMP(3)
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT e.tenant_id, e.user_id, e.id, e.first_name, p.id, p.title, p.review_date
  FROM policies p
  JOIN employees e ON e.id = p.owner_employee_id
  JOIN tenants t ON t.id = p.tenant_id
  WHERE p.deleted_at IS NULL
    AND p.review_date IS NOT NULL
    AND p.review_date <= p_as_of
    AND e.user_id IS NOT NULL
    AND e.deleted_at IS NULL
    AND t.status != 'CLOSED'
    AND t.deleted_at IS NULL;
$$;

GRANT EXECUTE ON FUNCTION find_policies_due_for_review(DATE) TO africahr_app;
