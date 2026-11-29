import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AddOnModule } from '@prisma/client';
import { AddOnGuard, assertTenantScope, CurrentUser, JwtAuthGuard, PermissionsGuard, RequestUser, RequireAddOn } from '@africahr/platform-auth';
import { KpiResultService } from './kpi-result.service';
import { SubmitKpiResultsDto } from './dto/submit-kpi-results.dto';
import { KpiResultFormResponseDto } from './dto/kpi-result-form-response.dto';
import { KpiWeeklySubmissionResponseDto } from './dto/kpi-weekly-submission-response.dto';

/**
 * Self-service: no @RequirePermissions - any authenticated tenant member
 * with a linked Employee record and at least one active KPI scorecard
 * assignment may see this week's blank/pre-filled form, submit it, and see
 * their own history. Registered before KpiResultController in the module so
 * this literal "/me" path is matched before that controller's "/:id" route
 * - same ordering reason as MyWeeklyReportController.
 */
@ApiTags('kpi')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, AddOnGuard)
@RequireAddOn(AddOnModule.PERFORMANCE)
@Controller('tenants/:tenantId/kpi-results/me')
export class MyKpiResultController {
  constructor(private readonly results: KpiResultService) {}

  @Get('current-week')
  @ApiOkResponse({ type: KpiResultFormResponseDto })
  getCurrentWeekForm(@Param('tenantId') tenantId: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.results.getMyCurrentWeekForm(tenantId, actor.sub);
  }

  @Get()
  @ApiOkResponse({ type: KpiWeeklySubmissionResponseDto, isArray: true })
  list(@Param('tenantId') tenantId: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.results.listForSelf(tenantId, actor.sub);
  }

  @Post()
  @ApiOkResponse({ type: KpiWeeklySubmissionResponseDto })
  submit(@Param('tenantId') tenantId: string, @Body() dto: SubmitKpiResultsDto, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.results.submitForSelf(tenantId, actor.sub, dto);
  }
}
