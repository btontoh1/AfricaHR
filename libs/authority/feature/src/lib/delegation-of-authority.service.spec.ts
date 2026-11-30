import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { DelegationOfAuthority, DelegationOfAuthorityLimit, Prisma } from '@prisma/client';
import { AuthorityEmployeeRepository, DelegationOfAuthorityRepository } from '@africahr/authority-data-access';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser, SystemRole } from '@africahr/platform-auth';
import { DelegationOfAuthorityService } from './delegation-of-authority.service';
import { CreateDelegationOfAuthorityDto } from './dto/create-delegation-of-authority.dto';

describe('DelegationOfAuthorityService', () => {
  let service: DelegationOfAuthorityService;
  let delegations: jest.Mocked<DelegationOfAuthorityRepository>;
  let employees: jest.Mocked<AuthorityEmployeeRepository>;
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

  function makeLimit(overrides: Partial<DelegationOfAuthorityLimit> = {}): DelegationOfAuthorityLimit {
    return {
      id: 'limit-1',
      tenantId: 'tenant-1',
      delegationId: 'delegation-1',
      sortOrder: 0,
      decisionType: 'Expenditure approval',
      authorityLevel: 'UP_TO_LIMIT',
      limitAmount: new Prisma.Decimal(5000),
      currency: 'GHS',
      notes: null,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      ...overrides,
    };
  }

  function makeDelegation(overrides: Partial<DelegationOfAuthority> = {}): DelegationOfAuthority {
    return {
      id: 'delegation-1',
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      roleName: 'Director',
      notes: null,
      createdAt: new Date('2026-11-01T00:00:00Z'),
      updatedAt: new Date('2026-11-01T00:00:00Z'),
      deletedAt: null,
      createdBy: 'actor-1',
      updatedBy: 'actor-1',
      ...overrides,
    };
  }

  function makeCreateDto(overrides: Partial<CreateDelegationOfAuthorityDto> = {}): CreateDelegationOfAuthorityDto {
    return {
      organizationId: 'org-1',
      roleName: 'Director',
      limits: [{ decisionType: 'Expenditure approval', authorityLevel: 'UP_TO_LIMIT', limitAmount: 5000, currency: 'GHS' }],
      ...overrides,
    };
  }

  beforeEach(() => {
    delegations = {
      create: jest.fn(),
      findById: jest.fn(),
      findByRoleName: jest.fn(),
      listByOrganization: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      organizationExistsInTenant: jest.fn(),
      setLimits: jest.fn(),
    } as unknown as jest.Mocked<DelegationOfAuthorityRepository>;

    employees = {
      findByUserId: jest.fn(),
    } as unknown as jest.Mocked<AuthorityEmployeeRepository>;

    audit = { record: jest.fn().mockResolvedValue(undefined) } as unknown as jest.Mocked<AuditService>;

    service = new DelegationOfAuthorityService(delegations, employees, audit);
  });

  describe('listForSelf', () => {
    it('rejects a caller with no linked employee record', async () => {
      employees.findByUserId.mockResolvedValue(null);

      await expect(service.listForSelf('tenant-1', 'user-9')).rejects.toThrow(ForbiddenException);
    });

    it("lists the caller's own company's delegations", async () => {
      employees.findByUserId.mockResolvedValue({ id: 'employee-1', organizationId: 'org-1' });
      delegations.listByOrganization.mockResolvedValue([{ ...makeDelegation(), limits: [] }]);

      const result = await service.listForSelf('tenant-1', 'user-1');

      expect(delegations.listByOrganization).toHaveBeenCalledWith('tenant-1', 'org-1');
      expect(result).toHaveLength(1);
    });
  });

  describe('create', () => {
    it('throws when the organization does not belong to the tenant', async () => {
      delegations.organizationExistsInTenant.mockResolvedValue(false);

      await expect(service.create('tenant-1', makeCreateDto(), makeActor())).rejects.toThrow(NotFoundException);
    });

    it('rejects a duplicate role name within the same organization', async () => {
      delegations.organizationExistsInTenant.mockResolvedValue(true);
      delegations.findByRoleName.mockResolvedValue(makeDelegation());

      await expect(service.create('tenant-1', makeCreateDto(), makeActor())).rejects.toThrow(ConflictException);
    });

    it('rejects a limit missing an amount when UP_TO_LIMIT', async () => {
      delegations.organizationExistsInTenant.mockResolvedValue(true);
      delegations.findByRoleName.mockResolvedValue(null);

      await expect(
        service.create(
          'tenant-1',
          makeCreateDto({ limits: [{ decisionType: 'Expenditure approval', authorityLevel: 'UP_TO_LIMIT' }] }),
          makeActor(),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(delegations.create).not.toHaveBeenCalled();
    });

    it('rejects a NONE limit carrying a stray amount', async () => {
      delegations.organizationExistsInTenant.mockResolvedValue(true);
      delegations.findByRoleName.mockResolvedValue(null);

      await expect(
        service.create(
          'tenant-1',
          makeCreateDto({
            limits: [{ decisionType: 'Discount approval', authorityLevel: 'NONE', limitAmount: 100, currency: 'GHS' }],
          }),
          makeActor(),
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates the delegation and its limits, and records an audit entry', async () => {
      delegations.organizationExistsInTenant.mockResolvedValue(true);
      delegations.findByRoleName.mockResolvedValue(null);
      delegations.create.mockResolvedValue(makeDelegation());
      delegations.setLimits.mockResolvedValue([makeLimit()]);

      const result = await service.create('tenant-1', makeCreateDto(), makeActor());

      expect(delegations.create).toHaveBeenCalledWith('tenant-1', 'org-1', 'Director', undefined, 'actor-1');
      expect(result.limits[0]).toMatchObject({ decisionType: 'Expenditure approval', limitAmount: 5000, currency: 'GHS' });
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'delegation_of_authority.created', resourceId: 'delegation-1' }),
      );
    });
  });

  describe('update', () => {
    it('throws when the delegation does not exist', async () => {
      delegations.findById.mockResolvedValue(null);

      await expect(service.update('tenant-1', 'missing', {}, makeActor())).rejects.toThrow(NotFoundException);
    });

    it('rejects renaming onto an existing role in the same organization', async () => {
      delegations.findById.mockResolvedValue({ ...makeDelegation(), limits: [] });
      delegations.findByRoleName.mockResolvedValue(makeDelegation({ id: 'delegation-2', roleName: 'Secretary' }));

      await expect(
        service.update('tenant-1', 'delegation-1', { roleName: 'Secretary' }, makeActor()),
      ).rejects.toThrow(ConflictException);
    });

    it('leaves existing limits untouched when none are provided', async () => {
      delegations.findById.mockResolvedValue({ ...makeDelegation(), limits: [makeLimit()] });
      delegations.update.mockResolvedValue(makeDelegation({ roleName: 'Managing Director' }));

      const result = await service.update('tenant-1', 'delegation-1', { roleName: 'Managing Director' }, makeActor());

      expect(delegations.setLimits).not.toHaveBeenCalled();
      expect(result.limits).toHaveLength(1);
    });

    it('replaces limits wholesale when provided', async () => {
      delegations.findById.mockResolvedValue({ ...makeDelegation(), limits: [makeLimit()] });
      delegations.update.mockResolvedValue(makeDelegation());
      delegations.setLimits.mockResolvedValue([makeLimit({ id: 'limit-2', decisionType: 'Payment plans', authorityLevel: 'NONE', limitAmount: null, currency: null })]);

      const result = await service.update(
        'tenant-1',
        'delegation-1',
        { limits: [{ decisionType: 'Payment plans', authorityLevel: 'NONE' }] },
        makeActor(),
      );

      expect(delegations.setLimits).toHaveBeenCalledWith('tenant-1', 'delegation-1', [
        expect.objectContaining({ decisionType: 'Payment plans', authorityLevel: 'NONE' }),
      ]);
      expect(result.limits[0].decisionType).toBe('Payment plans');
    });
  });

  describe('softDelete', () => {
    it('throws when the delegation does not exist', async () => {
      delegations.findById.mockResolvedValue(null);

      await expect(service.softDelete('tenant-1', 'missing', makeActor())).rejects.toThrow(NotFoundException);
    });

    it('soft-deletes and records an audit entry', async () => {
      delegations.findById.mockResolvedValue({ ...makeDelegation(), limits: [] });

      await service.softDelete('tenant-1', 'delegation-1', makeActor());

      expect(delegations.softDelete).toHaveBeenCalledWith('tenant-1', 'delegation-1', 'actor-1');
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'delegation_of_authority.deleted', resourceId: 'delegation-1' }),
      );
    });
  });

  describe('findById', () => {
    it('throws when not found', async () => {
      delegations.findById.mockResolvedValue(null);

      await expect(service.findById('tenant-1', 'missing')).rejects.toThrow(NotFoundException);
    });
  });
});
