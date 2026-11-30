import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AddOnModule } from '@prisma/client';
import {
  AddOnGuard,
  assertTenantScope,
  CurrentUser,
  JwtAuthGuard,
  PermissionsGuard,
  RequestUser,
  RequireAddOn,
} from '@africahr/platform-auth';
import { WeeklyReportService } from './weekly-report.service';
import { AddWeeklyReportCommentDto } from './dto/add-weekly-report-comment.dto';
import { WeeklyReportResponseDto } from './dto/weekly-report-response.dto';
import { WeeklyReportCommentResponseDto } from './dto/weekly-report-comment-response.dto';

/**
 * Direct-manager access: no @RequirePermissions - authorization is checked
 * dynamically per request (is the caller the target employee's direct
 * manager via Employee.managerId), not by role permission. This is what
 * makes the Secretary -> Director -> CEO reporting cascade visible to a
 * manager who holds no WEEKLY_REPORT_MANAGE grant themselves - same tier
 * TeamPerformanceReviewController introduced for performance reviews.
 * Registered before WeeklyReportController in the module so this literal
 * "/team" path is matched before that controller's "/:id" route.
 */
@ApiTags('intranet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, AddOnGuard)
@RequireAddOn(AddOnModule.INTRANET)
@Controller('tenants/:tenantId/weekly-reports/team')
export class TeamWeeklyReportController {
  constructor(private readonly reports: WeeklyReportService) {}

  @Get()
  @ApiQuery({ name: 'weekStart', required: false, description: 'Any date within the week - omit for every week.' })
  @ApiOkResponse({ type: WeeklyReportResponseDto, isArray: true })
  list(
    @Param('tenantId') tenantId: string,
    @CurrentUser() actor: RequestUser,
    @Query('weekStart') weekStart?: string,
  ) {
    assertTenantScope(actor, tenantId);
    return this.reports.listForDirectReports(tenantId, actor.sub, weekStart);
  }

  @Get(':id')
  @ApiOkResponse({ type: WeeklyReportResponseDto })
  get(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.reports.getById(tenantId, actor, id);
  }

  @Get(':id/comments')
  @ApiOkResponse({ type: WeeklyReportCommentResponseDto, isArray: true })
  listComments(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.reports.listComments(tenantId, actor, id);
  }

  @Post(':id/comments')
  @ApiOkResponse({ type: WeeklyReportCommentResponseDto })
  addComment(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: AddWeeklyReportCommentDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.reports.addComment(tenantId, actor, id, dto.body);
  }
}
