-- A candidate on a company's public careers page sees the job title but
-- never the hiring company's own name anywhere on the page (reported: the
-- link and apply form give no indication of who is recruiting). Widening
-- find_open_job_requisition_for_public_apply() to also return the
-- organization's display name - same tradingName-over-legalName choice
-- OrganizationPublicController already uses for the public login page -
-- rather than adding a second cross-tenant lookup for one extra string.
-- Postgres requires dropping a SECURITY DEFINER function before changing
-- its RETURNS TABLE shape; CREATE OR REPLACE cannot add a column.
DROP FUNCTION IF EXISTS find_open_job_requisition_for_public_apply(TEXT);

CREATE FUNCTION find_open_job_requisition_for_public_apply(p_id TEXT)
RETURNS TABLE (
  id TEXT,
  "tenantId" TEXT,
  "organizationId" TEXT,
  "organizationUnitId" TEXT,
  "hiringManagerId" TEXT,
  title TEXT,
  description TEXT,
  "employmentType" "EmploymentType",
  openings INT,
  status "JobRequisitionStatus",
  "targetHireDate" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3),
  "deletedAt" TIMESTAMP(3),
  "createdBy" TEXT,
  "updatedBy" TEXT,
  "organizationName" TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id, r.tenant_id, r.organization_id, r.organization_unit_id, r.hiring_manager_id, r.title,
         r.description, r.employment_type, r.openings, r.status, r.target_hire_date,
         r.created_at, r.updated_at, r.deleted_at, r.created_by, r.updated_by,
         COALESCE(o.trading_name, o.legal_name) AS "organizationName"
  FROM job_requisitions r
  JOIN organizations o ON o.id = r.organization_id
  WHERE r.id = p_id AND r.status = 'OPEN' AND r.deleted_at IS NULL;
$$;

GRANT EXECUTE ON FUNCTION find_open_job_requisition_for_public_apply(TEXT) TO africahr_app;
