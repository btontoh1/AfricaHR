import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DelegationOfAuthority, DelegationOfAuthorityLimit } from '@prisma/client';
import { isValidDelegationLimit } from '@africahr/authority-domain';
import {
  AuthorityEmployeeRepository,
  DelegationOfAuthorityLimitInput,
  DelegationOfAuthorityRepository,
} from '@africahr/authority-data-access';
import { AuditService } from '@africahr/platform-audit';
import { RequestUser } from '@africahr/platform-auth';
import { DelegationOfAuthorityLimitDto } from './dto/delegation-of-authority-limit.dto';
import { CreateDelegationOfAuthorityDto } from './dto/create-delegation-of-authority.dto';
import { UpdateDelegationOfAuthorityDto } from './dto/update-delegation-of-authority.dto';
import { DelegationOfAuthorityResponseDto } from './dto/delegation-of-authority-response.dto';

/**
 * One row per role within a company - a reference table only in this
 * phase (see DelegationOfAuthority's own schema comment): it documents who
 * can approve what, up to what limit, it does not gate any approval
 * workflow yet. TENANT_ADMIN/HR_MANAGER/PLATFORM_ADMIN only
 * (DELEGATION_OF_AUTHORITY_MANAGE) - reading is open to any tenant member
 * (see DelegationOfAuthorityController), since staff need to know what
 * they themselves are and are not authorized to approve.
 */
@Injectable()
export class DelegationOfAuthorityService {
  constructor(
    private readonly delegations: DelegationOfAuthorityRepository,
    private readonly employees: AuthorityEmployeeRepository,
    private readonly audit: AuditService,
  ) {}

  /**
   * Self-service: a plain EMPLOYEE holds no ORGANIZATION_READ, so they
   * cannot pick a company the way an admin does - this resolves their own
   * company from their Employee record instead, entirely server-side (same
   * reasoning as WeeklyReportService.getMyTemplateQuestions resolving the
   * caller's own department without a picker).
   */
  async listForSelf(tenantId: string, userId: string): Promise<DelegationOfAuthorityResponseDto[]> {
    const employee = await this.employees.findByUserId(tenantId, userId);
    if (!employee) {
      throw new ForbiddenException('No employee record linked to this account');
    }
    return this.listByOrganization(tenantId, employee.organizationId);
  }

  async create(
    tenantId: string,
    dto: CreateDelegationOfAuthorityDto,
    actor: RequestUser,
  ): Promise<DelegationOfAuthorityResponseDto> {
    const belongsToTenant = await this.delegations.organizationExistsInTenant(tenantId, dto.organizationId);
    if (!belongsToTenant) {
      throw new NotFoundException(`Organization "${dto.organizationId}" not found`);
    }

    const existing = await this.delegations.findByRoleName(tenantId, dto.organizationId, dto.roleName);
    if (existing) {
      throw new ConflictException(`A delegation of authority for "${dto.roleName}" already exists for this organization`);
    }

    this.assertValidLimits(dto.limits);

    const delegation = await this.delegations.create(tenantId, dto.organizationId, dto.roleName, dto.notes, actor.sub);
    const limits = await this.delegations.setLimits(tenantId, delegation.id, this.toLimitInputs(dto.limits));

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'delegation_of_authority.created',
      resourceType: 'DelegationOfAuthority',
      resourceId: delegation.id,
    });

    return this.toDto(delegation, limits);
  }

  async findById(tenantId: string, id: string): Promise<DelegationOfAuthorityResponseDto> {
    const delegation = await this.delegations.findById(tenantId, id);
    if (!delegation) {
      throw new NotFoundException(`Delegation of authority "${id}" not found`);
    }
    return this.toDto(delegation, delegation.limits);
  }

  async listByOrganization(tenantId: string, organizationId: string): Promise<DelegationOfAuthorityResponseDto[]> {
    const delegations = await this.delegations.listByOrganization(tenantId, organizationId);
    return delegations.map((delegation) => this.toDto(delegation, delegation.limits));
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateDelegationOfAuthorityDto,
    actor: RequestUser,
  ): Promise<DelegationOfAuthorityResponseDto> {
    const existing = await this.delegations.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`Delegation of authority "${id}" not found`);
    }

    if (dto.roleName && dto.roleName !== existing.roleName) {
      const nameTaken = await this.delegations.findByRoleName(tenantId, existing.organizationId, dto.roleName);
      if (nameTaken) {
        throw new ConflictException(
          `A delegation of authority for "${dto.roleName}" already exists for this organization`,
        );
      }
    }

    const delegation = await this.delegations.update(
      tenantId,
      id,
      { roleName: dto.roleName, notes: dto.notes },
      actor.sub,
    );

    let limits = existing.limits;
    if (dto.limits) {
      this.assertValidLimits(dto.limits);
      limits = await this.delegations.setLimits(tenantId, id, this.toLimitInputs(dto.limits));
    }

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'delegation_of_authority.updated',
      resourceType: 'DelegationOfAuthority',
      resourceId: id,
    });

    return this.toDto(delegation, limits);
  }

  async softDelete(tenantId: string, id: string, actor: RequestUser): Promise<void> {
    const existing = await this.delegations.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`Delegation of authority "${id}" not found`);
    }

    await this.delegations.softDelete(tenantId, id, actor.sub);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'delegation_of_authority.deleted',
      resourceType: 'DelegationOfAuthority',
      resourceId: id,
    });
  }

  private assertValidLimits(limits: DelegationOfAuthorityLimitDto[]): void {
    const allValid = limits.every((limit) =>
      isValidDelegationLimit({
        authorityLevel: limit.authorityLevel,
        limitAmount: limit.limitAmount ?? null,
        currency: limit.currency ?? null,
      }),
    );
    if (!allValid) {
      throw new BadRequestException(
        'Each limit needs an amount and currency when its authority level is UP_TO_LIMIT, and neither otherwise',
      );
    }
  }

  private toLimitInputs(limits: DelegationOfAuthorityLimitDto[]): DelegationOfAuthorityLimitInput[] {
    return limits.map((limit) => ({
      decisionType: limit.decisionType,
      authorityLevel: limit.authorityLevel,
      limitAmount: limit.limitAmount,
      currency: limit.currency,
      notes: limit.notes,
    }));
  }

  private toDto(
    delegation: DelegationOfAuthority,
    limits: DelegationOfAuthorityLimit[],
  ): DelegationOfAuthorityResponseDto {
    return {
      id: delegation.id,
      organizationId: delegation.organizationId,
      roleName: delegation.roleName,
      notes: delegation.notes,
      limits: limits.map((limit) => ({
        id: limit.id,
        sortOrder: limit.sortOrder,
        decisionType: limit.decisionType,
        authorityLevel: limit.authorityLevel,
        limitAmount: limit.limitAmount != null ? limit.limitAmount.toNumber() : undefined,
        currency: limit.currency,
        notes: limit.notes,
      })),
      createdAt: delegation.createdAt.toISOString(),
      updatedAt: delegation.updatedAt.toISOString(),
    };
  }
}
