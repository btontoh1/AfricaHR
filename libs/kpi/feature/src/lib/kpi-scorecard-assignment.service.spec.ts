import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { KpiScorecardTemplate, Prisma } from '@prisma/client';
import {
  KpiEligibleEmployee,
  KpiEmployeeRepository,
  KpiScorecardAssignmentRepository,
  KpiScorecardTemplateRepository,
  KpiScorecardTemplateWithLines,
} from '@africahr/kpi-data-access';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { KpiScorecardAssignmentService } from './kpi-scorecard-assignment.service';

describe('KpiScorecardAssignmentService', () => {
  let service: KpiScorecardAssignmentService;
  let assignments: jest.Mocked<KpiScorecardAssignmentRepository>;
  let templates: jest.Mocked<KpiScorecardTemplateRepository>;
  let employees: jest.Mocked<KpiEmployeeRepository>;
  let audit: jest.Mocked<AuditService>;

  const employee: KpiEligibleEmployee = {
    id: 'employee-1',
    userId: 'user-1',
    organizationId: 'org-1',
    organizationUnitId: 'unit-1',
    managerId: null,
    firstName: 'Ama',
    lastName: 'Owusu',
  };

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

  function makeTemplateWithLines(overrides: Partial<KpiScorecardTemplate> = {}): KpiScorecardTemplateWithLines {
    return { ...makeTemplate(overrides), lines: [] };
  }

  function makeTemplate(overrides: Partial<KpiScorecardTemplate> = {}): KpiScorecardTemplate {
    return {
      id: 'template-hr',
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      name: 'HR',
      description: null,
      authorityNotes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      ...overrides,
    };
  }

  beforeEach(() => {
    assignments = {
      listActiveForEmployee: jest.fn(),
      setForEmployee: jest.fn(),
    } as unknown as jest.Mocked<KpiScorecardAssignmentRepository>;

    templates = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<KpiScorecardTemplateRepository>;

    employees = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
    } as unknown as jest.Mocked<KpiEmployeeRepository>;

    audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditService>;

    service = new KpiScorecardAssignmentService(assignments, templates, employees, audit);
  });

  describe('setForEmployee', () => {
    it('rejects a UNIT_ADMIN', async () => {
      await expect(
        service.setForEmployee(
          'tenant-1',
          'employee-1',
          { assignments: [{ templateId: 'template-hr', weight: 100 }] },
          makeActor({ role: SystemRole.UNIT_ADMIN }),
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws when the employee does not exist', async () => {
      employees.findById.mockResolvedValue(null);

      await expect(
        service.setForEmployee(
          'tenant-1',
          'missing',
          { assignments: [{ templateId: 'template-hr', weight: 100 }] },
          makeActor(),
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects assignment weights that do not sum to 100', async () => {
      employees.findById.mockResolvedValue(employee);

      await expect(
        service.setForEmployee(
          'tenant-1',
          'employee-1',
          { assignments: [{ templateId: 'template-hr', weight: 60 }] },
          makeActor(),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(assignments.setForEmployee).not.toHaveBeenCalled();
    });

    it('throws when a referenced template does not exist', async () => {
      employees.findById.mockResolvedValue(employee);
      templates.findById.mockResolvedValue(null);

      await expect(
        service.setForEmployee(
          'tenant-1',
          'employee-1',
          { assignments: [{ templateId: 'missing-template', weight: 100 }] },
          makeActor(),
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects a template that belongs to a different organization than the employee', async () => {
      employees.findById.mockResolvedValue(employee);
      templates.findById.mockResolvedValue(makeTemplateWithLines({ organizationId: 'org-9' }));

      await expect(
        service.setForEmployee(
          'tenant-1',
          'employee-1',
          { assignments: [{ templateId: 'template-hr', weight: 100 }] },
          makeActor(),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(assignments.setForEmployee).not.toHaveBeenCalled();
    });

    it('accepts a valid combined-role split summing to 100', async () => {
      employees.findById.mockResolvedValue(employee);
      templates.findById.mockResolvedValue(makeTemplateWithLines());
      assignments.setForEmployee.mockResolvedValue([
        {
          id: 'assignment-1',
          tenantId: 'tenant-1',
          employeeId: 'employee-1',
          templateId: 'template-hr',
          weight: new Prisma.Decimal(60),
          effectiveFrom: new Date('2026-11-01T00:00:00Z'),
          effectiveTo: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
          createdBy: 'actor-1',
          updatedBy: 'actor-1',
          template: makeTemplate(),
        },
      ]);

      const result = await service.setForEmployee(
        'tenant-1',
        'employee-1',
        {
          assignments: [
            { templateId: 'template-hr', weight: 60 },
            { templateId: 'template-admin', weight: 40 },
          ],
        },
        makeActor(),
      );

      expect(result).toHaveLength(1);
      expect(result[0].weight).toBe(60);
    });
  });
});
