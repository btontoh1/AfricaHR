import { Injectable } from '@nestjs/common';
import { KpiResultComment } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';

@Injectable()
export class KpiResultCommentRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(tenantId: string, submissionId: string, authorId: string, body: string): Promise<KpiResultComment> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiResultComment.create({ data: { tenantId, submissionId, authorId, body } }),
    );
  }

  listForSubmission(tenantId: string, submissionId: string): Promise<KpiResultComment[]> {
    return this.prisma.withTenantContext(tenantId, (tx) =>
      tx.kpiResultComment.findMany({
        where: { tenantId, submissionId },
        orderBy: { createdAt: 'asc' },
      }),
    );
  }
}
