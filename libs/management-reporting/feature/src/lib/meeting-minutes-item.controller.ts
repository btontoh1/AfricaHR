import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  assertTenantScope,
  CurrentUser,
  JwtAuthGuard,
  Permission,
  PermissionsGuard,
  RequestUser,
  RequirePermissions,
} from '@africahr/platform-auth';
import { MeetingMinutesService } from './meeting-minutes.service';
import { UpdateMeetingMinutesDto } from './dto/update-meeting-minutes.dto';
import { CreateDecisionDto } from './dto/create-decision.dto';
import { UpdateDecisionDto } from './dto/update-decision.dto';
import { MeetingMinutesResponseDto } from './dto/meeting-minutes-response.dto';
import { DecisionResponseDto } from './dto/decision-response.dto';

/**
 * Item-level actions on an existing meeting (and the decisions recorded
 * against it) - no organizationId in the URL (unlike
 * MeetingMinutesController's collection routes), since the meeting already
 * has one. MeetingMinutesService.requireMeeting loads it first and checks
 * assertOrganizationScope against ITS organizationId, same pattern as
 * ActionItemItemController.
 */
@ApiTags('management-reporting')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.MANAGEMENT_REPORTING_MANAGE)
@Controller('tenants/:tenantId/meeting-minutes')
export class MeetingMinutesItemController {
  constructor(private readonly meetings: MeetingMinutesService) {}

  @Get(':id')
  @ApiOkResponse({ type: MeetingMinutesResponseDto })
  findById(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.meetings.findById(tenantId, id, actor);
  }

  @Patch(':id')
  @ApiOkResponse({ type: MeetingMinutesResponseDto })
  update(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMeetingMinutesDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.meetings.update(tenantId, id, dto, actor);
  }

  @Post(':id/decisions')
  @ApiOkResponse({ type: DecisionResponseDto })
  addDecision(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: CreateDecisionDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.meetings.addDecision(tenantId, id, dto, actor);
  }

  @Patch(':id/decisions/:decisionId')
  @ApiOkResponse({ type: DecisionResponseDto })
  updateDecision(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Param('decisionId') decisionId: string,
    @Body() dto: UpdateDecisionDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.meetings.updateDecision(tenantId, id, decisionId, dto, actor);
  }
}
