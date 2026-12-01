import { PrismaService } from '@africahr/platform-database';
import { PolicyReviewReminderRepository } from './policy-review-reminder.repository';

describe('PolicyReviewReminderRepository', () => {
  it('calls the cross-tenant lookup function directly (no tenant context)', async () => {
    const queryRaw = jest.fn().mockResolvedValue([
      { tenantId: 'tenant-1', userId: 'user-1', employeeId: 'employee-1', firstName: 'Ama', policyId: 'policy-1', title: 'Leave Policy', reviewDate: new Date('2026-11-01T00:00:00.000Z') },
    ]);
    const prisma = { $queryRaw: queryRaw } as unknown as PrismaService;
    const repository = new PolicyReviewReminderRepository(prisma);

    const asOf = new Date('2026-12-01T00:00:00Z');
    const result = await repository.findPoliciesDueForReview(asOf);

    expect(queryRaw).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      { tenantId: 'tenant-1', userId: 'user-1', employeeId: 'employee-1', firstName: 'Ama', policyId: 'policy-1', title: 'Leave Policy', reviewDate: new Date('2026-11-01T00:00:00.000Z') },
    ]);
  });
});
