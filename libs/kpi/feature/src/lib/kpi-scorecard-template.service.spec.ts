import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { KpiScorecardLine, KpiScorecardTemplate } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { KpiScorecardTemplateRepository } from '@africahr/kpi-data-access';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { KpiScorecardTemplateService } from './kpi-scorecard-template.service';
import { CreateKpiScorecardTemplateDto } from './dto/create-kpi-scorecard-template.dto';

describe('KpiScorecardTemplateService', () => {
  let service: KpiScorecardTemplateService;
  let templates: jest.Mocked<KpiScorecardTemplateRepository>;
  let audit: jest.Mocked<AuditService>;

  function makeActor(overrides: Partial<RequestUser> = {}): RequestUser {
    return {
      sub: 'actor-1',
      email: 'actor@test.com',
      role: SystemRole.TENANT_ADMIN,
      tenantId: 'tenant-1',
      organizationId: null,
      organizationUnitId: null,
      iat: 0,
      exp: 0,
      ...overrides,
    };
  }

  function makeLine(overrides: Partial<KpiScorecardLine> = {}): KpiScorecardLine {
    return {
      id: 'line-1',
      tenantId: 'tenant-1',
      templateId: 'template-1',
      sortOrder: 0,
      name: 'Sales target achievement',
      measurementMethod: 'Actual booking value ÷ assigned target',
      targetDescription: 'At least 100%',
      weight: new Prisma.Decimal(25),
      evidenceRequired: true,
      attributableToStaffByDefault: true,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      ...overrides,
    };
  }

  function makeTemplate(overrides: Partial<KpiScorecardTemplate> = {}): KpiScorecardTemplate {
    return {
      id: 'template-1',
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      name: 'Sales Officer',
      description: null,
      authorityNotes: null,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-01T00:00:00Z'),
      deletedAt: null,
      createdBy: 'actor-1',
      updatedBy: 'actor-1',
      ...overrides,
    };
  }

  function makeCreateDto(overrides: Partial<CreateKpiScorecardTemplateDto> = {}): CreateKpiScorecardTemplateDto {
    return {
      organizationId: 'org-1',
      name: 'Sales Officer',
      lines: [
        {
          name: 'Sales target achievement',
          measurementMethod: 'Actual booking value ÷ assigned target',
          targetDescription: 'At least 100%',
          weight: 25,
        },
        {
          name: 'Gross profit achievement',
          measurementMethod: 'Actual gross profit ÷ assigned profit target',
          targetDescription: 'At least 100%',
          weight: 75,
        },
      ],
      ...overrides,
    };
  }

  beforeEach(() => {
    templates = {
      create: jest.fn(),
      findById: jest.fn(),
      findByName: jest.fn(),
      listByOrganization: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      organizationExistsInTenant: jest.fn(),
      setLines: jest.fn(),
    } as unknown as jest.Mocked<KpiScorecardTemplateRepository>;

    audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditService>;

    service = new KpiScorecardTemplateService(templates, audit);
  });

  describe('create', () => {
    it('rejects a UNIT_ADMIN', async () => {
      await expect(
        service.create('tenant-1', makeCreateDto(), makeActor({ role: SystemRole.UNIT_ADMIN })),
      ).rejects.toThrow(ForbiddenException);
      expect(templates.create).not.toHaveBeenCalled();
    });

    it('rejects an organization that does not belong to the tenant', async () => {
      templates.organizationExistsInTenant.mockResolvedValue(false);

      await expect(service.create('tenant-1', makeCreateDto(), makeActor())).rejects.toThrow(NotFoundException);
    });

    it('rejects a duplicate template name within the organization', async () => {
      templates.organizationExistsInTenant.mockResolvedValue(true);
      templates.findByName.mockResolvedValue(makeTemplate());

      await expect(service.create('tenant-1', makeCreateDto(), makeActor())).rejects.toThrow(ConflictException);
    });

    it('rejects line weights that do not sum to 100', async () => {
      templates.organizationExistsInTenant.mockResolvedValue(true);
      templates.findByName.mockResolvedValue(null);

      await expect(
        service.create(
          'tenant-1',
          makeCreateDto({
            lines: [
              {
                name: 'Sales target achievement',
                measurementMethod: 'x',
                targetDescription: 'x',
                weight: 25,
              },
            ],
          }),
          makeActor(),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(templates.create).not.toHaveBeenCalled();
    });

    it('creates the template and its lines when valid', async () => {
      templates.organizationExistsInTenant.mockResolvedValue(true);
      templates.findByName.mockResolvedValue(null);
      templates.create.mockResolvedValue(makeTemplate());
      templates.setLines.mockResolvedValue([makeLine(), makeLine({ id: 'line-2', sortOrder: 1, weight: new Prisma.Decimal(75) })]);

      const result = await service.create('tenant-1', makeCreateDto(), makeActor());

      expect(result.id).toBe('template-1');
      expect(result.lines).toHaveLength(2);
      expect(result.lines[0].weight).toBe(25);
    });

    it('passes authorityNotes through to the repository and the response', async () => {
      templates.organizationExistsInTenant.mockResolvedValue(true);
      templates.findByName.mockResolvedValue(null);
      templates.create.mockResolvedValue(makeTemplate({ authorityNotes: 'Can approve expenses up to GHS 500.' }));
      templates.setLines.mockResolvedValue([makeLine()]);

      const result = await service.create(
        'tenant-1',
        makeCreateDto({ authorityNotes: 'Can approve expenses up to GHS 500.' }),
        makeActor(),
      );

      expect(templates.create).toHaveBeenCalledWith(
        'tenant-1',
        'org-1',
        'Sales Officer',
        undefined,
        'Can approve expenses up to GHS 500.',
        'actor-1',
      );
      expect(result.authorityNotes).toBe('Can approve expenses up to GHS 500.');
    });
  });

  describe('update', () => {
    it('rejects a UNIT_ADMIN', async () => {
      await expect(
        service.update('tenant-1', 'template-1', { name: 'New Name' }, makeActor({ role: SystemRole.UNIT_ADMIN })),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws when the template does not exist', async () => {
      templates.findById.mockResolvedValue(null);

      await expect(service.update('tenant-1', 'missing', { name: 'New Name' }, makeActor())).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rejects replacement line weights that do not sum to 100', async () => {
      templates.findById.mockResolvedValue({ ...makeTemplate(), lines: [makeLine()] });

      await expect(
        service.update(
          'tenant-1',
          'template-1',
          { lines: [{ name: 'A', measurementMethod: 'x', targetDescription: 'x', weight: 50 }] },
          makeActor(),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(templates.setLines).not.toHaveBeenCalled();
    });
  });

  describe('softDelete', () => {
    it('rejects a UNIT_ADMIN', async () => {
      await expect(
        service.softDelete('tenant-1', 'template-1', makeActor({ role: SystemRole.UNIT_ADMIN })),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
