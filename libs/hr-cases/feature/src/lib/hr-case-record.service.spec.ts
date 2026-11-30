import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { HrCaseRecordAccessGrant } from '@prisma/client';
import { HrCaseRecordRepository, HrCaseRecordWithRelations, HrCaseUserName } from '@africahr/hr-cases-data-access';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { HrCaseRecordService } from './hr-case-record.service';

describe('HrCaseRecordService', () => {
  let service: HrCaseRecordService;
  let cases: jest.Mocked<HrCaseRecordRepository>;
  let audit: jest.Mocked<AuditService>;

  function makeActor(overrides: Partial<RequestUser> = {}): RequestUser {
    return {
      sub: 'actor-1',
      email: 'actor@test.com',
      role: SystemRole.HR_MANAGER,
      tenantId: 'tenant-1',
      organizationId: null,
      organizationUnitId: null,
      iat: 0,
      exp: 0,
      ...overrides,
    };
  }

  function makeGrant(overrides: Partial<HrCaseRecordAccessGrant> = {}): HrCaseRecordAccessGrant {
    return {
      id: 'grant-1',
      tenantId: 'tenant-1',
      caseRecordId: 'case-1',
      granteeUserId: 'user-2',
      createdAt: new Date('2026-11-01T00:00:00Z'),
      createdBy: 'actor-1',
      ...overrides,
    };
  }

  function makeRecord(overrides: Partial<HrCaseRecordWithRelations> = {}): HrCaseRecordWithRelations {
    return {
      id: 'case-1',
      tenantId: 'tenant-1',
      employeeId: 'employee-1',
      category: 'Grievance',
      summary: 'Summary text',
      details: null,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-01T00:00:00Z'),
      deletedAt: null,
      createdBy: 'actor-1',
      updatedBy: 'actor-1',
      employee: { id: 'employee-1', firstName: 'Ama', lastName: 'Boateng' },
      accessGrants: [],
      ...overrides,
    };
  }

  function makeUser(overrides: Partial<HrCaseUserName> = {}): HrCaseUserName {
    return { id: 'user-2', firstName: 'Kofi', lastName: 'Mensah', email: 'kofi@test.com', ...overrides };
  }

  beforeEach(() => {
    cases = {
      create: jest.fn(),
      findById: jest.fn(),
      listForTenant: jest.fn(),
      listForEmployee: jest.fn(),
      listForGrantee: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      employeeExistsInTenant: jest.fn(),
      addGrant: jest.fn(),
      removeGrant: jest.fn(),
      findUsersByIds: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<HrCaseRecordRepository>;
    audit = { record: jest.fn() } as unknown as jest.Mocked<AuditService>;

    service = new HrCaseRecordService(cases, audit);
  });

  describe('findById', () => {
    it('allows an HR_CASE_RECORD_MANAGE holder regardless of grants', async () => {
      cases.findById.mockResolvedValue(makeRecord());

      await expect(service.findById('tenant-1', 'case-1', makeActor())).resolves.toMatchObject({ id: 'case-1' });
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'hr_case_record.viewed', resourceId: 'case-1' }),
      );
    });

    it('allows a user explicitly granted access even without the permission', async () => {
      cases.findById.mockResolvedValue(makeRecord({ accessGrants: [makeGrant({ granteeUserId: 'user-3' })] }));

      await expect(
        service.findById('tenant-1', 'case-1', makeActor({ sub: 'user-3', role: SystemRole.EMPLOYEE })),
      ).resolves.toMatchObject({ id: 'case-1' });
    });

    it('rejects a user with neither the permission nor a grant', async () => {
      cases.findById.mockResolvedValue(makeRecord({ accessGrants: [makeGrant({ granteeUserId: 'user-2' })] }));

      await expect(
        service.findById('tenant-1', 'case-1', makeActor({ sub: 'user-3', role: SystemRole.EMPLOYEE })),
      ).rejects.toThrow(ForbiddenException);
      expect(audit.record).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the record does not exist', async () => {
      cases.findById.mockResolvedValue(null);

      await expect(service.findById('tenant-1', 'missing', makeActor())).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('throws NotFoundException when the employee does not belong to the tenant', async () => {
      cases.employeeExistsInTenant.mockResolvedValue(false);

      await expect(
        service.create('tenant-1', { employeeId: 'employee-9', category: 'Grievance', summary: 'x' }, makeActor()),
      ).rejects.toThrow(NotFoundException);
      expect(cases.create).not.toHaveBeenCalled();
    });

    it('creates the record and audits it', async () => {
      cases.employeeExistsInTenant.mockResolvedValue(true);
      cases.create.mockResolvedValue(makeRecord());
      cases.findById.mockResolvedValue(makeRecord());

      await service.create('tenant-1', { employeeId: 'employee-1', category: 'Grievance', summary: 'x' }, makeActor());

      expect(cases.create).toHaveBeenCalledWith('tenant-1', 'employee-1', 'Grievance', 'x', undefined, 'actor-1');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'hr_case_record.created', resourceId: 'case-1' }),
      );
    });
  });

  describe('addGrant', () => {
    it('throws ConflictException when the user already has access', async () => {
      cases.findById.mockResolvedValue(makeRecord({ accessGrants: [makeGrant({ granteeUserId: 'user-2' })] }));
      cases.findUsersByIds.mockResolvedValue([makeUser()]);

      await expect(service.addGrant('tenant-1', 'case-1', 'user-2', makeActor())).rejects.toThrow(ConflictException);
      expect(cases.addGrant).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the grantee user does not exist', async () => {
      cases.findById.mockResolvedValue(makeRecord());
      cases.findUsersByIds.mockResolvedValue([]);

      await expect(service.addGrant('tenant-1', 'case-1', 'user-9', makeActor())).rejects.toThrow(NotFoundException);
    });

    it('grants access and audits it', async () => {
      cases.findById.mockResolvedValueOnce(makeRecord()).mockResolvedValueOnce(makeRecord({ accessGrants: [makeGrant()] }));
      cases.findUsersByIds.mockResolvedValue([makeUser()]);

      await service.addGrant('tenant-1', 'case-1', 'user-2', makeActor());

      expect(cases.addGrant).toHaveBeenCalledWith('tenant-1', 'case-1', 'user-2', 'actor-1');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'hr_case_record.grant_added', metadata: { granteeUserId: 'user-2' } }),
      );
    });
  });
});
