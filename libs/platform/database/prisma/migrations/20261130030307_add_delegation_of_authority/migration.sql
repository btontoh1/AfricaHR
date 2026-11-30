-- CreateEnum
CREATE TYPE "DelegationAuthorityLevel" AS ENUM ('NONE', 'UP_TO_LIMIT', 'UNLIMITED');

-- CreateTable
CREATE TABLE "delegations_of_authority" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "role_name" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "delegations_of_authority_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delegation_of_authority_limits" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "delegation_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "decision_type" TEXT NOT NULL,
    "authority_level" "DelegationAuthorityLevel" NOT NULL,
    "limit_amount" DECIMAL(65,30),
    "currency" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "delegation_of_authority_limits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "delegations_of_authority_tenant_id_idx" ON "delegations_of_authority"("tenant_id");

-- CreateIndex
CREATE INDEX "delegations_of_authority_organization_id_idx" ON "delegations_of_authority"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "delegations_of_authority_tenant_id_organization_id_role_nam_key" ON "delegations_of_authority"("tenant_id", "organization_id", "role_name");

-- CreateIndex
CREATE INDEX "delegation_of_authority_limits_tenant_id_idx" ON "delegation_of_authority_limits"("tenant_id");

-- CreateIndex
CREATE INDEX "delegation_of_authority_limits_delegation_id_idx" ON "delegation_of_authority_limits"("delegation_id");

-- AddForeignKey
ALTER TABLE "delegations_of_authority" ADD CONSTRAINT "delegations_of_authority_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delegation_of_authority_limits" ADD CONSTRAINT "delegation_of_authority_limits_delegation_id_fkey" FOREIGN KEY ("delegation_id") REFERENCES "delegations_of_authority"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RowLevelSecurity
ALTER TABLE "delegations_of_authority" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "delegations_of_authority" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "delegations_of_authority"
  USING (tenant_id = current_setting('app.current_tenant_id', true));

ALTER TABLE "delegation_of_authority_limits" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "delegation_of_authority_limits" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "delegation_of_authority_limits"
  USING (tenant_id = current_setting('app.current_tenant_id', true));
