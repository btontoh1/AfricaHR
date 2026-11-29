import { PrismaService } from '@africahr/platform-database';
import { KpiResultCommentRepository } from './kpi-result-comment.repository';

describe('KpiResultCommentRepository', () => {
  let repository: KpiResultCommentRepository;
  let commentDelegate: { create: jest.Mock; findMany: jest.Mock };
  let prisma: { kpiResultComment: typeof commentDelegate; withTenantContext: jest.Mock };

  beforeEach(() => {
    commentDelegate = { create: jest.fn(), findMany: jest.fn() };
    const withTenantContext = jest.fn((_tenantId, fn) => fn({ kpiResultComment: commentDelegate }));
    prisma = { kpiResultComment: commentDelegate, withTenantContext };

    repository = new KpiResultCommentRepository(prisma as unknown as PrismaService);
  });

  it('creates a comment scoped to the tenant and submission', async () => {
    commentDelegate.create.mockResolvedValue({ id: 'comment-1' });

    await repository.create('tenant-1', 'submission-1', 'author-1', 'Great improvement this week');

    expect(commentDelegate.create).toHaveBeenCalledWith({
      data: { tenantId: 'tenant-1', submissionId: 'submission-1', authorId: 'author-1', body: 'Great improvement this week' },
    });
  });

  it('lists comments for a submission in chronological order', async () => {
    commentDelegate.findMany.mockResolvedValue([]);

    await repository.listForSubmission('tenant-1', 'submission-1');

    expect(commentDelegate.findMany).toHaveBeenCalledWith({
      where: { tenantId: 'tenant-1', submissionId: 'submission-1' },
      orderBy: { createdAt: 'asc' },
    });
  });
});
