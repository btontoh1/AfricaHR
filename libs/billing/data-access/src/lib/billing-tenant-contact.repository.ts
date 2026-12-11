import { Injectable } from '@nestjs/common';
import { PrismaService } from '@africahr/platform-database';

/**
 * Reads only the tenant admin's email and the tenant's own operating
 * currency - needed as the customer identity and the allowed wallet
 * top-up currency on a Paystack checkout. scope:billing cannot import
 * tenancy-feature/tenancy-data-access or iam-feature/iam-data-access
 * (Nx module boundary), so this queries the shared "users"/"tenants"
 * tables directly through PrismaService — same cross-bounded-context read
 * pattern as BillingEmployeeCountRepository.
 */
@Injectable()
export class BillingTenantContactRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAdminEmail(tenantId: string): Promise<string | null> {
    const admin = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.user.findFirst({
        where: { tenantId, role: 'TENANT_ADMIN', deletedAt: null, isActive: true },
        select: { email: true },
        orderBy: { createdAt: 'asc' },
      }),
    );
    return admin?.email ?? null;
  }

  /** Same lookup as findAdminEmail, but the user id - needed to address the in-app/email notification InvoiceService sends on invoice generation (NotificationService.send takes a userId, not an email). */
  async findAdminUserId(tenantId: string): Promise<string | null> {
    const admin = await this.prisma.withTenantContext(tenantId, (tx) =>
      tx.user.findFirst({
        where: { tenantId, role: 'TENANT_ADMIN', deletedAt: null, isActive: true },
        select: { id: true },
        orderBy: { createdAt: 'asc' },
      }),
    );
    return admin?.id ?? null;
  }

  /**
   * The "tenants" table is the root of tenant isolation, not a tenant_id-
   * scoped child table - it has no RLS policy and no withTenantContext
   * wrapper, same as TenantRepository.findById (tenancy-data-access).
   */
  async findCurrency(tenantId: string): Promise<string | null> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { currency: true },
    });
    return tenant?.currency ?? null;
  }

  /**
   * Passed through to Paystack as the checkout customer's name (see
   * TenantPayrollWalletService.requestTopUp/InvoiceService's checkout
   * calls) so a payment shows up on the Paystack dashboard identified by
   * the paying organization, not just whichever admin's email happened to
   * initiate it - the two aren't always obviously connected at a glance,
   * especially across many tenants.
   */
  async findName(tenantId: string): Promise<string | null> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
      select: { name: true },
    });
    return tenant?.name ?? null;
  }
}
