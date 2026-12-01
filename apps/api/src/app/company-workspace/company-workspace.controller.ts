import { Controller, Get, Param, UseGuards } from '@nestjs/common';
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
import { CompanyWorkspaceService } from './company-workspace.service';
import { CompanyWorkspaceResponseDto } from './dto/company-workspace-response.dto';

@ApiTags('company-workspace')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.COMPANY_WORKSPACE_VIEW)
@Controller('tenants/:tenantId/organizations/:organizationId/workspace')
export class CompanyWorkspaceController {
  constructor(private readonly workspace: CompanyWorkspaceService) {}

  @Get()
  @ApiOkResponse({ type: CompanyWorkspaceResponseDto })
  get(
    @Param('tenantId') tenantId: string,
    @Param('organizationId') organizationId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    assertOrganizationScope(actor, organizationId);
    return this.workspace.getWorkspace(tenantId, organizationId, actor);
  }
}
