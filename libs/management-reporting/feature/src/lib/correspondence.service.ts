import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CorrespondenceRepository,
  CorrespondenceWithOwner,
  ManagementReportingEmployeeRepository,
} from '@africahr/management-reporting-data-access';
import { assertOrganizationScope, RequestUser } from '@africahr/platform-auth';
import { AuditService } from '@africahr/platform-audit';
import { CreateCorrespondenceDto } from './dto/create-correspondence.dto';
import { UpdateCorrespondenceDto } from './dto/update-correspondence.dto';
import { CorrespondenceResponseDto } from './dto/correspondence-response.dto';

/**
 * Correspondence tracking from the Josh Group Connect proposal - a log of
 * notable inbound/outbound correspondence with an external party. Same
 * company-level scoping convention as MeetingMinutesService/ActionItemService.
 */
@Injectable()
export class CorrespondenceService {
  constructor(
    private readonly correspondence: CorrespondenceRepository,
    private readonly employees: ManagementReportingEmployeeRepository,
    private readonly audit: AuditService,
  ) {}

  async create(
    tenantId: string,
    organizationId: string,
    dto: CreateCorrespondenceDto,
    actor: RequestUser,
  ): Promise<CorrespondenceResponseDto> {
    if (dto.ownerEmployeeId) {
      await this.requireEmployeeInOrganization(tenantId, organizationId, dto.ownerEmployeeId);
    }

    const record = await this.correspondence.create(tenantId, {
      organizationId,
      direction: dto.direction,
      counterpart: dto.counterpart,
      subject: dto.subject,
      correspondenceDate: new Date(dto.correspondenceDate),
      summary: dto.summary,
      ownerEmployeeId: dto.ownerEmployeeId,
      createdBy: actor.sub,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'management_reporting.correspondence_created',
      resourceType: 'Correspondence',
      resourceId: record.id,
      metadata: { organizationId },
    });

    return this.toDto(record);
  }

  async listForOrganization(tenantId: string, organizationId: string): Promise<CorrespondenceResponseDto[]> {
    const records = await this.correspondence.listForOrganization(tenantId, organizationId);
    return records.map((record) => this.toDto(record));
  }

  async findById(tenantId: string, id: string, actor: RequestUser): Promise<CorrespondenceResponseDto> {
    const record = await this.requireCorrespondence(tenantId, id, actor);
    return this.toDto(record);
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateCorrespondenceDto,
    actor: RequestUser,
  ): Promise<CorrespondenceResponseDto> {
    const existing = await this.requireCorrespondence(tenantId, id, actor);

    if (dto.ownerEmployeeId) {
      await this.requireEmployeeInOrganization(tenantId, existing.organizationId, dto.ownerEmployeeId);
    }

    const updated = await this.correspondence.update(tenantId, id, {
      direction: dto.direction,
      counterpart: dto.counterpart,
      subject: dto.subject,
      correspondenceDate: dto.correspondenceDate ? new Date(dto.correspondenceDate) : undefined,
      summary: dto.summary,
      ownerEmployeeId: dto.ownerEmployeeId,
      status: dto.status,
      updatedBy: actor.sub,
    });

    await this.audit.record({
      tenantId,
      actorUserId: actor.sub,
      action: 'management_reporting.correspondence_updated',
      resourceType: 'Correspondence',
      resourceId: id,
    });

    return this.toDto(updated);
  }

  private async requireCorrespondence(
    tenantId: string,
    id: string,
    actor: RequestUser,
  ): Promise<CorrespondenceWithOwner> {
    const record = await this.correspondence.findById(tenantId, id);
    if (!record) {
      throw new NotFoundException(`Correspondence "${id}" not found`);
    }
    assertOrganizationScope(actor, record.organizationId);
    return record;
  }

  private async requireEmployeeInOrganization(
    tenantId: string,
    organizationId: string,
    employeeId: string,
  ): Promise<void> {
    const exists = await this.employees.employeeExistsInOrganization(tenantId, organizationId, employeeId);
    if (!exists) {
      throw new NotFoundException(`Employee "${employeeId}" not found in this organization`);
    }
  }

  private toDto(record: CorrespondenceWithOwner): CorrespondenceResponseDto {
    return {
      id: record.id,
      organizationId: record.organizationId,
      direction: record.direction,
      counterpart: record.counterpart,
      subject: record.subject,
      correspondenceDate: record.correspondenceDate.toISOString(),
      summary: record.summary,
      ownerEmployeeId: record.ownerEmployeeId,
      ownerName: record.owner ? `${record.owner.firstName} ${record.owner.lastName}` : null,
      status: record.status,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }
}
