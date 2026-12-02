import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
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
import { CorrespondenceService } from './correspondence.service';
import { UpdateCorrespondenceDto } from './dto/update-correspondence.dto';
import { CorrespondenceResponseDto } from './dto/correspondence-response.dto';

/**
 * Item-level actions on an existing correspondence record - no
 * organizationId in the URL, since the record already has one.
 * CorrespondenceService.requireCorrespondence re-checks
 * assertOrganizationScope against ITS organizationId, same pattern as
 * ActionItemItemController/MeetingMinutesItemController.
 */
@ApiTags('management-reporting')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.MANAGEMENT_REPORTING_MANAGE)
@Controller('tenants/:tenantId/correspondence')
export class CorrespondenceItemController {
  constructor(private readonly correspondence: CorrespondenceService) {}

  @Get(':id')
  @ApiOkResponse({ type: CorrespondenceResponseDto })
  findById(@Param('tenantId') tenantId: string, @Param('id') id: string, @CurrentUser() actor: RequestUser) {
    assertTenantScope(actor, tenantId);
    return this.correspondence.findById(tenantId, id, actor);
  }

  @Patch(':id')
  @ApiOkResponse({ type: CorrespondenceResponseDto })
  update(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCorrespondenceDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    return this.correspondence.update(tenantId, id, dto, actor);
  }
}
