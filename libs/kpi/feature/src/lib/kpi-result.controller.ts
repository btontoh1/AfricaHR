import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AddOnModule } from '@prisma/client';
import {
  AddOnGuard,
  assertTenantScope,
  CurrentUser,
  JwtAuthGuard,
  Permission,
  PermissionsGuard,
  RequestUser,
  RequireAddOn,
  RequirePermissions,
} from '@africahr/platform-auth';
import { KpiResultService } from './kpi-result.service';
import { AddKpiResultCommentDto } from './dto/add-kpi-result-comment.dto';
import { KpiWeeklySubmissionResponseDto } from './dto/kpi-weekly-submission-response.dto';
import { KpiResultCommentResponseDto } from './dto/kpi-result-comment-response.dto';
import { KpiDashboardEntryDto } from './dto/kpi-dashboard-response.dto';

/**
 * Reviewing submitted KPI results and commenting on them - same
 * KPI_SCORECARD_MANAGE gate covers both, mirroring WeeklyReportController's
 * single-permission posture (a UNIT_ADMIN holds this permission too, scoped
 * to their own department in KpiResultService, so they can view and
 * comment on their own team's results same as a department head can on
 * weekly reports). Submitting one's own results is a separate self-service
 * surface (see MyKpiResultController), registered before this controller so
 * its literal "/me" path is matched before this one's dynamic "/:id" route.
 */
@ApiTags('kpi')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, AddOnGuard)
@RequirePermissions(Permission.KPI_SCORECARD_MANAGE)
@RequireAddOn(AddOnModule.PERFORMANCE)
@Controller('tenants/:tenantId/kpi-results')
export class KpiResultController {
  constructor(private readonly results: KpiResultService) {}

  // Declared before the dynamic ":id" route below so this literal segment
  // is matched first - same ordering reason as MyKpiResultController's "/me".
  @Get('dashboard')
  @ApiQuery({ name: 'organizationUnitId', required: false })
  @ApiQuery({ name: 'weeks', required: false, description: 'How many recent weeks of trend to include - defaults to 8.' })
  @ApiOkResponse({ type: KpiDashboardEntryDto, isArray: true })
  getDashboard(
    @Param('tenantId') tenantId: string,
    @CurrentUser() actor: RequestUser,
    @Query('organizationUnitId') organizationUnitId?: string,
    @Query('weeks') weeks?: string,
  ) {
    assertTenantScope(actor, tenantId);
    return this.results.getDashboard(tenantId, actor, organizationUnitId, weeks ? Number(weeks) : 8);
  }

  @Get()
  @ApiQuery({ name: 'organizationUnitId', required: false })
  @ApiQuery({ name: 'weekStart', required: false, description: 'Any date within the week - omit for every week.' })
  @ApiOkResponse({ type: KpiWeeklySubmissionResponseDto, isArray: true })
  list(
    @Param('tenantId') tenantId: string,
    @CurrentUser() actor: RequestUser,
    @Query('organizationUnitId') organizationUnitId?: string,
    @Query('weekStart') weekStart?: string,
  ) {
    assertTenantScope(actor, tenantId);
    return this.results.listForReview(tenantId, actor, organizationUnitId, weekStart);
  }

  @Get(':id')
  @ApiOkResponse({ type: KpiWeeklySubmissionResponseDto })
  get(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.results.getById(tenantId, actor, id);
  }

  @Get(':id/comments')
  @ApiOkResponse({ type: KpiResultCommentResponseDto, isArray: true })
  listComments(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.results.listComments(tenantId, actor, id);
  }

  @Post(':id/comments')
  @ApiOkResponse({ type: KpiResultCommentResponseDto })
  addComment(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: AddKpiResultCommentDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.results.addComment(tenantId, actor, id, dto.body);
  }
}
