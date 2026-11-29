import { PrismaService } from '@africahr/platform-database';
import { KpiScorecardTemplateRepository } from './kpi-scorecard-template.repository';

describe('KpiScorecardTemplateRepository', () => {
  let repository: KpiScorecardTemplateRepository;
  let templateDelegate: {
    create: jest.Mock;
    findFirst: jest.Mock;
    findMany: jest.Mock;
    update: jest.Mock;
  };
  let lineDelegate: { deleteMany: jest.Mock; createMany: jest.Mock; findMany: jest.Mock };
  let organizationDelegate: { findFirst: jest.Mock };
  let withTenantContext: jest.Mock;
  let prisma: {
    kpiScorecardTemplate: typeof templateDelegate;
    kpiScorecardLine: typeof lineDelegate;
    organization: typeof organizationDelegate;
    withTenantContext: jest.Mock;
  };

  beforeEach(() => {
    templateDelegate = { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(), update: jest.fn() };
    lineDelegate = { deleteMany: jest.fn(), createMany: jest.fn(), findMany: jest.fn() };
    organizationDelegate = { findFirst: jest.fn() };
    withTenantContext = jest.fn((_tenantId, fn) =>
      fn({ kpiScorecardTemplate: templateDelegate, kpiScorecardLine: lineDelegate, organization: organizationDelegate }),
    );
    prisma = {
      kpiScorecardTemplate: templateDelegate,
      kpiScorecardLine: lineDelegate,
      organization: organizationDelegate,
      withTenantContext,
    };

    repository = new KpiScorecardTemplateRepository(prisma as unknown as PrismaService);
  });

  describe('organizationExistsInTenant', () => {
    it('returns true when visible under that tenant context', async () => {
      organizationDelegate.findFirst.mockResolvedValue({ id: 'org-1' });
      expect(await repository.organizationExistsInTenant('tenant-1', 'org-1')).toBe(true);
    });

    it('returns false when not found', async () => {
      organizationDelegate.findFirst.mockResolvedValue(null);
      expect(await repository.organizationExistsInTenant('tenant-1', 'org-9')).toBe(false);
    });
  });

  describe('create', () => {
    it('creates a template scoped to the tenant and organization', async () => {
      templateDelegate.create.mockResolvedValue({ id: 'template-1' });

      await repository.create(
        'tenant-1',
        'org-1',
        'Sales Officer',
        'Sales team scorecard',
        'Can approve expenses up to GHS 500.',
        'actor-1',
      );

      expect(withTenantContext).toHaveBeenCalledWith('tenant-1', expect.any(Function));
      expect(templateDelegate.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          organizationId: 'org-1',
          name: 'Sales Officer',
          description: 'Sales team scorecard',
          authorityNotes: 'Can approve expenses up to GHS 500.',
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
        },
      });
    });
  });

  describe('findByName', () => {
    it('scopes the uniqueness lookup by tenant and organization', async () => {
      templateDelegate.findFirst.mockResolvedValue(null);

      await repository.findByName('tenant-1', 'org-1', 'Sales Officer');

      expect(templateDelegate.findFirst).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', organizationId: 'org-1', name: 'Sales Officer', deletedAt: null },
      });
    });
  });

  describe('setLines', () => {
    it('replaces the whole line set in order', async () => {
      lineDelegate.findMany.mockResolvedValue([]);

      await repository.setLines('tenant-1', 'template-1', [
        {
          name: 'Sales target achievement',
          measurementMethod: 'Actual booking value ÷ assigned target',
          targetDescription: 'At least 100%',
          weight: 25,
          evidenceRequired: true,
          attributableToStaffByDefault: true,
        },
        {
          name: 'Gross profit achievement',
          measurementMethod: 'Actual gross profit ÷ assigned profit target',
          targetDescription: 'At least 100%',
          weight: 25,
          evidenceRequired: true,
          attributableToStaffByDefault: true,
        },
      ]);

      expect(lineDelegate.deleteMany).toHaveBeenCalledWith({ where: { templateId: 'template-1' } });
      expect(lineDelegate.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({ sortOrder: 0, name: 'Sales target achievement' }),
          expect.objectContaining({ sortOrder: 1, name: 'Gross profit achievement' }),
        ],
      });
    });
  });
});
