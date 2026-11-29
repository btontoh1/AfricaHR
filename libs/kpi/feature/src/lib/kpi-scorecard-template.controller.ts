import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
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
import { KpiScorecardTemplateService } from './kpi-scorecard-template.service';
import { CreateKpiScorecardTemplateDto } from './dto/create-kpi-scorecard-template.dto';
import { UpdateKpiScorecardTemplateDto } from './dto/update-kpi-scorecard-template.dto';
import { KpiScorecardTemplateResponseDto } from './dto/kpi-scorecard-template-response.dto';

/**
 * Setting up each role's KPI scorecard - Group HR/Tenant Admin only
 * (KpiScorecardTemplateService rejects UNIT_ADMIN even though it holds
 * KPI_SCORECARD_MANAGE, same permission split as
 * WeeklyReportTemplateController).
 */
@ApiTags('kpi')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, AddOnGuard)
@RequirePermissions(Permission.KPI_SCORECARD_MANAGE)
@RequireAddOn(AddOnModule.PERFORMANCE)
@Controller('tenants/:tenantId/kpi-scorecard-templates')
export class KpiScorecardTemplateController {
  constructor(private readonly templates: KpiScorecardTemplateService) {}

  @Post()
  @ApiOkResponse({ type: KpiScorecardTemplateResponseDto })
  create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateKpiScorecardTemplateDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.templates.create(tenantId, dto, actor);
  }

  @Get()
  @ApiOkResponse({ type: KpiScorecardTemplateResponseDto, isArray: true })
  @ApiQuery({ name: 'organizationId', required: true })
  list(
    @Param('tenantId') tenantId: string,
    @Query('organizationId') organizationId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.templates.listByOrganization(tenantId, organizationId);
  }

  @Get(':id')
  @ApiOkResponse({ type: KpiScorecardTemplateResponseDto })
  findById(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.templates.findById(tenantId, id);
  }

  @Patch(':id')
  @ApiOkResponse({ type: KpiScorecardTemplateResponseDto })
  update(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateKpiScorecardTemplateDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.templates.update(tenantId, id, dto, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async softDelete(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    await this.templates.softDelete(tenantId, id, actor);
  }
}
