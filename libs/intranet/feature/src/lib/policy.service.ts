import { randomUUID } from 'node:crypto';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Policy } from '@prisma/client';
import { isInAudience, validateAudience } from '@africahr/intranet-domain';
import {
  IntranetEmployeeRepository,
  PolicyAcknowledgementRepository,
  PolicyAudienceEmployee,
  PolicyRepository,
  PolicyWithOwner,
} from '@africahr/intranet-data-access';
import { AuditService } from '@africahr/platform-audit';
import { StorageService } from '@africahr/platform-storage';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { RequestPolicyUploadUrlDto } from './dto/request-policy-upload-url.dto';
import { PolicyUploadUrlResponseDto } from './dto/policy-upload-url-response.dto';
import { UpdatePolicyDto } from './dto/update-policy.dto';
import { PolicyResponseDto } from './dto/policy-response.dto';
import { PolicyAcknowledgementResponseDto } from './dto/policy-acknowledgement-response.dto';

export interface PolicyWithAcknowledgedFlag extends Policy {
  acknowledgedByMe?: boolean;
}

@Injectable()
export class PolicyService {
  constructor(
    private readonly policies: PolicyRepository,
    private readonly acknowledgements: PolicyAcknowledgementRepository,
    private readonly employees: IntranetEmployeeRepository,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  async create(tenantId: string, dto: CreatePolicyDto, actorId?: string): Promise<PolicyResponseDto> {
    const audienceError = validateAudience({
      audienceScope: dto.audienceScope,
      organizationId: dto.organizationId ?? null,
      organizationUnitId: dto.organizationUnitId ?? null,
    });
    if (audienceError) {
      throw new BadRequestException(audienceError);
    }

    if (dto.organizationId) {
      const belongsToTenant = await this.policies.organizationExistsInTenant(tenantId, dto.organizationId);
      if (!belongsToTenant) {
        throw new NotFoundException(`Organization "${dto.organizationId}" not found`);
      }
    }
    if (dto.organizationUnitId) {
      const belongsToTenant = await this.policies.organizationUnitExistsInTenant(tenantId, dto.organizationUnitId);
      if (!belongsToTenant) {
        throw new NotFoundException(`Organization unit "${dto.organizationUnitId}" not found`);
      }
    }

    let version = 1;
    if (dto.supersedesId) {
      const previous = await this.policies.findById(tenantId, dto.supersedesId);
      if (!previous) {
        throw new NotFoundException(`Policy "${dto.supersedesId}" not found`);
      }
      version = previous.version + 1;
    }

    if (dto.ownerEmployeeId) {
      const ownerExists = await this.policies.employeeExistsInTenant(tenantId, dto.ownerEmployeeId);
      if (!ownerExists) {
        throw new NotFoundException(`Employee "${dto.ownerEmployeeId}" not found`);
      }
    }

    // The object must actually be in storage before a policy that claims to
    // point at it exists - otherwise "published" in the list and "the file
    // is actually there" can disagree (see the NoSuchKey incident this
    // guards against). createUploadUrl below hands out the key; this is the
    // only place a Policy row gets written, and only once that key's object
    // is confirmed present.
    const exists = await this.storage.objectExists(dto.storageKey);
    if (!exists) {
      throw new BadRequestException(
        'The file upload has not finished yet - please wait a moment and try publishing again.',
      );
    }

    const policy = await this.policies.create({
      tenantId,
      title: dto.title,
      folder: dto.folder,
      storageKey: dto.storageKey,
      fileName: dto.fileName,
      version,
      supersedesId: dto.supersedesId,
      audienceScope: dto.audienceScope,
      organizationId: dto.organizationId,
      organizationUnitId: dto.organizationUnitId,
      ownerEmployeeId: dto.ownerEmployeeId,
      reviewDate: dto.reviewDate ? new Date(dto.reviewDate) : undefined,
      createdBy: actorId,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actorId ?? null,
      action: 'intranet.policy_published',
      resourceType: 'Policy',
      resourceId: policy.id,
      metadata: { title: dto.title, audienceScope: dto.audienceScope, version },
    });

    return this.toDto(policy);
  }

  /**
   * Step 1 of publishing a policy: mint a presigned PUT URL and the key it
   * targets, but write nothing to the database yet - create() (step 2,
   * above this comment in file order but called after the browser's PUT to
   * uploadUrl succeeds) is the only place a Policy row is written, and only
   * once that upload is confirmed. Keeping this a separate, DB-free call is
   * what makes that ordering possible.
   */
  async createUploadUrl(tenantId: string, dto: RequestPolicyUploadUrlDto): Promise<PolicyUploadUrlResponseDto> {
    const storageKey = `policies/${tenantId}/${randomUUID()}-${dto.fileName}`;
    const uploadUrl = await this.storage.getUploadUrl(storageKey, dto.contentType);
    return { uploadUrl, storageKey };
  }

  async update(tenantId: string, id: string, dto: UpdatePolicyDto, actorId?: string): Promise<PolicyResponseDto> {
    const existing = await this.policies.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`Policy "${id}" not found`);
    }

    if (dto.ownerEmployeeId) {
      const ownerExists = await this.policies.employeeExistsInTenant(tenantId, dto.ownerEmployeeId);
      if (!ownerExists) {
        throw new NotFoundException(`Employee "${dto.ownerEmployeeId}" not found`);
      }
    }

    const updated = await this.policies.update(tenantId, id, {
      ownerEmployeeId: dto.ownerEmployeeId,
      reviewDate: dto.reviewDate === null ? null : dto.reviewDate ? new Date(dto.reviewDate) : undefined,
      updatedBy: actorId,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actorId ?? null,
      action: 'intranet.policy_updated',
      resourceType: 'Policy',
      resourceId: id,
      metadata: { ownerEmployeeId: dto.ownerEmployeeId, reviewDate: dto.reviewDate },
    });

    return this.toDto(updated);
  }

  async delete(tenantId: string, id: string, actorId?: string): Promise<void> {
    const existing = await this.policies.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`Policy "${id}" not found`);
    }

    await this.policies.softDelete(tenantId, id, actorId);

    await this.audit.record({
      tenantId,
      actorUserId: actorId ?? null,
      action: 'intranet.policy_deleted',
      resourceType: 'Policy',
      resourceId: id,
      metadata: { title: existing.title },
    });
  }

  async listAll(tenantId: string): Promise<PolicyResponseDto[]> {
    const rows = await this.policies.listAll(tenantId);
    return rows.map((row) => this.toDto(row));
  }

  private toDto(policy: PolicyWithOwner): PolicyResponseDto {
    return {
      id: policy.id,
      title: policy.title,
      folder: policy.folder,
      fileName: policy.fileName,
      version: policy.version,
      supersedesId: policy.supersedesId,
      audienceScope: policy.audienceScope,
      organizationId: policy.organizationId,
      organizationUnitId: policy.organizationUnitId,
      publishedAt: policy.publishedAt.toISOString(),
      createdAt: policy.createdAt.toISOString(),
      updatedAt: policy.updatedAt.toISOString(),
      ownerEmployeeId: policy.ownerEmployeeId,
      ownerName: policy.owner ? `${policy.owner.firstName} ${policy.owner.lastName}` : null,
      reviewDate: policy.reviewDate ? policy.reviewDate.toISOString() : null,
    };
  }

  async getViewUrl(tenantId: string, id: string): Promise<string> {
    const policy = await this.policies.findById(tenantId, id);
    if (!policy) {
      throw new NotFoundException(`Policy "${id}" not found`);
    }
    return this.storage.getViewUrl(policy.storageKey, { fileName: policy.fileName });
  }

  async listAcknowledgements(tenantId: string, policyId: string): Promise<PolicyAcknowledgementResponseDto[]> {
    const policy = await this.policies.findById(tenantId, policyId);
    if (!policy) {
      throw new NotFoundException(`Policy "${policyId}" not found`);
    }
    const rows = await this.acknowledgements.listForPolicy(tenantId, policyId);
    return rows.map((row) => ({
      employeeId: row.employee.id,
      firstName: row.employee.firstName,
      lastName: row.employee.lastName,
      readAt: row.readAt.toISOString(),
    }));
  }

  async listForSelf(tenantId: string, userId: string): Promise<PolicyWithAcknowledgedFlag[]> {
    const employee = await this.requireEmployee(tenantId, userId);
    const audience: PolicyAudienceEmployee = {
      organizationId: employee.organizationId,
      organizationUnitId: employee.organizationUnitId,
    };
    const [visible, acknowledgedIds] = await Promise.all([
      this.policies.listVisibleTo(tenantId, audience),
      this.acknowledgements.listPolicyIdsAcknowledgedByEmployee(tenantId, employee.id),
    ]);
    const acknowledgedSet = new Set(acknowledgedIds);
    return visible.map((policy) => ({ ...policy, acknowledgedByMe: acknowledgedSet.has(policy.id) }));
  }

  async getViewUrlForSelf(tenantId: string, userId: string, policyId: string): Promise<string> {
    const employee = await this.requireEmployee(tenantId, userId);
    const policy = await this.requireVisiblePolicy(tenantId, policyId, employee);
    return this.storage.getViewUrl(policy.storageKey, { fileName: policy.fileName });
  }

  async acknowledge(tenantId: string, userId: string, policyId: string): Promise<void> {
    const employee = await this.requireEmployee(tenantId, userId);
    await this.requireVisiblePolicy(tenantId, policyId, employee);

    const existing = await this.acknowledgements.findOne(tenantId, policyId, employee.id);
    if (existing) {
      return;
    }
    await this.acknowledgements.create(tenantId, policyId, employee.id);
  }

  private async requireEmployee(tenantId: string, userId: string) {
    const employee = await this.employees.findByUserId(tenantId, userId);
    if (!employee) {
      throw new ForbiddenException('No employee record linked to this account');
    }
    return employee;
  }

  private async requireVisiblePolicy(
    tenantId: string,
    policyId: string,
    employee: PolicyAudienceEmployee,
  ): Promise<Policy> {
    const policy = await this.policies.findById(tenantId, policyId);
    if (!policy) {
      throw new NotFoundException(`Policy "${policyId}" not found`);
    }
    if (
      !isInAudience(
        {
          audienceScope: policy.audienceScope,
          organizationId: policy.organizationId,
          organizationUnitId: policy.organizationUnitId,
        },
        employee,
      )
    ) {
      throw new ForbiddenException('This policy is not visible to you');
    }
    return policy;
  }
}
