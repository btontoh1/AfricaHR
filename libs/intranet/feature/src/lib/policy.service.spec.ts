import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AudienceScope } from '@prisma/client';
import { AuditService } from '@africahr/platform-audit';
import { StorageService } from '@africahr/platform-storage';
import {
  IntranetEligibleEmployee,
  IntranetEmployeeRepository,
  PolicyAcknowledgementRepository,
  PolicyRepository,
  PolicyWithOwner,
} from '@africahr/intranet-data-access';
import { PolicyService } from './policy.service';
import { CreatePolicyDto } from './dto/create-policy.dto';

describe('PolicyService', () => {
  let service: PolicyService;
  let policies: jest.Mocked<PolicyRepository>;
  let acknowledgements: jest.Mocked<PolicyAcknowledgementRepository>;
  let employees: jest.Mocked<IntranetEmployeeRepository>;
  let storage: jest.Mocked<StorageService>;
  let audit: jest.Mocked<AuditService>;

  const employee: IntranetEligibleEmployee = {
    id: 'employee-1',
    userId: 'user-1',
    organizationId: 'org-1',
    organizationUnitId: 'unit-1',
    managerId: null,
    firstName: 'Ama',
    lastName: 'Owusu',
  };

  function makePolicy(overrides: Partial<PolicyWithOwner> = {}): PolicyWithOwner {
    return {
      id: 'policy-1',
      tenantId: 'tenant-1',
      title: 'Leave Policy',
      folder: 'Leave',
      storageKey: 'policies/tenant-1/leave.pdf',
      fileName: 'leave.pdf',
      version: 1,
      supersedesId: null,
      audienceScope: 'TENANT' as AudienceScope,
      organizationId: null,
      organizationUnitId: null,
      ownerEmployeeId: null,
      reviewDate: null,
      owner: null,
      publishedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      createdBy: 'actor-1',
      updatedBy: 'actor-1',
      ...overrides,
    };
  }

  function makeDto(overrides: Partial<CreatePolicyDto> = {}): CreatePolicyDto {
    return {
      title: 'Leave Policy',
      folder: 'Leave',
      fileName: 'leave.pdf',
      storageKey: 'policies/tenant-1/leave.pdf',
      audienceScope: 'TENANT' as AudienceScope,
      ...overrides,
    };
  }

  beforeEach(() => {
    policies = {
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      findById: jest.fn(),
      listAll: jest.fn(),
      listVisibleTo: jest.fn(),
      organizationExistsInTenant: jest.fn(),
      organizationUnitExistsInTenant: jest.fn(),
      employeeExistsInTenant: jest.fn(),
    } as unknown as jest.Mocked<PolicyRepository>;

    acknowledgements = {
      findOne: jest.fn(),
      create: jest.fn(),
      listForPolicy: jest.fn(),
      listPolicyIdsAcknowledgedByEmployee: jest.fn(),
    } as unknown as jest.Mocked<PolicyAcknowledgementRepository>;

    employees = {
      findByUserId: jest.fn(),
      findById: jest.fn(),
    } as unknown as jest.Mocked<IntranetEmployeeRepository>;

    storage = {
      getUploadUrl: jest.fn().mockResolvedValue('https://storage.example.com/upload'),
      getViewUrl: jest.fn().mockResolvedValue('https://storage.example.com/view'),
      objectExists: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<StorageService>;

    audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditService>;

    service = new PolicyService(policies, acknowledgements, employees, storage, audit);
  });

  describe('create', () => {
    it('rejects an inconsistent audience before touching storage or the repository', async () => {
      const dto = makeDto({ audienceScope: 'ORGANIZATION' as AudienceScope });

      await expect(service.create('tenant-1', dto, 'actor-1')).rejects.toThrow(BadRequestException);
      expect(storage.objectExists).not.toHaveBeenCalled();
      expect(policies.create).not.toHaveBeenCalled();
    });

    it('rejects an organizationId that does not belong to the tenant', async () => {
      policies.organizationExistsInTenant.mockResolvedValue(false);
      const dto = makeDto({ audienceScope: 'ORGANIZATION' as AudienceScope, organizationId: 'org-9' });

      await expect(service.create('tenant-1', dto, 'actor-1')).rejects.toThrow(NotFoundException);
    });

    it('refuses to publish when the object was never actually uploaded to storage', async () => {
      storage.objectExists.mockResolvedValue(false);

      await expect(service.create('tenant-1', makeDto(), 'actor-1')).rejects.toThrow(BadRequestException);
      expect(policies.create).not.toHaveBeenCalled();
    });

    it('confirms the upload landed in storage, then creates version 1 with no supersedesId', async () => {
      policies.create.mockResolvedValue(makePolicy());

      const result = await service.create('tenant-1', makeDto(), 'actor-1');

      expect(storage.objectExists).toHaveBeenCalledWith('policies/tenant-1/leave.pdf');
      expect(policies.create).toHaveBeenCalledWith(
        expect.objectContaining({ tenantId: 'tenant-1', storageKey: 'policies/tenant-1/leave.pdf', version: 1, supersedesId: undefined }),
      );
      expect(result).toEqual(expect.objectContaining({ id: 'policy-1', title: 'Leave Policy' }));
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'intranet.policy_published', resourceId: 'policy-1' }),
      );
    });

    it('bumps the version and links supersedesId when replacing an earlier policy', async () => {
      policies.findById.mockResolvedValue(makePolicy({ id: 'policy-old', version: 2 }));
      policies.create.mockResolvedValue(makePolicy({ id: 'policy-new', version: 3, supersedesId: 'policy-old' }));

      await service.create('tenant-1', makeDto({ supersedesId: 'policy-old' }), 'actor-1');

      expect(policies.create).toHaveBeenCalledWith(expect.objectContaining({ version: 3, supersedesId: 'policy-old' }));
    });

    it('throws when supersedesId does not resolve to a real policy', async () => {
      policies.findById.mockResolvedValue(null);

      await expect(
        service.create('tenant-1', makeDto({ supersedesId: 'missing' }), 'actor-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects an ownerEmployeeId that does not belong to the tenant', async () => {
      policies.employeeExistsInTenant.mockResolvedValue(false);

      await expect(
        service.create('tenant-1', makeDto({ ownerEmployeeId: 'employee-9' }), 'actor-1'),
      ).rejects.toThrow(NotFoundException);
      expect(policies.create).not.toHaveBeenCalled();
    });

    it('passes ownerEmployeeId and a parsed reviewDate through to the repository', async () => {
      policies.employeeExistsInTenant.mockResolvedValue(true);
      policies.create.mockResolvedValue(makePolicy());

      await service.create(
        'tenant-1',
        makeDto({ ownerEmployeeId: 'employee-1', reviewDate: '2027-01-01' }),
        'actor-1',
      );

      expect(policies.create).toHaveBeenCalledWith(
        expect.objectContaining({ ownerEmployeeId: 'employee-1', reviewDate: new Date('2027-01-01') }),
      );
    });
  });

  describe('createUploadUrl', () => {
    it('mints a presigned URL keyed under the tenant, without writing anything to the database', async () => {
      const result = await service.createUploadUrl('tenant-1', {
        fileName: 'leave.pdf',
        contentType: 'application/pdf',
      });

      expect(storage.getUploadUrl).toHaveBeenCalledWith(expect.stringContaining('policies/tenant-1/'), 'application/pdf');
      expect(result.uploadUrl).toBe('https://storage.example.com/upload');
      expect(result.storageKey).toContain('policies/tenant-1/');
      expect(policies.create).not.toHaveBeenCalled();
    });
  });

  describe('listAll', () => {
    it('flattens the owner relation into ownerName', async () => {
      policies.listAll.mockResolvedValue([
        makePolicy({ ownerEmployeeId: 'employee-1', owner: { id: 'employee-1', firstName: 'Ama', lastName: 'Owusu' } }),
        makePolicy({ id: 'policy-2' }),
      ]);

      const result = await service.listAll('tenant-1');

      expect(result[0].ownerName).toBe('Ama Owusu');
      expect(result[1].ownerName).toBeNull();
    });
  });

  describe('update', () => {
    it('throws when the policy does not exist', async () => {
      policies.findById.mockResolvedValue(null);

      await expect(service.update('tenant-1', 'missing', {}, 'actor-1')).rejects.toThrow(NotFoundException);
    });

    it('rejects an ownerEmployeeId that does not belong to the tenant', async () => {
      policies.findById.mockResolvedValue(makePolicy());
      policies.employeeExistsInTenant.mockResolvedValue(false);

      await expect(
        service.update('tenant-1', 'policy-1', { ownerEmployeeId: 'employee-9' }, 'actor-1'),
      ).rejects.toThrow(NotFoundException);
      expect(policies.update).not.toHaveBeenCalled();
    });

    it('clears the owner and review date when both are set to null', async () => {
      policies.findById.mockResolvedValue(makePolicy());
      policies.update.mockResolvedValue(makePolicy({ ownerEmployeeId: null, reviewDate: null, owner: null }));

      await service.update('tenant-1', 'policy-1', { ownerEmployeeId: null, reviewDate: null }, 'actor-1');

      expect(policies.update).toHaveBeenCalledWith('tenant-1', 'policy-1', {
        ownerEmployeeId: null,
        reviewDate: null,
        updatedBy: 'actor-1',
      });
    });

    it('sets a new owner and review date, recording an audit entry', async () => {
      policies.findById.mockResolvedValue(makePolicy());
      policies.employeeExistsInTenant.mockResolvedValue(true);
      policies.update.mockResolvedValue(
        makePolicy({ ownerEmployeeId: 'employee-2', owner: { id: 'employee-2', firstName: 'Kwame', lastName: 'Asante' } }),
      );

      const result = await service.update(
        'tenant-1',
        'policy-1',
        { ownerEmployeeId: 'employee-2', reviewDate: '2027-06-01' },
        'actor-1',
      );

      expect(policies.update).toHaveBeenCalledWith('tenant-1', 'policy-1', {
        ownerEmployeeId: 'employee-2',
        reviewDate: new Date('2027-06-01'),
        updatedBy: 'actor-1',
      });
      expect(result.ownerName).toBe('Kwame Asante');
      expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'intranet.policy_updated' }));
    });
  });

  describe('delete', () => {
    it('throws when the policy does not exist', async () => {
      policies.findById.mockResolvedValue(null);

      await expect(service.delete('tenant-1', 'missing', 'actor-1')).rejects.toThrow(NotFoundException);
      expect(policies.softDelete).not.toHaveBeenCalled();
    });

    it('soft-deletes the policy and records an audit entry', async () => {
      policies.findById.mockResolvedValue(makePolicy());
      policies.softDelete.mockResolvedValue(makePolicy({ deletedAt: new Date() }));

      await service.delete('tenant-1', 'policy-1', 'actor-1');

      expect(policies.softDelete).toHaveBeenCalledWith('tenant-1', 'policy-1', 'actor-1');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'intranet.policy_deleted', resourceId: 'policy-1' }),
      );
    });
  });

  describe('listForSelf', () => {
    it('rejects a caller with no linked employee record', async () => {
      employees.findByUserId.mockResolvedValue(null);

      await expect(service.listForSelf('tenant-1', 'user-9')).rejects.toThrow(ForbiddenException);
    });

    it('flags which visible policies the employee has already acknowledged', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      policies.listVisibleTo.mockResolvedValue([makePolicy({ id: 'policy-1' }), makePolicy({ id: 'policy-2' })]);
      acknowledgements.listPolicyIdsAcknowledgedByEmployee.mockResolvedValue(['policy-1']);

      const result = await service.listForSelf('tenant-1', 'user-1');

      expect(policies.listVisibleTo).toHaveBeenCalledWith('tenant-1', {
        organizationId: 'org-1',
        organizationUnitId: 'unit-1',
      });
      expect(result.find((p) => p.id === 'policy-1')?.acknowledgedByMe).toBe(true);
      expect(result.find((p) => p.id === 'policy-2')?.acknowledgedByMe).toBe(false);
    });
  });

  describe('acknowledge', () => {
    it('rejects a policy outside the employee\'s audience', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      policies.findById.mockResolvedValue(
        makePolicy({ audienceScope: 'ORGANIZATION' as AudienceScope, organizationId: 'org-9' }),
      );

      await expect(service.acknowledge('tenant-1', 'user-1', 'policy-1')).rejects.toThrow(ForbiddenException);
      expect(acknowledgements.create).not.toHaveBeenCalled();
    });

    it('is idempotent - acknowledging twice does not insert twice', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      policies.findById.mockResolvedValue(makePolicy());
      acknowledgements.findOne.mockResolvedValue({
        id: 'ack-1',
        tenantId: 'tenant-1',
        policyId: 'policy-1',
        employeeId: 'employee-1',
        readAt: new Date(),
      });

      await service.acknowledge('tenant-1', 'user-1', 'policy-1');

      expect(acknowledgements.create).not.toHaveBeenCalled();
    });

    it('creates the acknowledgement on first read', async () => {
      employees.findByUserId.mockResolvedValue(employee);
      policies.findById.mockResolvedValue(makePolicy());
      acknowledgements.findOne.mockResolvedValue(null);

      await service.acknowledge('tenant-1', 'user-1', 'policy-1');

      expect(acknowledgements.create).toHaveBeenCalledWith('tenant-1', 'policy-1', 'employee-1');
    });
  });
});
