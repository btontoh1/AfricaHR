import { BadRequestException, Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AddOnModule } from '@prisma/client';
import { AddOnGuard, assertTenantScope, CurrentUser, JwtAuthGuard, PermissionsGuard, RequestUser, RequireAddOn } from '@africahr/platform-auth';
import { KpiResultService } from './kpi-result.service';
import { KpiCycleSummaryResponseDto } from './dto/kpi-cycle-summary-response.dto';

/**
 * KPI performance for one employee over a date range (e.g. a performance
 * review cycle's startDate/endDate) - a distinct literal "/summary" segment
 * registered before KpiResultController's dynamic "/:id" route, same
 * ordering reason as MyKpiResultController's "/me".
 *
 * Deliberately no class-level @RequirePermissions: unlike KpiResultController,
 * this is reachable by self-service employees and their direct managers, not
 * just KPI_SCORECARD_MANAGE holders - see KpiResultService.assertCanViewSummary
 * for the actual authorization.
 */
@ApiTags('kpi')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, AddOnGuard)
@RequireAddOn(AddOnModule.PERFORMANCE)
@Controller('tenants/:tenantId/kpi-results/summary')
export class KpiResultSummaryController {
  constructor(private readonly results: KpiResultService) {}

  @Get()
  @ApiQuery({ name: 'employeeId', required: true })
  @ApiQuery({ name: 'from', required: true, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: true, description: 'YYYY-MM-DD' })
  @ApiOkResponse({ type: KpiCycleSummaryResponseDto })
  get(
    @Param('tenantId') tenantId: string,
    @CurrentUser() actor: RequestUser,
    @Query('employeeId') employeeId: string,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    assertTenantScope(actor, tenantId);
    if (!employeeId || !from || !to) {
      throw new BadRequestException('"employeeId", "from", and "to" are required');
    }
    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
      throw new BadRequestException('"from" and "to" must be valid dates');
    }
    return this.results.getSummaryForEmployee(tenantId, actor, employeeId, fromDate, toDate);
  }
}
