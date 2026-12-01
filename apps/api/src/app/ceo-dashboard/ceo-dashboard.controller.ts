import { Controller, Get, Param, UseGuards } from '@nestjs/common';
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
import { CeoDashboardService } from './ceo-dashboard.service';
import { CeoDashboardResponseDto } from './dto/ceo-dashboard-response.dto';

@ApiTags('ceo-dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.CEO_DASHBOARD_VIEW)
@Controller('tenants/:tenantId/ceo-dashboard')
export class CeoDashboardController {
  constructor(private readonly dashboard: CeoDashboardService) {}

  @Get()
  @ApiOkResponse({ type: CeoDashboardResponseDto })
  get(@Param('tenantId') tenantId: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.dashboard.getSummary(tenantId, actor);
  }
}
