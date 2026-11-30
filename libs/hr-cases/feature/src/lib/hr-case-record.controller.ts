import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  assertTenantScope,
  CurrentUser,
  JwtAuthGuard,
  Permission,
  PermissionsGuard,
  RequestUser,
  RequirePermissions,
} from '@africahr/platform-auth';
import { HrCaseRecordService } from './hr-case-record.service';
import { CreateHrCaseRecordDto } from './dto/create-hr-case-record.dto';
import { UpdateHrCaseRecordDto } from './dto/update-hr-case-record.dto';
import { CreateHrCaseRecordGrantDto } from './dto/create-hr-case-record-grant.dto';
import { HrCaseRecordResponseDto } from './dto/hr-case-record-response.dto';

/**
 * Confidential HR case records. Create/browse-all/edit/delete/grants
 * require HR_CASE_RECORD_MANAGE (TENANT_ADMIN/HR_MANAGER/PLATFORM_ADMIN).
 * findById has no @RequirePermissions - the service itself enforces
 * canViewCaseRecord (manage permission OR an explicit grant on that one
 * record), same open-route-service-enforces posture as
 * DelegationOfAuthorityController's reads, but narrow here instead of
 * broad. "Grant access to" pickers reuse the existing
 * tenants/:tenantId/users listing endpoint (USER_READ) rather than a new
 * one here - every HR_CASE_RECORD_MANAGE holder already holds USER_READ.
 */
@ApiTags('hr-cases')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('tenants/:tenantId/hr-case-records')
export class HrCaseRecordController {
  constructor(private readonly cases: HrCaseRecordService) {}

  @Post()
  @RequirePermissions(Permission.HR_CASE_RECORD_MANAGE)
  @ApiOkResponse({ type: HrCaseRecordResponseDto })
  create(@Param('tenantId') tenantId: string, @Body() dto: CreateHrCaseRecordDto, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.cases.create(tenantId, dto, actor);
  }

  @Get()
  @RequirePermissions(Permission.HR_CASE_RECORD_MANAGE)
  @ApiOkResponse({ type: HrCaseRecordResponseDto, isArray: true })
  @ApiQuery({ name: 'employeeId', required: false })
  list(
    @Param('tenantId') tenantId: string,
    @Query('employeeId') employeeId: string | undefined,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return employeeId ? this.cases.listForEmployee(tenantId, employeeId) : this.cases.listForTenant(tenantId);
  }

  // Registered before the dynamic ":id" route below so this literal "me"
  // segment is matched first - same ordering reason as every other
  // self-service route in this app. Open to any authenticated tenant
  // member - whether anything comes back depends entirely on whether they
  // have been named on a case record's access grant.
  @Get('me')
  @ApiOkResponse({ type: HrCaseRecordResponseDto, isArray: true })
  listForSelf(@Param('tenantId') tenantId: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.cases.listForSelf(tenantId, actor);
  }

  @Get(':id')
  @ApiOkResponse({ type: HrCaseRecordResponseDto })
  findById(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.cases.findById(tenantId, id, actor);
  }

  @Patch(':id')
  @RequirePermissions(Permission.HR_CASE_RECORD_MANAGE)
  @ApiOkResponse({ type: HrCaseRecordResponseDto })
  update(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateHrCaseRecordDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.cases.update(tenantId, id, dto, actor);
  }

  @Delete(':id')
  @RequirePermissions(Permission.HR_CASE_RECORD_MANAGE)
  @HttpCode(HttpStatus.NO_CONTENT)
  async softDelete(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    await this.cases.softDelete(tenantId, id, actor);
  }

  @Post(':id/grants')
  @RequirePermissions(Permission.HR_CASE_RECORD_MANAGE)
  @ApiOkResponse({ type: HrCaseRecordResponseDto })
  addGrant(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: CreateHrCaseRecordGrantDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.cases.addGrant(tenantId, id, dto.granteeUserId, actor);
  }

  @Delete(':id/grants/:userId')
  @RequirePermissions(Permission.HR_CASE_RECORD_MANAGE)
  @ApiOkResponse({ type: HrCaseRecordResponseDto })
  removeGrant(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.cases.removeGrant(tenantId, id, userId, actor);
  }
}
