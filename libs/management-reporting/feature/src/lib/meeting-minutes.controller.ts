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
import { MeetingMinutesService } from './meeting-minutes.service';
import { CreateMeetingMinutesDto } from './dto/create-meeting-minutes.dto';
import { MeetingMinutesResponseDto } from './dto/meeting-minutes-response.dto';

/**
 * Create/list meeting minutes for one organization - organizationId is a
 * URL param here (checked once by assertOrganizationScope), unlike
 * MeetingMinutesItemController's item-level routes, which don't carry one
 * and re-check scope against the loaded meeting's own organizationId
 * instead (see MeetingMinutesService.requireMeeting).
 */
@ApiTags('management-reporting')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.MANAGEMENT_REPORTING_MANAGE)
@Controller('tenants/:tenantId/organizations/:organizationId/meeting-minutes')
export class MeetingMinutesController {
  constructor(private readonly meetings: MeetingMinutesService) {}

  @Post()
  @ApiOkResponse({ type: MeetingMinutesResponseDto })
  create(
    @Param('tenantId') tenantId: string,
    @Param('organizationId') organizationId: string,
    @Body() dto: CreateMeetingMinutesDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    assertOrganizationScope(actor, organizationId);
    return this.meetings.create(tenantId, organizationId, dto, actor);
  }

  @Get()
  @ApiOkResponse({ type: MeetingMinutesResponseDto, isArray: true })
  list(
    @Param('tenantId') tenantId: string,
    @Param('organizationId') organizationId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    assertOrganizationScope(actor, organizationId);
    return this.meetings.listForOrganization(tenantId, organizationId);
  }
}
