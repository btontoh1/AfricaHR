import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  assertOrganizationScope,
  assertTenantScope,
  CurrentUser,
  JwtAuthGuard,
  Permission,
  PermissionsGuard,
  RequestUser,
  RequirePermissions,
} from '@africahr/platform-auth';
import { CorrespondenceService } from './correspondence.service';
import { CreateCorrespondenceDto } from './dto/create-correspondence.dto';
import { CorrespondenceResponseDto } from './dto/correspondence-response.dto';

/**
 * Create/list correspondence for one organization - organizationId is a
 * URL param here (checked once by assertOrganizationScope), same split as
 * MeetingMinutesController/ActionItemController.
 */
@ApiTags('management-reporting')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.MANAGEMENT_REPORTING_MANAGE)
@Controller('tenants/:tenantId/organizations/:organizationId/correspondence')
export class CorrespondenceController {
  constructor(private readonly correspondence: CorrespondenceService) {}

  @Post()
  @ApiOkResponse({ type: CorrespondenceResponseDto })
  create(
    @Param('tenantId') tenantId: string,
    @Param('organizationId') organizationId: string,
    @Body() dto: CreateCorrespondenceDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    assertOrganizationScope(actor, organizationId);
    return this.correspondence.create(tenantId, organizationId, dto, actor);
  }

  @Get()
  @ApiOkResponse({ type: CorrespondenceResponseDto, isArray: true })
  list(
    @Param('tenantId') tenantId: string,
    @Param('organizationId') organizationId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    assertOrganizationScope(actor, organizationId);
    return this.correspondence.listForOrganization(tenantId, organizationId);
  }
}
