import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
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
import { KpiScorecardAssignmentService } from './kpi-scorecard-assignment.service';
import { SetKpiScorecardAssignmentsDto } from './dto/set-kpi-scorecard-assignments.dto';
import { KpiScorecardAssignmentResponseDto } from './dto/kpi-scorecard-assignment-response.dto';

/**
 * Which scorecard(s) an employee holds, and at what weight - the same
 * group/HR function as the templates themselves (see
 * KpiScorecardTemplateController's own doc comment).
 */
@ApiTags('kpi')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, AddOnGuard)
@RequirePermissions(Permission.KPI_SCORECARD_MANAGE)
@RequireAddOn(AddOnModule.PERFORMANCE)
@Controller('tenants/:tenantId/employees/:employeeId/kpi-scorecard-assignments')
export class KpiScorecardAssignmentController {
  constructor(private readonly assignments: KpiScorecardAssignmentService) {}

  @Get()
  @ApiOkResponse({ type: KpiScorecardAssignmentResponseDto, isArray: true })
  list(
    @Param('tenantId') tenantId: string,
    @Param('employeeId') employeeId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.assignments.listForEmployee(tenantId, employeeId);
  }

  @Put()
  @ApiOkResponse({ type: KpiScorecardAssignmentResponseDto, isArray: true })
  set(
    @Param('tenantId') tenantId: string,
    @Param('employeeId') employeeId: string,
    @Body() dto: SetKpiScorecardAssignmentsDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.assignments.setForEmployee(tenantId, employeeId, dto, actor);
  }
}
