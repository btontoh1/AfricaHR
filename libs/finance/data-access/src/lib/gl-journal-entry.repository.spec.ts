import { Prisma } from '@prisma/client';
import { PrismaService } from '@africahr/platform-database';
import { GlJournalEntryRepository } from './gl-journal-entry.repository';

function knownRequestError(code: string): Prisma.PrismaClientKnownRequestError {
  return Object.assign(Object.create(Prisma.PrismaClientKnownRequestError.prototype), {
    code,
    message: 'mock',
  });
}

describe('GlJournalEntryRepository', () => {
  let repository: GlJournalEntryRepository;
  let tx: {
    glJournalEntry: { create: jest.Mock; findMany: jest.Mock; findFirst: jest.Mock; update: jest.Mock };
    glJournalLine: { findMany: jest.Mock; findFirst: jest.Mock; update: jest.Mock; updateMany: jest.Mock };
    user: { findMany: jest.Mock };
  };
  let prisma: { withTenantContext: jest.Mock };

  beforeEach(() => {
    tx = {
      glJournalEntry: { create: jest.fn(), findMany: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
      glJournalLine: { findMany: jest.fn(), findFirst: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
      user: { findMany: jest.fn() },
    };
    prisma = {
      withTenantContext: jest.fn((_tenantId, fn) => fn(tx)),
    };
    repository = new GlJournalEntryRepository(prisma as unknown as PrismaService);
  });

  describe('createIfNotExists', () => {
    const input = {
      organizationId: 'org-1',
      entryDate: new Date('2026-01-31'),
      description: 'Pay run disbursed',
      currency: 'GHS',
      sourceType: 'PAY_RUN_DISBURSED' as const,
      sourceId: 'payrun-1',
      lines: [{ accountId: 'acc-1', debit: 100, credit: 0 }],
    };

    it('creates the entry with its lines in one nested write', async () => {
      tx.glJournalEntry.create.mockResolvedValue({ id: 'entry-1' });

      const result = await repository.createIfNotExists('tenant-1', input);

      expect(result).toEqual({ id: 'entry-1' });
      expect(tx.glJournalEntry.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          organizationId: 'org-1',
          entryDate: input.entryDate,
          description: 'Pay run disbursed',
          currency: 'GHS',
          sourceType: 'PAY_RUN_DISBURSED',
          sourceId: 'payrun-1',
          createdBy: undefined,
          reversalOfId: undefined,
          organizationUnitId: undefined,
          costCenterId: undefined,
          lines: { create: [{ tenantId: 'tenant-1', accountId: 'acc-1', debit: 100, credit: 0 }] },
        },
        include: { lines: { include: { account: true } }, organizationUnit: true, costCenter: true },
      });
    });

    it('returns null instead of throwing when the source event was already posted (P2002)', async () => {
      tx.glJournalEntry.create.mockRejectedValue(knownRequestError('P2002'));

      const result = await repository.createIfNotExists('tenant-1', input);

      expect(result).toBeNull();
    });

    it('rethrows any other database error', async () => {
      tx.glJournalEntry.create.mockRejectedValue(knownRequestError('P2003'));

      await expect(repository.createIfNotExists('tenant-1', input)).rejects.toBeDefined();
    });
  });

  describe('listLinesInRange', () => {
    it('filters by tenant, organization, and entry date range', async () => {
      const from = new Date('2026-01-01');
      const to = new Date('2026-01-31');

      await repository.listLinesInRange('tenant-1', { organizationId: 'org-1', from, to });

      expect(tx.glJournalLine.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-1',
          journalEntry: { organizationId: 'org-1', entryDate: { gte: from, lte: to }, status: 'APPROVED' },
        },
        include: { account: true, journalEntry: { select: { currency: true } } },
      });
    });
  });

  describe('listLinesUpTo', () => {
    it('filters by tenant, organization, and entry date up to asOf, with no lower bound', async () => {
      const asOf = new Date('2026-01-31');

      await repository.listLinesUpTo('tenant-1', { organizationId: 'org-1', asOf });

      expect(tx.glJournalLine.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-1',
          journalEntry: { organizationId: 'org-1', entryDate: { lte: asOf }, status: 'APPROVED' },
        },
        include: { account: true, journalEntry: { select: { currency: true } } },
      });
    });
  });

  describe('approve', () => {
    it('sets status to APPROVED and records the approver and timestamp', async () => {
      await repository.approve('tenant-1', 'entry-1', 'user-1');

      expect(tx.glJournalEntry.update).toHaveBeenCalledWith({
        where: { id: 'entry-1' },
        data: { status: 'APPROVED', approvedAt: expect.any(Date), approvedBy: 'user-1' },
        include: { lines: { include: { account: true } }, organizationUnit: true, costCenter: true },
      });
    });
  });

  describe('findById', () => {
    it('scopes the lookup to the tenant', async () => {
      tx.glJournalEntry.findFirst.mockResolvedValue({ id: 'entry-1' });

      const result = await repository.findById('tenant-1', 'entry-1');

      expect(tx.glJournalEntry.findFirst).toHaveBeenCalledWith({
        where: { id: 'entry-1', tenantId: 'tenant-1' },
        include: { lines: { include: { account: true } }, organizationUnit: true, costCenter: true },
      });
      expect(result).toEqual({ id: 'entry-1' });
    });
  });

  describe('voidEntry', () => {
    const reversal = {
      organizationId: 'org-1',
      entryDate: new Date('2026-02-01'),
      description: 'Void: Office rent',
      currency: 'GHS',
      sourceType: 'MANUAL' as const,
      sourceId: 'reversal-uuid',
      createdBy: 'user-1',
      lines: [{ accountId: 'acc-cash', debit: 500, credit: 0 }],
    };

    it('creates the reversal and marks the original voided in one transaction', async () => {
      tx.glJournalEntry.create.mockResolvedValue({ id: 'reversal-1' });

      const result = await repository.voidEntry('tenant-1', 'original-1', reversal);

      expect(tx.glJournalEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 'tenant-1',
          reversalOfId: 'original-1',
          sourceId: 'reversal-uuid',
        }),
        include: { lines: { include: { account: true } }, organizationUnit: true, costCenter: true },
      });
      expect(tx.glJournalEntry.update).toHaveBeenCalledWith({
        where: { id: 'original-1' },
        data: { voidedAt: expect.any(Date), voidedBy: 'user-1' },
      });
      expect(result).toEqual({ id: 'reversal-1' });
    });

    it('returns null instead of throwing when the original was already voided concurrently (P2002)', async () => {
      tx.glJournalEntry.create.mockRejectedValue(knownRequestError('P2002'));

      const result = await repository.voidEntry('tenant-1', 'original-1', reversal);

      expect(result).toBeNull();
      expect(tx.glJournalEntry.update).not.toHaveBeenCalled();
    });
  });

  describe('listCashLinesForReconciliation', () => {
    it('scopes to Cash and Bank lines, the organization/currency, on or before the statement date, unclaimed or claimed by this reconciliation', async () => {
      const statementDate = new Date('2026-01-31');

      await repository.listCashLinesForReconciliation('tenant-1', {
        organizationId: 'org-1',
        currency: 'GHS',
        statementDate,
        reconciliationId: 'rec-1',
      });

      expect(tx.glJournalLine.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-1',
          account: { code: '1000' },
          journalEntry: { organizationId: 'org-1', currency: 'GHS', entryDate: { lte: statementDate }, status: 'APPROVED' },
          OR: [{ reconciliationId: null }, { reconciliationId: 'rec-1' }],
        },
        include: {
          account: true,
          journalEntry: { select: { currency: true, organizationId: true, entryDate: true, description: true } },
        },
        orderBy: { journalEntry: { entryDate: 'asc' } },
      });
    });
  });

  describe('findLineById', () => {
    it('scopes the lookup to the tenant', async () => {
      await repository.findLineById('tenant-1', 'line-1');

      expect(tx.glJournalLine.findFirst).toHaveBeenCalledWith({
        where: { id: 'line-1', tenantId: 'tenant-1' },
        include: {
          account: true,
          journalEntry: { select: { currency: true, organizationId: true, entryDate: true, description: true } },
        },
      });
    });
  });

  describe('setLineReconciliation', () => {
    it('claims a line by setting its reconciliationId', async () => {
      await repository.setLineReconciliation('tenant-1', 'line-1', 'rec-1');

      expect(tx.glJournalLine.update).toHaveBeenCalledWith({
        where: { id: 'line-1' },
        data: { reconciliationId: 'rec-1' },
        include: {
          account: true,
          journalEntry: { select: { currency: true, organizationId: true, entryDate: true, description: true } },
        },
      });
    });

    it('releases a line by setting reconciliationId to null', async () => {
      await repository.setLineReconciliation('tenant-1', 'line-1', null);

      expect(tx.glJournalLine.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { reconciliationId: null } }),
      );
    });
  });

  describe('listClearedLines', () => {
    it('lists every line claimed by a reconciliation', async () => {
      await repository.listClearedLines('tenant-1', 'rec-1');

      expect(tx.glJournalLine.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', reconciliationId: 'rec-1' },
        include: {
          account: true,
          journalEntry: { select: { currency: true, organizationId: true, entryDate: true, description: true } },
        },
      });
    });
  });

  describe('releaseClearedLines', () => {
    it('releases every line claimed by a reconciliation back to unclaimed', async () => {
      await repository.releaseClearedLines('tenant-1', 'rec-1');

      expect(tx.glJournalLine.updateMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', reconciliationId: 'rec-1' },
        data: { reconciliationId: null },
      });
    });
  });

  describe('resolveUserNames', () => {
    it('returns an empty map without querying when given no ids', async () => {
      const result = await repository.resolveUserNames('tenant-1', [null, undefined]);

      expect(result.size).toBe(0);
      expect(prisma.withTenantContext).not.toHaveBeenCalled();
      expect(tx.user.findMany).not.toHaveBeenCalled();
    });

    it('de-duplicates ids, scopes by tenant (via withTenantContext), and maps to "First Last"', async () => {
      tx.user.findMany.mockResolvedValue([
        { id: 'user-1', firstName: 'John', lastName: 'Smith', email: 'john@acme.com' },
      ]);

      const result = await repository.resolveUserNames('tenant-1', ['user-1', 'user-1', null]);

      expect(prisma.withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(tx.user.findMany).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', id: { in: ['user-1'] } },
        select: { id: true, firstName: true, lastName: true, email: true },
      });
      expect(result.get('user-1')).toBe('John Smith');
    });

    it('falls back to email when both names are blank', async () => {
      tx.user.findMany.mockResolvedValue([{ id: 'user-1', firstName: '', lastName: '', email: 'john@acme.com' }]);

      const result = await repository.resolveUserNames('tenant-1', ['user-1']);

      expect(result.get('user-1')).toBe('john@acme.com');
    });
  });
});
