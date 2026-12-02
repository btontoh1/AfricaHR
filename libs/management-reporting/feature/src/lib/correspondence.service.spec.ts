import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CorrespondenceDirection, CorrespondenceStatus } from '@prisma/client';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import {
  CorrespondenceRepository,
  CorrespondenceWithOwner,
  ManagementReportingEmployeeRepository,
} from '@africahr/management-reporting-data-access';
import { CorrespondenceService } from './correspondence.service';
import { CreateCorrespondenceDto } from './dto/create-correspondence.dto';

describe('CorrespondenceService', () => {
  let service: CorrespondenceService;
  let correspondence: jest.Mocked<CorrespondenceRepository>;
  let employees: jest.Mocked<ManagementReportingEmployeeRepository>;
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

  function makeRecord(overrides: Partial<CorrespondenceWithOwner> = {}): CorrespondenceWithOwner {
    return {
      id: 'correspondence-1',
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      direction: CorrespondenceDirection.OUTBOUND,
      counterpart: 'Accra City Hotel',
      subject: 'Conference room booking',
      correspondenceDate: new Date('2026-12-01T00:00:00.000Z'),
      summary: null,
      ownerEmployeeId: null,
      status: CorrespondenceStatus.OPEN,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      deletedAt: null,
      createdBy: 'actor-1',
      updatedBy: 'actor-1',
      owner: null,
      ...overrides,
    };
  }

  function makeDto(overrides: Partial<CreateCorrespondenceDto> = {}): CreateCorrespondenceDto {
    return {
      direction: CorrespondenceDirection.OUTBOUND,
      counterpart: 'Accra City Hotel',
      subject: 'Conference room booking',
      correspondenceDate: '2026-12-01',
      ...overrides,
    };
  }

  beforeEach(() => {
    correspondence = {
      create: jest.fn(),
      findById: jest.fn(),
      listForOrganization: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<CorrespondenceRepository>;

    employees = { employeeExistsInOrganization: jest.fn() } as unknown as jest.Mocked<ManagementReportingEmployeeRepository>;
    audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditService>;

    service = new CorrespondenceService(correspondence, employees, audit);
  });

  describe('create', () => {
    it('rejects an owner outside the target organization', async () => {
      employees.employeeExistsInOrganization.mockResolvedValue(false);

      await expect(
        service.create('tenant-1', 'org-1', makeDto({ ownerEmployeeId: 'emp-9' }), makeActor()),
      ).rejects.toThrow(NotFoundException);
      expect(correspondence.create).not.toHaveBeenCalled();
    });

    it('creates the record and records an audit entry', async () => {
      correspondence.create.mockResolvedValue(makeRecord());

      const result = await service.create('tenant-1', 'org-1', makeDto(), makeActor());

      expect(result.id).toBe('correspondence-1');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'management_reporting.correspondence_created', resourceId: 'correspondence-1' }),
      );
    });

    it("flattens the owner relation into ownerName, never exposing the nested object", async () => {
      correspondence.create.mockResolvedValue(
        makeRecord({ ownerEmployeeId: 'emp-1', owner: { id: 'emp-1', firstName: 'Ama', lastName: 'Owusu' } }),
      );

      const result = await service.create('tenant-1', 'org-1', makeDto(), makeActor());

      expect(result.ownerName).toBe('Ama Owusu');
      expect(result).not.toHaveProperty('owner');
    });
  });

  describe('findById / update - organization scope', () => {
    it("rejects an ORG_ADMIN acting on a different organization's record", async () => {
      correspondence.findById.mockResolvedValue(makeRecord({ organizationId: 'org-9' }));
      const actor = makeActor({ role: SystemRole.ORG_ADMIN, organizationId: 'org-1' });

      await expect(service.findById('tenant-1', 'correspondence-1', actor)).rejects.toThrow(ForbiddenException);
    });

    it("allows an ORG_ADMIN acting on their own organization's record", async () => {
      correspondence.findById.mockResolvedValue(makeRecord({ organizationId: 'org-1' }));
      const actor = makeActor({ role: SystemRole.ORG_ADMIN, organizationId: 'org-1' });

      await expect(service.findById('tenant-1', 'correspondence-1', actor)).resolves.toMatchObject({
        id: 'correspondence-1',
      });
    });

    it('throws NotFoundException for a missing record', async () => {
      correspondence.findById.mockResolvedValue(null);

      await expect(service.findById('tenant-1', 'missing', makeActor())).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('rejects reassigning the owner to an employee outside the record\'s organization', async () => {
      correspondence.findById.mockResolvedValue(makeRecord());
      employees.employeeExistsInOrganization.mockResolvedValue(false);

      await expect(
        service.update('tenant-1', 'correspondence-1', { ownerEmployeeId: 'emp-9' }, makeActor()),
      ).rejects.toThrow(NotFoundException);
      expect(correspondence.update).not.toHaveBeenCalled();
    });

    it('clears the owner when set to null', async () => {
      correspondence.findById.mockResolvedValue(makeRecord({ ownerEmployeeId: 'emp-1' }));
      correspondence.update.mockResolvedValue(makeRecord({ ownerEmployeeId: null }));

      await service.update('tenant-1', 'correspondence-1', { ownerEmployeeId: null }, makeActor());

      expect(correspondence.update).toHaveBeenCalledWith(
        'tenant-1',
        'correspondence-1',
        expect.objectContaining({ ownerEmployeeId: null }),
      );
    });

    it('updates status and records an audit entry', async () => {
      correspondence.findById.mockResolvedValue(makeRecord());
      correspondence.update.mockResolvedValue(makeRecord({ status: CorrespondenceStatus.CLOSED }));

      const result = await service.update(
        'tenant-1',
        'correspondence-1',
        { status: CorrespondenceStatus.CLOSED },
        makeActor(),
      );

      expect(result.status).toBe('CLOSED');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'management_reporting.correspondence_updated' }),
      );
    });
  });
});
