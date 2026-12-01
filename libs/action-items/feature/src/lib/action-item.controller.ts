import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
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
import { ActionItemService } from './action-item.service';
import { CreateActionItemDto } from './dto/create-action-item.dto';
import { ActionItemResponseDto } from './dto/action-item-response.dto';

/**
 * Create/list action items for one organization - organizationId is a URL
 * param here (checked once by assertOrganizationScope), unlike
 * ActionItemItemController's item-level routes, which don't carry one and
 * re-check scope against the loaded item's own organizationId instead
 * (see ActionItemService.requireItem).
 */
@ApiTags('action-items')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(Permission.ACTION_ITEM_MANAGE)
@Controller('tenants/:tenantId/organizations/:organizationId/action-items')
export class ActionItemController {
  constructor(private readonly actionItems: ActionItemService) {}

  @Post()
  @ApiOkResponse({ type: ActionItemResponseDto })
  create(
    @Param('tenantId') tenantId: string,
    @Param('organizationId') organizationId: string,
    @Body() dto: CreateActionItemDto,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    assertOrganizationScope(actor, organizationId);
    return this.actionItems.create(tenantId, organizationId, dto, actor);
  }

  @Get()
  @ApiOkResponse({ type: ActionItemResponseDto, isArray: true })
  list(
    @Param('tenantId') tenantId: string,
    @Param('organizationId') organizationId: string,
    @CurrentUser() actor: RequestUser,
  ) {
    assertTenantScope(actor, tenantId);
    assertOrganizationScope(actor, organizationId);
    return this.actionItems.listForOrganization(tenantId, organizationId);
  }
}
