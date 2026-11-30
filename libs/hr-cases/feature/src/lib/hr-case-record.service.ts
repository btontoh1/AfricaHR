import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { HrCaseRecordAccessGrant } from '@prisma/client';
import { canViewCaseRecord } from '@africahr/hr-cases-domain';
import { HrCaseRecordRepository, HrCaseRecordWithRelations, HrCaseUserName } from '@africahr/hr-cases-data-access';
import { AuditService } from '@africahr/platform-audit';
import { hasPermission, Permission, RequestUser } from '@africahr/platform-auth';
import { CreateHrCaseRecordDto } from './dto/create-hr-case-record.dto';
import { UpdateHrCaseRecordDto } from './dto/update-hr-case-record.dto';
import { HrCaseRecordResponseDto } from './dto/hr-case-record-response.dto';

/**
 * Confidential HR case records (grievances, disciplinary matters,
 * investigations) - the first concrete application of the
 * canViewCaseRecord sensitive-record pattern (see hr-cases-domain). Admin
 * CRUD and browse-all are gated by HR_CASE_RECORD_MANAGE
 * (TENANT_ADMIN/HR_MANAGER/PLATFORM_ADMIN); a single record is otherwise
 * visible only to a User explicitly named on it via an access grant. Every
 * individual-record read is audited (see findById below) - unlike every
 * other module in this codebase, which audits writes only.
 */
@Injectable()
export class HrCaseRecordService {
  constructor(
    private readonly cases: HrCaseRecordRepository,
    private readonly audit: AuditService,
  ) {}

  async create(tenantId: string, dto: CreateHrCaseRecordDto, actor: RequestUser): Promise<HrCaseRecordResponseDto> {
    const employeeExists = await this.cases.employeeExistsInTenant(tenantId, dto.employeeId);
    if (!employeeExists) {
      throw new NotFoundException(`Employee "${dto.employeeId}" not found`);
    }

    const record = await this.cases.create(tenantId, dto.employeeId, dto.category, dto.summary, dto.details, actor.sub);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'hr_case_record.created',
      resourceType: 'HrCaseRecord',
      resourceId: record.id,
    });

    return this.findById(tenantId, record.id, actor);
  }

  /**
   * The only read path in this service that is individually audited - this
   * is the first call site in the whole app logging a view, not just a
   * change, closing the gap flagged when this module was scoped.
   */
  async findById(tenantId: string, id: string, actor: RequestUser): Promise<HrCaseRecordResponseDto> {
    const record = await this.cases.findById(tenantId, id);
    if (!record) {
      throw new NotFoundException(`HR case record "${id}" not found`);
    }

    const allowed = canViewCaseRecord({
      hasManagePermission: hasPermission(actor.role, Permission.HR_CASE_RECORD_MANAGE),
      actorUserId: actor.sub,
      grantedUserIds: record.accessGrants.map((grant) => grant.granteeUserId),
    });
    if (!allowed) {
      throw new ForbiddenException('Cannot view this case record');
    }

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'hr_case_record.viewed',
      resourceType: 'HrCaseRecord',
      resourceId: record.id,
    });

    return this.toDto(tenantId, record);
  }

  async listForTenant(tenantId: string): Promise<HrCaseRecordResponseDto[]> {
    const records = await this.cases.listForTenant(tenantId);
    return this.toDtos(tenantId, records);
  }

  async listForEmployee(tenantId: string, employeeId: string): Promise<HrCaseRecordResponseDto[]> {
    const records = await this.cases.listForEmployee(tenantId, employeeId);
    return this.toDtos(tenantId, records);
  }

  /** Self-service "shared with me" tier - every record naming this user in an access grant. */
  async listForSelf(tenantId: string, actor: RequestUser): Promise<HrCaseRecordResponseDto[]> {
    const records = await this.cases.listForGrantee(tenantId, actor.sub);
    return this.toDtos(tenantId, records);
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateHrCaseRecordDto,
    actor: RequestUser,
  ): Promise<HrCaseRecordResponseDto> {
    const existing = await this.cases.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`HR case record "${id}" not found`);
    }

    await this.cases.update(tenantId, id, dto, actor.sub);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'hr_case_record.updated',
      resourceType: 'HrCaseRecord',
      resourceId: id,
    });

    return this.findById(tenantId, id, actor);
  }

  async softDelete(tenantId: string, id: string, actor: RequestUser): Promise<void> {
    const existing = await this.cases.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`HR case record "${id}" not found`);
    }

    await this.cases.softDelete(tenantId, id, actor.sub);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'hr_case_record.deleted',
      resourceType: 'HrCaseRecord',
      resourceId: id,
    });
  }

  async addGrant(tenantId: string, id: string, granteeUserId: string, actor: RequestUser): Promise<HrCaseRecordResponseDto> {
    const existing = await this.cases.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`HR case record "${id}" not found`);
    }

    const [grantee] = await this.cases.findUsersByIds(tenantId, [granteeUserId]);
    if (!grantee) {
      throw new NotFoundException(`User "${granteeUserId}" not found`);
    }

    const alreadyGranted = existing.accessGrants.some((grant) => grant.granteeUserId === granteeUserId);
    if (alreadyGranted) {
      throw new ConflictException('This user already has access to this case record');
    }

    await this.cases.addGrant(tenantId, id, granteeUserId, actor.sub);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'hr_case_record.grant_added',
      resourceType: 'HrCaseRecord',
      resourceId: id,
      metadata: { granteeUserId },
    });

    return this.findById(tenantId, id, actor);
  }

  async removeGrant(tenantId: string, id: string, granteeUserId: string, actor: RequestUser): Promise<HrCaseRecordResponseDto> {
    const existing = await this.cases.findById(tenantId, id);
    if (!existing) {
      throw new NotFoundException(`HR case record "${id}" not found`);
    }

    await this.cases.removeGrant(tenantId, id, granteeUserId);

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'hr_case_record.grant_removed',
      resourceType: 'HrCaseRecord',
      resourceId: id,
      metadata: { granteeUserId },
    });

    return this.findById(tenantId, id, actor);
  }

  private async toDtos(tenantId: string, records: HrCaseRecordWithRelations[]): Promise<HrCaseRecordResponseDto[]> {
    const userIds = [...new Set(records.flatMap((record) => record.accessGrants.map((grant) => grant.granteeUserId)))];
    const users = await this.cases.findUsersByIds(tenantId, userIds);
    const usersById = new Map(users.map((user) => [user.id, user]));
    return records.map((record) => this.toDtoWithUsers(record, usersById));
  }

  private async toDto(tenantId: string, record: HrCaseRecordWithRelations): Promise<HrCaseRecordResponseDto> {
    const userIds = record.accessGrants.map((grant) => grant.granteeUserId);
    const users = await this.cases.findUsersByIds(tenantId, userIds);
    const usersById = new Map(users.map((user) => [user.id, user]));
    return this.toDtoWithUsers(record, usersById);
  }

  private toDtoWithUsers(
    record: HrCaseRecordWithRelations,
    usersById: Map<string, HrCaseUserName>,
  ): HrCaseRecordResponseDto {
    return {
      id: record.id,
      employeeId: record.employeeId,
      employeeName: `${record.employee.firstName} ${record.employee.lastName}`,
      category: record.category,
      summary: record.summary,
      details: record.details,
      accessGrants: record.accessGrants.map((grant) => this.toGrantDto(grant, usersById)),
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }

  private toGrantDto(grant: HrCaseRecordAccessGrant, usersById: Map<string, HrCaseUserName>) {
    const user = usersById.get(grant.granteeUserId);
    return {
      userId: grant.granteeUserId,
      name: user ? `${user.firstName} ${user.lastName}` : 'Unknown user',
      email: user?.email ?? '',
      grantedAt: grant.createdAt.toISOString(),
    };
  }
}
