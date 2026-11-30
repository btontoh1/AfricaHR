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
import { DelegationOfAuthorityService } from './delegation-of-authority.service';
import { CreateDelegationOfAuthorityDto } from './dto/create-delegation-of-authority.dto';
import { UpdateDelegationOfAuthorityDto } from './dto/update-delegation-of-authority.dto';
import { DelegationOfAuthorityResponseDto } from './dto/delegation-of-authority-response.dto';

/**
 * Not gated behind any @RequireAddOn - delegation of authority is a core
 * governance capability, not tied to the PERFORMANCE add-on (see
 * DelegationOfAuthority's own schema comment). Writes require
 * DELEGATION_OF_AUTHORITY_MANAGE (TENANT_ADMIN/HR_MANAGER/PLATFORM_ADMIN);
 * reads have no @RequirePermissions at all, open to any authenticated
 * tenant member - staff need to know what they are and are not authorized
 * to approve, not just whoever reviews them.
 */
@ApiTags('authority')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('tenants/:tenantId/delegations-of-authority')
export class DelegationOfAuthorityController {
  constructor(private readonly delegations: DelegationOfAuthorityService) {}

  @Post()
  @RequirePermissions(Permission.DELEGATION_OF_AUTHORITY_MANAGE)
  @ApiOkResponse({ type: DelegationOfAuthorityResponseDto })
  create(
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateDelegationOfAuthorityDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.delegations.create(tenantId, dto, actor);
  }

  @Get()
  @ApiOkResponse({ type: DelegationOfAuthorityResponseDto, isArray: true })
  @ApiQuery({ name: 'organizationId', required: true })
  list(
    @Param('tenantId') tenantId: string,
    @Query('organizationId') organizationId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.delegations.listByOrganization(tenantId, organizationId);
  }

  // Registered before the dynamic ":id" route below so this literal "me"
  // segment is matched first - same ordering reason as every other
  // self-service route in this app.
  @Get('me')
  @ApiOkResponse({ type: DelegationOfAuthorityResponseDto, isArray: true })
  listForSelf(@Param('tenantId') tenantId: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.delegations.listForSelf(tenantId, actor.sub);
  }

  @Get(':id')
  @ApiOkResponse({ type: DelegationOfAuthorityResponseDto })
  findById(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.delegations.findById(tenantId, id);
  }

  @Patch(':id')
  @RequirePermissions(Permission.DELEGATION_OF_AUTHORITY_MANAGE)
  @ApiOkResponse({ type: DelegationOfAuthorityResponseDto })
  update(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateDelegationOfAuthorityDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.delegations.update(tenantId, id, dto, actor);
  }

  @Delete(':id')
  @RequirePermissions(Permission.DELEGATION_OF_AUTHORITY_MANAGE)
  @HttpCode(HttpStatus.NO_CONTENT)
  async softDelete(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    await this.delegations.softDelete(tenantId, id, actor);
  }
}
